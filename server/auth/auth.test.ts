import { describe, expect, it } from "vitest";
import { createAuthApi, hashPassword, validatePassword, verifyPassword, type ApiRequest } from "./core";
import { MemoryStore } from "./store";

function setup() {
  let clock = 1_700_000_000_000;
  const store = new MemoryStore();
  const api = createAuthApi(store, { secureCookies: false, now: () => clock });
  const jar: Record<string, string> = {};
  const call = async (method: string, path: string, body?: unknown, extra: Partial<ApiRequest> = {}) => {
    const res = await api({ method, path, body, cookies: { ...jar }, ip: extra.ip ?? "1.1.1.1", contentType: "application/json", host: "x.test", ...extra });
    for (const c of res?.setCookie ?? []) { const [pair] = c.split(";"); const [k, v] = pair.split("="); if (/Max-Age=0/.test(c)) delete jar[k]; else jar[k] = v; }
    return res!;
  };
  return { call, jar, tick: (ms: number) => { clock += ms; }, store };
}
const good = { email: "Hero@Example.com", password: "moonlight42" };

describe("passwords", () => {
  it("hashes with a unique salt and verifies", async () => {
    const a = await hashPassword("abcdefg1"), b = await hashPassword("abcdefg1");
    expect(a === b).toBe(false);
    expect(await verifyPassword("abcdefg1", a)).toBe(true);
    expect(await verifyPassword("abcdefg2", a)).toBe(false);
  });
  it("enforces the password policy", () => {
    expect(validatePassword("short1")).toContain("8");
    expect(validatePassword("onlyletters")).toContain("number");
    expect(validatePassword("password123")).toContain("common");
    expect(validatePassword("moonlight42")).toBeNull();
  });
});

describe("auth api", () => {
  it("registers, normalises email, sets an HttpOnly cookie and never stores the plain token", async () => {
    const { call, jar, store } = setup();
    const res = await call("POST", "/auth/register", good);
    expect(res.status).toBe(201);
    expect((res.body as any).user.email).toBe("hero@example.com");
    expect(res.setCookie![0]).toContain("HttpOnly");
    expect(res.setCookie![0]).toContain("SameSite=Lax");
    const token = jar["dt_session"];
    expect(token.length).toBeGreaterThan(30);
    expect(await store.getSession(token)).toBeNull(); // only the hash is stored
    expect(((await call("GET", "/auth/me")).body as any).user.email).toBe("hero@example.com");
  });
  it("rejects duplicates, bad emails and weak passwords", async () => {
    const { call } = setup();
    await call("POST", "/auth/register", good);
    expect((await call("POST", "/auth/register", good)).status).toBe(409);
    expect((await call("POST", "/auth/register", { email: "nope", password: "moonlight42" })).status).toBe(400);
    expect((await call("POST", "/auth/register", { email: "a@b.co", password: "weak" })).status).toBe(400);
  });
  it("logs in, logs out and revokes the session server-side", async () => {
    const { call, jar } = setup();
    await call("POST", "/auth/register", good);
    const stolen = jar["dt_session"];
    await call("POST", "/auth/logout", {});
    expect(((await call("GET", "/auth/me")).body as any).user).toBeNull();
    expect(((await call("GET", "/auth/me", undefined, { cookies: { dt_session: stolen } })).body as any).user).toBeNull();
    expect((await call("POST", "/auth/login", good)).status).toBe(200);
  });
  it("gives the same error for unknown email and wrong password", async () => {
    const { call } = setup();
    await call("POST", "/auth/register", good);
    const a = await call("POST", "/auth/login", { email: good.email, password: "wrongpass1" });
    const b = await call("POST", "/auth/login", { email: "ghost@example.com", password: "wrongpass1" });
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect((a.body as any).error).toBe((b.body as any).error);
  });
  it("locks the account after 5 wrong passwords, then unlocks", async () => {
    const { call, tick } = setup();
    await call("POST", "/auth/register", good);
    let last;
    for (let i = 0; i < 5; i++) last = await call("POST", "/auth/login", { email: good.email, password: "wrongpass1" });
    expect(last!.status).toBe(423);
    expect((await call("POST", "/auth/login", good)).status).toBe(423);
    tick(16 * 60_000);
    expect((await call("POST", "/auth/login", good)).status).toBe(200);
  });
  it("rate limits by IP", async () => {
    const { call } = setup();
    let status = 0;
    for (let i = 0; i < 21; i++) status = (await call("POST", "/auth/login", { email: "x@y.zz", password: "abcdefg1" }, { ip: "9.9.9.9" })).status;
    expect(status).toBe(429);
  });
  it("blocks cross-origin and non-JSON writes (CSRF)", async () => {
    const { call } = setup();
    expect((await call("POST", "/auth/register", good, { origin: "https://evil.test" })).status).toBe(403);
    expect((await call("POST", "/auth/register", good, { contentType: "text/plain" })).status).toBe(403);
    expect((await call("POST", "/auth/register", good, { origin: "https://x.test" })).status).toBe(201);
  });
  it("expires non-remembered sessions after a day, remembered after 30", async () => {
    const a = setup(); await a.call("POST", "/auth/register", good);
    a.tick(25 * 3_600_000);
    expect(((await a.call("GET", "/auth/me")).body as any).user).toBeNull();
    const b = setup(); await b.call("POST", "/auth/register", { ...good, remember: true });
    b.tick(25 * 3_600_000);
    expect(((await b.call("GET", "/auth/me")).body as any).user).not.toBeNull();
  });
  it("stores cloud saves per account and refuses anonymous or oversized saves", async () => {
    const { call } = setup();
    expect((await call("GET", "/save")).status).toBe(401);
    await call("POST", "/auth/register", good);
    expect(((await call("GET", "/save")).body as any).data).toBeNull();
    expect((await call("PUT", "/save", { data: { profile: { name: "Ari", level: 3 } } })).status).toBe(200);
    expect(((await call("GET", "/save")).body as any).data.profile.name).toBe("Ari");
    expect((await call("PUT", "/save", { data: { nope: 1 } })).status).toBe(400);
    expect((await call("PUT", "/save", { data: { profile: {}, junk: "x".repeat(300_000) } })).status).toBe(413);
  });
  it("changing the password signs out other devices", async () => {
    const { call, jar } = setup();
    await call("POST", "/auth/register", good);
    const old = jar["dt_session"];
    expect((await call("POST", "/auth/change-password", { current: "moonlight42", next: "starfall77" })).status).toBe(200);
    expect(((await call("GET", "/auth/me", undefined, { cookies: { dt_session: old } })).body as any).user).toBeNull();
    expect((await call("POST", "/auth/login", { email: good.email, password: "starfall77" })).status).toBe(200);
  });
  it("logout-all revokes every session and a password equal to the email name is refused", async () => {
    const { call, jar } = setup();
    expect((await call("POST", "/auth/register", { email: "zed@example.com", password: "zed", remember: false })).status).toBe(400);
    expect((await call("POST", "/auth/register", { email: "zedzedzed1@example.com", password: "zedzedzed1" })).status).toBe(400);
    await call("POST", "/auth/register", good);
    const other = jar["dt_session"];
    await call("POST", "/auth/login", { email: good.email, password: good.password });
    expect((await call("POST", "/auth/logout-all", {})).status).toBe(200);
    expect(((await call("GET", "/auth/me", undefined, { cookies: { dt_session: other } })).body as any).user).toBeNull();
  });
});
