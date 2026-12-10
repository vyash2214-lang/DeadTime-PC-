import mysql from "mysql2/promise";
import type { Account, SaveRow, SessionRow, Store } from "./store";

/** MySQL-backed store. Tables are created on first start (CREATE TABLE IF NOT EXISTS). */
export async function createMysqlStore(uri: string): Promise<Store> {
  const pool = mysql.createPool({ uri, connectionLimit: 10, maxIdle: 5, idleTimeout: 240_000, charset: "utf8mb4" });

  await pool.query(`CREATE TABLE IF NOT EXISTS dt_accounts (
    id VARCHAR(32) NOT NULL PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    displayName VARCHAR(40) NOT NULL,
    passwordHash VARCHAR(255) NOT NULL,
    createdAt BIGINT NOT NULL,
    failedAttempts INT NOT NULL DEFAULT 0,
    lockedUntil BIGINT NOT NULL DEFAULT 0
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS dt_sessions (
    tokenHash CHAR(64) NOT NULL PRIMARY KEY,
    accountId VARCHAR(32) NOT NULL,
    expiresAt BIGINT NOT NULL,
    createdAt BIGINT NOT NULL,
    INDEX idx_sessions_account (accountId),
    INDEX idx_sessions_expires (expiresAt)
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS dt_saves (
    accountId VARCHAR(32) NOT NULL PRIMARY KEY,
    data MEDIUMTEXT NOT NULL,
    updatedAt BIGINT NOT NULL
  ) CHARACTER SET utf8mb4`);

  type Row = Record<string, unknown>;
  const rows = async (sql: string, params: unknown[] = []) => (await pool.execute(sql, params as never))[0] as Row[];
  const toAccount = (r: Row): Account => ({ id: String(r.id), email: String(r.email), displayName: String(r.displayName), passwordHash: String(r.passwordHash), createdAt: Number(r.createdAt), failedAttempts: Number(r.failedAttempts), lockedUntil: Number(r.lockedUntil) });

  return {
    async createAccount(a) {
      try {
        await pool.execute("INSERT INTO dt_accounts (id,email,displayName,passwordHash,createdAt,failedAttempts,lockedUntil) VALUES (?,?,?,?,?,?,?)", [a.id, a.email, a.displayName, a.passwordHash, a.createdAt, 0, 0]);
        return true;
      } catch (error) {
        if ((error as { code?: string }).code === "ER_DUP_ENTRY") return false;
        throw error;
      }
    },
    async getAccountByEmail(email) { const r = await rows("SELECT * FROM dt_accounts WHERE email = ? LIMIT 1", [email]); return r[0] ? toAccount(r[0]) : null; },
    async getAccountById(id) { const r = await rows("SELECT * FROM dt_accounts WHERE id = ? LIMIT 1", [id]); return r[0] ? toAccount(r[0]) : null; },
    async updateAccount(id, patch) {
      const keys = (["failedAttempts", "lockedUntil", "passwordHash"] as const).filter(k => patch[k] !== undefined);
      if (!keys.length) return;
      await pool.execute(`UPDATE dt_accounts SET ${keys.map(k => `${k} = ?`).join(", ")} WHERE id = ?`, [...keys.map(k => patch[k]), id] as never);
    },
    async createSession(s) { await pool.execute("INSERT INTO dt_sessions (tokenHash,accountId,expiresAt,createdAt) VALUES (?,?,?,?)", [s.tokenHash, s.accountId, s.expiresAt, s.createdAt]); },
    async getSession(tokenHash) { const r = await rows("SELECT * FROM dt_sessions WHERE tokenHash = ? LIMIT 1", [tokenHash]); return r[0] ? ({ tokenHash: String(r[0].tokenHash), accountId: String(r[0].accountId), expiresAt: Number(r[0].expiresAt), createdAt: Number(r[0].createdAt) } as SessionRow) : null; },
    async deleteSession(tokenHash) { await pool.execute("DELETE FROM dt_sessions WHERE tokenHash = ?", [tokenHash]); },
    async deleteSessionsFor(accountId) { await pool.execute("DELETE FROM dt_sessions WHERE accountId = ?", [accountId]); },
    async getSave(accountId) { const r = await rows("SELECT data, updatedAt FROM dt_saves WHERE accountId = ? LIMIT 1", [accountId]); return r[0] ? ({ data: String(r[0].data), updatedAt: Number(r[0].updatedAt) } as SaveRow) : null; },
    async putSave(accountId, row) { await pool.execute("INSERT INTO dt_saves (accountId,data,updatedAt) VALUES (?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data), updatedAt = VALUES(updatedAt)", [accountId, row.data, row.updatedAt]); },
    async purgeExpired(now) { await pool.execute("DELETE FROM dt_sessions WHERE expiresAt <= ?", [now]); },
  };
}
