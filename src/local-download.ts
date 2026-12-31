/** Downloading the files of a model that runs on this computer: continued from where it stopped, checked by size and sha256. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export class JobAborted extends Error {}

/** How far a download is; `fetchFile` keeps it current. */
export interface DownloadProgress {
  doneBytes: number;
  totalBytes: number;
  /** The last 15 seconds, for the speed. */
  samples: { at: number; bytes: number }[];
}

export const sizeOf = (p: string): number => {
  try { return fs.statSync(p).size; } catch { return 0; }
};

export function dirBytes(dir: string): number {
  let total = 0;
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      total += e.isDirectory() ? dirBytes(p) : sizeOf(p);
    }
  } catch { /* gone */ }
  return total;
}

/** Bytes of a file that are already here, finished or not. */
export const bytesHere = (dest: string, size: number): number =>
  sizeOf(dest) === size ? size : Math.min(size, sizeOf(dest + ".part"));

/** Seconds left at the speed of the last samples; null while it is not known. */
export function etaOf(p: DownloadProgress): number | null {
  const first = p.samples[0];
  if (!first || p.samples.length < 2) return null;
  const dt = (Date.now() - first.at) / 1000;
  const speed = dt > 0 ? (p.doneBytes - first.bytes) / dt : 0;
  return speed > 0 ? Math.round((p.totalBytes - p.doneBytes) / speed) : null;
}

export async function fetchFile(o: { url: string; dest: string; name: string; size: number; progress: DownloadProgress; signal: AbortSignal; fetch: typeof fetch }): Promise<void> {
  const { dest, name, size, progress, signal } = o;
  if (sizeOf(dest) === size) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const part = dest + ".part";
  let have = sizeOf(part);
  if (have > size) { fs.rmSync(part, { force: true }); progress.doneBytes -= have; have = 0; }
  if (have < size) {
    const res = await o.fetch(o.url, { headers: have ? { range: `bytes=${have}-` } : {}, signal, redirect: "follow" });
    if ((res.status !== 200 && res.status !== 206) || !res.body) throw new Error(`${name}: the server answered ${res.status}`);
    if (res.status === 200 && have) { progress.doneBytes -= have; have = 0; } // the server ignored the range: start over
    const fh = await fs.promises.open(part, have ? "a" : "w");
    try {
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        await fh.write(chunk);
        have += chunk.length;
        progress.doneBytes += chunk.length;
        const now = Date.now();
        progress.samples.push({ at: now, bytes: progress.doneBytes });
        while (progress.samples.length > 1 && now - (progress.samples[0] as { at: number }).at > 15_000) progress.samples.shift();
      }
    } finally {
      await fh.close();
    }
  }
  if (signal.aborted) throw new JobAborted("cancelled");
  if (sizeOf(part) !== size) throw new Error(`${name}: the file came short (${sizeOf(part)} of ${size} bytes), try again to continue`);
  fs.renameSync(part, dest);
}

export function sha256Of(file: string, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash("sha256");
    const s = fs.createReadStream(file);
    s.on("data", (d) => { if (signal.aborted) { s.destroy(); reject(new JobAborted("cancelled")); } else h.update(d); });
    s.on("error", reject);
    s.on("end", () => resolve(h.digest("hex")));
  });
}
