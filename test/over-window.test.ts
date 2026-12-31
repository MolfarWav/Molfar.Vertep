// An app's small view over other windows (manifest `overWindow`): what the manifest, the frame's bridge and the desktop
// program each let through. The desktop program gets the wishes in the page's address, so it checks them again.
import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
// @ts-expect-error plain CommonJS: Electron loads it without a build
import lib from "../desktop/lib.cjs";
import { desktopTooOld, desktopVersion } from "../client/src/desktop-version.js";
import { validateAppManifest } from "../src/apps/manager.js";

const { overApp, overApps, overWish, overBounds, strings } = lib;
const here = "http://127.0.0.1:8788";
const HOST_SRC = fs.readFileSync(path.resolve(import.meta.dir, "../client/public/app-bridge-host.js"), "utf8");

function host() {
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  const heard: ((e: { source: unknown; data: unknown }) => void)[] = [];
  const win: Record<string, any> = { addEventListener: (_t: string, fn: any) => heard.push(fn), open: () => null };
  vm.runInContext(HOST_SRC, vm.createContext({
    window: win, document: {}, localStorage: store, sessionStorage: store, crypto: { getRandomValues: (b: Uint8Array) => b },
    location: { origin: here }, WebSocket: class {}, TextEncoder, TextDecoder, btoa, atob, Map, Set, URL, Uint8Array, JSON, Date, Promise,
  }));
  return { bridge: win.MolfarBridgeHost, hear: (source: unknown, data: unknown) => heard.forEach((l) => l({ source, data })) };
}
const plain = (v: unknown) => JSON.parse(JSON.stringify(v));

describe("manifest overWindow", () => {
  const base = { name: "Notes", version: "1", kind: "app" };
  it("is on only when it says true", () => {
    expect(validateAppManifest({ ...base, overWindow: true })?.overWindow).toBe(true);
    for (const no of [undefined, false, 1, "true", {}]) expect(validateAppManifest({ ...base, overWindow: no })).not.toHaveProperty("overWindow");
  });
});

describe("what the page may ask of its window", () => {
  it("keeps the known fields and drops the rest", () => {
    const { bridge } = host();
    expect(plain(bridge.overRequest({ size: [320.4, 500], shape: [[0, 1, 2, 3]], drag: false, act: "open", url: "x" }))).toEqual({ size: [320, 500], shape: [[0, 1, 2, 3]], drag: false, act: "open" });
    expect(plain(bridge.overRequest({ shape: [] }))).toEqual({ shape: [] });
    for (const bad of [{}, { size: [1] }, { size: [-1, 5] }, { size: [5, 5000] }, { size: [Number.NaN, 5] }, { shape: [[1, 2, 3]] }, { shape: Array(97).fill([0, 0, 1, 1]) }, { act: "quit" }, { drag: 1 }]) {
      expect(bridge.overRequest(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it("is heard only on the page of such a window, from any app", () => {
    const { bridge, hear } = host();
    const got: any[] = [];
    const frame = { postMessage: (d: unknown) => got.push(plain(d)) };
    bridge.serve({ contentWindow: frame }, "notes", "u", false);
    hear(frame, { __molfar: 1, type: "hello" });
    const nonce = got[0].nonce;
    const ask = () => hear(frame, { __molfar: 1, type: "shell", id: 1, nonce, op: "over", act: "close" });
    const wishes: unknown[] = [];
    ask();
    expect(wishes).toEqual([]);
    bridge.onOver = (w: unknown) => void wishes.push(plain(w));
    ask();
    expect(wishes).toEqual([{ act: "close" }]);
  });
});

describe("the desktop program", () => {
  it("knows the address of such a view", () => {
    expect(overApp(`${here}/standalone?app=notes&over=1`, here)).toBe("notes");
    expect(overApp(`${here}/standalone?app=notes&over=1#over=x`, here)).toBe("notes");
    for (const url of [`${here}/standalone?app=notes`, `${here}/?app=notes&over=1`, `${here}/standalone?app=../x&over=1`, "https://example.com/standalone?app=notes&over=1", "nonsense"]) {
      expect(overApp(url, here), url).toBeNull();
    }
  });

  it("takes from the address only wishes in range", () => {
    const at = (d: unknown) => overWish(`${here}/standalone?app=notes&over=1#over=${encodeURIComponent(JSON.stringify(d))}`);
    expect(at({ size: [300, 10], shape: [[1, 2, 3, 4]], drag: true, act: "close", n: 7 })).toEqual({ size: [300, 40], shape: [{ x: 1, y: 2, width: 3, height: 4 }], drag: true, act: "close" });
    for (const bad of [null, 5, {}, { n: 1 }, { size: ["1", 2] }, { size: [1.5, 2] }, { size: [9999, 2] }, { shape: [[1, 2, 3, -4]] }, { act: "quit" }, { drag: "yes" }]) expect(at(bad), JSON.stringify(bad)).toBeNull();
    expect(overWish(`${here}/standalone#over=%7Bbroken`)).toBeNull();
    expect(overWish(`${here}/standalone#over=%`)).toBeNull();
    expect(overWish(`${here}/standalone`)).toBeNull();
  });

  it("keeps the lower right corner, and the window on the screen", () => {
    const area = { x: 0, y: 0, width: 1920, height: 1040 };
    expect(overBounds({ right: 1900, bottom: 1040 }, [300, 500], area)).toEqual({ x: 1600, y: 540, width: 300, height: 500 });
    expect(overBounds({ right: 100, bottom: 100 }, [300, 500], area)).toEqual({ x: 0, y: 0, width: 300, height: 500 });
    // the screen it stood on is gone
    expect(overBounds({ right: 4000, bottom: 2000 }, [300, 2000], area)).toEqual({ x: 1620, y: 0, width: 300, height: 1040 });
    expect(overBounds({ right: -100, bottom: 900 }, [300, 500], { x: -1280, y: 0, width: 1280, height: 984 })).toEqual({ x: -400, y: 400, width: 300, height: 500 });
  });

  it("offers in the tray every app that has such a view, and none to someone signed out", () => {
    const apps = [{ id: "notes", name: "Notes", overWindow: true }, { id: "plain", name: "Plain", overWindow: false }, { id: "../x", overWindow: true }, { id: "bare", overWindow: true }, null];
    expect(overApps({ apps })).toEqual([{ id: "notes", name: "Notes" }, { id: "bare", name: "bare" }]);
    for (const none of [null, {}, { error: "unauthorized" }, { apps: "x" }]) expect(overApps(none)).toEqual([]);
  });

  it("is asked to be updated when it is older than such windows", () => {
    const ua = (own: string) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ${own}Safari/537.36`;
    const at = (v: string) => ua(`MolfarVertep/${v} Chrome/156.0.0.0 Electron/45.8.2 `);
    expect(["1.26.0", "1.32.3", "1.33.9"].map((v) => desktopTooOld(at(v)))).toEqual([true, true, true]);
    // 0.1.0 is a checkout, with this folder's own window
    expect(["1.34.0", "1.40.0", "2.0.0", "0.1.0"].map((v) => desktopTooOld(at(v)))).toEqual([false, false, false, false]);
    expect(desktopTooOld(ua("Chrome/156.0.0.0 "))).toBe(false);
    expect(desktopTooOld(ua("Chrome/156.0.0.0 Electron/45.8.2 "))).toBe(false);
    expect([desktopVersion(at("1.32.3")), desktopVersion(ua("Chrome/156.0.0.0 "))]).toEqual(["1.32.3", null]);
  });

  it("names the app in the tray in both languages", () => {
    for (const l of ["en", "uk"]) expect(strings(l).over).toContain("{name}");
  });
});
