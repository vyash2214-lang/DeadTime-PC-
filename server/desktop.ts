/**
 * Self-contained server used by the desktop (Electron) app. Plain Node http, no extra dependencies.
 * Serves the built client and the auth/save API on 127.0.0.1 only. Accounts and saves live in a JSON
 * file inside the app's user-data folder, so nothing leaves the player's computer.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createAuthApi } from "./auth/core";
import { parseCookies, securityHeaders } from "./auth/security";
import { MemoryStore } from "./auth/store";

const PREFERRED_PORT = 38417; // fixed so the browser origin (and local guest saves) stay the same between launches
const MAX_BODY = 512 * 1024;
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json",
};

function readBody(req: http.IncomingMessage): Promise<Buffer | null> {
  return new Promise(resolve => {
    const chunks: Buffer[] = []; let size = 0;
    req.on("data", (c: Buffer) => { size += c.length; if (size > MAX_BODY) { resolve(null); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", () => resolve(null));
  });
}

let activeStore: MemoryStore | null = null;
/** Writes any pending data to disk (call before the app quits). */
export async function flushDesktopStore() { await activeStore?.flush(); }

export async function startDesktopServer(opts: { dataDir: string; staticDir: string }): Promise<number> {
  const store = await new MemoryStore(path.join(opts.dataDir, "deadtime.json")).load();
  activeStore = store;
  const handle = createAuthApi(store, { secureCookies: false });
  setInterval(() => store.purgeExpired(Date.now()).catch(() => undefined), 3_600_000).unref();
  const root = path.resolve(opts.staticDir);
  const headers = securityHeaders(false);

  const server = http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        const raw = req.method === "GET" || req.method === "HEAD" ? Buffer.alloc(0) : await readBody(req);
        if (!raw) { res.writeHead(413, { "content-type": "application/json" }); return void res.end('{"error":"Request too large."}'); }
        let body: unknown;
        try { body = raw.length ? JSON.parse(raw.toString("utf8")) : undefined; } catch { res.writeHead(400, { "content-type": "application/json" }); return void res.end('{"error":"Bad request."}'); }
        const out = await handle({
          method: req.method ?? "GET", path: url.pathname.slice(4), body, cookies: parseCookies(req.headers.cookie),
          ip: req.socket.remoteAddress ?? "local",
          origin: typeof req.headers.origin === "string" ? req.headers.origin : undefined,
          host: typeof req.headers.host === "string" ? req.headers.host : undefined,
          contentType: req.headers["content-type"],
        });
        if (!out) { res.writeHead(404, { "content-type": "application/json" }); return void res.end('{"error":"Not found."}'); }
        res.setHeader("Cache-Control", "no-store");
        if (out.setCookie) res.setHeader("Set-Cookie", out.setCookie);
        res.writeHead(out.status, { "content-type": "application/json" });
        return void res.end(JSON.stringify(out.body));
      }
      let file = path.join(root, decodeURIComponent(url.pathname));
      if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return void res.end(); }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html"); // SPA fallback
      res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      console.error("[desktop] request failed:", e);
      if (!res.headersSent) res.writeHead(500, { "content-type": "application/json" });
      res.end('{"error":"Server error."}');
    }
  });

  const listen = (port: number) => new Promise<number>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve((server.address() as { port: number }).port));
  });
  try { return await listen(PREFERRED_PORT); }
  catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EADDRINUSE") throw e;
    return listen(0);
  }
}
