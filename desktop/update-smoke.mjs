/**
 * An installed desktop app replaces itself with a newer one, for real: a
 * release served from this computer, its download, the installer, and the new
 * window with the engine under it. For a machine that may be thrown away.
 *
 *   node desktop/update-smoke.mjs <installed program> <newer installer> <its version>
 */
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const [program, installer, version] = process.argv.slice(2);
if (!process.env.CI) throw new Error("this installs a program: only on a CI machine");
const win = process.platform === "win32";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "molfar-vertep-update-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};
const check = (ok, what) => {
  if (!ok) throw new Error(what);
  console.log(`ok  ${what}`);
};

const name = path.basename(installer);
const digest = `sha256:${crypto.createHash("sha256").update(fs.readFileSync(installer)).digest("hex")}`;
let base = "";
let taken = 0;
const server = http.createServer((req, res) => {
  const json = (v) => res.setHeader("content-type", "application/json").end(JSON.stringify(v));
  if (req.url === "/latest") return json({ tag_name: `v${version}`, assets: [{ name, state: "uploaded", size: fs.statSync(installer).size, digest, browser_download_url: `${base}/${name}` }] });
  if (req.url === "/package.json") return json({ shell: "99.0.0", devDependencies: { electron: "1.0.0" } });
  if (decodeURIComponent(req.url) !== `/${name}`) return res.writeHead(404).end();
  taken++;
  fs.createReadStream(installer).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
base = `http://127.0.0.1:${server.address().port}`;

// The Windows installer opens the program through the desktop, without this
// environment, so there everything runs in the folders a person would have.
// <folder>\program\<the program>: chats and the profile are beside it
const chosen = path.resolve(program, "..", "..");
const profile = win ? path.join(chosen, "runtime") : path.join(dir, "profile");
const kept = path.join(chosen, "data", "a-chat.txt");
if (win) {
  fs.mkdirSync(path.dirname(kept), { recursive: true });
  fs.writeFileSync(kept, "still here");
}
const env = { ...process.env, MOLFAR_VERTEP_DESKTOP_RELEASES: base };
if (!win) Object.assign(env, { MOLFAR_VERTEP_HOME: path.join(dir, "home"), MOLFAR_VERTEP_DESKTOP_PROFILE: profile, MOLFAR_VERTEP_PORT: String(20000 + Math.floor(Math.random() * 20000)) });
delete env.ELECTRON_RUN_AS_NODE;

const state = () => read(path.join(profile, "window.json"));
const engine = async () => {
  const s = read(path.join(profile, "engine-status.json"));
  const h = s && (await fetch(`${s.url.replace(/\/$/, "")}/v1/health`, { signal: AbortSignal.timeout(2000) }).then((r) => r.json()).catch(() => null));
  return h?.instance === s?.instance ? s : null;
};

let log = "";
let failed = false;
const started = Date.now();
const main = spawn(program, [], { env, stdio: ["ignore", "pipe", "pipe"] });
main.stdout.on("data", (d) => (log += d));
main.stderr.on("data", (d) => (log += d));
const exited = new Promise((r) => main.once("exit", (code) => r(code ?? "signal")));
try {
  let before = null;
  const code = await Promise.race([exited, (async () => {
    for (const end = Date.now() + 240_000; Date.now() < end; await sleep(200)) before ??= state()?.version && (await engine()) ? { version: state().version, engine: (await engine())?.instance } : null;
    return "still running";
  })()]);
  check(before && before.version !== version, `the old window (${before?.version}) had its engine running`);
  check(code === 0, `it closed by itself (${code})`);
  check(taken === 1, "it downloaded the installer once");
  let now = null;
  for (const end = Date.now() + 180_000; Date.now() < end && !now; await sleep(500)) now = state()?.version === version ? await engine() : null;
  check(now && now.instance !== before.engine, `the new window (${state()?.version}) opened by itself with its engine, ${((Date.now() - started) / 1000).toFixed(0)} s in all`);
  await sleep(3000);
  check(!!(await engine()), "and it stays open");
  // Windows lets go of it only when the installer has ended
  for (const end = Date.now() + 30_000; Date.now() < end && fs.existsSync(path.join(profile, "update")); ) await sleep(500);
  check(!fs.existsSync(path.join(profile, "update")), "the installer is not left behind");
  if (win) {
    check(fs.readFileSync(kept, "utf8") === "still here" && fs.existsSync(program), "same folder, and the chats in it are untouched");
    for (const place of [[process.env.LOCALAPPDATA, "MolfarVertep"], [process.env.APPDATA, "MolfarVertepDesktop"], [process.env.LOCALAPPDATA, "Programs", "Molfar Vertep"], [process.env.LOCALAPPDATA, "molfar-vertep-desktop-updater"]]) check(!fs.existsSync(path.join(...place)), `nothing in ${place.slice(1).join("\\")} on the system disk`);
  }
} catch (e) {
  failed = true;
  console.error(`FAILED  ${e.message}`);
  console.error(`state: ${JSON.stringify(state())}`);
  console.error(`--- program output\n${log.slice(-4000)}`);
} finally {
  // the new window was opened by the system, not by this script
  if (win) spawnSync("taskkill", ["/IM", path.basename(program), "/T", "/F"], { stdio: "ignore" });
  else {
    // by the program's own name: its path is in the command line of this script too
    for (const line of spawnSync("ps", ["-axo", "pid=,comm="], { encoding: "utf8" }).stdout.split("\n")) {
      const [, pid, name] = /^\s*(\d+)\s+(.*)$/.exec(line) ?? [];
      if (/molfar[- ]vertep/i.test(name ?? "")) {
        try {
          process.kill(Number(pid));
        } catch { /* gone with its parent */ }
      }
    }
  }
  server.close();
}
process.exit(failed ? 1 : 0);
