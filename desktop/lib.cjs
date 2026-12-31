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

/** The app whose small view over other windows this address is, or null. */
function overApp(url, engineOrigin) {
  if (linkTarget(url, engineOrigin) !== "window") return null;
  const u = new URL(url);
  const id = u.searchParams.get("app") ?? "";
  return u.pathname === "/standalone" && u.searchParams.get("over") === "1" && /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : null;
}

/** The apps the tray offers to keep over other windows, from the engine's
 *  answer to /v1/launch. Signed out it is an error, and there are none. */
function overApps(launch) {
  if (!Array.isArray(launch?.apps)) return [];
  return launch.apps.filter((a) => a?.overWindow === true && typeof a.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(a.id))
    .map((a) => ({ id: a.id, name: String(a.name || a.id).slice(0, 60) }));
}

/** The apps that ask to be told what the person is doing (manifest `watcher`), from the same answer. */
function watchApps(launch) {
  if (!Array.isArray(launch?.apps)) return [];
  return launch.apps.filter((a) => a?.watcher === true && typeof a.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(a.id))
    .map((a) => ({ id: a.id, name: String(a.name || a.id).slice(0, 60) }));
}

/** What that page asks of its window, written into its own address
 *  (`#over=<json>`): the page has no bridge to this program, and an app's code
 *  is behind it. Only these fields in these ranges; anything else is null. */
function overWish(url) {
  let d;
  try {
    d = JSON.parse(decodeURIComponent(/#over=(.*)$/.exec(url)[1]));
  } catch {
    return null;
  }
  const whole = (v) => Number.isInteger(v) && v >= 0 && v <= 4000;
  const wish = {};
  if (Array.isArray(d?.size) && d.size.length === 2 && d.size.every(whole)) wish.size = d.size.map((v) => Math.max(40, v));
  if (Array.isArray(d?.shape) && d.shape.length <= 96 && d.shape.every((r) => Array.isArray(r) && r.length === 4 && r.every(whole))) {
    wish.shape = d.shape.map(([x, y, width, height]) => ({ x, y, width, height }));
  }
  if (typeof d?.drag === "boolean") wish.drag = d.drag;
  if (d?.act === "open" || d?.act === "close") wish.act = d.act;
  return Object.keys(wish).length ? wish : null;
}

/** Where the small window stands: its lower right corner stays when the size
 *  changes, and it is never larger than the screen or outside it. */
function overBounds({ right, bottom }, [w, h], area) {
  const width = Math.min(w, area.width);
  const height = Math.min(h, area.height);
  const between = (v, low, high) => Math.round(Math.min(Math.max(v, low), high));
  return { x: between(right - width, area.x, area.x + area.width - width), y: between(bottom - height, area.y, area.y + area.height - height), width, height };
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

/** The folder a person chose in the Windows installer: it holds the program in
 *  "program" (desktop/installer.nsh) and, beside it, everything else. Null for
 *  a program that was not installed that way. */
function chosenFolder({ platform, packaged, execPath }, { basename, dirname }) {
  const program = dirname(execPath);
  return platform === "win32" && packaged && basename(program).toLowerCase() === "program" ? dirname(program) : null;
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

/** The folders in the output of `molfar-vertep paths`; null when it is not one. */
function foldersOf(output, parent) {
  const [config, data] = ["config", "data"].map((name) => new RegExp(`^${name}:\\s+(.+?)\\s*$`, "m").exec(output)?.[1]);
  return config && data ? { home: parent(config), data } : null;
}

const STRINGS = {
  en: {
    open: "Open Molfar Vertep", over: "Keep {name} over other windows",
    watch: "What {name} may see", watchWindows: "Which program is open", watchMedia: "What is playing", watchPause: "Pause", watchLists: "Edit the lists…", watchBroken: "The lists cannot be read. Correct them…",
    browser: "Open in the browser", restart: "Restart", quit: "Stop and quit",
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
    bring: "Move chats here from another copy…", bringPick: "The folder of the other Molfar Vertep",
    bringNone: "There is no Molfar Vertep account in this folder", bringNoneMore: "Choose the folder with Molfar-Vertep.bat in it, or the program's folder if you unpacked it. It has a folder named “data” inside.",
    bringOwn: "These chats are already in this app",
    move: "Move your chats into this app?", moveFrom: "They are now in another copy of Molfar Vertep on this computer:", moveTo: "They go to:",
    moveHow: "Your account, chats, characters, apps, settings and keys move here. The app checks every file first and only then clears the old place. If it is on another disk, this can take several minutes, and the old copy goes to the Recycle Bin.",
    moveAside: "This app already has chats of its own. They are not mixed: they are put aside in a separate folder, and the app tells you where.",
    moveYes: "Move my chats", moveNo: "Start empty",
    locale: "en", gb: "GB", mb: "MB",
    moving: "Moving your chats: {n}%", movingLast: "Moving your chats…", moveStayOn: "Please do not turn the computer off.",
    moveCount: "Looking through your chats…", moveCheck: "Everything is copied. Checking the old place once more…",
    moveFiles: "{n} files", moveFilesOf: "{n} of {all} files", moveOf: "{n} of {all}", moveSpeed: "{n} per second", moveLeft: "about {n} min left", moveSoon: "less than a minute left", elapsed: "Time so far: {n}",
    moveOpening: "Your chats have moved. Opening them in the new place…", moveOpeningMore: "The first time takes longer: with many chats it can be a few minutes.",
    moveRuns: "Molfar Vertep is still running with these chats", moveRunsMore: "Stop it first: close its black window with text, or choose “Stop and quit” in its icon's menu. Then press “Continue”.", go: "Continue",
    moveFailed: "Your chats were not moved", moveSame: "Nothing was lost: they are where they were.",
    moveSpace: "There is not enough room on the disk of this app: {need} GB is needed, {free} GB is free.", moveChanged: "Something was still writing to them. Close the other Molfar Vertep and try again.",
    moveBusy: "Another program is holding this folder open:", moveBusyMore: "Close the other Molfar Vertep, its black window and any window that shows this folder. Then press “Try again”.", retry: "Try again", moveElsewhere: "Its settings keep the chats in another folder. Move them with “Sync devices” in the account menu:",
    moveCut: "The move stopped halfway. Close other programs and start Molfar Vertep again: it goes on from there.", moveUndo: "Put the chats back",
    moved: "Your chats are in this app now", movedMore: "Sign in with the same name and password.",
    movedBin: "The old copy is in the Recycle Bin. Once you see that everything is here, empty it to free the space.",
    movedLeft: "The Recycle Bin did not take the old copy. The app can delete it for good, everything in it is already here:",
    movedDelete: "Delete for good", movedKeep: "Keep it for now", movedStays: "The old copy was not deleted",
    movedChanged: "The old copy was left as it is: something in it changed after the move, or it could not be cleared. Look into it before you delete anything:",
    movedAside: "The chats this app had before are kept here:",
    movedBat: "Molfar-Vertep.bat opens these same chats from now on.", movedOldBat: "Start only this app from now on. Molfar-Vertep.bat shows an empty Molfar Vertep until it updates.",
    back: "Go back to the previous version…", backAsk: "Go back to the version before the last update?",
    backMore: "Molfar Vertep restarts with the version from before the last update. Your chats stay.", backYes: "Go back", backFailed: "Could not go back",
    cut: "Cut", copy: "Copy", paste: "Paste", selectAll: "Select all", copyLink: "Copy link", copyImage: "Copy image", saveImage: "Save image as…",
  },
  uk: {
    open: "Відкрити Molfar Vertep", over: "Тримати {name} поверх вікон",
    watch: "Що може бачити {name}", watchWindows: "Яка програма відкрита", watchMedia: "Що грає", watchPause: "Пауза", watchLists: "Змінити списки…", watchBroken: "Списки не читаються. Виправити…",
    browser: "Відкрити в браузері", restart: "Перезапустити", quit: "Зупинити й вийти",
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
    bring: "Перенести сюди чати з іншої копії…", bringPick: "Папка іншої копії Molfar Vertep",
    bringNone: "У цій папці немає облікового запису Molfar Vertep", bringNoneMore: "Оберіть папку, де лежить Molfar-Vertep.bat, або папку програми, якщо ви її розпаковували. Усередині є папка «data».",
    bringOwn: "Ці чати вже в цьому застосунку",
    move: "Перенести ваші чати в цей застосунок?", moveFrom: "Зараз вони в іншій копії Molfar Vertep на цьому комп’ютері:", moveTo: "Вони переїдуть сюди:",
    moveHow: "Сюди переїдуть обліковий запис, чати, персонажі, застосунки, налаштування й ключі. Програма спершу перевірить кожен файл і лише тоді звільнить старе місце. Якщо воно на іншому диску, це може тривати кілька хвилин, а стара копія піде в Кошик.",
    moveAside: "У цьому застосунку вже є свої чати. Вони не змішаються: програма відкладе їх в окрему папку й покаже, де вона.",
    moveYes: "Перенести мої чати", moveNo: "Почати з порожнього",
    locale: "uk", gb: "ГБ", mb: "МБ",
    moving: "Переношу ваші чати: {n}%", movingLast: "Переношу ваші чати…", moveStayOn: "Не вимикайте комп’ютер.",
    moveCount: "Переглядаю ваші чати…", moveCheck: "Усе скопійовано. Ще раз перевіряю старе місце…",
    moveFiles: "файлів: {n}", moveFilesOf: "файлів: {n} з {all}", moveOf: "{n} з {all}", moveSpeed: "{n} за секунду", moveLeft: "лишилося близько {n} хв", moveSoon: "лишилося менше хвилини", elapsed: "Минуло {n}",
    moveOpening: "Чати вже переїхали. Відкриваю їх на новому місці…", moveOpeningMore: "Уперше це довше: якщо чатів багато, може минути кілька хвилин.",
    moveRuns: "Molfar Vertep ще працює з цими чатами", moveRunsMore: "Спершу зупиніть його: закрийте чорне вікно з текстом або оберіть «Зупинити й вийти» в меню значка. Потім натисніть «Далі».", go: "Далі",
    moveFailed: "Чати не перенесено", moveSame: "Нічого не втрачено: вони там, де й були.",
    moveSpace: "На диску цього застосунку замало місця: треба {need} ГБ, вільно {free} ГБ.", moveChanged: "У них ще хтось писав. Закрийте іншу копію Molfar Vertep і спробуйте знову.",
    moveBusy: "Цю папку тримає відкритою інша програма:", moveBusyMore: "Закрийте іншу копію Molfar Vertep, її чорне вікно й усі вікна, де відкрито цю папку. Потім натисніть «Спробувати ще раз».", retry: "Спробувати ще раз", moveElsewhere: "За її налаштуваннями чати лежать в іншій папці. Перенесіть їх через «Синхронізувати пристрої» в меню облікового запису:",
    moveCut: "Перенесення зупинилося на півдорозі. Закрийте інші програми й запустіть Molfar Vertep знову: він продовжить із того самого місця.", moveUndo: "Повернути чати назад",
    moved: "Ваші чати тепер у цьому застосунку", movedMore: "Увійдіть із тим самим іменем і паролем.",
    movedBin: "Стара копія лежить у Кошику. Коли побачите, що все на місці, очистьте його, щоб звільнити диск.",
    movedLeft: "Кошик не прийняв стару копію. Програма може видалити її назавжди: усе з неї вже тут.",
    movedDelete: "Видалити назавжди", movedKeep: "Поки лишити", movedStays: "Стару копію не видалено",
    movedChanged: "Стару копію програма не чіпала: після перенесення в ній щось змінилося або її не вдалося прибрати. Перегляньте її, перш ніж щось видаляти:",
    movedAside: "Чати, які були в цьому застосунку раніше, лежать тут:",
    movedBat: "Molfar-Vertep.bat відтепер відкриває ці самі чати.", movedOldBat: "Відтепер запускайте лише цей застосунок. Molfar-Vertep.bat показуватиме порожній Molfar Vertep, доки не оновиться.",
    back: "Повернутися до попередньої версії…", backAsk: "Повернутися до версії перед останнім оновленням?",
    backMore: "Molfar Vertep перезапуститься з версією, яка була до останнього оновлення. Ваші чати лишаться.", backYes: "Повернутися", backFailed: "Не вдалося повернутися",
    cut: "Вирізати", copy: "Копіювати", paste: "Вставити", selectAll: "Виділити все", copyLink: "Копіювати посилання", copyImage: "Копіювати зображення", saveImage: "Зберегти зображення як…",
  },
};
/** What the window says while chats are moved (a step of move.cjs moveChats),
 *  `ms` after that step began. */
function moveStep(t, { step, part, files, allFiles, bytes, allBytes }, ms) {
  const num = (n, digits = 0) => n.toLocaleString(t.locale, { maximumFractionDigits: digits });
  const size = (n) => (n >= 1e9 ? `${num(n / 1e9, 1)} ${t.gb}` : `${num(n / 1e6, n < 1e7 ? 1 : 0)} ${t.mb}`);
  if (step === "count") return { text: t.moveCount, detail: t.moveFiles.replace("{n}", num(files)) };
  if (step === "check") return { text: t.moveCheck, detail: t.moveFilesOf.replace("{n}", num(files)).replace("{all}", num(allFiles)), note: t.moveStayOn };
  const left = (ms * (1 - part)) / part / 60_000;
  // the first seconds say nothing about the rest
  const known = ms > 5000 && part > 0.01;
  return {
    text: t.moving.replace("{n}", String(Math.floor(part * 100))), part,
    detail: [
      `${t.moveOf.replace("{n}", size(bytes)).replace("{all}", size(allBytes))} · ${t.moveFilesOf.replace("{n}", num(files)).replace("{all}", num(allFiles))}`,
      known && `${t.moveSpeed.replace("{n}", size((bytes / ms) * 1000))} · ${left < 1 ? t.moveSoon : t.moveLeft.replace("{n}", num(Math.ceil(left)))}`,
    ].filter(Boolean).join("\n"),
    note: t.moveStayOn,
  };
}

const strings = (locale) => (String(locale).toLowerCase().startsWith("uk") ? STRINGS.uk : STRINGS.en);

module.exports = { linkTarget, overApp, overApps, overWish, overBounds, watchApps, permissionAllowed, newerVersion, windowNewer, desktopAsset, chosenFolder, homeOf, engineAction, parseStatus, foldersOf, moveStep, strings, STRINGS };
