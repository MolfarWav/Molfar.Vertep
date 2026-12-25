/**
 * Molfar Vertep in its own window: Windows, macOS and Linux with the same
 * Chromium, no browser and no console window.
 *
 * The page is the engine's own, exactly as in a browser. It gets no Node, no
 * preload and no bridge, so app code from the Store has the rights it has in
 * a browser tab and none of this program's.
 *
 *   MOLFAR_VERTEP_DESKTOP_PROFILE   another folder for this program's files
 *   MOLFAR_VERTEP_DESKTOP_ENGINE    another packed engine folder (tests)
 *   MOLFAR_VERTEP_DESKTOP_DOWNLOADS save downloads there without asking (tests)
 */
"use strict";
const { app, BrowserWindow, clipboard, dialog, Menu, nativeImage, Notification, screen, session, shell, Tray } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { Engine, health } = require("./engine.cjs");
const { linkTarget, permissionAllowed, strings } = require("./lib.cjs");

const isMac = process.platform === "darwin";
app.setName("Molfar Vertep");
app.setAppUserModelId("io.github.molfarwav.vertep.desktop");
app.setPath("userData", process.env.MOLFAR_VERTEP_DESKTOP_PROFILE || path.join(app.getPath("appData"), "MolfarVertepDesktop"));

const profile = app.getPath("userData");
const stateFile = path.join(profile, "window.json");
const icon = path.join(__dirname, "icon.png");
let t = strings("en");
let state = {};
let win = null;
let tray = null;
let engine = null;
/** The engine's address, once it answers. */
let origin = null;
let quitting = false;

try {
  state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
} catch { /* first start */ }
function saveState(change) {
  Object.assign(state, change);
  try {
    fs.writeFileSync(stateFile, JSON.stringify(state));
  } catch { /* a lost window size is no reason to stop */ }
}

const WEB = { contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false, spellcheck: true };

// ---------- windows ----------

function show() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow() {
  const b = state.bounds;
  // a monitor that is gone must not take the window with it
  const visible = b && screen.getAllDisplays().some(({ workArea: a }) => b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 40);
  win = new BrowserWindow({
    width: 1280, height: 820, ...(visible ? b : {}), minWidth: 380, minHeight: 480,
    icon, title: "Molfar Vertep", backgroundColor: "#0a0b10", autoHideMenuBar: true, webPreferences: WEB,
  });
  if (state.maximized) win.maximize();
  win.on("close", (e) => {
    saveState({ bounds: win.getNormalBounds(), maximized: win.isMaximized() });
    if (quitting) return;
    // many Linux desktops show no tray, and a hidden engine nobody can reach
    // is worse than one that stops
    if (process.platform === "linux") return app.quit();
    e.preventDefault();
    win.hide();
    if (!state.trayTold && !isMac && Notification.isSupported()) {
      new Notification({ title: t.trayTitle, body: t.trayBody, icon }).show();
      saveState({ trayTold: true });
    }
  });
  win.on("closed", () => (win = null));
}

/** The last click or key in each page: a page that opens the browser with
 *  no one touching it has to ask. A browser's popup blocker does this. */
const touched = new WeakMap();

app.on("web-contents-created", (_e, contents) => {
  contents.on("input-event", (_ev, input) => {
    if (["mouseDown", "mouseUp", "rawKeyDown", "keyDown", "gestureTap", "touchEnd"].includes(input.type)) touched.set(contents, Date.now());
  });
  contents.setWindowOpenHandler(({ url }) => {
    const target = linkTarget(url, origin);
    if (target === "window") return { action: "allow", overrideBrowserWindowOptions: { icon, autoHideMenuBar: true, backgroundColor: "#0a0b10", webPreferences: WEB } };
    if (target === "browser") void openOutside(contents, url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (e) => {
    const target = linkTarget(e.url, origin);
    if (target === "window") return;
    e.preventDefault();
    if (target === "browser") void openOutside(contents, e.url);
  });
  contents.on("will-attach-webview", (e) => e.preventDefault());
  contents.on("context-menu", (_ev, p) => contextMenu(contents, p));
});

async function openOutside(contents, url) {
  if (Date.now() - (touched.get(contents) ?? 0) > 10_000) {
    const parent = BrowserWindow.fromWebContents(contents);
    const ask = { type: "question", message: t.openLink, detail: url.slice(0, 500), buttons: [t.yes, t.no], defaultId: 1, cancelId: 1, noLink: true };
    if ((parent ? await dialog.showMessageBox(parent, ask) : await dialog.showMessageBox(ask)).response !== 0) return;
  }
  await shell.openExternal(url).catch(() => {});
}

function contextMenu(contents, p) {
  const items = [];
  const group = (...list) => {
    const shown = list.filter(Boolean);
    if (shown.length) items.push(...(items.length ? [{ type: "separator" }] : []), ...shown);
  };
  group(...(p.dictionarySuggestions ?? []).slice(0, 5).map((word) => ({ label: word, click: () => contents.replaceMisspelling(word) })));
  group(p.linkURL && linkTarget(p.linkURL, origin) !== "deny" && { label: t.copyLink, click: () => clipboard.writeText(p.linkURL) });
  if (p.mediaType === "image" && p.hasImageContents) {
    group({ label: t.copyImage, click: () => contents.copyImageAt(p.x, p.y) }, { label: t.saveImage, click: () => contents.downloadURL(p.srcURL) });
  }
  if (p.isEditable) {
    group(
      { label: t.cut, role: "cut", enabled: p.editFlags.canCut }, { label: t.copy, role: "copy", enabled: p.editFlags.canCopy },
      { label: t.paste, role: "paste", enabled: p.editFlags.canPaste }, { label: t.selectAll, role: "selectAll" },
    );
  } else if (p.selectionText.trim()) group({ label: t.copy, role: "copy" });
  if (items.length) Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(contents) ?? undefined });
}

function guardSession() {
  const ses = session.defaultSession;
  const originOf = (url) => {
    try {
      return new URL(url).origin;
    } catch {
      return null;
    }
  };
  ses.setPermissionRequestHandler((_c, permission, done, d) => done(permissionAllowed(permission, { isMainFrame: d.isMainFrame, origin: originOf(d.requestingUrl), engineOrigin: origin })));
  ses.setPermissionCheckHandler((_c, permission, requesting, d) => permissionAllowed(permission, { isMainFrame: d.isMainFrame, origin: originOf(requesting), engineOrigin: origin }));
  const folder = process.env.MOLFAR_VERTEP_DESKTOP_DOWNLOADS;
  // without it Electron asks where to save each file
  if (folder) ses.on("will-download", (_e, item) => item.setSavePath(path.join(folder, path.basename(item.getFilename()))));
  // "Report a bug" takes a picture of this window, never of the screen
  ses.setDisplayMediaRequestHandler((req, done) => (req.frame && !req.frame.parent && originOf(req.frame.url) === origin ? done({ video: req.frame }) : done({})));
}

// the engine's own certificate for https is self-signed; nothing else is let through
app.on("certificate-error", (e, _c, url, _error, _cert, done) => {
  const own = origin && linkTarget(url, origin) === "window";
  if (own) e.preventDefault();
  done(!!own);
});

// ---------- menus ----------

function buildMenus() {
  const view = { label: "View", submenu: [{ role: "reload" }, { role: "forceReload" }, { type: "separator" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { type: "separator" }, { role: "togglefullscreen" }, { role: "toggleDevTools" }] };
  // hidden outside macOS, but its shortcuts (zoom, reload, full screen) work
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(isMac ? [{ role: "appMenu" }] : []), { role: "editMenu" }, view, ...(isMac ? [{ role: "windowMenu" }] : [])]));
  try {
    const size = isMac ? 18 : process.platform === "win32" ? 32 : 24;
    tray = new Tray(nativeImage.createFromPath(icon).resize({ width: size, height: size }));
  } catch {
    return; // a desktop without a tray
  }
  tray.setToolTip("Molfar Vertep");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.open, click: show },
    { label: t.browser, click: () => origin && void shell.openExternal(origin) },
    { type: "separator" },
    { label: t.restart, click: () => void restart() },
    { label: t.quit, click: () => app.quit() },
  ]));
  if (!isMac) tray.on("click", show);
}

// ---------- the engine ----------

const splash = (text) => win?.loadFile(path.join(__dirname, "splash.html"), { hash: encodeURIComponent(text) }).catch(() => {});

async function firstPage() {
  // before any account exists, the token opens the account form
  try {
    const res = await session.defaultSession.fetch(`${origin}/v1/auth/users`);
    if ((await res.json()).setup) return `${origin}/#setup=${engine.token}`;
  } catch { /* the page itself says what is wrong */ }
  return `${origin}/`;
}

async function startEngine() {
  origin = null;
  void splash(t.starting);
  try {
    await engine.prepare(() => void splash(t.preparing));
    origin = (await engine.start()).origin;
    if (!quitting) await win?.loadURL(await firstPage()).catch(() => {});
  } catch (e) {
    await engineStopped(e.message);
  }
}

async function engineStopped(detail) {
  if (quitting) return;
  show();
  const ask = { type: "error", message: t.stopped, detail, buttons: [t.again, t.close], defaultId: 0, cancelId: 1, noLink: true };
  const { response } = win ? await dialog.showMessageBox(win, ask) : await dialog.showMessageBox(ask);
  if (response === 0) return startEngine();
  app.quit();
}

let restarting = false;
async function restart() {
  if (restarting) return;
  restarting = true;
  show();
  await engine.stop();
  await startEngine();
  restarting = false;
}

/** The port can be changed in Settings: follow the engine to its address. */
async function follow() {
  if (!origin || quitting || restarting || !engine.child || (await health(origin))) return;
  const now = await engine.current();
  if (now && now.origin !== origin) {
    origin = now.origin;
    await win?.loadURL(`${origin}/`).catch(() => {});
  }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.on("activate", show);
  app.on("window-all-closed", () => {});
  app.on("before-quit", (e) => {
    if (quitting) return;
    quitting = true;
    if (!engine?.child) return;
    // the engine closes its files first; then this event comes again
    e.preventDefault();
    void engine.stop().finally(() => app.quit());
  });
  void app.whenReady().then(() => {
    t = strings(app.getLocale());
    fs.mkdirSync(profile, { recursive: true });
    if (!state.token) saveState({ token: crypto.randomBytes(18).toString("base64url") });
    const packed = process.env.MOLFAR_VERTEP_DESKTOP_ENGINE || (app.isPackaged ? path.join(process.resourcesPath, "engine") : null);
    const source = path.resolve(__dirname, "..");
    engine = new Engine({
      profile, packed, token: state.token,
      command: packed ? null : { file: process.platform === "win32" ? "bun.exe" : "bun", args: ["run", path.join(source, "src", "index.ts")], cwd: source },
    });
    engine.onExit = () => void engineStopped(engine.output.trim().split("\n").slice(-6).join("\n"));
    guardSession();
    createWindow();
    buildMenus();
    void startEngine();
    setInterval(() => void follow(), 3000);
  });
}
