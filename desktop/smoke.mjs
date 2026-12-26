/**
 * Starts a packed desktop app from an empty folder and checks what only the
 * real program can show: the window, the engine under it, and quitting.
 *
 *   node desktop/smoke.mjs <program> [screenshot.png]
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const [program, shot] = process.argv.slice(2);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "molfar-vertep-desktop-"));
const port = 20000 + Math.floor(Math.random() * 20000);
const cdp = port + 1;
const base = `http://127.0.0.1:${port}`;
const profile = path.join(dir, "profile");
const downloads = path.join(dir, "downloads");
fs.mkdirSync(downloads);
// this mark keeps a first start from putting the test engine on the user's PATH (src/index.ts)
fs.mkdirSync(path.join(dir, "home", "data"), { recursive: true });
fs.writeFileSync(path.join(dir, "home", "data", ".cli-linked"), "test\n");
const env = {
  ...process.env,
  MOLFAR_VERTEP_HOME: path.join(dir, "home"), MOLFAR_VERTEP_PORT: String(port),
  MOLFAR_VERTEP_DESKTOP_PROFILE: profile, MOLFAR_VERTEP_DESKTOP_DOWNLOADS: downloads,
};
delete env.ELECTRON_RUN_AS_NODE;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(250)) {
    const v = await fn().catch(() => null);
    if (v) return v;
  }
  throw new Error(`timed out: ${what}`);
};
const check = (ok, what) => {
  if (!ok) throw new Error(what);
  console.log(`ok  ${what}`);
};
const health = () => fetch(`${base}/v1/health`, { signal: AbortSignal.timeout(2000) }).then((r) => r.json());

let log = "";
const started = Date.now();
const main = spawn(program, [`--remote-debugging-port=${cdp}`, "--lang=en-US"], { env, stdio: ["ignore", "pipe", "pipe"] });
main.stdout.on("data", (d) => (log += d));
main.stderr.on("data", (d) => (log += d));
const exited = new Promise((r) => main.once("exit", r));
main.once("error", (e) => (log += e.message));

let failed = false;
try {
  const browser = await until("the window", () => chromium.connectOverCDP(`http://127.0.0.1:${cdp}`));
  const page = await until("the engine's page", async () => browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().startsWith(base)), 120_000);
  console.log(`    page after ${((Date.now() - started) / 1000).toFixed(1)} s, Chromium ${browser.version()}`);
  await page.locator("input").first().waitFor({ timeout: 30_000 });
  check(page.url().includes("#setup=") || (await page.locator("input").count()) >= 2, "a first start opens the account form");
  check(await page.evaluate(() => typeof process === "undefined" && typeof require === "undefined"), "the page has no Node");
  const asked = await page.evaluate(async () => {
    const state = async (name) => (await navigator.permissions.query({ name })).state;
    return { place: await state("geolocation"), mic: await state("microphone"), notes: await state("notifications") };
  });
  check(asked.place === "denied" && asked.mic === "denied" && asked.notes === "granted", `permissions: ${JSON.stringify(asked)}`);

  const token = JSON.parse(fs.readFileSync(path.join(profile, "window.json"), "utf8")).token;
  const status = await page.evaluate(async (tok) => (await fetch("/v1/auth/setup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: tok, username: "smoke", password: "smoke-test" }) })).status, token);
  check(status === 200, "the shell's own token creates the account");
  await page.goto(`${base}/`);
  await page.getByText("smoke").first().waitFor({ timeout: 30_000 });
  check(true, "signed in, the shell is on screen");
  // the first-run tour covers the page as soon as it is ready, sooner or later
  await page.locator("[data-guide-overlay]").first().waitFor({ timeout: 10_000 }).catch(() => {});
  await until("the account menu", async () => {
    if (await page.getByText("Sync devices").first().isVisible()) return true;
    const tour = page.locator("[data-guide-overlay]").getByRole("button", { name: "Skip" }).first();
    if (await tour.isVisible()) await tour.click({ timeout: 2000 });
    else await page.getByRole("button", { name: /smoke/ }).first().click({ timeout: 2000 });
    await sleep(500);
    return page.getByText("Sync devices").first().isVisible();
  }, 30_000);
  check((await page.getByText("Install app").count()) === 0, "the account menu does not offer to install what is installed");
  await page.keyboard.press("Escape");

  // an export from an app: a blob in a sandboxed frame
  await page.evaluate(() => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts allow-downloads");
    f.srcdoc = "<p>frame</p>";
    f.id = "smoke-frame";
    document.body.append(f);
  });
  page.on("console", (m) => m.type() === "error" && (log += `page: ${m.text()}\n`));
  // Playwright takes downloads for itself: give them back to the program
  await (await browser.newBrowserCDPSession()).send("Browser.setDownloadBehavior", { behavior: "default" });
  const frame = await until("the test frame", async () => page.frames().find((f) => f.parentFrame() && f.url() === "about:srcdoc"));
  await frame.evaluate(() => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["exported"]));
    a.download = "export.txt";
    a.click();
  });
  const saved = path.join(downloads, "export.txt");
  await until("the export", async () => fs.existsSync(saved) && fs.readFileSync(saved, "utf8") === "exported", 15_000);
  check(true, "an export from an app's frame is saved");
  await page.evaluate(() => document.getElementById("smoke-frame").remove());
  if (shot) await page.screenshot({ path: shot });

  const first = (await health()).instance;
  const second = spawn(program, [], { env, stdio: "ignore" });
  const code = await Promise.race([new Promise((r) => second.once("exit", r)), sleep(20_000).then(() => "still running")]);
  check(code === 0 && (await health()).instance === first, "a second start only brings the window back");

  // what "Stop and quit" does
  const session = await browser.newBrowserCDPSession();
  void session.send("Browser.close").catch(() => {});
  check((await Promise.race([exited, sleep(20_000).then(() => "still running")])) !== "still running", "the program quits");
  check(!(await health().catch(() => null)), "the engine stops with it");
} catch (e) {
  failed = true;
  console.error(`FAILED  ${e.message}\n--- program output\n${log.slice(-3000)}`);
  const engineLog = path.join(dir, "home", "data", "logs", "molfar-vertep.log");
  if (fs.existsSync(engineLog)) console.error(`--- engine log\n${fs.readFileSync(engineLog, "utf8").slice(-3000)}`);
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(main.pid), "/T", "/F"]);
  else main.kill();
}
await sleep(500);
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
process.exit(failed ? 1 : 0);
