import { describe, expect, test } from "bun:test";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pickAsset } from "../src/self-update.js";
// @ts-expect-error plain CommonJS: Electron loads it without a build
import lib from "../desktop/lib.cjs";
// @ts-expect-error the same
import { WindowUpdate } from "../desktop/update.cjs";

const { linkTarget, permissionAllowed, newerVersion, windowNewer, desktopAsset, chosenFolder, homeOf, engineAction, parseStatus, foldersOf, moveStep, strings, STRINGS } = lib;
const here = "http://127.0.0.1:8788";

describe("desktop app", () => {
  test("only the engine's own pages open in the window", () => {
    expect(linkTarget(`${here}/standalone?app=notes`, here)).toBe("window");
    expect(linkTarget("https://github.com/", here)).toBe("browser");
    expect(linkTarget("http://127.0.0.1:9999/", here)).toBe("browser");
    expect(linkTarget("mailto:a@example.com", here)).toBe("browser");
    for (const url of ["file:///etc/passwd", "javascript:alert(1)", "ms-settings:privacy", "blob:null/1", "not a url"]) expect(linkTarget(url, here)).toBe("deny");
    // before the engine answers nothing is its own
    expect(linkTarget(`${here}/`, null)).toBe("browser");
  });

  test("an app's frame gets less than the shell, a foreign page nothing", () => {
    const shell = { isMainFrame: true, origin: here, engineOrigin: here };
    const frame = { isMainFrame: false, origin: "null", engineOrigin: here };
    expect(permissionAllowed("notifications", shell)).toBe(true);
    expect(permissionAllowed("notifications", frame)).toBe(false);
    expect(permissionAllowed("clipboard-read", frame)).toBe(false);
    expect(permissionAllowed("clipboard-sanitized-write", frame)).toBe(true);
    for (const p of ["media", "geolocation", "openExternal", "hid", "usb", "serial"]) {
      expect(permissionAllowed(p, shell)).toBe(false);
      expect(permissionAllowed(p, frame)).toBe(false);
    }
    expect(permissionAllowed("notifications", { ...shell, origin: "https://example.com" })).toBe(false);
  });

  test("the packed engine never replaces a newer one", () => {
    expect(newerVersion("1.30.0", "1.9.9")).toBe(true);
    expect(newerVersion("1.29.0", "1.29.0")).toBe(false);
    expect(engineAction({ packed: "1.29.0", lastPacked: null, installed: null })).toBe("copy");
    // the engine updated itself to 1.31.0 since
    expect(engineAction({ packed: "1.29.0", lastPacked: "1.29.0", installed: "1.31.0" })).toBe("keep");
    expect(engineAction({ packed: "1.30.0", lastPacked: "1.29.0", installed: "1.31.0" })).toBe("keep");
    expect(engineAction({ packed: "1.32.0", lastPacked: "1.29.0", installed: "1.31.0" })).toBe("copy");
  });

  test("a newer window is offered for its own changes and for Electron's, never for an engine release alone", () => {
    const now = { shell: "1.0.0", electron: "45.8.2" };
    const at = (shell: string, electron: string) => ({ shell, devDependencies: { electron } });
    expect(windowNewer(at("1.0.0", "45.8.2"), now)).toBe(false);
    expect(windowNewer(at("1.0.1", "45.8.2"), now)).toBe(true);
    expect(windowNewer(at("1.0.0", "45.8.3"), now)).toBe(true);
    expect(windowNewer(at("0.9.0", "44.0.0"), now)).toBe(false);
    for (const bad of [null, {}, "x"]) expect(windowNewer(bad, now)).toBe(false);
    // what a release is compared with has both numbers
    const own = JSON.parse(fs.readFileSync(path.join(import.meta.dir, "..", "desktop", "package.json"), "utf8"));
    expect(own.shell).toMatch(/^\d+\.\d+\.\d+$/);
    expect(own.devDependencies.electron).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test("only this computer's installer, from the release, with a checksum", () => {
    const downloads = "https://github.com/MolfarWav/Molfar.Vertep/releases/download/";
    const file = (name: string, more = {}) => ({ name, state: "uploaded", size: 5, digest: `sha256:${"a".repeat(64)}`, browser_download_url: `${downloads}v9.9.9/${name}`, ...more });
    const pick = (assets: unknown, platform: string, arch: string, deb = false) => desktopAsset(assets, { version: "9.9.9", platform, arch, deb, downloads })?.name ?? null;
    // the names electron-builder gave on GitHub's machines
    const names = ["win-x64.exe", "mac-arm64.dmg", "mac-x64.dmg", "linux-amd64.deb", "linux-arm64.deb", "linux-x86_64.AppImage", "linux-arm64.AppImage"].map((e) => `Molfar-Vertep-Desktop-9.9.9-${e}`);
    const all = names.map((n) => file(n));
    expect([pick(all, "win32", "x64"), pick(all, "darwin", "arm64"), pick(all, "darwin", "x64"), pick(all, "linux", "x64", true), pick(all, "linux", "arm64", true), pick(all, "linux", "x64"), pick(all, "linux", "arm64")]).toEqual(names);
    expect(pick(all, "win32", "arm64")).toBeNull();
    const exe = names[0]!;
    for (const bad of [{ digest: null }, { state: "starter" }, { size: 0 }, { size: 2 ** 40 }, { browser_download_url: `https://example.com/${exe}` }]) expect(pick([file(exe, bad)], "win32", "x64")).toBeNull();
    expect(pick(null, "win32", "x64")).toBeNull();
  });

  test("a download that is not the release's file is not kept", async () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "mv-window-"));
    const body = Buffer.from("a new window");
    const sha256 = crypto.createHash("sha256").update(body).digest("hex");
    const update = { name: "setup.exe", url: "https://github.com/x", size: body.length, sha256 };
    const make = (content: Buffer) => new WindowUpdate({ version: "1.0.0", shell: "1.0.0", electron: "1.0.0", folder: path.join(folder, "update"), kind: "nsis", fetch: async () => new Response(content) });
    try {
      for (const wrong of ["a new windoW", "short", "longer than the release says"]) {
        await expect(make(Buffer.from(wrong)).download(update)).rejects.toThrow();
        expect(fs.readdirSync(path.join(folder, "update"))).toEqual([]);
      }
      const good = make(body);
      await good.download(update);
      expect(await good.ready(update)).toBe(true);
      // changed on disk since: neither taken as ready nor installed
      fs.writeFileSync(path.join(folder, "update", "setup.exe"), "a new windoW");
      expect(await good.ready(update)).toBe(false);
      await expect(good.stage(update)).rejects.toThrow();
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });

  test("a folder a person points at is taken only when it has an account", () => {
    const there = new Set(["/vertep/data/users.json"]);
    const of = (dir: string) => homeOf(dir, (f: string) => there.has(f), path.posix.join, path.posix.dirname);
    expect(of("/vertep")).toBe("/vertep");
    expect(of("/vertep/data")).toBe("/vertep"); // they opened the folder one step too far
    for (const no of ["/", "/other", "/vertep/data/users"]) expect(of(no)).toBeNull();
  });

  test("the folder chosen in the Windows installer holds everything", () => {
    const of = (execPath: string, packaged = true, platform = "win32") => chosenFolder({ platform, packaged, execPath }, path.win32);
    expect(of("D:\\Molfar Vertep\\program\\Molfar Vertep.exe")).toBe("D:\\Molfar Vertep");
    expect(of("D:\\repo\\desktop\\node_modules\\electron\\dist\\electron.exe", false)).toBeNull();
    expect(of("D:\\out\\win-unpacked\\Molfar Vertep.exe")).toBeNull();
    expect(of("/opt/program/x", true, "linux")).toBeNull();
    // the uninstaller deletes its own folder whole: it must be this one, under
    // the program's own name, never a folder somebody already had
    const nsh = fs.readFileSync(path.join(import.meta.dir, "../desktop/installer.nsh"), "utf8");
    expect(nsh).toContain('StrCpy $INSTDIR "$INSTDIR\\program"');
    expect(nsh).toContain('StrCmp $0 "\\${APP_FILENAME}\\program" mvDone');
  });

  test("the installed window and its shortcuts have one id, a source window another", () => {
    const read = (f: string) => fs.readFileSync(path.join(import.meta.dir, "../desktop", f), "utf8");
    const [, installed, source] = /setAppUserModelId\(app\.isPackaged \? "([^"]+)" : "([^"]+)"\)/.exec(read("main.cjs"))!;
    expect(source).not.toBe(installed);
    expect([...read("installer.nsh").matchAll(/SetLnkAUMI "[^"]+" "([^"]+)"/g)].map((m) => m[1])).toEqual([installed, installed]);
  });

  test("a move says how much is done, how fast and how long", () => {
    const at = (part: number, ms: number) => moveStep(STRINGS.en, { step: "copy", part, files: 12_000, allFiles: 48_000, bytes: 800e6, allBytes: 3.2e9 }, ms);
    expect(at(0.25, 100_000)).toMatchObject({ text: "Moving your chats: 25%", part: 0.25, detail: "800 MB of 3.2 GB · 12,000 of 48,000 files\n8 MB per second · about 5 min left" });
    expect(at(0.9, 100_000).detail).toEndWith("less than a minute left");
    // no guess from the first seconds
    expect(at(0.25, 2000).detail).toBe("800 MB of 3.2 GB · 12,000 of 48,000 files");
    expect(moveStep(STRINGS.uk, { step: "count", files: 512 }, 9)).toEqual({ text: "Переглядаю ваші чати…", detail: "файлів: 512" });
    for (const t of [STRINGS.en, STRINGS.uk]) for (const step of ["count", "copy", "check"]) expect(JSON.stringify(moveStep(t, { step, part: 0.5, files: 1, allFiles: 2, bytes: 1e6, allBytes: 2e6 }, 9000))).not.toMatch(/undefined|NaN|[{][a-z]+[}]/);
  });

  test("the engine's status file and paths output are read", () => {
    expect(parseStatus(JSON.stringify({ pid: 1, instance: "a", url: `${here}/`, startedAt: 1 }))).toEqual({ origin: here, instance: "a", pid: 1 });
    for (const bad of ["", "{", JSON.stringify({ url: here }), JSON.stringify({ url: "file:///x", instance: "a" })]) expect(parseStatus(bad)).toBeNull();
    expect(foldersOf("config: C:\\a b\\config.yaml\r\ndata:   D:\\c d\\data\r\nlog:    x", path.win32.dirname)).toEqual({ home: "C:\\a b", data: "D:\\c d\\data" });
    expect(foldersOf("error: no such command", path.win32.dirname)).toBeNull();
  });

  test("both languages have every text", () => {
    expect(Object.keys(STRINGS.uk).sort()).toEqual(Object.keys(STRINGS.en).sort());
    expect(strings("uk-UA")).toBe(STRINGS.uk);
    expect(strings("fr")).toBe(STRINGS.en);
  });

  test("no older copy takes the installer for its own update", () => {
    const name = /^artifactName: (.+)$/m.exec(fs.readFileSync(path.join(import.meta.dir, "..", "desktop", "electron-builder.yml"), "utf8"))![1]!;
    for (const [os, arch, target, exts] of [["win", "x64", "windows-x64", ["exe"]], ["mac", "arm64", "macos-arm64", ["dmg"]], ["mac", "x64", "macos-x64", ["dmg"]], ["linux", "x64", "linux-x64", ["AppImage", "deb"]], ["linux", "arm64", "linux-arm64", ["AppImage", "deb"]]] as const) {
      for (const ext of exts) {
        const file = name.replace(/\$\{(\w+)\}/g, (_, key: string) => ({ version: "9.9.9", os, arch, ext })[key] ?? "?");
        expect(file).toStartWith("Molfar-Vertep-Desktop-9.9.9-");
        expect(pickAsset([{ name: file, browser_download_url: `https://github.com/x/${file}`, size: 1 }], target)).toBeNull();
      }
    }
  });
});
