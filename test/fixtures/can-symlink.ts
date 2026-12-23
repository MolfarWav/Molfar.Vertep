/**
 * May this account create symbolic links? Windows gives that right only to an administrator or with Developer Mode on
 * (EPERM otherwise), so the tests that plant one use `it.skipIf(!canSymlink)`. Everywhere else it is always true: a
 * failure to make a link there is a failure of the test, never a skip.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function probe(): boolean {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "can-symlink-"));
  try {
    fs.symlinkSync(path.join(dir, "target"), path.join(dir, "link"));
    return true;
  } catch {
    return false;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export const canSymlink: boolean = process.platform !== "win32" || probe();
