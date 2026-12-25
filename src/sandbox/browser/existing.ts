/** Which files the sandbox's file system has, asked of it directly. The shell and python3
 *  are the command's to break; this is what a deletion is checked against. */
interface Lister {
  listDir(path: string): Promise<{ output: string }>;
}

/** `paths`: [name to answer with, absolute path in the sandbox]. One listing per folder. */
export async function existingPaths(session: Lister, paths: [string, string][]): Promise<string[]> {
  const folders = new Map<string, Set<string>>();
  const out: string[] = [];
  for (const [rel, abs] of paths) {
    const cut = abs.lastIndexOf("/");
    const dir = abs.slice(0, cut);
    let names = folders.get(dir);
    if (!names) {
      names = new Set((await session.listDir(dir)).output.split("\n"));
      folders.set(dir, names);
    }
    if (names.has(abs.slice(cut + 1))) out.push(rel);
  }
  return out;
}
