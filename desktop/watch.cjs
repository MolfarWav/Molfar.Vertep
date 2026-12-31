/**
 * The watcher: which program is in front and what is playing, for an app whose
 * manifest says `"watcher": true` (Windows only). watch/watch.ps1 looks and
 * leaves what it sees in the app's own data folder; this file starts it with
 * the program and ends it with the program.
 *
 * The script is this program's own and is never taken from an app's folder:
 * code from the Store must not start programs. What the script may see is kept
 * in this program's folder for the same reason: an app writes its own data and
 * could switch itself on. Nothing runs until the person switches a source on
 * in the tray menu.
 */
"use strict";
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const SOURCES = ["windows", "media"];
const QUICK_MS = 60_000; // one that ends sooner than this did not work
const TRIES = 3;

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
/** Whole or not at all: the script may be reading. */
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.new`, JSON.stringify(value, null, 2));
  fs.renameSync(`${file}.new`, file);
}

class Watchers {
  /**
   * scripts   the folder with watch.ps1 and its rules, outside the asar
   * settings  this program's folder for what each app may be told
   * start     how a script is run (tests)
   */
  constructor({ scripts, settings, start = startScript }) {
    Object.assign(this, { scripts, settings, start });
    /** @type {{ id: string, name: string, data: string, file: string }[]} */
    this.apps = [];
    this.running = new Map();
    this.failed = new Map();
  }

  /** The apps of the account that is signed in now. `apps` from watchApps in lib.cjs, `root` is the account's folder. */
  look(apps, user, root) {
    this.apps = apps.map(({ id, name }) => ({ id, name, data: path.join(root, "apps", id, "data"), file: path.join(this.settings, user, `${id}.json`) }));
    this.sync();
  }

  /** What the tray shows for an app. A file that cannot be read watches nothing. */
  state(app) {
    let set = {};
    let broken = false;
    try {
      set = readJson(app.file) ?? {};
    } catch (e) {
      broken = e.code !== "ENOENT";
    }
    let paused = false;
    try {
      paused = readJson(this.control(app)).paused === true;
    } catch { /* never paused */ }
    return { broken, paused, windows: set.windows === true, media: set.media === true };
  }

  /** The app has a pause button too, so this one is shared with it. */
  control(app) {
    return path.join(app.data, ".cache", "watch-control.json");
  }

  /** The person's click in the tray menu: the only way a source is switched on. */
  toggle(app, source) {
    if (!SOURCES.includes(source)) return;
    this.prepare(app);
    const set = readJson(app.file);
    writeJson(app.file, { ...set, [source]: set[source] !== true });
    this.failed.delete(app.file);
    this.sync();
  }

  pause(app) {
    let clear = 0;
    try {
      clear = Number(readJson(this.control(app)).clear) || 0;
    } catch { /* the first time */ }
    writeJson(this.control(app), { paused: !this.state(app).paused, clear });
  }

  /** The file with the switches and lists, made with everything switched off. */
  prepare(app) {
    if (!fs.existsSync(app.file)) writeJson(app.file, { windows: false, media: false, ...readJson(path.join(this.scripts, "rules.json")).defaults });
    return app.file;
  }

  /** Runs what should run and ends the rest. Called again now and then, so a script that ended comes back. */
  sync() {
    const wanted = new Map(this.apps.filter((a) => {
      const s = this.state(a);
      return (s.windows || s.media) && (this.failed.get(a.file) ?? 0) < TRIES;
    }).map((a) => [a.file, a]));
    for (const [file, r] of this.running) {
      if (wanted.get(file)?.data !== r.data) this.end(file);
    }
    for (const [file, app] of wanted) {
      if (this.running.has(file)) continue;
      const child = this.start(path.join(this.scripts, "watch.ps1"), { data: app.data, settings: file, cwd: this.settings });
      const began = Date.now();
      this.running.set(file, { child, data: app.data });
      let over = false;
      const gone = () => {
        if (over) return;
        over = true;
        if (this.running.get(file)?.child !== child) return; // ended from here
        this.running.delete(file);
        if (Date.now() - began < QUICK_MS) this.failed.set(file, (this.failed.get(file) ?? 0) + 1);
        else this.failed.delete(file);
      };
      child.on("error", gone);
      child.on("exit", gone);
    }
  }

  end(file) {
    const r = this.running.get(file);
    this.running.delete(file);
    r?.child.kill();
    // killed, it cannot say so itself, and the app would believe the last words for minutes
    try {
      const out = path.join(r.data, ".cache", "watch.json");
      writeJson(out, { ...readJson(out), state: "off", now: null, sound: null, at: Date.now() });
    } catch { /* it had written nothing */ }
  }

  /** Before the engine stops: the chats may be about to move, and nothing may write there meanwhile. */
  stop() {
    this.apps = [];
    for (const file of [...this.running.keys()]) this.end(file);
  }
}

/** Windows' own PowerShell by its full path; -Owner: the script ends by itself when this program is gone without a word. */
function startScript(script, { data, settings, cwd }) {
  const shell = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  return spawn(shell, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script, "-Data", data, "-Settings", settings, "-Owner", String(process.pid)], { cwd, stdio: "ignore", windowsHide: true });
}

module.exports = { Watchers };
