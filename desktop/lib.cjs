/**
 * The decisions of the desktop shell that need no Electron, so
 * test/desktop.test.ts can check them.
 */
"use strict";

/** Where a link the page opens goes: "window" (the engine's own pages),
 *  "browser" (the web, mail) or "deny". */
function linkTarget(url, engineOrigin) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return "deny";
  }
  if (engineOrigin && u.origin === engineOrigin) return "window";
  return ["http:", "https:", "mailto:"].includes(u.protocol) ? "browser" : "deny";
}

/** What the engine's own page may use. Electron grants every request unless
 *  told otherwise, and a browser would have asked the user. */
const SHELL_PERMISSIONS = new Set(["notifications", "clipboard-read", "clipboard-sanitized-write", "fullscreen", "display-capture", "persistent-storage"]);
/** What an app's frame may use: code from the Store or written by a model. */
const FRAME_PERMISSIONS = new Set(["clipboard-sanitized-write", "fullscreen"]);

function permissionAllowed(permission, { isMainFrame, origin, engineOrigin }) {
  if (isMainFrame) return !!engineOrigin && origin === engineOrigin && SHELL_PERMISSIONS.has(permission);
  return FRAME_PERMISSIONS.has(permission);
}

const numbers = (v) => (/^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v).trim()) ?? [0, 0, 0, 0]).slice(1, 4).map(Number);

/** a > b, by the three numbers of the version. */
function newerVersion(a, b) {
  const [x, y] = [numbers(a), numbers(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/**
 * What to do with the engine copy in the user's folder. It updates itself
 * there, so a newer copy is never replaced by the older one this program
 * was packed with.
 *   packed     version packed with this program
 *   lastPacked the packed version seen at the last start, null at the first
 *   installed  version of the copy in the user's folder, null when missing
 */
function engineAction({ packed, lastPacked, installed }) {
  if (!installed) return "copy";
  if (packed === lastPacked) return "keep";
  return newerVersion(packed, installed) ? "copy" : "keep";
}

/** The status file the engine writes (src/lock.ts writeLock): its address and
 *  the id /v1/health repeats. Null when it is not one. */
function parseStatus(text) {
  try {
    const s = JSON.parse(text);
    const u = new URL(s.url);
    if (!["http:", "https:"].includes(u.protocol) || typeof s.instance !== "string") return null;
    return { origin: u.origin, instance: s.instance, pid: s.pid };
  } catch {
    return null;
  }
}

/** The data folder from the output of `molfar-vertep paths`. */
function dataDirOf(output) {
  return /^data:\s+(.+?)\s*$/m.exec(output)?.[1] ?? null;
}

const STRINGS = {
  en: {
    open: "Open Molfar Vertep", browser: "Open in the browser", restart: "Restart", quit: "Stop and quit",
    starting: "Starting Molfar Vertep…", preparing: "Preparing Molfar Vertep. Only the first start takes this long…",
    trayTitle: "Molfar Vertep keeps running", trayBody: "It is in the tray. To stop it, open the tray icon's menu.",
    stopped: "Molfar Vertep stopped", again: "Start again", close: "Quit",
    openLink: "Open this address in your browser?", yes: "Open", no: "Cancel",
    cut: "Cut", copy: "Copy", paste: "Paste", selectAll: "Select all", copyLink: "Copy link", copyImage: "Copy image", saveImage: "Save image as…",
  },
  uk: {
    open: "Відкрити Molfar Vertep", browser: "Відкрити в браузері", restart: "Перезапустити", quit: "Зупинити й вийти",
    starting: "Запускаю Molfar Vertep…", preparing: "Готую Molfar Vertep. Так довго лише перший раз…",
    trayTitle: "Molfar Vertep працює далі", trayBody: "Він у треї. Щоб зупинити, відкрийте меню його значка.",
    stopped: "Molfar Vertep зупинився", again: "Запустити знову", close: "Вийти",
    openLink: "Відкрити цю адресу в браузері?", yes: "Відкрити", no: "Скасувати",
    cut: "Вирізати", copy: "Копіювати", paste: "Вставити", selectAll: "Виділити все", copyLink: "Копіювати посилання", copyImage: "Копіювати зображення", saveImage: "Зберегти зображення як…",
  },
};
const strings = (locale) => (String(locale).toLowerCase().startsWith("uk") ? STRINGS.uk : STRINGS.en);

module.exports = { linkTarget, permissionAllowed, newerVersion, engineAction, parseStatus, dataDirOf, strings, STRINGS };
