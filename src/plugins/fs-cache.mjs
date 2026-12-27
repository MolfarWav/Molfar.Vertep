// The guest-side fs cache of one plugin call (#741). Plain text, evaluated inside the QuickJS sandbox.
/**
 * The text of a file is remembered for the rest of one call (#741), inside the guest. Every host.fs call crosses into
 * the host and resolves the path (about 3 ms each), and a plugin that reads the same small file through several
 * helpers paid for it each time: Social's forum home read settings.json 33 times in one route. A write keeps the
 * written text, a writeBase64 or a remove forgets the path (a remove also what is under it, a path with ".." or the
 * root forgets everything), and letter case is ignored when forgetting, so Windows cannot keep a stale text. A
 * failed read is remembered as the same error. Nothing is kept past 64 MB. list, stat and readBase64 are not
 * remembered. A new call starts empty, so a change made by another call or out of band is seen in the next call.
 * Text that the sandbox worker puts in front of every call (`harnessCode`); test/plugin-fs-cache.test.ts runs it too.
 */
export const FS_CACHE_CODE = `function __withFsCache(h) {
  const raw = h && h.fs;
  if (!raw || typeof raw.read !== "function") return h;
  const memo = new Map();
  let size = 0;
  const LIMIT = 64 * 1024 * 1024;
  const norm = (p) => {
    const out = [];
    for (const s of String(p).split(/[\\\\/]+/)) {
      if (!s || s === ".") continue;
      if (s === "..") return "";
      out.push(s);
    }
    return out.join("/");
  };
  const keep = (k, v) => {
    if (!k) return;
    if (typeof v === "string") {
      if (size + v.length > LIMIT) return;
      size += v.length;
    }
    memo.set(k, v);
  };
  const drop = (p) => {
    const k = norm(p).toLowerCase();
    for (const key of Array.from(memo.keys())) {
      const low = key.toLowerCase();
      if (!k || low === k || low.startsWith(k + "/")) {
        const v = memo.get(key);
        if (typeof v === "string") size -= v.length;
        memo.delete(key);
      }
    }
  };
  const fs = {
    read(p) {
      const k = norm(p);
      const v = k ? memo.get(k) : undefined;
      if (typeof v === "string") return v;
      if (v && typeof v.e === "string") throw new Error(v.e);
      try {
        const t = raw.read(p);
        keep(k, t);
        return t;
      } catch (e) {
        if (k) memo.set(k, { e: String((e && e.message) || e) });
        throw e;
      }
    },
    readMany(ps) {
      if (!Array.isArray(ps)) return raw.readMany(ps);
      const keys = ps.map(norm);
      const need = [];
      const at = [];
      keys.forEach((k, i) => {
        if (!k || typeof memo.get(k) !== "string") {
          need.push(ps[i]);
          at.push(i);
        }
      });
      const got = need.length ? raw.readMany(need) : [];
      const out = keys.map((k) => (k ? memo.get(k) : undefined));
      at.forEach((i, j) => {
        out[i] = got[j];
        if (typeof got[j] === "string") keep(keys[i], got[j]);
      });
      return out;
    },
    write(p, c) {
      drop(p);
      const r = raw.write(p, c);
      if (typeof c === "string") keep(norm(p), c);
      return r;
    },
    writeBase64(p, b) {
      drop(p);
      return raw.writeBase64(p, b);
    },
    remove(...a) {
      drop(a[0]);
      return raw.remove(...a);
    },
    readBase64: (...a) => raw.readBase64(...a),
    list: (...a) => raw.list(...a),
    stat: (...a) => raw.stat(...a),
    get root() {
      return raw.root;
    },
  };
  return new Proxy(h, { get: (t, k) => (k === "fs" ? fs : t[k]) });
}`;
