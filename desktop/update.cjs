/**
 * Updates of this program itself: the window and the Chromium inside it. The
 * engine updates itself (src/self-update.ts) and does not need this.
 *
 * A release is offered only when its window differs from this one (`shell` or
 * Electron in desktop/package.json at the release's tag), so an engine release
 * does not ask for 200 MB. The installer is the one a person would download,
 * checked against the size and SHA-256 GitHub publishes for it.
 *
 * stage() does everything that can fail while the program still runs;
 * finish() starts what has to happen after it has quit.
 */
"use strict";
const { execFile, spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { promisify } = require("node:util");
const { desktopAsset, newerVersion, windowNewer } = require("./lib.cjs");

const run = promisify(execFile);
const REPO = "MolfarWav/Molfar.Vertep";

/** How this copy was installed, which decides how it is replaced; null when
 *  it cannot replace itself (a bare folder, a Mac app run from its disk image). */
function installKind({ platform = process.platform, execPath = process.execPath, appImage = process.env.APPIMAGE } = {}) {
  const writable = (file) => {
    try {
      fs.accessSync(file, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  };
  if (platform === "win32") return fs.existsSync(path.join(path.dirname(execPath), "Uninstall Molfar Vertep.exe")) ? "nsis" : null;
  if (platform === "darwin") {
    const bundle = path.resolve(execPath, "..", "..", "..");
    if (!bundle.endsWith(".app") || /^\/Volumes\/|\/AppTranslocation\//.test(bundle)) return null;
    return writable(path.dirname(bundle)) && writable(bundle) ? "app" : null;
  }
  if (appImage) return writable(path.dirname(appImage)) && writable(appImage) ? "appimage" : null;
  return execPath.startsWith("/opt/") ? "deb" : null;
}

class WindowUpdate {
  /**
   * version, shell, electron   what runs now
   * folder                     where the download waits
   * fetch                      Electron's net.fetch, which knows the system's proxy
   * releases                   another address to ask instead of GitHub (tests)
   */
  constructor({ version, shell, electron, folder, fetch, releases, kind = installKind() }) {
    Object.assign(this, { version, shell, electron, folder, fetch, kind });
    this.latest = releases ? `${releases}/latest` : `https://api.github.com/repos/${REPO}/releases/latest`;
    this.manifest = (tag) => (releases ? `${releases}/package.json` : `https://raw.githubusercontent.com/${REPO}/${tag}/desktop/package.json`);
    this.downloads = releases ? `${releases}/` : `https://github.com/${REPO}/releases/download/`;
    /** 0 to 1 while a download runs, else null */
    this.progress = null;
    this.clearing = Promise.resolve();
  }

  async json(url) {
    const res = await this.fetch(url, { headers: { accept: "application/json", "user-agent": `MolfarVertepDesktop/${this.version}` }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return res.json();
  }

  /** The release with a newer window, or null. Throws when nobody answers. */
  async check() {
    const release = await this.json(this.latest);
    const tag = release?.tag_name;
    if (typeof tag !== "string" || !/^v\d+\.\d+\.\d+$/.test(tag) || !newerVersion(tag, this.version)) return null;
    if (!windowNewer(await this.json(this.manifest(tag)), this)) return null;
    const asset = desktopAsset(release.assets, { version: tag.slice(1), platform: process.platform, arch: process.arch, deb: this.kind === "deb", downloads: this.downloads });
    // the installers join a release some minutes after it is out
    return asset ? { tag, page: `https://github.com/${REPO}/releases/tag/${tag}`, ...asset } : null;
  }

  file(update) {
    return path.join(this.folder, update.name);
  }

  /** Is the whole, right file already here? */
  async ready(update) {
    try {
      if ((await fs.promises.stat(this.file(update))).size !== update.size) return false;
      const hash = crypto.createHash("sha256");
      for await (const part of fs.createReadStream(this.file(update))) hash.update(part);
      return hash.digest("hex") === update.sha256;
    } catch {
      return false;
    }
  }

  async download(update, onProgress = () => {}) {
    this.progress = 0;
    const part = `${this.file(update)}.part`;
    try {
      await this.clear();
      fs.mkdirSync(this.folder, { recursive: true });
      const stop = new AbortController();
      // a slow line may take an hour; a silent one is given up after a minute
      let quiet = setTimeout(() => stop.abort(), 60_000);
      const out = await fs.promises.open(part, "w");
      const hash = crypto.createHash("sha256");
      let size = 0;
      try {
        const res = await this.fetch(update.url, { signal: stop.signal });
        if (!res.ok || !res.body) throw new Error(`the download answered ${res.status}`);
        for (const reader = res.body.getReader(); ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          clearTimeout(quiet);
          quiet = setTimeout(() => stop.abort(), 60_000);
          size += value.length;
          if (size > update.size) throw new Error("the download is larger than the release says");
          hash.update(value);
          await out.write(value);
          this.progress = size / update.size;
          onProgress(this.progress);
        }
      } finally {
        clearTimeout(quiet);
        await out.close();
      }
      if (size !== update.size || hash.digest("hex") !== update.sha256) throw new Error("the download does not match the release's checksum");
      fs.renameSync(part, this.file(update));
    } catch (e) {
      fs.rmSync(part, { force: true });
      throw e;
    } finally {
      this.progress = null;
    }
  }

  /** Nothing is kept: a finished update needs no installer any more. On
   *  Windows the installer that opened this window is still ending, and its
   *  file cannot be deleted for some seconds. One at a time, never throws. */
  clear() {
    this.clearing = this.clearing.then(() => fs.promises.rm(this.folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }).catch(() => {}));
    return this.clearing;
  }

  async stage(update) {
    if (!(await this.ready(update))) throw new Error("the download is gone or damaged");
    const file = this.file(update);
    if (this.kind === "app") {
      const bundle = path.resolve(process.execPath, "..", "..", "..");
      const fresh = path.join(path.dirname(bundle), ".Molfar Vertep.new.app");
      const mount = path.join(this.folder, "image");
      await fs.promises.rm(fresh, { recursive: true, force: true });
      fs.mkdirSync(mount, { recursive: true });
      await run("hdiutil", ["attach", "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mount, file]);
      try {
        await run("ditto", [path.join(mount, path.basename(bundle)), fresh]);
      } finally {
        await run("hdiutil", ["detach", "-force", mount]).catch(() => {});
      }
      await run("codesign", ["--verify", "--deep", "--strict", fresh]);
      this.staged = { bundle, fresh };
    } else if (this.kind === "appimage") {
      const target = process.env.APPIMAGE;
      const fresh = `${target}.new`;
      await fs.promises.copyFile(file, fresh);
      fs.chmodSync(fresh, 0o755);
      this.staged = { target, fresh };
    } else if (this.kind === "deb") {
      // the system asks for the password; it is the only step that changes anything
      const install = fs.existsSync("/usr/bin/apt-get") ? ["/usr/bin/apt-get", "install", "-y", file] : ["/usr/bin/dpkg", "-i", file];
      await run("pkexec", install, { env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" }, maxBuffer: 16 * 1024 * 1024 });
    }
  }

  /** Call when the engine has stopped, right before this program ends. Throws
   *  when the next step could not even be started. */
  async finish(update) {
    const later = (file, args) => new Promise((resolve, reject) => {
      const child = spawn(file, args, { detached: true, stdio: "ignore", cwd: path.dirname(this.folder), env: cleanEnv() });
      child.once("error", reject);
      child.once("spawn", () => resolve(child.unref()));
    });
    if (this.kind === "nsis") return later(this.file(update), ["--updated", "/S", "--force-run"]);
    const wait = 'while kill -0 "$1" 2>/dev/null; do sleep 0.2; done\n';
    if (this.kind === "app") {
      const { bundle, fresh } = this.staged;
      // whichever one is in place afterwards is opened
      const swap = 'rm -rf "$3.old"; mv "$2" "$3.old" && { mv "$3" "$2" || mv "$3.old" "$2"; }; rm -rf "$3.old" "$3"; app="$2"; shift 3; open "$app" "$@"';
      const env = Object.entries(process.env).filter(([k]) => k.startsWith("MOLFAR_VERTEP_")).flatMap(([k, v]) => ["--env", `${k}=${v}`]);
      return later("/bin/sh", ["-c", wait + swap, "sh", String(process.pid), bundle, fresh, ...env]);
    }
    if (this.kind === "appimage") {
      const { target, fresh } = this.staged;
      return later("/bin/sh", ["-c", `${wait}mv -f "$3" "$2"; exec "$2"`, "sh", String(process.pid), target, fresh]);
    }
    return later("/bin/sh", ["-c", `${wait}exec "$2"`, "sh", String(process.pid), process.execPath]);
  }
}

/** What an AppImage sets for itself points into its own, soon gone, mount. */
function cleanEnv() {
  const env = { ...process.env };
  for (const k of ["ELECTRON_RUN_AS_NODE", "APPDIR", "APPIMAGE", "ARGV0", "OWD", "LD_LIBRARY_PATH"]) delete env[k];
  return env;
}

module.exports = { WindowUpdate, installKind };
