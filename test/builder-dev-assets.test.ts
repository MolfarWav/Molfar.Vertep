// The dev builder's hot updates when an emitted file changes: a picture an app
// imports, links from CSS or index.html, or uses inside a worker. Its dist name
// is a content hash, so the page must be given the new name and the new bytes.
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as esbuild from "esbuild";
import { createContext } from "../src/builder/context.js";
import { DevSession, type DevOutput } from "../src/builder/dev.js";
import { appFsOps } from "../src/builder/server.js";

let dir = "";
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "builder-assets-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

const sheets = Object.fromEntries(
  ["index.css", "theme.css", "preflight.css", "utilities.css"].map((n) => [n, fs.readFileSync(path.resolve("node_modules/tailwindcss", n), "utf8")]),
);

async function devApp(files: Record<string, string>) {
  const appDir = path.join(dir, "apps", "a");
  const write = (rel: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(appDir, rel)), { recursive: true });
    fs.writeFileSync(path.join(appDir, rel), text);
  };
  for (const [rel, text] of Object.entries(files)) write(rel, text);
  const ctx = await createContext(async (ops) => appFsOps(path.join(dir, "apps"), "a", ops), { esbuild, tailwindSheets: sheets }, "development");
  const dev = new DevSession(ctx, null);
  const full = await dev.full();
  return { dev, full, write, mv: (from: string, to: string) => fs.renameSync(path.join(appDir, from), path.join(appDir, to)) };
}

const hotText = (out: DevOutput) => out.files.find((f) => f.path === out.hot?.file)?.contents ?? "";
const copyOf = (out: DevOutput, from: string) => out.copies.find((c) => c.from === from)?.to;

const html = '<script type="module" src="/src/main.ts"></script>';

/** The picture changes: the update must send it under a new name, and name it. */
async function expectNewPicture(app: Awaited<ReturnType<typeof devApp>>, from = "src/pic.png") {
  const old = copyOf(app.full, from);
  expect(old).toBeDefined();
  app.write(from, "SECOND");
  const out = await app.dev.update([from]);
  expect(out.errors).toEqual([]);
  const next = copyOf(out, from);
  expect(next).toBeDefined();
  expect(next).not.toBe(old);
  expect(hotText(out)).toContain(next!.split("/").pop()!);
}

describe("dev builder: a changed picture", () => {
  for (const [name, main] of [
    ["imported", 'import url from "./pic.png";\nconsole.log(url);\n'],
    ["imported with ?url", 'import url from "./pic.png?url";\nconsole.log(url);\n'],
    ["named by new URL()", 'export const url = new URL("./pic.png", import.meta.url);\n'],
    ["matched by import.meta.glob", 'console.log(import.meta.glob("./*.png", { eager: true }));\n'],
  ]) {
    it(`${name} gets a new dist name and is copied again`, async () => {
      await expectNewPicture(await devApp({ "index.html": html, "src/main.ts": main!, "src/pic.png": "FIRST" }));
    }, 30_000);
  }

  it("linked by url() in a stylesheet gets a new dist name", async () => {
    await expectNewPicture(
      await devApp({
        "index.html": html,
        "src/main.ts": 'import "./a.css";\n',
        "src/a.css": ".x { background: url(./pic.png) }\n",
        "src/pic.png": "FIRST",
      }),
    );
  }, 30_000);

  it("imported by a worker gets a new dist name", async () => {
    const app = await devApp({
      "index.html": html,
      "src/main.ts": 'import W from "./w?worker";\nnew W();\n',
      "src/w.ts": 'import url from "./pic.png";\npostMessage(url);\n',
      "src/pic.png": "FIRST",
    });
    const old = copyOf(app.full, "src/pic.png");
    app.write("src/pic.png", "SECOND");
    const out = await app.dev.update(["src/pic.png"]);
    expect(copyOf(out, "src/pic.png")).toBeDefined();
    expect(copyOf(out, "src/pic.png")).not.toBe(old);
    // the worker's own file is rebuilt around the new name
    expect(out.files.some((f) => f.path.startsWith("assets/w-") && f.contents.includes(copyOf(out, "src/pic.png")!.split("/").pop()!))).toBe(true);
  }, 30_000);

  it("shown by index.html rebuilds the page, which names it", async () => {
    const app = await devApp({
      "index.html": `<img src="/src/pic.png">${html}`,
      "src/main.ts": 'console.log("main");\n',
      "src/pic.png": "FIRST",
    });
    const old = copyOf(app.full, "src/pic.png");
    app.write("src/pic.png", "SECOND");
    const out = await app.dev.update(["src/pic.png"]);
    const next = copyOf(out, "src/pic.png");
    expect(next).toBeDefined();
    expect(next).not.toBe(old);
    expect(out.files.find((f) => f.path === "index.html")?.contents).toContain(next!);
  }, 30_000);

  it("inside a directory that was swapped, reported by its own path only, is taken afresh", async () => {
    const app = await devApp({
      "index.html": html,
      "src/main.ts": 'import url from "./art/pic.png";\nconsole.log(url);\n',
      "src/art/pic.png": "FIRST",
      "src/next/pic.png": "SECOND",
    });
    const old = copyOf(app.full, "src/art/pic.png");
    app.mv("src/art", "src/old");
    app.mv("src/next", "src/art");
    const out = await app.dev.update(["src/art"]);
    expect(copyOf(out, "src/art/pic.png")).toBeDefined();
    expect(copyOf(out, "src/art/pic.png")).not.toBe(old);
  }, 30_000);
});
