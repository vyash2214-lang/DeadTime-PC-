import { promises as fs } from "node:fs";
import path from "node:path";

export type Account = {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: number;
  failedAttempts: number;
  lockedUntil: number;
};
export type SessionRow = { tokenHash: string; accountId: string; expiresAt: number; createdAt: number };
export type SaveRow = { data: string; updatedAt: number };

/** Storage contract used by the auth API. Implemented by Memory/File (no DB needed) and MySQL stores. */
export interface Store {
  createAccount(account: Account): Promise<boolean>;
  getAccountByEmail(email: string): Promise<Account | null>;
  getAccountById(id: string): Promise<Account | null>;
  updateAccount(id: string, patch: Partial<Pick<Account, "failedAttempts" | "lockedUntil" | "passwordHash">>): Promise<void>;
  createSession(row: SessionRow): Promise<void>;
  getSession(tokenHash: string): Promise<SessionRow | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteSessionsFor(accountId: string): Promise<void>;
  getSave(accountId: string): Promise<SaveRow | null>;
  putSave(accountId: string, row: SaveRow): Promise<void>;
  purgeExpired(now: number): Promise<void>;
}

type Snapshot = { accounts: Account[]; sessions: SessionRow[]; saves: Record<string, SaveRow> };

/** In-memory store. Pass a file path to persist it as JSON (atomic write) — fine for a single-instance deploy. */
export class MemoryStore implements Store {
  protected accounts = new Map<string, Account>();
  protected sessions = new Map<string, SessionRow>();
  protected saves = new Map<string, SaveRow>();
  private timer: NodeJS.Timeout | null = null;
  private writing: Promise<void> = Promise.resolve();

  constructor(private file?: string) {}

  async load() {
    if (!this.file) return this;
    try {
      const snap = JSON.parse(await fs.readFile(this.file, "utf8")) as Snapshot;
      snap.accounts.forEach(a => this.accounts.set(a.id, a));
      snap.sessions.forEach(s => this.sessions.set(s.tokenHash, s));
      Object.entries(snap.saves).forEach(([id, row]) => this.saves.set(id, row));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.warn("[store] could not read data file:", (error as Error).message);
    }
    return this;
  }

  private persist() {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; this.persistNow(); }, 300);
    this.timer.unref?.();
  }

  /** Resolves once pending writes hit the disk (used on shutdown and in tests). */
  async flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; this.persistNow(); }
    await this.writing;
  }
  private persistNow() {
    if (!this.file) return;
    const snap: Snapshot = { accounts: [...this.accounts.values()], sessions: [...this.sessions.values()], saves: Object.fromEntries(this.saves) };
    const file = this.file;
    this.writing = this.writing.then(async () => {
      await fs.mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(snap), { mode: 0o600 });
      await fs.rename(tmp, file);
    });
  }

  async createAccount(a: Account) {
    for (const existing of this.accounts.values()) if (existing.email === a.email) return false;
    this.accounts.set(a.id, a); this.persist(); return true;
  }
  async getAccountByEmail(email: string) { for (const a of this.accounts.values()) if (a.email === email) return { ...a }; return null; }
  async getAccountById(id: string) { const a = this.accounts.get(id); return a ? { ...a } : null; }
  async updateAccount(id: string, patch: Partial<Account>) { const a = this.accounts.get(id); if (a) { Object.assign(a, patch); this.persist(); } }
  async createSession(row: SessionRow) { this.sessions.set(row.tokenHash, row); this.persist(); }
  async getSession(tokenHash: string) { const s = this.sessions.get(tokenHash); return s ? { ...s } : null; }
  async deleteSession(tokenHash: string) { this.sessions.delete(tokenHash); this.persist(); }
  async deleteSessionsFor(accountId: string) { for (const [k, s] of this.sessions) if (s.accountId === accountId) this.sessions.delete(k); this.persist(); }
  async getSave(accountId: string) { const s = this.saves.get(accountId); return s ? { ...s } : null; }
  async putSave(accountId: string, row: SaveRow) { this.saves.set(accountId, row); this.persist(); }
  async purgeExpired(now: number) { for (const [k, s] of this.sessions) if (s.expiresAt <= now) this.sessions.delete(k); this.persist(); }
}
