// The desktop program's watcher. Its decisions (desktop/watch/rules.ps1) run in PowerShell: Windows' own, or pwsh elsewhere. Who may be
// told what, and when the script runs, is desktop/watch.cjs.
import { afterAll, describe, expect, test as always } from "bun:test";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// @ts-expect-error plain CommonJS: Electron loads it without a build
import lib from "../desktop/lib.cjs";
// @ts-expect-error the same
import { Watchers } from "../desktop/watch.cjs";
import { validateAppManifest } from "../src/apps/manager.js";

const dir = path.resolve(import.meta.dir, "../desktop/watch");
const rules = await Bun.file(path.join(dir, "rules.json")).json();
const shell = Bun.which(process.platform === "win32" ? "powershell" : "pwsh");
const test = always.skipIf(!shell);

/** One process for all questions: PowerShell takes about a second to start. */
function ask(input: { sights: object[]; walks: object[] }) {
  const code = `
    $ErrorActionPreference = 'Stop'; $utf8 = New-Object Text.UTF8Encoding($false); [Console]::OutputEncoding = $utf8
    . '${dir}/rules.ps1'
    $rules = [IO.File]::ReadAllText('${dir}/rules.json', $utf8) | ConvertFrom-Json; $lists = $rules.defaults
    $in = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd().Trim())) | ConvertFrom-Json
    $sights = @(foreach ($q in $in.sights) { $s = Get-Sight $rules $lists $q.window @($q.media | Where-Object { $_ })
      @{ sight = $s; sound = (Get-Sound $rules $lists @($q.media | Where-Object { $_ }) @($q.known) $s.seen); away = (Test-Away $s @($q.media | Where-Object { $_ }) 600000) } })
    $walks = @(foreach ($w in $in.walks) { $st = New-State
      $steps = @(foreach ($x in $w.steps) { $seen = $null; if ($x.what) { $seen = New-Thing 'write' $x.what 'program' }
        $st = Step-Watch $st @{ seen = $seen; hidden = [bool]$x.hidden; locked = $false } ([bool]$x.away) ([long]$x.at)
        if ($st.now) { $st.now.what + '@' + $st.now.since } else { '' } })
      @{ steps = $steps; recent = @($st.recent) } })
    ConvertTo-Json @{ sights = $sights; walks = $walks } -Depth 8 -Compress`;
  const r = Bun.spawnSync([shell!, "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", Buffer.from(code, "utf16le").toString("base64")], { stdin: Buffer.from(Buffer.from(JSON.stringify(input)).toString("base64")) });
  if (r.exitCode !== 0) throw new Error(r.stderr.toString());
  return JSON.parse(r.stdout.toString());
}
const win = (app: string, title: string, about = app, at = "") => ({ app, title, about, path: at || `C:\\Apps\\${app}.exe` });
const plays = (app: string, title: string, artist = "", playing = true) => ({ app, title, artist, playing });
const YT = "Storm at sea - YouTube - Google Chrome";
const CASES: Record<string, { window: object; media?: object[]; known?: string[] }> = {
  messenger: { window: win("Telegram", "Olena") },
  bank: { window: win("winword", "Банківська виписка - Word") },
  inprivate: { window: win("msedge", "Storm at sea - YouTube - [InPrivate]: Microsoft\u200b Edge"), media: [plays("msedge.exe", "Storm at sea")] },
  databank: { window: win("winword", "Databank plan - Word") },
  incognito: { window: win("chrome", YT), media: [plays("chrome.exe", "A site is playing media")] },
  silentTab: { window: win("chrome", YT) },
  video: { window: win("chrome", "(3) " + YT), media: [plays("chrome.exe", "Storm at sea", "Channel")] },
  edge: { window: win("msedge", "Storm at sea - YouTube – Профіль 1: Microsoft\u200b Edge"), media: [plays("msedge.exe", "Storm at sea")] },
  search: { window: win("chrome", "storm at sea - YouTube - Google Search - Google Chrome"), media: [plays("chrome.exe", "storm at sea")] },
  otherSite: { window: win("chrome", "My diagnosis - Clinic - Google Chrome"), media: [plays("chrome.exe", "My diagnosis")] },
  otherBrowser: { window: win("chrome", YT), media: [plays("msedge.exe", "Storm at sea")] },
  word: { window: win("WINWORD", "Chapter 4 - Word") },
  code: { window: win("Code", "● plugin.js - companion - Visual Studio Code") },
  steam: { window: win("game", "x", "x", "D:\\Steam\\steamapps\\common\\Stardew Valley\\game.exe") },
  launcher: { window: win("EpicGamesLauncher", "Epic", "Epic Games Launcher", "C:\\Program Files\\Epic Games\\Launcher\\x.exe") },
  film: { window: win("vlc", "Solaris.mkv - VLC media player") },
  unknown: { window: win("clinic", "Patient: Ivan", "Clinic Desk") },
  vertep: { window: win("chrome", "Molfar Vertep - Google Chrome") },
  locked: { window: win("LockApp", "") },
  song: { window: win("winword", "Chapter 4 - Word"), media: [plays("Spotify.exe", "Night Drive", "The Band")] },
  songPaused: { window: win("winword", "Chapter 4 - Word"), media: [plays("Spotify.exe", "Night Drive", "The Band", false)] },
  songUnknownTab: { window: win("winword", "Chapter 4 - Word"), media: [plays("chrome.exe", "Something private")] },
  songKnownTab: { window: win("winword", "Chapter 4 - Word"), media: [plays("chrome.exe", "Storm at sea")], known: ["Storm at sea"] },
  voiceMessage: { window: win("winword", "Chapter 4 - Word"), media: [plays("Telegram.TelegramDesktop", "Voice message", "Olena")] },
};
const s = (sec: number, what = "", more = {}) => ({ at: sec * 1000, what, ...more });
const every = (from: number, to: number, what: string, more = {}) => Array.from({ length: (to - from) / 5 + 1 }, (_, i) => s(from + i * 5, what, more));
const WALKS = {
  counts: { steps: every(0, 120, "A") },
  glance: { steps: [...every(0, 120, "A"), ...every(125, 200, "B"), ...every(205, 210, "A")] },
  change: { steps: [...every(0, 120, "A"), ...every(125, 245, "B")] },
  hides: { steps: [...every(0, 120, "A"), ...every(125, 245, "", { hidden: true })] },
  awayAndBack: { steps: [...every(0, 120, "A"), ...every(125, 600, "", { away: true }), s(605, "A")] },
  gone: { steps: [...every(0, 120, "A"), ...every(125, 1100, "", { away: true })] },
  asleep: { steps: [...every(0, 120, "A"), s(9000, "A")] },
};
const got = shell ? ask({ sights: Object.values(CASES), walks: Object.values(WALKS) }) : null;
const of = (name: string) => got.sights[Object.keys(CASES).indexOf(name)];
const seen = (name: string) => { const x = of(name).sight.seen; return x && [x.kind, x.what, x.where].join("|"); };
const walk = (name: string) => { const x = got.walks[Object.keys(WALKS).indexOf(name)]; return { last: x.steps.at(-1), steps: x.steps, recent: [x.recent].flat().map((r: any) => r.what) }; };

test("a forbidden window leaves nothing behind but the fact that it is hidden", () => {
  for (const name of ["messenger", "bank", "inprivate"]) expect(of(name).sight).toEqual({ hidden: true, locked: false, seen: null });
  expect(seen("databank")).toBe("write|Databank plan|program");
});

test("a tab is named only for a site on the list whose title the media controls confirm", () => {
  for (const name of ["incognito", "silentTab", "search", "otherSite", "otherBrowser"]) expect(seen(name)).toBe("other||browser");
  expect(seen("video")).toBe("watch|Storm at sea|YouTube");
  expect(seen("edge")).toBe("watch|Storm at sea|YouTube");
});

test("programs become a kind and a name; one that is not known never gives its title", () => {
  expect(seen("word")).toBe("write|Chapter 4|program");
  expect(seen("code")).toBe("write|plugin.js - companion|program");
  expect(seen("steam")).toBe("play|Stardew Valley|");
  expect(seen("launcher")).toBe("other|Epic Games Launcher|program");
  expect(seen("film")).toBe("watch|Solaris.mkv|program");
  expect(seen("unknown")).toBe("other|Clinic Desk|program");
  expect(seen("vertep")).toBeNull();
  expect(JSON.stringify(of("unknown"))).not.toContain("Ivan");
});

test("music goes beside the thing in front, and the video being watched is not told twice", () => {
  expect(of("song").sound).toMatchObject({ kind: "listen", what: "The Band - Night Drive" });
  expect(of("songPaused").sound).toBeNull();
  expect(of("songUnknownTab").sound).toMatchObject({ what: "", where: "browser" });
  expect(of("songKnownTab").sound).toMatchObject({ what: "Storm at sea" });
  expect(of("voiceMessage").sound).toBeNull();
  expect(of("video").sound).toBeNull();
});

test("ten minutes without a key end writing, not a film or a game", () => {
  expect(["word", "locked", "film", "steam", "video"].map((n) => of(n).away)).toEqual([true, true, false, false, false]);
});

test("a thing counts after two minutes, from its beginning, and survives a glance elsewhere", () => {
  expect(walk("counts").steps.slice(-2)).toEqual(["", "A@0"]);
  expect(walk("glance").steps.slice(24).every((x: string) => x === "A@0")).toBe(true);
  expect(walk("change")).toMatchObject({ last: "B@125000", recent: ["A", "B"] });
  expect(walk("hides")).toMatchObject({ last: "", recent: ["A"] });
  expect(walk("awayAndBack").last).toBe("A@0");
  expect(walk("gone").last).toBe("");
  expect(walk("asleep").last).toBe("");
});

always("the scripts are ASCII and nothing is on by default", async () => {
  for (const f of ["rules.ps1", "watch.ps1"]) expect((await Bun.file(path.join(dir, f)).bytes()).every((b) => b < 128)).toBe(true);
  expect(rules.defaults.windows).toBeUndefined();
  expect(rules.defaults.media).toBeUndefined();
});

describe("who is told", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "watcher-"));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
  let n = 0;
  function make() {
    const home = path.join(tmp, String(++n));
    const started: any[] = [];
    const start = (script: string, o: any) => {
      const child: any = Object.assign(new EventEmitter(), { killed: false });
      child.kill = () => { child.killed = true; child.emit("exit"); };
      started.push({ script, ...o, child });
      return child;
    };
    const w = new Watchers({ scripts: dir, settings: path.join(home, "watch"), start });
    const root = path.join(home, "users", "ann");
    const look = (apps = [{ id: "pal", name: "Pal" }]) => w.look(apps, "ann", root);
    look();
    return { w, look, started, app: w.apps[0], data: path.join(root, "apps", "pal", "data") };
  }

  always("the manifest asks with true only, and the tray lists who asked", () => {
    const base = { name: "Pal", version: "1", kind: "app" };
    expect(validateAppManifest({ ...base, watcher: true })?.watcher).toBe(true);
    for (const no of [undefined, false, 1, "true"]) expect(validateAppManifest({ ...base, watcher: no })).not.toHaveProperty("watcher");
    expect(lib.watchApps({ apps: [{ id: "pal", name: "Pal", watcher: true }, { id: "x" }, { id: "../x", watcher: true }, null] })).toEqual([{ id: "pal", name: "Pal" }]);
    for (const none of [null, {}, { error: "unauthorized" }]) expect(lib.watchApps(none)).toEqual([]);
    for (const l of ["en", "uk"]) expect(lib.strings(l).watch).toContain("{name}");
  });

  always("nothing runs until a source is switched on, and an app cannot do that itself", () => {
    const { w, look, started, app, data } = make();
    fs.mkdirSync(data, { recursive: true });
    fs.writeFileSync(path.join(data, "watcher.json"), JSON.stringify({ windows: true, media: true }));
    look();
    expect(started).toHaveLength(0);
    w.toggle(app, "windows");
    look();
    expect(started).toHaveLength(1);
    expect(started[0]).toMatchObject({ script: path.join(dir, "watch.ps1"), data, settings: app.file });
    expect(app.file.startsWith(data)).toBe(false);
    expect(JSON.parse(fs.readFileSync(app.file, "utf8"))).toMatchObject({ windows: true, media: false, neverApps: rules.defaults.neverApps });
    w.toggle(app, "windows");
    expect(started[0].child.killed).toBe(true);
  });

  always("ends for someone signed out and before the engine stops, and says so to the app", () => {
    const { w, look, started, app, data } = make();
    w.toggle(app, "media");
    const out = path.join(data, ".cache", "watch.json");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ v: 1, state: "on", now: { kind: "write", what: "x" }, recent: [], at: 5 }));
    look([]);
    expect(started[0].child.killed).toBe(true);
    expect(JSON.parse(fs.readFileSync(out, "utf8"))).toMatchObject({ state: "off", now: null });
    look();
    expect(started).toHaveLength(2);
    w.stop();
    w.sync();
    expect(started[1].child.killed).toBe(true);
    expect(started).toHaveLength(2);
  });

  always("comes back after it ended, but one that never works is left alone until the next click", () => {
    const { w, look, started, app } = make();
    w.toggle(app, "windows");
    for (let i = 0; i < 6; i++) { started.at(-1).child.emit("exit"); look(); }
    expect(started).toHaveLength(3);
    w.toggle(app, "media");
    expect(started).toHaveLength(4);
  });

  always("pause is shared with the app; lists that cannot be read are said to be so and watch nothing", () => {
    const { w, look, started, app, data } = make();
    const control = path.join(data, ".cache", "watch-control.json");
    w.toggle(app, "windows");
    fs.mkdirSync(path.dirname(control), { recursive: true });
    fs.writeFileSync(control, JSON.stringify({ paused: false, clear: 7 }));
    w.pause(app);
    expect(JSON.parse(fs.readFileSync(control, "utf8"))).toEqual({ paused: true, clear: 7 });
    expect(w.state(app)).toEqual({ broken: false, paused: true, windows: true, media: false });
    fs.writeFileSync(app.file, "{");
    look();
    expect(w.state(app)).toMatchObject({ broken: true, windows: false });
    expect(started[0].child.killed).toBe(true);
  });

  always.skipIf(process.platform !== "win32")("the real script writes beside the app, and ends when its owner is gone", async () => {
    const home = path.join(tmp, "real folder \u0456");
    const w = new Watchers({ scripts: dir, settings: path.join(home, "watch") });
    w.look([{ id: "pal", name: "Pal" }], "ann", path.join(home, "ann"));
    const app = w.apps[0];
    const out = path.join(app.data, ".cache", "watch.json");
    const read = () => { try { return JSON.parse(fs.readFileSync(out, "utf8")); } catch { return null; } };
    const until = async (ok: () => unknown) => { for (const end = Date.now() + 15_000; Date.now() < end && !ok(); ) await Bun.sleep(100); return !!ok(); };
    try {
      // an owner that lives on its own, so that its end can be seen
      const owner = Bun.spawn(["ping", "-n", "60", "127.0.0.1"], { stdout: "ignore" });
      w.prepare(app);
      fs.writeFileSync(app.file, JSON.stringify({ ...JSON.parse(fs.readFileSync(app.file, "utf8")), media: true }));
      const child = Bun.spawn(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(dir, "watch.ps1"), "-Data", app.data, "-Settings", app.file, "-Owner", String(owner.pid)], { stdout: "ignore", stderr: "ignore" });
      expect(await until(() => read()?.state === "on")).toBe(true);
      expect(read()).toMatchObject({ v: 1, windows: false, media: true });
      owner.kill();
      expect(await Promise.race([child.exited, Bun.sleep(10_000).then(() => "still running")])).toBe(0);
      expect(read().state).toBe("off");
      // and the way the program starts it; the lock of a killed one does not stand in the way
      w.sync();
      expect(await until(() => read()?.state === "on")).toBe(true);
      w.stop();
      expect(read().state).toBe("off");
      w.look([{ id: "pal", name: "Pal" }], "ann", path.join(home, "ann"));
      expect(await until(() => read()?.state === "on")).toBe(true);
    } finally {
      w.stop();
      await Bun.sleep(300);
    }
  }, 60_000);
});
