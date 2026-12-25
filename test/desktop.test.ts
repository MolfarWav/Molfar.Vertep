import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { pickAsset } from "../src/self-update.js";
// @ts-expect-error plain CommonJS: Electron loads it without a build
import lib from "../desktop/lib.cjs";

const { linkTarget, permissionAllowed, newerVersion, engineAction, parseStatus, dataDirOf, strings, STRINGS } = lib;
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

  test("the engine's status file and paths output are read", () => {
    expect(parseStatus(JSON.stringify({ pid: 1, instance: "a", url: `${here}/`, startedAt: 1 }))).toEqual({ origin: here, instance: "a", pid: 1 });
    for (const bad of ["", "{", JSON.stringify({ url: here }), JSON.stringify({ url: "file:///x", instance: "a" })]) expect(parseStatus(bad)).toBeNull();
    expect(dataDirOf("config: C:\\a b\\config.yaml\r\ndata:   C:\\a b\\data\r\nlog:    x")).toBe("C:\\a b\\data");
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
