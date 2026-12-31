/**
 * The desktop app: Molfar Vertep in its own window (desktop/, Electron).
 *
 *   bun run desktop                  open this checkout in the window
 *   bun run desktop pack <engine>    installer for this computer's system, in
 *                                    out/desktop/. <engine> is a download of
 *                                    `bun run dist`: a folder, .zip or .tar.gz
 *   bun run desktop pack <engine> --dir   the program folder only, no installer
 *   bun run desktop pack <engine> --as 99.0.0   the same program under another
 *                                    version, in out/desktop-next/: what
 *                                    desktop/update-smoke.mjs updates to
 *
 * Each system packs its own: a Mac signs, Linux makes the deb and AppImage.
 * A Mac packs for both kinds of Mac; the engine's name says for which.
 * Packing needs Node beside Bun.
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repo = path.resolve(import.meta.dir, "..");
const desktop = path.join(repo, "desktop");
const run = (cmd: string, args: string[], cwd = desktop) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

/** Electron's packages, then Electron itself: it is no longer downloaded by
 *  its own install script. */
function install(): string {
  run(process.execPath, ["install", "--frozen-lockfile"]);
  const electron = path.join(desktop, "node_modules", "electron");
  run(process.execPath, [path.join(electron, "install.js")]);
  return path.join(electron, "dist", fs.readFileSync(path.join(electron, "path.txt"), "utf8").trim());
}

function pack(source: string, folderOnly: boolean, as?: string): void {
  const engine = path.join(desktop, "engine");
  fs.rmSync(engine, { recursive: true, force: true });
  let from = path.resolve(source);
  if (!fs.statSync(from).isDirectory()) {
    const unpacked = path.join(repo, "out", "desktop-engine");
    fs.rmSync(unpacked, { recursive: true, force: true });
    fs.mkdirSync(unpacked, { recursive: true });
    // Windows' own tar reads zip files; Git's tar, first on PATH in Git Bash, does not
    const tar = process.platform === "win32" ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
    run(tar, ["-xf", from, "-C", unpacked], repo);
    from = path.join(unpacked, fs.readdirSync(unpacked)[0]!);
  }
  const exe = process.platform === "win32" ? "molfar-vertep.exe" : "molfar-vertep";
  if (!fs.existsSync(path.join(from, exe))) throw new Error(`no ${exe} in ${from}: give the engine built for this system`);
  fs.cpSync(from, engine, { recursive: true });
  const version = /(\d+\.\d+\.\d+)-/.exec(path.basename(from))?.[1];
  if (!version) throw new Error(`no version in the name of ${from}`);
  // an Intel Mac also packs for Apple silicon: Electron has to match the engine
  const mac = process.platform === "darwin" ? /-macos-(arm64|x64)$/.exec(path.basename(from))?.[1] : undefined;
  // desktop/engine.cjs compares it with the copy in the user's folder
  fs.writeFileSync(path.join(engine, "version"), `${version}\n`);
  install();
  // under Node: run by Bun on Windows it never finished
  run("node", [path.join(desktop, "node_modules", "electron-builder", "cli.js"), ...(folderOnly ? ["--dir"] : []), ...(mac ? [`--${mac}`] : []), `-c.extraMetadata.version=${as ?? version}`, ...(as ? ["-c.directories.output=../out/desktop-next"] : []), "--publish", "never"]);
}

const [command, source, ...flags] = process.argv.slice(2);
if (command === "pack" && source) pack(source, flags.includes("--dir"), flags.includes("--as") ? flags[flags.indexOf("--as") + 1] : undefined);
else if (command) {
  console.error("usage: bun run desktop [pack <engine folder or archive> [--dir] [--as <version>]]");
  process.exit(2);
} else {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  // the window outlives the terminal that opened it
  spawn(install(), [desktop], { cwd: repo, env, detached: true, stdio: "ignore" }).unref();
}
