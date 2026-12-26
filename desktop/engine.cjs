/**
 * The engine under the desktop shell: puts its files where it can update
 * itself, starts it without a console, finds its address and stops it.
 *
 * The packed copy inside the program stays untouched: an AppImage is
 * read-only and a signed Mac app must not change. The engine runs from
 * <profile>/engine and its own update (src/self-update.ts) works there as in
 * any download. After an update the process started here stays as the parent
 * of the new version, so this file sees one process either way.
 *
 * Settings and data are the engine's usual ones, shared with a download; on
 * Windows they are in the folder chosen in the installer.
 */
"use strict";
const { spawn, execFile } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");
const { promisify } = require("node:util");
const { engineAction, foldersOf, parseStatus } = require("./lib.cjs");

const run = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (file) => {
  try {
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    return null;
  }
};

/** /v1/health of an address, or null. A self-signed certificate is normal. */
function health(origin) {
  return new Promise((resolve) => {
    const get = origin.startsWith("https:") ? https.get : http.get;
    const req = get(`${origin}/v1/health`, { rejectUnauthorized: false, timeout: 2000 }, (res) => {
      let body = "";
      res.on("data", (d) => (body += d));
      res.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(null);
        }
      });
    });
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(null));
  });
}

/** The engine a status or lock file names, when it really answers. */
async function engineAt(file) {
  const s = parseStatus(read(file) ?? "");
  return s && (await health(s.origin))?.instance === s.instance ? s : null;
}

/** The engine that works with this data folder right now, or null. */
const servedBy = (data) => engineAt(path.join(data, "engine.lock"));

class Engine {
  /**
   * profile   the shell's own folder
   * packed    folder of the packed engine, or null
   * command   { file, args, cwd } to run instead (a source checkout)
   * token     first-run token; opens the account form without a typed code
   * home      folder for settings and data; null for the engine's usual one
   */
  constructor({ profile, packed, command, token, home = null }) {
    Object.assign(this, { profile, packed, command, token, home });
    this.statusFile = path.join(profile, "engine-status.json");
    this.child = null;
    this.output = "";
    this.stopping = false;
    /** called when the engine ends without being asked to */
    this.onExit = () => {};
  }

  get exeName() {
    return process.platform === "win32" ? "molfar-vertep.exe" : "molfar-vertep";
  }

  env() {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    return {
      ...(this.home ? { MOLFAR_VERTEP_HOME: this.home } : {}),
      ...env,
      MOLFAR_VERTEP_OPEN_BROWSER: "false",
      MOLFAR_VERTEP_EXIT_ON_STDIN_CLOSE: "1",
      MOLFAR_VERTEP_SETUP_TOKEN: this.token,
      MOLFAR_VERTEP_STATUS_FILE: this.statusFile,
    };
  }

  /** Copy the packed engine into the profile when it is missing or older. */
  async prepare(onCopy) {
    if (this.command) return;
    const dir = path.join(this.profile, "engine");
    const exe = path.join(dir, this.exeName);
    this.command = { file: exe, args: [], cwd: dir };
    const seen = path.join(this.profile, "packed-version");
    const packed = read(path.join(this.packed, "version"));
    const lastPacked = read(seen);
    let installed = null;
    if (fs.existsSync(exe)) installed = packed === lastPacked ? lastPacked : await this.versionOf(exe);
    if (engineAction({ packed, lastPacked, installed }) === "copy") {
      onCopy();
      const fresh = `${dir}.new`;
      const old = `${dir}.old`;
      await fs.promises.rm(fresh, { recursive: true, force: true });
      await fs.promises.cp(this.packed, fresh, { recursive: true });
      if (process.platform === "darwin") await this.signForThisMac(fresh);
      await fs.promises.rm(old, { recursive: true, force: true });
      if (fs.existsSync(dir)) await fs.promises.rename(dir, old);
      await fs.promises.rename(fresh, dir);
      // the engine's own names for the version before (src/self-update.ts), so
      // going back works after an installer too
      for (const name of installed ? [this.exeName, "resources"] : []) {
        await fs.promises.rename(path.join(old, name), path.join(dir, `${name}.old`)).catch(() => {});
      }
      await fs.promises.rm(old, { recursive: true, force: true }).catch(() => {});
    }
    fs.writeFileSync(seen, `${packed}\n`);
  }

  /** Is the version before the last update still here? */
  get hasPrevious() {
    return !!this.packed && [this.exeName, "resources"].every((name) => fs.existsSync(path.join(this.profile, "engine", `${name}.old`)));
  }

  /** The engine's own way back; it must be stopped. */
  async goBack() {
    const { file, cwd } = this.command;
    const child = run(file, ["rollback"], { cwd, env: this.env(), windowsHide: true, timeout: 120_000 });
    child.child.stdin.end();
    await child.catch((e) => {
      throw new Error((e.stderr || e.stdout || e.message).trim());
    });
  }

  async versionOf(exe) {
    try {
      return /\d+\.\d+\.\d+\S*/.exec((await run(exe, ["--version"], { windowsHide: true, timeout: 20_000 })).stdout)?.[0] ?? null;
    } catch {
      return null;
    }
  }

  /** The same two steps as start.command in the Mac download. */
  async signForThisMac(dir) {
    const exe = path.join(dir, this.exeName);
    await run("xattr", ["-dr", "com.apple.quarantine", dir]).catch(() => {});
    const signed = await run("codesign", ["--verify", "--quiet", exe]).then(() => true, () => false);
    if (signed) return;
    await run("codesign", ["--remove-signature", exe]).catch(() => {});
    await run("codesign", ["--force", "--sign", "-", exe]);
  }

  /** Start the engine and wait for its address. An engine that already
   *  serves this data folder is used as it is and left running at quit. */
  async start() {
    this.stopping = false;
    this.output = "";
    fs.rmSync(this.statusFile, { force: true });
    const { file, args, cwd } = this.command;
    const child = spawn(file, args, { cwd, env: this.env(), stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.child = child;
    let ended = false;
    let up = false;
    const collect = (d) => (this.output = (this.output + d).slice(-4000));
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.stdin.on("error", () => {});
    const end = () => {
      if (ended) return;
      ended = true;
      if (this.child === child) this.child = null;
      if (up && !this.stopping) this.onExit();
    };
    child.on("error", (e) => {
      collect(e.message);
      end();
    });
    child.on("exit", end);
    // the first start of a large data folder goes through it first: a minute
    // for 3 GB on a hard disk. Ending the engine in the middle of it helps
    // nobody, and one that fails ends by itself
    for (const until = Date.now() + 900_000; Date.now() < until; await sleep(100)) {
      const s = await engineAt(this.statusFile);
      if (s) {
        up = true;
        return s;
      }
      if (ended) break;
    }
    if (ended) {
      const other = await this.alreadyRunning();
      if (other) return other;
    } else {
      await this.stop();
    }
    throw new Error(this.output.trim().split("\n").slice(-6).join("\n") || "the engine did not start");
  }

  /** The folder with the settings and the one with the data, as the engine
   *  itself names them; its own, or those of the copy in `home`. */
  async folders(home) {
    try {
      const { file, args, cwd } = this.command;
      const env = { ...this.env(), ...(home ? { MOLFAR_VERTEP_HOME: home } : {}) };
      return foldersOf((await run(file, [...args, "paths"], { cwd, env, windowsHide: true, timeout: 20_000 })).stdout, path.dirname);
    } catch {
      return null;
    }
  }

  async alreadyRunning() {
    const own = await this.folders();
    return own ? servedBy(own.data) : null;
  }

  /** Where the engine is now: another address after a port change, another
   *  instance after an update. */
  current() {
    return engineAt(this.statusFile);
  }

  /** Closing its input asks the engine to shut down cleanly; one that does
   *  not is ended with its children. */
  async stop() {
    this.stopping = true;
    const child = this.child;
    if (!child) return;
    const gone = new Promise((r) => child.once("exit", () => r(true)));
    child.stdin.end();
    if (await Promise.race([gone, sleep(6000)])) return;
    if (process.platform === "win32") await run("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true }).catch(() => {});
    else child.kill("SIGTERM");
    await Promise.race([gone, sleep(3000)]);
  }
}

module.exports = { Engine, health, servedBy };
