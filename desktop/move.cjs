/**
 * Moves the chats of another copy (started with Molfar-Vertep.bat, or a
 * portable one) into this program's own folder, and clears the old place.
 *
 * Nobody may lose a chat here, so:
 * - on another disk everything is copied beside the final place first and
 *   compared byte for byte; until then neither folder has changed;
 * - the last step is a short list of renames, written down before it starts,
 *   so one cut off by a power failure is finished at the next start;
 * - the old folder goes only after the engine has opened the new one, only if
 *   nothing in it changed since, and to the system's bin;
 * - an account this program already had is put aside, never mixed or deleted.
 */
"use strict";
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const fsp = fs.promises;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** What a copy keeps in its folder; the rest is the program. */
const ITEMS = ["data", "config.yaml", "certs"];
const STAGING = "chats-arriving";
/** What the old chats are called in the bin. Restored from there, it is a
 *  folder that can be moved in again. */
const OLD = "Molfar Vertep old chats";
/** The old folder's own note for Molfar-Vertep.bat: where the chats are now. */
const NOTE = "moved-to.txt";

class MoveError extends Error {
  /** code: "space" (need, free), "changed", "busy" or "inside" */
  constructor(code, more = {}) {
    super(code);
    Object.assign(this, { code, ...more });
  }
}

/** Every file, link and folder of a copy, except the lock of its last run.
 *  `onFile(n)` hears how many files were seen. */
async function listChats(home, onFile = () => {}) {
  const files = [];
  const dirs = [];
  const links = [];
  const queue = [];
  const add = async (rel) => {
    const s = await fsp.lstat(path.join(home, rel));
    if (s.isSymbolicLink()) links.push({ rel, to: await fsp.readlink(path.join(home, rel)) });
    else if (s.isDirectory()) {
      dirs.push(rel);
      queue.push(rel);
    } else if (s.isFile() && rel !== path.join("data", "engine.lock")) onFile(files.push({ rel, size: s.size, time: s.mtimeMs, atime: s.atimeMs }));
  };
  for (const item of ITEMS) if (fs.existsSync(path.join(home, item))) await add(item);
  while (queue.length) {
    const dir = queue.pop();
    await each(await fsp.readdir(path.join(home, dir)), (name) => add(path.join(dir, name)));
  }
  return { files, dirs, links, bytes: files.reduce((n, f) => n + f.size, 0) };
}

/** Runs `work` over a list, a few at a time; the first error stops it. */
async function each(list, work) {
  let next = 0;
  let failed = null;
  await Promise.all(Array.from({ length: Math.min(8, list.length) }, async () => {
    while (next < list.length && !failed) await work(list[next++]).catch((e) => (failed ??= e));
  }));
  // only now, when nothing is still writing
  if (failed) throw failed;
}

/** One short text for a whole folder: any file added, removed or written
 *  since gives another. */
function fingerprint({ files, dirs, links }) {
  const lines = [...files.map((f) => `f|${f.rel}|${f.size}|${f.time}`), ...dirs.map((d) => `d|${d}`), ...links.map((l) => `l|${l.rel}|${l.to}`)];
  return crypto.createHash("sha256").update(lines.sort().join("\n")).digest("hex");
}

async function hash(file) {
  const h = crypto.createHash("sha256");
  for await (const part of fs.createReadStream(file, { highWaterMark: 1 << 20 })) h.update(part);
  return h.digest("hex");
}

/** Copies a list of files beside the final place and compares each one. */
async function copyChats(from, to, list, onStep) {
  for (const dir of [...list.dirs].sort()) await fsp.mkdir(path.join(to, dir), { recursive: true });
  let [files, bytes] = [0, 0];
  const [allFiles, allBytes] = [list.files.length, list.bytes];
  await each(list.files, async (f) => {
    const [a, b] = [path.join(from, f.rel), path.join(to, f.rel)];
    await fsp.copyFile(a, b);
    if ((await hash(a)) !== (await hash(b))) throw new MoveError("changed", { file: f.rel });
    // a read-only file refuses a new date on Windows; the date is not worth a stop
    await fsp.utimes(b, f.atime / 1000, f.time / 1000).catch(() => {});
    files++;
    bytes += f.size;
    // a small file costs time too, not only its bytes
    onStep({ step: "copy", part: (bytes + files * 4096) / (allBytes + allFiles * 4096), files, allFiles, bytes, allBytes });
  });
  for (const l of list.links) {
    const inside = path.isAbsolute(l.to) && !path.relative(from, l.to).startsWith("..") && !path.isAbsolute(path.relative(from, l.to));
    await fsp.symlink(inside ? path.join(path.dirname(to), path.relative(from, l.to)) : l.to, path.join(to, l.rel), "junction");
  }
}

/** A rename that waits for a virus scanner to let go of the folder. */
async function rename(a, b) {
  for (let i = 0; ; i++) {
    try {
      return await fsp.rename(a, b);
    } catch (e) {
      if (!["EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e;
      if (i === 9) throw new MoveError("busy", { file: a });
      await sleep(300);
    }
  }
}

/** The written-down renames, each done or not: safe to run again after a cut.
 *  One that fails puts back what this run did; when even that fails, the
 *  error says `unfinished` and the plan must be kept. */
async function applyRenames(pairs) {
  const done = [];
  try {
    for (const [a, b] of pairs) {
      if (fs.existsSync(b) || !fs.existsSync(a)) continue;
      await fsp.mkdir(path.dirname(b), { recursive: true });
      await rename(a, b);
      done.push([a, b]);
    }
  } catch (e) {
    try {
      for (const [a, b] of done.reverse()) await rename(b, a);
    } catch {
      e.unfinished = true;
    }
    throw e;
  }
}

const inOrIs = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

/**
 * Moves the chats of `from` into `to`; both are folders that hold data/.
 *   write(plan)  keeps the plan (null forgets it) where a next start finds it
 *   onStep(s)    what is going on: { step: "count" | "copy" | "check", files,
 *                allFiles }, and while copying part (0..1), bytes, allBytes
 *   copy         copy even where a rename would do (tests)
 * Returns the plan. The old copy is still there when `plan.fingerprint` is
 * set: clearOld() takes it away once the engine has opened the new one.
 */
async function moveChats({ from, to, write, onStep = () => {}, copy = false }) {
  if (inOrIs(to, path.join(from, "data"))) throw new MoveError("inside");
  await fsp.mkdir(to, { recursive: true });
  const staging = path.join(to, STAGING);
  await fsp.rm(staging, { recursive: true, force: true });
  const had = hasChats(to);
  const stamp = path.join(to, `before-move-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}`);
  let aside = stamp;
  for (let i = 2; fs.existsSync(aside); i++) aside = `${stamp}-${i}`;
  // only what is there now: run again after a cut, a rename of something that
  // was not would take the chats that have just arrived
  const pairs = (a, b) => ITEMS.filter((item) => fs.existsSync(path.join(a, item))).map((item) => [path.join(a, item), path.join(b, item)]);
  const away = pairs(to, aside);
  const plan = { from, to, aside, had, fingerprint: null, renames: [...away, ...pairs(from, to)] };
  if (!copy && (await sameDisk(from, to))) {
    write(plan);
    try {
      await applyRenames(plan.renames);
    } catch (e) {
      if (!e.unfinished) {
        write(null);
        await fsp.rmdir(aside).catch(() => {}); // made for nothing
      }
      throw e;
    }
    return plan;
  }
  const list = await listChats(from, (files) => onStep({ step: "count", files }));
  const disk = await fsp.statfs(to);
  const free = disk.bavail * disk.bsize;
  // small files take a whole block each, and the system needs room to live
  const need = list.bytes + list.files.length * 4096 + 500e6;
  if (free < need) throw new MoveError("space", { need, free });
  try {
    await copyChats(from, staging, list, onStep);
    plan.fingerprint = fingerprint(list);
    const again = await listChats(from, (files) => onStep({ step: "check", files, allFiles: list.files.length }));
    if (fingerprint(again) !== plan.fingerprint) throw new MoveError("changed");
    plan.renames = [...away, ...pairs(staging, to)];
    write(plan);
    await applyRenames(plan.renames);
  } catch (e) {
    if (!e.unfinished) {
      write(null);
      await fsp.rm(staging, { recursive: true, force: true }).catch(() => {});
      await fsp.rmdir(aside).catch(() => {});
    }
    throw e;
  }
  await fsp.rm(staging, { recursive: true, force: true }).catch(() => {});
  return plan;
}

/** Is there anything of a person's in this folder? Without users.json too: a
 *  damaged one is renamed by hand, and the chats stay in data/users. */
function hasChats(home) {
  if (fs.existsSync(path.join(home, "data", "users.json"))) return true;
  try {
    return fs.readdirSync(path.join(home, "data", "users")).length > 0;
  } catch {
    return false;
  }
}

/** Can a folder be renamed from one place to the other? Asked with an empty
 *  one: disk numbers lie for network and linked folders. */
async function sameDisk(from, to) {
  const probe = path.join(from, `.move-${process.pid}`);
  const there = path.join(to, path.basename(probe));
  try {
    await fsp.mkdir(probe);
    await fsp.rename(probe, there);
    return true;
  } catch {
    return false;
  } finally {
    for (const dir of [probe, there]) await fsp.rmdir(dir).catch(() => {});
  }
}

/** Everything as before the move, for an engine that cannot open the chats in
 *  the new place (a newer version wrote them). Only before it ever did. */
async function undoMove(plan) {
  if (plan.fingerprint && !fs.existsSync(path.join(plan.from, "data", "users.json"))) throw new MoveError("changed");
  for (const [a, b] of [...plan.renames].reverse()) if (!fs.existsSync(a) && fs.existsSync(b)) {
    await fsp.mkdir(path.dirname(a), { recursive: true });
    await rename(b, a);
  }
  await fsp.rm(path.join(plan.to, STAGING), { recursive: true, force: true }).catch(() => {});
  await fsp.rmdir(plan.aside).catch(() => {});
}

/** The end of a move, once the engine has opened the chats in the new place.
 *  Returns "gone", "changed" (somebody used the old copy since: it stays), or
 *  the folder that the bin did not take (Windows: a path over 260 letters). */
async function clearOld(plan, trash) {
  // what this program had without an account: logs and empty folders
  if (!plan.had) await fsp.rm(plan.aside, { recursive: true, force: true }).catch(() => {});
  const old = path.join(plan.from, OLD);
  if (plan.fingerprint) {
    if (fs.existsSync(path.join(plan.from, "data", "users.json"))) {
      if (fingerprint(await listChats(plan.from)) !== plan.fingerprint) return "changed";
      if (fs.existsSync(old)) return "changed"; // left by an earlier move
    }
    // the first rename takes the chats out of use whole; the bin gets one folder
    await applyRenames(ITEMS.map((item) => [path.join(plan.from, item), path.join(old, item)]));
  }
  // the launcher keeps opening these chats instead of a new empty copy
  if (fs.existsSync(path.join(plan.from, "Molfar-Vertep.bat"))) {
    await fsp.mkdir(path.join(plan.from, "data"), { recursive: true });
    await fsp.writeFile(path.join(plan.from, "data", NOTE), `${plan.to}\r\n`);
  }
  // chats taken back from a folder they were put aside in leave it empty
  if (inOrIs(plan.from, plan.to)) await fsp.rmdir(plan.from).catch(() => {});
  if (plan.fingerprint && fs.existsSync(old)) await trash(old).catch(() => {});
  return plan.fingerprint && fs.existsSync(old) ? old : "gone";
}

/** Folders for chats put aside that hold nothing: tries that did not work
 *  left them (the test builds before 1.32.0). rmdir takes only an empty one. */
async function clearEmpty(home) {
  for (const name of await fsp.readdir(home).catch(() => [])) if (/^before-move-[\d-]+$/.test(name)) await fsp.rmdir(path.join(home, name)).catch(() => {});
}

module.exports = { clearEmpty, moveChats, clearOld, undoMove, applyRenames, hasChats, listChats, fingerprint, MoveError, NOTE, OLD };
