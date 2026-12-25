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
 *   MOLFAR_VERTEP_DESKTOP_RELEASES  ask this address for a newer window, and
 *                                   install it without questions (tests)
 */
"use strict";
const { app, BrowserWindow, clipboard, dialog, Menu, nativeImage, net, Notification, screen, session, shell, Tray } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { Engine, health } = require("./engine.cjs");
const { homeOf, linkTarget, newerVersion, permissionAllowed, strings } = require("./lib.cjs");
const { WindowUpdate } = require("./update.cjs");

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
  win.on("show", () => {
    if (offerWhenShown) void windowUpdate(false);
  });
}

/** A question or a message over the window, or alone when it is hidden. */
const tell = (box) => (win?.isVisible() ? dialog.showMessageBox(win, { noLink: true, ...box }) : dialog.showMessageBox({ noLink: true, ...box }));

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

/** what the menus were built with; follow() builds them again when it changes */
let canGoBack = false;

function buildMenus() {
  canGoBack = !!engine.child && engine.hasPrevious;
  const entries = () => [
    { label: t.restart, click: () => void restart() },
    { label: t.folder, visible: ownHome, click: () => void chooseFolder() },
    { label: t.check, visible: !!updates, click: () => void windowUpdate(true) },
    { label: t.back, visible: !!engine.packed, enabled: canGoBack, click: () => void goBack() },
    { label: t.quit, click: () => app.quit() },
  ];
  const view = { label: "View", submenu: [{ role: "reload" }, { role: "forceReload" }, { type: "separator" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { type: "separator" }, { role: "togglefullscreen" }, { role: "toggleDevTools" }] };
  // hidden outside macOS until Alt is pressed, but its shortcuts (zoom,
  // reload, full screen) work. The first menu is for a desktop with no tray.
  const own = { label: "Molfar Vertep", submenu: [...entries()] };
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(isMac ? [{ role: "appMenu" }] : [own]), { role: "editMenu" }, view, ...(isMac ? [{ role: "windowMenu" }] : [])]));
  if (tray) return tray.setContextMenu(trayMenu(entries()));
  try {
    const size = isMac ? 18 : process.platform === "win32" ? 32 : 24;
    tray = new Tray(nativeImage.createFromPath(icon).resize({ width: size, height: size }));
  } catch {
    return; // a desktop without a tray
  }
  tray.setToolTip("Molfar Vertep");
  tray.setContextMenu(trayMenu(entries()));
  if (!isMac) tray.on("click", show);
}

const trayMenu = (entries) => Menu.buildFromTemplate([
  { label: t.open, click: show },
  { label: t.browser, click: () => origin && void shell.openExternal(origin) },
  { type: "separator" },
  ...entries,
]);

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
    await findChats();
    if (quitting) return;
    origin = (await engine.start()).origin;
    buildMenus(); // the engine may have a version to go back to now
    if (!quitting) await win?.loadURL(await firstPage()).catch(() => {});
  } catch (e) {
    await engineStopped(e.message);
  }
}

async function engineStopped(detail) {
  if (quitting) return;
  show();
  // a folder this engine cannot open must not lock the person out
  const buttons = [t.again, ...(engine.home ? [t.folderUsual] : []), t.close];
  const { response } = await tell({ type: "error", message: t.stopped, detail, buttons, defaultId: 0, cancelId: buttons.length - 1 });
  if (buttons[response] === t.close) return app.quit();
  if (buttons[response] === t.folderUsual) useFolder(null);
  return startEngine();
}

// ---------- whose chats ----------

/** A copy started with Molfar-Vertep.bat, or a portable one, keeps its data in
 *  its own folder; the installed engine alone would never show it. This is the
 *  installed program's question only: a checkout is its own folder, and a
 *  folder given in the environment is somebody's decision already. */
const ownHome = (app.isPackaged || !!process.env.MOLFAR_VERTEP_DESKTOP_ENGINE) && !process.env.MOLFAR_VERTEP_HOME;
const chatsIn = (dir) => homeOf(dir, fs.existsSync, path.join, path.dirname);

function useFolder(home) {
  engine.home = home;
  saveState({ home: home ?? undefined, homeAsked: true });
}

/** The folder Molfar-Vertep.bat remembers, when it has an account. */
function launcherFolder() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return null;
  try {
    return chatsIn(fs.readFileSync(path.join(process.env.LOCALAPPDATA, "Molfar Vertep", "app-path.txt"), "utf8").trim());
  } catch {
    return null;
  }
}

/** Before the engine starts: the chosen folder, or once, on the first start,
 *  the question about chats that are already on this computer. */
async function findChats() {
  if (!ownHome) return;
  engine.home = state.home ?? null;
  // a missing folder is never replaced by an empty copy without a word
  while (engine.home && !chatsIn(engine.home)) {
    show();
    const { response } = await tell({ type: "warning", message: t.folderGone, detail: `${t.folderGoneMore}\n${engine.home}`, buttons: [t.again, t.folderOther, t.folderUsual, t.close], defaultId: 0, cancelId: 3 });
    if (response === 1) await pickFolder();
    else if (response === 2) useFolder(null);
    else if (response === 3) return app.quit();
  }
  if (engine.home || state.homeAsked) return;
  const found = launcherFolder();
  const own = found && (await engine.dataDir());
  if (!found || !own || fs.existsSync(path.join(own, "users.json"))) return;
  const { response } = await tell({ type: "question", message: t.found, detail: `${t.foundMore}\n${found}\n\n${t.foundWhy}`, buttons: [t.foundYes, t.foundNo], defaultId: 0, cancelId: 1 });
  useFolder(response === 0 ? found : null);
}

/** Lets the person point at a folder; true when one with an account was chosen. */
async function pickFolder() {
  const options = { title: t.folderPick, properties: ["openDirectory"], ...(launcherFolder() ? { defaultPath: launcherFolder() } : {}) };
  const { filePaths } = await (win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options));
  if (!filePaths[0]) return false;
  const home = chatsIn(filePaths[0]);
  if (home) useFolder(home);
  else await tell({ type: "warning", message: t.folderNone, detail: `${filePaths[0]}\n\n${t.folderNoneMore}`, buttons: [t.ok] });
  return !!home;
}

async function chooseFolder() {
  if (restarting || quitting) return;
  show();
  const now = engine.home ?? path.dirname((await engine.dataDir()) ?? "");
  const buttons = [t.folderOther, ...(engine.home ? [t.folderUsual] : []), t.no];
  const { response } = await tell({ type: "question", message: t.folderNow, detail: `${now}\n\n${t.folderMore}`, buttons, defaultId: buttons.length - 1, cancelId: buttons.length - 1 });
  if (buttons[response] === t.folderOther) {
    if (!(await pickFolder())) return;
  } else if (buttons[response] === t.folderUsual) useFolder(null);
  else return;
  await restart();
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

/** The engine as it was before its last update: what Molfar-Vertep.bat calls
 *  "previous" for a copy run from source. */
async function goBack() {
  if (restarting || quitting || !engine.child) return;
  show();
  const ask = { type: "question", message: t.backAsk, detail: t.backMore, buttons: [t.backYes, t.no], defaultId: 1, cancelId: 1 };
  if ((await tell(ask)).response !== 0 || restarting || quitting) return;
  restarting = true;
  origin = null;
  await splash(t.starting);
  await engine.stop();
  const failed = await engine.goBack().then(() => null, (e) => e.message);
  await startEngine();
  restarting = false;
  if (failed) await tell({ type: "error", message: t.backFailed, detail: failed, buttons: [t.ok] });
}

// ---------- a newer window ----------

/** Updates of this program; null when it runs from a checkout, where
 *  `bun run desktop` takes the Electron the checkout asks for. */
let updates = null;
let updating = false;
/** a newer window was found while this one was hidden */
let offerWhenShown = false;
const unasked = process.env.MOLFAR_VERTEP_DESKTOP_RELEASES;

/** Looks for a newer window and goes on from where it stopped last time: to
 *  the download, or to installing one that is already here. `asked` is a click
 *  in the menu; without it nothing is said unless there is something to do. */
async function windowUpdate(asked) {
  if (!updates || quitting) return;
  if (updating) {
    if (asked && updates.progress !== null) await tell({ type: "info", message: t.loading.replace("{n}", String(Math.floor(updates.progress * 100))), buttons: [t.ok] });
    return;
  }
  updating = true;
  offerWhenShown = false;
  let closing = false;
  try {
    let found;
    try {
      found = await updates.check();
    } catch (e) {
      if (asked) await tell({ type: "warning", message: t.noAnswer, detail: e.message, buttons: [t.ok] });
      return;
    }
    if (!found) {
      if (asked) await tell({ type: "info", message: t.newest, detail: `Molfar Vertep ${app.getVersion()}, Chromium ${process.versions.chrome}`, buttons: [t.ok] });
      return;
    }
    if (!asked && !unasked) {
      if (state.later?.tag === found.tag && Date.now() < state.later.until) return;
      if (!win?.isVisible()) {
        offerWhenShown = true;
        return;
      }
    }
    // "Later" is where Enter goes: a person may be typing when the question comes
    const yes = async (box) => {
      if (unasked) return true;
      if ((await tell({ type: "question", defaultId: 1, cancelId: 1, ...box })).response === 0) return true;
      saveState({ later: { tag: found.tag, until: Date.now() + 3 * 86_400_000 } });
      return false;
    };
    const byHand = !updates.kind;
    if (!(await updates.ready(found))) {
      const detail = [t.newWindowMore.replace("{mb}", String(Math.round(found.size / 1e6))), byHand && t.bySelf].filter(Boolean).join("\n\n");
      if (!(await yes({ message: t.newWindow, detail, buttons: [byHand ? t.page : t.get, t.later] }))) return;
      if (byHand) return void shell.openExternal(found.page);
      await updates.download(found, (part) => {
        win?.setProgressBar(part);
        tray?.setToolTip(t.loading.replace("{n}", String(Math.floor(part * 100))));
      });
    }
    win?.setProgressBar(-1);
    tray?.setToolTip("Molfar Vertep");
    if (!(await yes({ message: t.gotWindow, detail: [t.gotWindowMore, updates.kind === "deb" && t.password].filter(Boolean).join("\n\n"), buttons: [t.install, t.later] }))) return;
    await updates.stage(found);
    saveState({ installing: found.tag, page: found.page });
    if (quitting) return; // the person quit meanwhile; the file waits for the next start
    quitting = closing = true;
    origin = null;
    await splash(t.installing);
    await engine.stop();
    await updates.finish(found);
    // before-quit has nothing left to do
    app.exit(0);
  } catch (e) {
    if (closing) {
      // nothing replaces this program after all: go on with it
      quitting = false;
      saveState({ installing: undefined });
      void startEngine();
    }
    await notInstalled(e.message);
  } finally {
    updating = false;
    win?.setProgressBar(-1);
    tray?.setToolTip("Molfar Vertep");
  }
}

async function notInstalled(detail) {
  if (unasked) return void console.error(`update failed: ${detail}`);
  const { response } = await tell({ type: "error", message: t.notInstalled, detail, buttons: [t.page, t.ok], defaultId: 1, cancelId: 1 });
  if (response === 0) await shell.openExternal(state.page ?? "https://github.com/MolfarWav/Molfar.Vertep/releases/latest").catch(() => {});
}

function watchForUpdates() {
  const tried = state.installing;
  saveState({ installing: undefined, version: app.getVersion() });
  if (!updates) return;
  if (tried && newerVersion(tried, app.getVersion())) {
    // it did not take: say so once, and leave the next try to the person
    saveState({ later: { tag: tried, until: Date.now() + 3 * 86_400_000 } });
    void notInstalled(tried);
  } else if (tried) void updates.clear();
  setTimeout(() => void windowUpdate(false), unasked ? 0 : 20_000);
  setInterval(() => void windowUpdate(false), 12 * 3_600_000);
}

/** The port can be changed in Settings: follow the engine to its address. An
 *  engine that updated itself has a version to go back to. */
async function follow() {
  if (canGoBack !== (!!engine.child && engine.hasPrevious)) buildMenus();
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
    if (app.isPackaged) {
      updates = new WindowUpdate({
        version: app.getVersion(), shell: require("./package.json").shell, electron: process.versions.electron,
        folder: path.join(profile, "update"), fetch: (url, init) => net.fetch(url, init), releases: unasked,
      });
    }
    guardSession();
    createWindow();
    buildMenus();
    void startEngine().then(watchForUpdates);
    setInterval(() => void follow(), 3000);
  });
}
