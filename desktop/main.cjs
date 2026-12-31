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
const { app, BrowserWindow, clipboard, dialog, Menu, nativeImage, net, Notification, powerSaveBlocker, screen, session, shell, Tray } = require("electron");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { Engine, health, servedBy } = require("./engine.cjs");
const { chosenFolder, homeOf, moveStep, linkTarget, overApp, overApps, overBounds, overWish, newerVersion, permissionAllowed, strings, watchApps } = require("./lib.cjs");
const { applyRenames, clearEmpty, clearOld, hasChats, moveChats, MoveError, NOTE, undoMove } = require("./move.cjs");
const { WindowUpdate } = require("./update.cjs");
const { Watchers } = require("./watch.cjs");

const isMac = process.platform === "darwin";
app.setName("Molfar Vertep");
// Windows keeps one taskbar icon per id. A window run from source is
// electron.exe, and with the same id the installed program got its icon.
// installer.nsh gives the shortcuts the installed one.
app.setAppUserModelId(app.isPackaged ? "MolfarWav.MolfarVertep" : "MolfarWav.MolfarVertep.Source");
/** Windows: the folder chosen in the installer, for the chats and for all this
 *  program writes, so nothing of it grows on the system disk. */
const root = chosenFolder({ platform: process.platform, packaged: app.isPackaged, execPath: process.execPath }, path);
app.setPath("userData", process.env.MOLFAR_VERTEP_DESKTOP_PROFILE || (root ? path.join(root, "runtime") : path.join(app.getPath("appData"), "MolfarVertepDesktop")));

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

// ---------- an app's small view over other windows ----------

/** One at a time: a transparent window without a frame, for an app whose
 *  manifest says `overWindow`. The page asks for things in its address, see
 *  overWish. state.over: { app, name, on, corner }. */
let over = null;
let overDrag = null;
/** The apps that have such a view: the tray has a switch for each, from the
 *  start and not only after the app itself has opened it once. */
let overList = [];

const askLaunch = (from) => session.defaultSession.fetch(`${from}/v1/launch`).then((r) => r.json()).catch(() => null);

/** Someone may sign in or install an app at any time, and the page has no way
 *  to say so: asked now and then, and when the pointer comes to the tray icon. */
async function findOverApps() {
  const from = origin;
  const launch = from ? await askLaunch(from) : null;
  const found = overApps(launch);
  // no answer at all says nothing about the account, so what runs goes on
  if (launch && origin === from) await findWatchers(launch, from);
  if (quitting || origin !== from || JSON.stringify(found) === JSON.stringify(overList)) return;
  overList = found;
  buildMenus();
}

/** What an app may see of the computer, see watch.cjs; Windows only. */
const watchers = process.platform === "win32"
  ? new Watchers({ scripts: app.isPackaged ? path.join(process.resourcesPath, "watch") : path.join(__dirname, "watch"), settings: path.join(profile, "watch") })
  : null;
/** The engine's data folder, asked once for each start of it. */
let dataOf = { from: null, data: null };
let watchShown = "";

async function findWatchers(launch, from) {
  if (!watchers) return;
  const apps = watchApps(launch);
  let user = null;
  if (apps.length) {
    if (dataOf.from !== from || !dataOf.data) dataOf = { from, data: (await engine.folders())?.data ?? null };
    const name = (await session.defaultSession.fetch(`${from}/v1/me`).then((r) => r.json()).catch(() => null))?.username;
    if (!dataOf.data || typeof name !== "string") return;
    if (/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(name)) user = name;
  }
  if (quitting || restarting || origin !== from) return;
  watchers.look(user ? apps : [], user ?? "", path.join(dataOf.data ?? "", "users", user ?? ""));
  if (watchState() !== watchShown) buildMenus();
}
const watchState = () => JSON.stringify(watchers?.apps.map((a) => [a.file, a.name, watchers.state(a)]) ?? []);

function watchMenu(a) {
  const s = watchers.state(a);
  const does = (act) => () => {
    try {
      act();
    } catch { /* the menu shows what is so */ }
    buildMenus();
  };
  const lists = does(() => spawn("notepad.exe", [watchers.prepare(a)], { stdio: "ignore" }).on("error", () => {}));
  const name = a.name.replaceAll("&", "&&");
  return { label: t.watch.replace("{name}", () => name), submenu: s.broken ? [{ label: t.watchBroken, click: lists }] : [
    { label: t.watchWindows, type: "checkbox", checked: s.windows, click: does(() => watchers.toggle(a, "windows")) },
    { label: t.watchMedia, type: "checkbox", checked: s.media, click: does(() => watchers.toggle(a, "media")) },
    { type: "separator" },
    { label: t.watchPause, type: "checkbox", checked: s.paused, enabled: s.windows || s.media, click: does(() => watchers.pause(a)) },
    { label: t.watchLists, click: lists },
  ] };
}

/** Nothing of this program may write into the data while the engine stops or the chats move. */
async function stopEngine() {
  watchers?.stop();
  await engine.stop();
}

const overArea = (p) => screen.getDisplayNearestPoint({ x: Math.round(p.right - 20), y: Math.round(p.bottom - 20) }).workArea;
function overCorner() {
  if (state.over?.corner) return state.over.corner;
  const a = screen.getPrimaryDisplay().workArea;
  return { right: a.x + a.width - 16, bottom: a.y + a.height };
}
const saveOver = (change) => saveState({ over: { ...state.over, ...change } });

/** Opens it, or opens it again on another start of the engine. The engine
 *  says whether this account has such an app; signed out, nothing opens. */
async function openOver(id) {
  const from = origin;
  const url = `${from}/standalone?app=${encodeURIComponent(id)}&over=1`;
  const found = overApps(await askLaunch(from)).find((a) => a.id === id);
  if (quitting || origin !== from) return;
  if (found) saveOver({ app: id, name: found.name, on: true });
  buildMenus(); // a click on the tray's switch has already turned its mark
  if (!found) return;
  if (!over) {
    const corner = overCorner();
    const made = new BrowserWindow({
      ...overBounds(corner, [260, 90], overArea(corner)), show: false, frame: false, transparent: true, hasShadow: false, resizable: false,
      maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, icon, title: state.over.name, webPreferences: WEB,
    });
    over = made;
    made.webContents.on("did-navigate-in-page", (_e, address, isMain) => {
      const wish = isMain && overApp(address, origin) && overWish(address);
      if (wish) obeyOver(wish);
    });
    made.on("closed", () => {
      stopDrag();
      over = null;
      if (quitting) return;
      saveOver({ on: false });
      buildMenus();
    });
  }
  const now = over;
  now.setShape?.([]);
  await now.loadURL(url).catch(() => {});
  // shown without taking the keyboard from the program the person works in
  if (!now.isDestroyed()) now.showInactive();
}

function obeyOver(wish) {
  if (!over) return;
  if (wish.size) {
    const corner = overCorner();
    // the old shape would cut the new size until the page sends its own
    over.setShape?.([]);
    over.setBounds(overBounds(corner, wish.size, overArea(corner)));
  }
  if (wish.shape && process.platform !== "darwin") over.setShape(wish.shape);
  if (wish.drag === true && !overDrag) {
    const { x, y, width, height } = over.getBounds();
    const from = screen.getCursorScreenPoint();
    overDrag = setInterval(() => {
      const p = screen.getCursorScreenPoint();
      const corner = { right: x + p.x - from.x + width, bottom: y + p.y - from.y + height };
      over?.setBounds(overBounds(corner, [width, height], screen.getDisplayNearestPoint(p).workArea));
    }, 16);
  }
  if (wish.drag === false) stopDrag();
  if (wish.act === "close") over.close();
  if (wish.act === "open") {
    show();
    void win?.loadURL(`${origin}/#app=${encodeURIComponent(state.over.app)}`).catch(() => {});
  }
}

function stopDrag() {
  if (!overDrag) return;
  clearInterval(overDrag);
  overDrag = null;
  if (!over || over.isDestroyed()) return;
  const b = over.getBounds();
  saveOver({ corner: { right: b.x + b.width, bottom: b.y + b.height } });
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
    const small = overApp(url, origin);
    if (small) {
      // only the shell asks for it, and only because of a click
      if (contents === win?.webContents) void clicked(contents).then((yes) => { if (yes) void openOver(small); });
      return { action: "deny" };
    }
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

/** Whether someone has just clicked in the page. A click inside an app's frame
 *  never reaches `input-event`, but the browser counts it for the pages above
 *  that frame as well. Asked in a world of its own: no script can answer for it. */
async function clicked(contents) {
  if (Date.now() - (touched.get(contents) ?? 0) < 10_000) return true;
  return (await contents.executeJavaScriptInIsolatedWorld(990, [{ code: "navigator.userActivation.isActive" }]).catch(() => false)) === true;
}

async function openOutside(contents, url) {
  if (!(await clicked(contents))) {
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
  watchShown = watchState();
  const entries = () => [
    { label: t.restart, click: () => void restart() },
    { label: t.bring, visible: ownHome, click: () => void bringChats() },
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
  tray.on("mouse-enter", () => void findOverApps());
  if (!isMac) tray.on("click", show);
}

const trayMenu = (entries) => Menu.buildFromTemplate([
  { label: t.open, click: show },
  { label: t.browser, click: () => origin && void shell.openExternal(origin) },
  ...overList.map(({ id, name }) => {
    const on = !!over && state.over?.app === id;
    return { label: t.over.replace("{name}", () => name.replaceAll("&", "&&")), type: "checkbox", checked: on, click: () => (on ? over?.close() : void openOver(id)) };
  }),
  ...(watchers?.apps ?? []).map(watchMenu),
  { type: "separator" },
  ...entries,
]);

// ---------- the engine ----------

/** The window's own page while there is no engine to show. `more`: detail and
 *  note (lines below), part (0..1 of a bar; without it the bar only moves) and
 *  since (a time: the page counts from it, so a long wait never stands still). */
const splash = (text, more = {}) => {
  win?.setProgressBar(more.part ?? 2); // over 1: busy, without a number
  return win?.loadFile(path.join(__dirname, "splash.html"), { hash: encodeURIComponent(JSON.stringify({ text, elapsed: t.elapsed, ...more })) }).catch(() => {});
};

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
  void splash(t.starting, { since: Date.now() });
  try {
    await engine.prepare(() => void splash(t.preparing, { since: Date.now() }));
    await findChats();
    if (quitting) return;
    const arrived = readMove();
    void (arrived && !arrived.opened ? splash(t.moveOpening, { detail: t.moveOpeningMore, note: t.moveStayOn, since: Date.now() }) : splash(t.starting, { since: Date.now() }));
    origin = (await engine.start()).origin;
    buildMenus(); // the engine may have a version to go back to now
    if (!quitting) await win?.loadURL(await firstPage()).catch(() => {});
    win?.setProgressBar(-1);
    void findOverApps();
    if (state.over?.on && !quitting) void openOver(state.over.app);
    void endMove();
  } catch (e) {
    await engineStopped(e.message);
  }
}

async function engineStopped(detail) {
  if (quitting) return;
  watchers?.stop();
  show();
  win?.setProgressBar(-1);
  // chats this engine cannot open must not lock the person out
  const plan = readMove();
  const buttons = [t.again, ...(plan && !plan.opened ? [t.moveUndo] : []), t.close];
  const { response } = await tell({ type: "error", message: t.stopped, detail, buttons, defaultId: 0, cancelId: buttons.length - 1 });
  if (buttons[response] === t.close) return app.quit();
  if (buttons[response] === t.moveUndo) await undoMove(plan).then(() => writeMove(null), () => {});
  return startEngine();
}

// ---------- chats of another copy ----------

/** A copy started with Molfar-Vertep.bat, or a portable one, keeps its data in
 *  its own folder; the installed engine alone would never show it. This is the
 *  installed program's question only: a checkout is its own folder, and a
 *  folder given in the environment is somebody's decision already. */
const ownHome = (app.isPackaged || !!process.env.MOLFAR_VERTEP_DESKTOP_ENGINE) && !process.env.MOLFAR_VERTEP_HOME;
const chatsIn = (dir) => homeOf(dir, fs.existsSync, path.join, path.dirname);

/** The move that is not finished: move.cjs says what a start has to do. */
const moveFile = path.join(profile, "move.json");
function writeMove(plan) {
  if (!plan) return fs.rmSync(moveFile, { force: true });
  const fresh = `${moveFile}.new`;
  fs.writeFileSync(fresh, JSON.stringify(plan), { flush: true });
  fs.renameSync(fresh, moveFile);
}
function readMove() {
  try {
    return JSON.parse(fs.readFileSync(moveFile, "utf8"));
  } catch {
    return null;
  }
}

/** Chats that are already on this Windows computer, or null: where this
 *  program was before it was installed into another folder, the copy that
 *  Molfar-Vertep.bat remembers, and the usual folder of a download. */
function nearbyChats() {
  const local = process.platform === "win32" && process.env.LOCALAPPDATA;
  if (!local) return null;
  const remembered = (name) => {
    try {
      return fs.readFileSync(path.join(local, "Molfar Vertep", name), "utf8").trim();
    } catch {
      return "";
    }
  };
  const places = [remembered(PLACE), remembered("app-path.txt"), ...(root ? [path.join(local, "MolfarVertep"), path.join(local, "Chrysalis")] : [])];
  const own = root && path.resolve(root).toLowerCase();
  return places.filter(Boolean).map(chatsIn).find((home) => home && path.resolve(home).toLowerCase() !== own) ?? null;
}

/** Written once the chats are here: the uninstaller leaves them, and the next
 *  install may go to another folder. */
const PLACE = "desktop-path.txt";
function rememberPlace() {
  if (!root || !process.env.LOCALAPPDATA || !hasChats(root)) return;
  try {
    const dir = path.join(process.env.LOCALAPPDATA, "Molfar Vertep");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, PLACE), `${root}\r\n`);
  } catch { /* only a hint for a later install */ }
}

/** Before the engine starts: finish a move that was cut off, or once, on the
 *  first start, ask about chats that are already on this computer. */
async function findChats() {
  if (!ownHome) return;
  const cut = readMove();
  if (cut?.opened) return;
  if (cut) return applyRenames(cut.renames).catch(() => Promise.reject(new Error(t.moveCut)));
  if (state.homeAsked) return;
  const found = nearbyChats();
  const own = found && (await engine.folders());
  if (!own || hasChats(own.home)) return;
  if (!(await askMove(found, own.home, false))) return saveState({ homeAsked: true });
  await move(found, own);
}

async function askMove(from, to, had) {
  const detail = [`${t.moveFrom}\n${from}`, `${t.moveTo}\n${to}`, t.moveHow, had && t.moveAside].filter(Boolean).join("\n\n");
  return (await tell({ type: "question", message: t.move, detail, buttons: [t.moveYes, had ? t.no : t.moveNo], defaultId: 0, cancelId: 1 })).response === 0;
}

/** Moves the chats of `from` into `own`; the engine must be stopped. */
async function move(from, own) {
  const awake = powerSaveBlocker.start("prevent-app-suspension");
  let [shown, step, began] = [0, "", 0];
  try {
    const other = await engine.folders(from);
    for (const [f, home] of [[other, from], [own, own.home]]) {
      if (!f || path.resolve(f.data) !== path.resolve(home, "data")) throw new MoveError("elsewhere", { file: f?.data ?? home });
    }
    while ((await servedBy(other.data)) || (await servedBy(own.data))) {
      if ((await tell({ type: "warning", message: t.moveRuns, detail: t.moveRunsMore, buttons: [t.go, t.no], defaultId: 0, cancelId: 1 })).response !== 0) return;
    }
    const onStep = (s) => {
      const now = Date.now();
      if (s.step !== step) [shown, step, began] = [0, s.step, now];
      if (now - shown < 500) return;
      shown = now;
      void splash("", { ...moveStep(t, s, now - began), since: began });
    };
    for (;;) {
      await splash(t.movingLast, { since: Date.now() });
      try {
        await moveChats({ from, to: own.home, write: writeMove, onStep });
        break;
      } catch (e) {
        // the usual reason, and one the person can take away
        if (e.code !== "busy" || e.unfinished) throw e;
        const { response } = await tell({ type: "warning", message: t.moveFailed, detail: `${t.moveBusy}\n${e.file}\n\n${t.moveBusyMore}\n\n${t.moveSame}`, buttons: [t.retry, t.no], defaultId: 0, cancelId: 1 });
        if (response !== 0 || quitting) return;
      }
    }
    saveState({ homeAsked: true });
  } catch (e) {
    const gb = (n) => (n / 1e9).toFixed(1);
    const why = {
      space: () => t.moveSpace.replace("{need}", gb(e.need)).replace("{free}", gb(e.free)),
      changed: () => t.moveChanged, elsewhere: () => `${t.moveElsewhere}\n${e.file}`,
    }[e.code]?.() ?? e.message;
    if (e.unfinished) throw new Error(t.moveCut);
    await tell({ type: "warning", message: t.moveFailed, detail: `${why}\n\n${t.moveSame}`, buttons: [t.ok] });
  } finally {
    powerSaveBlocker.stop(awake);
  }
}

/** After the engine has opened the chats in their new place: clear the old
 *  one and say how it went. */
async function endMove() {
  rememberPlace();
  if (root) void clearEmpty(root);
  const plan = readMove();
  if (!plan || !origin) return;
  const accounts = await session.defaultSession.fetch(`${origin}/v1/auth/users`).then((r) => r.json()).catch(() => null);
  if (!accounts || accounts.setup) return; // not the chats that were moved: the old ones stay
  writeMove({ ...plan, opened: true });
  const left = await clearOld(plan, (dir) => shell.trashItem(dir)).catch(() => "changed");
  writeMove(null);
  const refused = left !== "gone" && left !== "changed";
  const bat = path.join(plan.from, "Molfar-Vertep.bat");
  const detail = [
    t.movedMore,
    left === "changed" ? `${t.movedChanged}\n${plan.from}` : refused ? `${t.movedLeft}\n${left}` : plan.fingerprint && t.movedBin,
    left !== "changed" && fs.existsSync(bat) && (fs.readFileSync(bat, "utf8").includes(NOTE) ? t.movedBat : t.movedOldBat),
    plan.had && `${t.movedAside}\n${plan.aside}`,
  ].filter(Boolean).join("\n\n");
  const { response } = await tell({ type: "info", message: t.moved, detail, buttons: refused ? [t.movedDelete, t.movedKeep] : [t.ok], defaultId: refused ? 1 : 0, cancelId: refused ? 1 : 0 });
  if (!refused || response !== 0) return;
  await fs.promises.rm(left, { recursive: true, force: true, maxRetries: 5 }).catch((e) => tell({ type: "warning", message: t.movedStays, detail: `${left}\n\n${e.message}`, buttons: [t.ok] }));
}

/** The menu's way: the person points at the other copy. */
async function bringChats() {
  if (restarting || quitting || updating || readMove()) return;
  restarting = true;
  try {
    show();
    const near = nearbyChats();
    const options = { title: t.bringPick, properties: ["openDirectory"], ...(near ? { defaultPath: near } : {}) };
    const { filePaths } = await (win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options));
    if (!filePaths[0]) return;
    const from = chatsIn(filePaths[0]);
    const own = await engine.folders();
    if (!from) return void (await tell({ type: "warning", message: t.bringNone, detail: `${filePaths[0]}\n\n${t.bringNoneMore}`, buttons: [t.ok] }));
    if (!own || fs.realpathSync(from) === fs.realpathSync(own.home)) return void (await tell({ type: "info", message: t.bringOwn, buttons: [t.ok] }));
    if (!(await askMove(from, own.home, hasChats(own.home))) || quitting) return;
    origin = null;
    await splash(t.movingLast);
    await stopEngine();
    const failed = await move(from, own).then(() => null, (e) => e);
    if (failed) await engineStopped(failed.message);
    else await startEngine();
  } finally {
    restarting = false;
  }
}

let restarting = false;
async function restart() {
  if (restarting) return;
  restarting = true;
  show();
  await stopEngine();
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
  await stopEngine();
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
  if (!updates || quitting || restarting) return; // not in the middle of a move either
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
    await stopEngine();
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
let looks = 0;
async function follow() {
  if (++looks % 10 === 0) void findOverApps();
  if (canGoBack !== (!!engine.child && engine.hasPrevious)) buildMenus();
  if (!origin || quitting || restarting || !engine.child || (await health(origin))) return;
  const now = await engine.current();
  if (now && now.origin !== origin) {
    origin = now.origin;
    await win?.loadURL(`${origin}/`).catch(() => {});
    if (over) void openOver(state.over.app);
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
    watchers?.stop();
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
      profile, packed, token: state.token, home: root,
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
