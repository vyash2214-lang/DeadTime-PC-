import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { publicPlatformScript } from "./publicConfig";
import { authMiddleware, createStore } from "../auth/express";
import { securityHeaders } from "../auth/security";
import { serveStatic, setupVite } from "./vite";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const production = process.env.NODE_ENV === "production";
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // behind the host's HTTPS proxy: req.ip / secure cookies use the real client
  app.use((_req, res, next) => { res.set(securityHeaders(production)); next(); });
  app.use(express.json({ limit: "512kb" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  const store = await createStore();
  app.get("/healthz", (_req, res) => res.json({ ok: true }));
  app.use("/api", authMiddleware(store, production));
  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));
  // body-parser errors (bad JSON / too large) -> clean JSON instead of an HTML stack trace
  app.use((error: { status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(error);
    const status = error.status && error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({ error: status === 500 ? "Server error." : "Bad request." });
  });
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
