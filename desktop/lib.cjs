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

/** Does a release bring another window than the one that runs? `manifest` is
 *  desktop/package.json at the release's tag. Electron counts by itself, so a
 *  security update of Chromium cannot be forgotten; `shell` is raised by hand
 *  when this folder's own code changes. */
function windowNewer(manifest, { shell, electron }) {
  return newerVersion(manifest?.shell, shell) || newerVersion(manifest?.devDependencies?.electron, electron);
}

/** This computer's installer among a release's files, by its exact name
 *  (artifactName in electron-builder.yml). One without a checksum, or kept
 *  anywhere but at the release, is not taken. */
function desktopAsset(assets, { version, platform, arch, deb, downloads }) {
  const end = {
    win32: { x64: "win-x64.exe" },
    darwin: { arm64: "mac-arm64.dmg", x64: "mac-x64.dmg" },
    linux: deb ? { arm64: "linux-arm64.deb", x64: "linux-amd64.deb" } : { arm64: "linux-arm64.AppImage", x64: "linux-x86_64.AppImage" },
  }[platform]?.[arch];
  if (!end || !Array.isArray(assets)) return null;
  const name = `Molfar-Vertep-Desktop-${version}-${end}`;
  const a = assets.find((x) => x?.name === name && x.state === "uploaded");
  const sha256 = /^sha256:([0-9a-f]{64})$/i.exec(a?.digest ?? "")?.[1]?.toLowerCase();
  if (!sha256 || typeof a.browser_download_url !== "string" || !a.browser_download_url.startsWith(downloads)) return null;
  if (!Number.isSafeInteger(a.size) || a.size <= 0 || a.size > 1024 ** 3) return null;
  return { name, url: a.browser_download_url, size: a.size, sha256 };
}

/** The folder that keeps settings and data, from a folder a person points at:
 *  itself, or the one above when they opened its "data". `exists` tells
 *  whether a path is there; null when no account was ever made in it. */
function homeOf(dir, exists, join, parent) {
  for (const home of [dir, parent(dir)]) if (exists(join(home, "data", "users.json"))) return home;
  return null;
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
    check: "Check for a newer window…", later: "Later", ok: "OK", page: "Open the download page",
    newWindow: "A newer window for Molfar Vertep is out",
    newWindowMore: "The window has its own browser inside, and a newer one is safer. The download is {mb} MB and does not disturb you. Your chats and settings stay as they are.",
    get: "Download", bySelf: "This copy cannot replace itself: download the new one and install it over this one.",
    gotWindow: "The newer window is ready to install",
    gotWindowMore: "Molfar Vertep closes, installs it and opens again in about a minute. A reply that is being written now will stop.",
    password: "Your system will ask for your password.", install: "Install now",
    loading: "Downloading the newer window: {n}%", installing: "Installing the newer window…",
    newest: "You have the newest window", noAnswer: "Could not look for a newer window", notInstalled: "The newer window was not installed",
    folder: "Folder with my chats…", folderNow: "Your chats and settings are in this folder:",
    folderMore: "You can open the chats of another copy of Molfar Vertep on this computer. Nothing is copied or deleted: this app then works with that folder.",
    folderOther: "Choose another folder…", folderUsual: "Use the usual folder", folderPick: "The folder of the other Molfar Vertep",
    folderNone: "There is no Molfar Vertep account in this folder", folderNoneMore: "Choose the folder with Molfar-Vertep.bat in it, or the program's folder if you unpacked it. It has a folder named “data” inside.",
    folderGone: "The folder with your chats is not there", folderGoneMore: "It may be on a drive that is not connected, or it was moved:",
    found: "Open the chats you already have?", foundMore: "There is a Molfar Vertep with your account on this computer, started with Molfar-Vertep.bat:",
    foundWhy: "This app can work with the same folder: the same account, chats and settings. Nothing is copied. Start it one way at a time.",
    foundYes: "Open my chats", foundNo: "Start empty",
    back: "Go back to the previous version…", backAsk: "Go back to the version before the last update?",
    backMore: "Molfar Vertep restarts with the version from before the last update. Your chats stay.", backYes: "Go back", backFailed: "Could not go back",
    cut: "Cut", copy: "Copy", paste: "Paste", selectAll: "Select all", copyLink: "Copy link", copyImage: "Copy image", saveImage: "Save image as…",
  },
  uk: {
    open: "Відкрити Molfar Vertep", browser: "Відкрити в браузері", restart: "Перезапустити", quit: "Зупинити й вийти",
    starting: "Запускаю Molfar Vertep…", preparing: "Готую Molfar Vertep. Так довго лише перший раз…",
    trayTitle: "Molfar Vertep працює далі", trayBody: "Він у треї. Щоб зупинити, відкрийте меню його значка.",
    stopped: "Molfar Vertep зупинився", again: "Запустити знову", close: "Вийти",
    openLink: "Відкрити цю адресу в браузері?", yes: "Відкрити", no: "Скасувати",
    check: "Перевірити, чи є новіше вікно…", later: "Пізніше", ok: "Гаразд", page: "Відкрити сторінку завантаження",
    newWindow: "Є новіше вікно для Molfar Vertep",
    newWindowMore: "Усередині вікна працює власний браузер, і новіший безпечніший. Завантаження займе {mb} МБ і не заважатиме. Ваші чати й налаштування лишаться як є.",
    get: "Завантажити", bySelf: "Ця копія не може замінити себе сама: завантажте нову й установіть поверх цієї.",
    gotWindow: "Новіше вікно готове до встановлення",
    gotWindowMore: "Molfar Vertep закриється, встановить його й відкриється знову приблизно за хвилину. Відповідь, яка зараз пишеться, зупиниться.",
    password: "Система попросить ваш пароль.", install: "Встановити зараз",
    loading: "Завантажую новіше вікно: {n}%", installing: "Встановлюю новіше вікно…",
    newest: "У вас найновіше вікно", noAnswer: "Не вдалося перевірити, чи є новіше вікно", notInstalled: "Новіше вікно не встановилося",
    folder: "Папка з моїми чатами…", folderNow: "Ваші чати й налаштування лежать у цій папці:",
    folderMore: "Можна відкрити чати іншої копії Molfar Vertep на цьому комп’ютері. Нічого не копіюється й не видаляється: застосунок просто працюватиме з тією папкою.",
    folderOther: "Обрати іншу папку…", folderUsual: "Повернути звичайну папку", folderPick: "Папка іншої копії Molfar Vertep",
    folderNone: "У цій папці немає облікового запису Molfar Vertep", folderNoneMore: "Оберіть папку, де лежить Molfar-Vertep.bat, або папку програми, якщо ви її розпаковували. Усередині є папка «data».",
    folderGone: "Папки з вашими чатами немає на місці", folderGoneMore: "Можливо, вона на диску, який зараз не під’єднано, або її перенесли:",
    found: "Відкрити чати, які у вас уже є?", foundMore: "На цьому комп’ютері є Molfar Vertep з вашим обліковим записом, який запускає Molfar-Vertep.bat:",
    foundWhy: "Застосунок може працювати з тією самою папкою: той самий обліковий запис, чати й налаштування. Нічого не копіюється. Запускайте щось одне.",
    foundYes: "Відкрити мої чати", foundNo: "Почати з порожнього",
    back: "Повернутися до попередньої версії…", backAsk: "Повернутися до версії перед останнім оновленням?",
    backMore: "Molfar Vertep перезапуститься з версією, яка була до останнього оновлення. Ваші чати лишаться.", backYes: "Повернутися", backFailed: "Не вдалося повернутися",
    cut: "Вирізати", copy: "Копіювати", paste: "Вставити", selectAll: "Виділити все", copyLink: "Копіювати посилання", copyImage: "Копіювати зображення", saveImage: "Зберегти зображення як…",
  },
};
const strings = (locale) => (String(locale).toLowerCase().startsWith("uk") ? STRINGS.uk : STRINGS.en);

module.exports = { linkTarget, permissionAllowed, newerVersion, windowNewer, desktopAsset, homeOf, engineAction, parseStatus, dataDirOf, strings, STRINGS };
