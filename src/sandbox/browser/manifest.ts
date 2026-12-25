/**
 * What the sandbox holds: a script that lists it, and the reader of its answer.
 *
 * The answer decides which of the user's files are deleted (a path that was there and is
 * not any more), so an answer that is not a complete list must never pass for an empty
 * one. python3 is one interpreter for the whole chat: a command that replaced `print` or
 * `os.stat` in it leaves the list empty while every file is still there.
 */

/** path -> [size, mtime in ns] for files, and every folder. */
export interface SandboxListing {
  files: Record<string, [number, number]>;
  dirs: string[];
}

/** `command`: past a shell function named python3. */
export const MANIFEST_PY = `command python3 - <<'PY'
import json, os
root = "/workspace"
out = {}
dirs = []
for dp, _dns, fns in os.walk(root):
    if dp != root:
        dirs.append(os.path.relpath(dp, root))
    for f in fns:
        p = os.path.join(dp, f)
        try:
            st = os.stat(p)
        except FileNotFoundError:
            continue
        out[os.path.relpath(p, root)] = [st.st_size, st.st_mtime_ns]
print(json.dumps({"files": out, "dirs": dirs, "end": len(out)}))
PY`;

/** The listing, or an error when the script failed or its answer is cut or missing. */
export function parseManifest(run: { exitCode: number | null; stdout: string }): SandboxListing {
  if (run.exitCode !== 0) throw new Error("could not list the sandbox's files (python3 failed in it)");
  let v: { files?: unknown; dirs?: unknown; end?: unknown } | null;
  try {
    v = JSON.parse(run.stdout.trim().split("\n").pop() ?? "") as typeof v;
  } catch {
    v = null;
  }
  if (!v || typeof v !== "object" || !v.files || typeof v.files !== "object" || !Array.isArray(v.dirs) || v.end !== Object.keys(v.files).length) {
    throw new Error("could not list the sandbox's files (python3 gave no complete list)");
  }
  return { files: v.files as SandboxListing["files"], dirs: v.dirs.filter((d): d is string => typeof d === "string") };
}
