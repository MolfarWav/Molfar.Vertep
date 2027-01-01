/**
 * Unpacks the program's archive (a zip on Windows, a tar.gz elsewhere). Of the archive only the server, the libraries
 * beside it and the licences are written, flat in one folder. Every entry is checked first: one path or link that
 * leaves the archive's own folder refuses the whole archive.
 */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { unzipSync } from "fflate";

export interface ArchiveEntry { name: string; data: Uint8Array; /** the target of a symbolic link */ link?: string }

/** Nothing we unpack comes near this; a bomb does. */
const MAX_UNPACKED = 1024 * 1024 * 1024;

function safeName(name: string): string {
  const n = name.replace(/\\/g, "/").replace(/^(\.\/)+/, "");
  if (!n || n.startsWith("/") || /^[a-z]:/i.test(n) || n.includes("\0") || n.split("/").includes("..")) throw new Error(`the program's archive has a path outside its folder: ${name.slice(0, 80)}`);
  return n;
}
/** A link may only point at something inside the archive. */
function safeLink(name: string, target: string): string {
  const t = target.replace(/\\/g, "/");
  const to = path.posix.normalize(path.posix.join(path.posix.dirname(name), t));
  if (!t || t.startsWith("/") || /^[a-z]:/i.test(t) || t.includes("\0") || to === ".." || to.startsWith("../")) throw new Error(`the program's archive has a link outside its folder: ${name.slice(0, 80)}`);
  return to;
}

const text = (b: Uint8Array): string => {
  const end = b.indexOf(0);
  return new TextDecoder().decode(end < 0 ? b : b.subarray(0, end));
};

/** Files and symbolic links of a tar: ustar, GNU long names and pax paths. Folders are skipped, devices and hard links refused. */
export function readTar(tar: Uint8Array): ArchiveEntry[] {
  const out: ArchiveEntry[] = [];
  let long: { path?: string; link?: string } = {};
  for (let at = 0; at + 512 <= tar.length;) {
    const h = tar.subarray(at, at + 512);
    if (h.every((b) => b === 0)) break;
    const size = Number.parseInt(text(h.subarray(124, 136)).trim() || "0", 8);
    const sum = Number.parseInt(text(h.subarray(148, 156)).trim(), 8);
    let real = 0;
    for (let i = 0; i < 512; i++) real += i >= 148 && i < 156 ? 32 : (h[i] as number);
    if (real !== sum || !Number.isSafeInteger(size) || size < 0 || at + 512 + size > tar.length) throw new Error("the program's archive is damaged");
    const data = tar.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
    const type = String.fromCharCode(h[156] as number);
    if (type === "L") { long.path = text(data); continue; }
    if (type === "K") { long.link = text(data); continue; }
    if (type === "x") {
      const pax = new TextDecoder().decode(data);
      for (const m of pax.matchAll(/^\d+ (path|linkpath)=(.*)$/gm)) long[m[1] === "path" ? "path" : "link"] = m[2] as string;
      continue;
    }
    if (type === "g") continue;
    const prefix = text(h.subarray(257, 262)) === "ustar" ? text(h.subarray(345, 500)) : "";
    const raw = long.path ?? (prefix ? `${prefix}/` : "") + text(h.subarray(0, 100));
    const link = long.link ?? text(h.subarray(157, 257));
    long = {};
    if (type === "5") { if (raw.replace(/^\.?\/?$/, "")) safeName(raw); continue; }
    const name = safeName(raw);
    if (type === "2") out.push({ name, data: new Uint8Array(0), link: safeLink(name, link) });
    else if (type === "0" || type === "\0") out.push({ name, data });
    else throw new Error(`the program's archive has an entry of a kind it should not: ${name.slice(0, 80)}`);
  }
  return out;
}

function readZip(zip: Uint8Array): ArchiveEntry[] {
  let total = 0;
  const files = unzipSync(zip, {
    filter: (f) => {
      if (f.name.endsWith("/")) return false;
      safeName(f.name);
      total += f.originalSize;
      if (total > MAX_UNPACKED) throw new Error("the program's archive is too large");
      return true;
    },
  });
  return Object.entries(files).map(([name, data]) => ({ name: safeName(name), data }));
}

export function readArchive(file: string): ArchiveEntry[] {
  const bytes = fs.readFileSync(file);
  return file.endsWith(".zip") ? readZip(new Uint8Array(bytes)) : readTar(gunzipSync(bytes, { maxOutputLength: MAX_UNPACKED }));
}

const LIBRARY = /(\.dll|\.dylib|\.so(\.\d+)*|\.metallib|\.metal)$/i;
const LICENCE = /^(licen[sc]e|copying|notice)([-._][\w.-]*)?$/i;

/** Writes the program into `dir` and returns the name of the server's file there. */
export function unpackProgram(file: string, dir: string, windows = process.platform === "win32"): string {
  const entries = readArchive(file);
  const exe = windows ? "llama-server.exe" : "llama-server";
  const server = entries.find((e) => path.posix.basename(e.name) === exe && e.link === undefined);
  if (!server) throw new Error("the program's archive has no server in it");
  const home = path.posix.dirname(server.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const e of entries) {
    const base = path.posix.basename(e.name);
    const beside = path.posix.dirname(e.name) === home;
    if (!(e === server || (beside && LIBRARY.test(base)) || LICENCE.test(base))) continue;
    const to = path.join(dir, base);
    fs.rmSync(to, { force: true }); // never write through a link made by an earlier entry
    if (e.link !== undefined) {
      // a library's short name pointing at its full one, in the same folder; any other link is not needed
      if (beside && LIBRARY.test(base) && path.posix.dirname(e.link) === home) fs.symlinkSync(path.posix.basename(e.link), to);
      continue;
    }
    fs.writeFileSync(to, e.data, { mode: e === server ? 0o755 : 0o644 });
  }
  return exe;
}
