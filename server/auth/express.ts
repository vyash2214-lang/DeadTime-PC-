import type { NextFunction, Request, Response } from "express";
import { createAuthApi } from "./core";
import { parseCookies } from "./security";
import { MemoryStore, type Store } from "./store";

/** MySQL when DATABASE_URL is set, otherwise a JSON file in DATA_DIR (default ./data). */
export async function createStore(): Promise<Store> {
  if (process.env.DATABASE_URL) {
    console.log("[auth] using MySQL store");
    const { createMysqlStore } = await import("./mysqlStore");
    return createMysqlStore(process.env.DATABASE_URL);
  }
  const file = `${process.env.DATA_DIR ?? "./data"}/deadtime.json`;
  console.log(`[auth] DATABASE_URL not set — using file store at ${file}`);
  return new MemoryStore(file).load();
}

export function authMiddleware(store: Store, production: boolean) {
  const handle = createAuthApi(store, { secureCookies: production });
  setInterval(() => store.purgeExpired(Date.now()).catch(() => undefined), 3_600_000).unref();
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const out = await handle({
        method: req.method,
        path: req.path,
        body: req.body,
        cookies: parseCookies(req.headers.cookie),
        ip: req.ip ?? req.socket.remoteAddress ?? "unknown",
        origin: typeof req.headers.origin === "string" ? req.headers.origin : undefined,
        host: typeof req.headers.host === "string" ? req.headers.host : undefined,
        contentType: req.headers["content-type"],
      });
      if (!out) return next();
      res.set("Cache-Control", "no-store");
      if (out.setCookie) res.append("Set-Cookie", out.setCookie);
      res.status(out.status).json(out.body);
    } catch (error) {
      next(error);
    }
  };
}
