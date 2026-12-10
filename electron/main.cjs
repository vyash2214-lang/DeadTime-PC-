// Electron main process: starts the local DeadTime server, then opens it in a window.
const { app, BrowserWindow, shell, Menu } = require("electron");
const path = require("node:path");

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

async function createWindow() {
  const { startDesktopServer } = require("./server.cjs");
  const port = await startDesktopServer({ dataDir: app.getPath("userData"), staticDir: path.join(__dirname, "public") });
  const origin = `http://127.0.0.1:${port}`;

  win = new BrowserWindow({
    width: 520, height: 900, minWidth: 360, minHeight: 600,
    backgroundColor: "#070a1c", title: "DeadTime", autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(origin)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.webContents.on("before-input-event", (_e, input) => { if (input.key === "F11" && input.type === "keyDown") win.setFullScreen(!win.isFullScreen()); });
  await win.loadURL(origin);
  win.on("closed", () => { win = null; });
}

app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow).catch(err => { console.error(err); app.quit(); });
app.on("window-all-closed", () => app.quit());
let flushed = false;
app.on("before-quit", e => {
  if (flushed) return;
  e.preventDefault(); flushed = true;
  Promise.resolve().then(() => require("./server.cjs").flushDesktopStore()).catch(() => {}).finally(() => app.quit());
});
