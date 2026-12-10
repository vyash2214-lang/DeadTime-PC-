import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { RateLimiter } from "./security";
import type { Account, Store } from "./store";

/* ------------------------------------------------------------------ *
 *  Framework-agnostic auth + cloud-save API.
 *  - passwords: scrypt (N=16384, r=8, p=1) with a per-user random salt
 *  - sessions: 256-bit random token in an HttpOnly cookie; only its SHA-256 is stored (revocable)
 *  - brute force: per-IP rate limits + per-account lockout after 5 bad passwords
 *  - CSRF: JSON-only bodies + same-origin check + SameSite=Lax cookie
 * ------------------------------------------------------------------ */

export type ApiRequest = {
  method: string;
  path: string; // path below /api, e.g. "/auth/login"
  body: unknown;
  cookies: Record<string, string>;
  ip: string;
  origin?: string;
  host?: string;
  contentType?: string;
};
export type ApiResponse = { status: number; body: unknown; setCookie?: string[]; headers?: Record<string, string> };
export type ApiOptions = { secureCookies: boolean; now?: () => number };

const DAY = 86_400_000;
const SESSION_REMEMBER_MS = 30 * DAY;
const SESSION_SHORT_MS = DAY;
const LOCK_AFTER = 5;
const LOCK_MS = 15 * 60_000;
const MAX_SAVE_BYTES = 256 * 1024;
const COMMON = new Set(["password", "password1", "password123", "12345678", "123456789", "qwerty123", "iloveyou1", "letmein123", "admin1234", "deadtime1", "welcome123"]);

const scrypt = (password: string, salt: Buffer, keylen: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCb(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))));

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, saltB64, keyB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
const newId = () => randomBytes(12).toString("hex");

export function validateEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

export function validatePassword(raw: unknown): string | null {
  if (typeof raw !== "string") return "Enter a password.";
  if (raw.length < 8) return "Password needs at least 8 characters.";
  if (raw.length > 128) return "Password is too long (128 max).";
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) return "Use at least one letter and one number.";
  if (COMMON.has(raw.toLowerCase())) return "That password is too common. Pick another.";
  return null;
}

export const COOKIE_PLAIN = "dt_session";
export const COOKIE_SECURE = "__Host-dt_session";

export function createAuthApi(store: Store, options: ApiOptions) {
  const now = options.now ?? Date.now;
  const cookieName = options.secureCookies ? COOKIE_SECURE : COOKIE_PLAIN;
  const loginLimiter = new RateLimiter(20, 15 * 60_000);
  const registerLimiter = new RateLimiter(10, 60 * 60_000);
  const saveLimiter = new RateLimiter(240, 60_000);
  // Equalises timing for unknown emails so account existence can't be probed by response time.
  const dummyHash = hashPassword("not-a-real-password-1");

  const json = (status: number, body: unknown, extra: Partial<ApiResponse> = {}): ApiResponse => ({ status, body, ...extra });
  const err = (status: number, message: string, extra: Partial<ApiResponse> = {}) => json(status, { error: message }, extra);

  const cookieString = (token: string, maxAgeSec: number | null) => {
    const parts = [`${cookieName}=${token}`, "Path=/", "HttpOnly", "SameSite=Lax"];
    if (options.secureCookies) parts.push("Secure");
    if (maxAgeSec !== null) parts.push(`Max-Age=${maxAgeSec}`);
    return parts.join("; ");
  };
  const clearCookie = () => cookieString("", 0).replace(`${cookieName}=`, `${cookieName}=`) + "; Expires=Thu, 01 Jan 1970 00:00:00 GMT";

  async function startSession(account: Account, remember: boolean): Promise<string[]> {
    const token = randomBytes(32).toString("base64url");
    const ttl = remember ? SESSION_REMEMBER_MS : SESSION_SHORT_MS;
    await store.createSession({ tokenHash: sha256(token), accountId: account.id, createdAt: now(), expiresAt: now() + ttl });
    return [cookieString(token, remember ? Math.floor(ttl / 1000) : null)];
  }

  async function currentAccount(req: ApiRequest): Promise<Account | null> {
    const token = req.cookies[cookieName];
    if (!token || token.length < 20 || token.length > 100) return null;
    const session = await store.getSession(sha256(token));
    if (!session) return null;
    if (session.expiresAt <= now()) { await store.deleteSession(session.tokenHash); return null; }
    return store.getAccountById(session.accountId);
  }

  const publicUser = (a: Account) => ({ id: a.id, email: a.email, displayName: a.displayName });

  function csrfProblem(req: ApiRequest): string | null {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return null;
    if (!(req.contentType ?? "").toLowerCase().startsWith("application/json")) return "Unsupported content type.";
    if (req.origin && req.host) {
      try { if (new URL(req.origin).host !== req.host) return "Cross-origin request blocked."; } catch { return "Bad origin."; }
    }
    return null;
  }

  return async function handle(req: ApiRequest): Promise<ApiResponse | null> {
    if (!req.path.startsWith("/auth/") && req.path !== "/save") return null;
    const bad = csrfProblem(req);
    if (bad) return err(403, bad);
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;

    try {
      if (req.method === "GET" && req.path === "/auth/me") {
        const account = await currentAccount(req);
        return json(200, { user: account ? publicUser(account) : null });
      }

      if (req.method === "POST" && req.path === "/auth/register") {
        const wait = registerLimiter.take(req.ip, now());
        if (wait) return err(429, `Too many sign-ups from this network. Try again in ${Math.ceil(wait / 60)} min.`);
        const email = validateEmail(body.email);
        if (!email) return err(400, "Enter a valid email address.");
        const pwProblem = validatePassword(body.password);
        if (pwProblem) return err(400, pwProblem);
        if ((body.password as string).toLowerCase() === email || (body.password as string).toLowerCase() === email.split("@")[0]) return err(400, "Password can't be the same as your email.");
        const account: Account = { id: newId(), email, displayName: email.split("@")[0].slice(0, 24), passwordHash: await hashPassword(body.password as string), createdAt: now(), failedAttempts: 0, lockedUntil: 0 };
        if (!(await store.createAccount(account))) return err(409, "That email already has an account. Log in instead.");
        return json(201, { user: publicUser(account) }, { setCookie: await startSession(account, body.remember === true) });
      }

      if (req.method === "POST" && req.path === "/auth/login") {
        const wait = loginLimiter.take(req.ip, now());
        if (wait) return err(429, `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.`);
        const email = validateEmail(body.email);
        const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
        const account = email ? await store.getAccountByEmail(email) : null;
        if (!account) { await verifyPassword(password, await dummyHash); return err(401, "Incorrect email or password."); }
        if (account.lockedUntil > now()) return err(423, `Account locked after too many wrong passwords. Try again in ${Math.ceil((account.lockedUntil - now()) / 60_000)} min.`);
        if (!(await verifyPassword(password, account.passwordHash))) {
          const failed = account.failedAttempts + 1;
          const lock = failed >= LOCK_AFTER;
          await store.updateAccount(account.id, { failedAttempts: lock ? 0 : failed, lockedUntil: lock ? now() + LOCK_MS : 0 });
          return err(lock ? 423 : 401, lock ? "Too many wrong passwords. Account locked for 15 minutes." : "Incorrect email or password.");
        }
        if (account.failedAttempts || account.lockedUntil) await store.updateAccount(account.id, { failedAttempts: 0, lockedUntil: 0 });
        return json(200, { user: publicUser(account) }, { setCookie: await startSession(account, body.remember === true) });
      }

      if (req.method === "POST" && req.path === "/auth/logout") {
        const token = req.cookies[cookieName];
        if (token) await store.deleteSession(sha256(token));
        return json(200, { ok: true }, { setCookie: [clearCookie()] });
      }

      if (req.method === "POST" && req.path === "/auth/logout-all") {
        const account = await currentAccount(req);
        if (!account) return err(401, "Please log in.");
        await store.deleteSessionsFor(account.id);
        return json(200, { ok: true }, { setCookie: [clearCookie()] });
      }

      if (req.method === "POST" && req.path === "/auth/change-password") {
        const account = await currentAccount(req);
        if (!account) return err(401, "Please log in.");
        if (loginLimiter.take(`pw:${account.id}`, now())) return err(429, "Too many attempts. Try later.");
        if (typeof body.current !== "string" || !(await verifyPassword(body.current, account.passwordHash))) return err(401, "Current password is incorrect.");
        const problem = validatePassword(body.next);
        if (problem) return err(400, problem);
        await store.updateAccount(account.id, { passwordHash: await hashPassword(body.next as string) });
        await store.deleteSessionsFor(account.id); // sign out everywhere, then re-issue for this device
        return json(200, { ok: true }, { setCookie: await startSession(account, false) });
      }

      if (req.path === "/save") {
        const account = await currentAccount(req);
        if (!account) return err(401, "Please log in.");
        if (saveLimiter.take(account.id, now())) return err(429, "Saving too fast. Slow down.");
        if (req.method === "GET") {
          const row = await store.getSave(account.id);
          return json(200, row ? { data: JSON.parse(row.data), updatedAt: row.updatedAt } : { data: null, updatedAt: 0 });
        }
        if (req.method === "PUT") {
          const data = body.data;
          if (!data || typeof data !== "object" || Array.isArray(data) || typeof (data as Record<string, unknown>).profile !== "object") return err(400, "Invalid save data.");
          const text = JSON.stringify(data);
          if (Buffer.byteLength(text) > MAX_SAVE_BYTES) return err(413, "Save is too large.");
          const updatedAt = now();
          await store.putSave(account.id, { data: text, updatedAt });
          return json(200, { ok: true, updatedAt });
        }
      }
      return err(404, "Not found.");
    } catch (error) {
      console.error("[auth] unexpected error:", error);
      return err(500, "Something went wrong. Please try again.");
    }
  };
}
