/**
 * Molfar Vertep app bridge host — runs in the shell (and the standalone app
 * page). Owns the session, embeds app iframes as `sandbox="allow-scripts ..."`
 * (opaque origin), and answers their bridge messages. Every request is
 * validated here: an app may reach its own API and a fixed set of product
 * surfaces, never the agent, the shell, settings control, MCP control or
 * admin routes.
 */
(function () {
  "use strict";
  var CH = (window.MolfarBridgeHost = window.MolfarBridgeHost || {});

  var frames = new Map(); // contentWindow -> { appId, username, nonce }
  var wsClients = new Map(); // "<appId>\n<wsId>" -> WebSocket
  var MAX_BODY = 64 * 1024 * 1024;

  /** Sockets are owned by the frame that opened them: ids are chosen by the
   *  app, so a shared map would let one app send on or close another's. */
  function wsKey(appId, wsId) {
    return appId + "\n" + String(wsId);
  }

  function randomNonce() {
    var bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, "0");
    return s;
  }
  function bytesToB64(bytes) {
    var s = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function textToB64(text) { return bytesToB64(new TextEncoder().encode(text)); }

  /** What an app may ask for. Everything else 403s here, before any fetch.
   *  `trusted` = an app the engine itself ships; only it may WRITE engine-wide
   *  model settings (the studio surfaces context/pricing/embedding config in
   *  its own settings UI). Everything else is read-only or generation. */
  function allowedRequest(appId, method, path, trusted) {
    var own = "/v1/apps/" + appId;
    if (path.indexOf(own + "/") === 0) {
      // the app's own API — but never the engine's management of the app.
      // The router decodes %xx before matching, so %74ree IS tree: compare
      // the decoded segments, and refuse one that does not decode.
      var segments;
      try { segments = decodeURIComponent(path.slice((own + "/").length)).split("/").filter(Boolean); } catch { return false; }
      var head = segments[0];
      // Management is blocked by its exact shape, plus the two whole
      // subtrees (plugins/, build/). An app route that merely shares a first
      // segment — /export/backup — is the app's own API, not the engine's.
      var subtree = head === "plugins" || head === "build" || head === "reads" || head === "media-hosts";
      if (MANAGEMENT_HEADS.has(head) && (subtree || segments.length === 1)) return false;
      // which engine MCP servers an app may call is the user's decision; an
      // imported app switching them on for itself would hand itself tools
      if (head === "mcp" && method !== "GET" && trusted !== true) return false;
      return true;
    }
    if (method === "GET") {
      if (path === "/v1/models" || path.indexOf("/v1/models/") === 0) return true;
      if (path === "/v1/images/models") return true;
      if (path === "/v1/embeddings/config") return true;
      if (path === "/v1/audio/voices") return true;
      // TTS endpoint LISTING only; management (where a stored key could be
      // redirected) is shell settings business
      if (path === "/v1/audio/speech/endpoints") return true;
      // read-only catalogs the app renders (no keys, no control)
      if (path === "/v1/settings/connections" || path === "/v1/settings/providers" || path === "/v1/plugins") return true;
      if (path === "/v1/assets" || path.indexOf("/v1/assets/") === 0) return true;
      // the shipped place icons of the Roleplay map: public art, read-only
      if (path === "/v1/place-icons" || path.indexOf("/v1/place-icons/") === 0) return true;
      // the shipped map packs of the places map: public art, read-only
      if (path === "/v1/map-packs" || path.indexOf("/v1/map-packs/") === 0) return true;
    }
    // generation the app makes on the user's behalf, and its own asset uploads
    // paid generation (images, speech) is open to every app by design: it
    // rides the user's own provider connection and there is no per-app budget
    if (method === "POST" && (path === "/v1/images" || path === "/v1/audio/speech")) return true;
    if (method === "PUT" && (path === "/v1/assets" || path.indexOf("/v1/assets/") === 0)) return true;
    // engine-wide settings writes: shipped apps only
    if (trusted === true) {
      if (method === "PUT" && (path === "/v1/models/context" || path === "/v1/models/pricing" || path === "/v1/models/params" || path === "/v1/models/favorites" || path === "/v1/embeddings/config")) return true;
      if (method === "POST" && path === "/v1/embeddings/probe") return true;
    }
    return false;
  }
  var MANAGEMENT_HEADS = new Set(["tree", "plugins", "rev", "updates", "update", "install", "dev", "build", "activate", "rename", "export", "exports", "reads", "frame-seed", "media-hosts", "shell-access"]);

  /** Bus events a frame may receive. The engine broadcasts every user-scope
   *  event on /v1/ws; without this filter an app would read the agent's
   *  stream, other apps' generations and cross-app data-change pings. Frames
   *  get their own app's events plus hello (its build stamp reloads stale
   *  tabs); model-catalog pings only reach the shipped app that renders it. */
  function eventAllowed(appId, trusted, raw) {
    var frame;
    try {
      frame = JSON.parse(raw);
    } catch {
      return false;
    }
    if (!frame || typeof frame.type !== "string") return false;
    if (frame.type === "hello") return true;
    var payload = frame.payload || {};
    // app_built drives the dev runtime's hot updates (src/builder/browser/runtime.ts);
    // plugin_event carries what the app's own timers returned
    if (frame.type === "look_changed" || frame.type === "app_stream" || frame.type === "app_changed" || frame.type === "app_built" || frame.type === "plugin_event") {
      return payload.app === appId;
    }
    if (frame.type === "connections_changed") return trusted === true;
    return false;
  }

  var FORWARD_HEADERS = new Set(["content-type", "accept", "accept-language", "range", "cache-control", "if-none-match"]);

  function send(source, msg, transfer) {
    try { source.postMessage(msg, "*", transfer || []); } catch { /* frame gone */ }
  }

  function handleFetch(record, source, d) {
    var method = typeof d.method === "string" ? d.method.toUpperCase() : "GET";
    var url;
    try { url = new URL(d.url, location.origin); } catch { url = null; }
    if (!url || url.origin !== location.origin || !allowedRequest(record.appId, method, url.pathname, record.trusted)) {
      send(source, { __molfar: 1, type: "fetch-error", id: d.id, error: "blocked by the app sandbox: " + String(d.url) });
      return;
    }
    var headers = {};
    (Array.isArray(d.headers) ? d.headers : []).forEach(function (pair) {
      if (!Array.isArray(pair) || pair.length !== 2) return;
      var k = String(pair[0]).toLowerCase();
      if (FORWARD_HEADERS.has(k)) headers[k] = String(pair[1]);
    });
    // the engine refuses app-management routes to anything carrying this
    // (a second lock behind allowedRequest); frames cannot set or drop it
    headers["x-molfar-app"] = record.appId;
    var body = typeof d.body === "string" ? b64ToBytes(d.body) : undefined;
    if (body && body.byteLength > MAX_BODY) {
      send(source, { __molfar: 1, type: "fetch-error", id: d.id, error: "request body too large" });
      return;
    }
    fetch(url.toString(), {
      method: method,
      headers: headers,
      body: body && method !== "GET" && method !== "HEAD" ? body : undefined,
      credentials: "same-origin",
      // the allowlist judged THIS url; a redirect must not carry the
      // session somewhere it never looked at
      redirect: "error",
    }).then(function (res) {
      return res.arrayBuffer().then(function (buf) {
        var outHeaders = [];
        res.headers.forEach(function (v, k) {
          if (k === "set-cookie") return;
          outHeaders.push([k, v]);
        });
        // the bytes themselves, transferred (no copy, no base64): a large
        // file (a card with an image pack) would otherwise be held three times
        send(source, {
          __molfar: 1,
          type: "fetch-result",
          id: d.id,
          status: res.status,
          statusText: res.statusText,
          headers: outHeaders,
          body: buf.byteLength ? buf : null,
        }, buf.byteLength ? [buf] : []);
      });
    }).catch(function (e) {
      send(source, { __molfar: 1, type: "fetch-error", id: d.id, error: String((e && e.message) || e) });
    });
  }

  /** Shell actions an app may ask for (`window.molfarShell` in the frame).
   *  Trusted apps, and the ones the user opened these to (#783); returns the cleaned request or null. The shell's
   *  handler (CH.onShellRequest) adds the rest: the app's tab must be the one
   *  on screen, and Molfar only gets an unsent draft. */
  var SHELL_TEXT_MAX = 4000;
  var SHELL_APP_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
  var SHELL_SETTINGS_TABS = ["api", "models", "memory", "backup"];
  /** Control characters (a run of them) become one space; the ends are trimmed. A loop, not a regex: the linter forbids control characters in one. */
  function plainLine(str) {
    var out = "";
    var gap = false;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 32 || c === 127) {
        if (!gap) out += " ";
        gap = true;
      } else {
        out += str.charAt(i);
        gap = false;
      }
    }
    return out.trim();
  }
  var NOTICE_PICTURE_MAX = 200000;
  var NOTICE_PICTURE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  function shellRequest(trusted, d) {
    if (trusted !== true || !d || typeof d.op !== "string") return null;
    if (d.op === "ask-molfar") {
      return typeof d.text === "string" && d.text.trim() && d.text.length <= SHELL_TEXT_MAX ? { op: "ask-molfar", text: d.text } : null;
    }
    if (d.op === "apps") return { op: "apps" };
    // Home (the launcher): where an app's details and its access settings live (#310)
    if (d.op === "open-home") return { op: "open-home" };
    if (d.op === "open-app") {
      if (typeof d.appId !== "string" || !SHELL_APP_ID.test(d.appId)) return null;
      if (d.view == null) return { op: "open-app", appId: d.appId };
      // a view to hand the opened app: a short name by the same rule as the names apps declare (a letter first, then
      // letters, digits, dashes, 32 at most). An app uses it as the short id of work handed over from another app.
      return typeof d.view === "string" && VIEW_NAME.test(d.view) ? { op: "open-app", appId: d.appId, view: d.view } : null;
    }
    // Settings > API connections, on one model's panel when a "<provider>/<model>" ref is given; or
    // (0.9.5) one of the few tabs an app may point at
    if (d.op === "open-settings") {
      if (d.tab != null) return SHELL_SETTINGS_TABS.indexOf(d.tab) >= 0 && d.model == null ? { op: "open-settings", tab: d.tab } : null;
      if (d.model == null || d.model === "") return { op: "open-settings" };
      return typeof d.model === "string" && d.model.length <= 300 && /^[^\s/]+\/\S+$/.test(d.model) ? { op: "open-settings", model: d.model } : null;
    }
    // the shell's interface language (0.9.5), so an app can start in it
    if (d.op === "locale") return { op: "locale" };
    // something waits for the user (#310): a number for the app's tab and/or a short message. Plain text, capped; the
    // shell decides whether and how it is shown (the user's switch per app, the window's state).
    if (d.op === "notify") {
      var count = d.count == null ? null : d.count;
      if (count !== null && !(typeof count === "number" && Number.isInteger(count) && count >= 0 && count <= 999)) return null;
      var title = d.title == null ? "" : d.title;
      var text = d.text == null ? "" : d.text;
      if (typeof title !== "string" || typeof text !== "string" || title.length > 80 || text.length > 200) return null;
      title = plainLine(title);
      text = plainLine(text);
      if (count === null && !text) return null;
      // a small picture beside the message, as bytes: an address would let a message load something from elsewhere
      var picture = d.picture == null ? "" : d.picture;
      if (typeof picture !== "string" || picture.length > NOTICE_PICTURE_MAX || (picture && !NOTICE_PICTURE.test(picture))) return null;
      var notice = { op: "notify", count: count, title: title, text: text };
      if (picture) notice.picture = picture;
      return notice;
    }
    return null;
  }

  /** What an app in a window over the others may ask of that window: its size, which parts of it catch clicks, to follow
   *  the pointer, to open the app itself or to go away. Numbers in fixed ranges, nothing else; the desktop app checks them
   *  again (desktop/lib.cjs). Answered only on the page of such a window, for any app: it is the app's own window. */
  function overRequest(d) {
    var whole = function (v, max) { return typeof v === "number" && v >= 0 && v <= max ? Math.round(v) : -1; };
    var req = {};
    if (d.size != null) {
      if (!Array.isArray(d.size) || d.size.length !== 2) return null;
      req.size = [whole(d.size[0], 4000), whole(d.size[1], 4000)];
      if (req.size.indexOf(-1) >= 0) return null;
    }
    if (d.shape != null) {
      if (!Array.isArray(d.shape) || d.shape.length > 96) return null;
      req.shape = [];
      for (var i = 0; i < d.shape.length; i++) {
        var r = d.shape[i];
        if (!Array.isArray(r) || r.length !== 4) return null;
        r = r.map(function (v) { return whole(v, 4000); });
        if (r.indexOf(-1) >= 0) return null;
        req.shape.push(r);
      }
    }
    if (typeof d.drag === "boolean") req.drag = d.drag;
    if (d.act === "open" || d.act === "close") req.act = d.act;
    return Object.keys(req).length ? req : null;
  }

  function handleShell(record, source, d) {
    function reply(ok, data) {
      send(source, ok ? { __molfar: 1, type: "shell-result", id: d.id, data: data === undefined ? null : data }
        : { __molfar: 1, type: "shell-error", id: d.id, error: String(data) });
    }
    if (d.op === "over") {
      var wish = overRequest(d);
      if (!wish || typeof CH.onOver !== "function") return reply(false, "this page is not a window over others");
      return reply(true, CH.onOver(wish));
    }
    // an app's own small window, which its manifest declares: any app may ask, the shell decides (only after a click)
    var req = d.op === "can-over" || d.op === "open-over" ? { op: d.op } : shellRequest(record.trusted || record.shell() === true, d);
    if (!req) return reply(false, "not allowed for this app");
    var handler = CH.onShellRequest;
    if (typeof handler !== "function") return reply(false, "the shell does not offer this");
    Promise.resolve()
      .then(function () { return handler(record.appId, req); })
      .then(function (data) { reply(true, data); }, function (e) { reply(false, (e && e.message) || "refused"); });
  }

  /** A link the app wants in a new tab (see app-bridge.js): only another
   *  site over http(s), only right after a click, and never an engine page. */
  function handleOpenExternal(d) {
    var url;
    try { url = new URL(String(d.url), location.href); } catch { return; }
    if ((url.protocol !== "http:" && url.protocol !== "https:") || url.origin === location.origin || url.href.length > 2048) return;
    if (typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.isActive) return;
    window.open(url.href, "_blank", "noopener,noreferrer");
  }

  function wsAllowed(path) {
    return path === "/v1/ws" || path.indexOf("/v1/ws?") === 0;
  }

  function handleWsOpen(record, source, d) {
    var url;
    try { url = new URL(d.url, location.origin); } catch { url = null; }
    if (!url || url.origin !== location.origin || !wsAllowed(url.pathname + url.search)) {
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "error" });
      return;
    }
    var ws;
    try { ws = new WebSocket(url.toString(), d.protocols && d.protocols.length ? d.protocols : undefined); }
    catch {
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "error" });
      return;
    }
    var ownKey = wsKey(record.appId, d.wsId);
    wsClients.set(ownKey, ws);
    ws.binaryType = "arraybuffer";
    ws.onopen = function () {
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "open", protocol: ws.protocol });
    };
    // /v1/ws carries the whole user event bus: only this app's events pass
    ws.onmessage = function (ev) {
      if (typeof ev.data !== "string" || !eventAllowed(record.appId, record.trusted === true, ev.data)) return;
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "message", data: ev.data, binary: false });
    };
    ws.onclose = function (ev) {
      wsClients.delete(ownKey);
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "close", code: ev.code, reason: ev.reason });
    };
    ws.onerror = function () {
      send(source, { __molfar: 1, type: "ws-event", wsId: d.wsId, event: "error" });
    };
  }

  function storageKey(username, appId) {
    return "molfar.app-storage." + username + "." + appId;
  }
  /** Where 1.7.x and older kept an app's storage. It is read when the new
   *  key is empty and removed on the first write under the new one, so no
   *  app loses what it saved (#66). */
  function legacyStorageKey(username, appId) {
    return "chrysalis.app-storage." + username + "." + appId;
  }
  function readStorage(username, appId) {
    try {
      var raw = localStorage.getItem(storageKey(username, appId)) || localStorage.getItem(legacyStorageKey(username, appId));
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object") {
        if (!parsed.local) parsed.local = {};
        if (!parsed.session) parsed.session = {};
        return parsed;
      }
    } catch { /* fall through */ }
    return { local: {}, session: {} };
  }
  /** false when the browser refused the write (its quota is spent). */
  function writeStorage(username, appId, store) {
    try {
      localStorage.setItem(storageKey(username, appId), JSON.stringify(store));
      try { localStorage.removeItem(legacyStorageKey(username, appId)); } catch { /* keep it */ }
      return true;
    } catch {
      return false;
    }
  }
  /** Writes the shell refused (the app's share or the browser's quota). The app's
   *  frame keeps them in memory and in its URL hash, which a full reload of the
   *  shell throws away; this copy lives in sessionStorage (its own quota, kept
   *  across a reload of the tab, gone when the tab closes) and seeds the next
   *  frame, which then lists them as unsaved again. */
  function overflowKey(username, appId) {
    return "molfar.app-unsaved." + username + "." + appId;
  }
  function readOverflow(username, appId) {
    try {
      var parsed = JSON.parse(sessionStorage.getItem(overflowKey(username, appId)) || "null");
      if (parsed && typeof parsed === "object") {
        if (!parsed.local || typeof parsed.local !== "object") parsed.local = {};
        if (!parsed.session || typeof parsed.session !== "object") parsed.session = {};
        return parsed;
      }
    } catch { /* no sessionStorage, or damaged: no copy */ }
    return { local: {}, session: {} };
  }
  function writeOverflow(username, appId, overflow) {
    try {
      if (!Object.keys(overflow.local).length && !Object.keys(overflow.session).length) sessionStorage.removeItem(overflowKey(username, appId));
      else sessionStorage.setItem(overflowKey(username, appId), JSON.stringify(overflow));
    } catch { /* its quota is spent too: the frame's own copy is all there is */ }
  }
  /** Keep the shell's overflow copy in step with one storage op's outcome. */
  function trackOverflow(record, d, result) {
    var which = d.which === "session" ? "session" : "local";
    var overflow = readOverflow(record.username, record.appId);
    var before = JSON.stringify(overflow);
    if (d.op === "set" && typeof d.key === "string") {
      if (result.accepted) delete overflow[which][d.key];
      else overflow[which][d.key] = { value: String(d.value), reason: result.reason };
    } else if (d.op === "remove" && typeof d.key === "string") delete overflow[which][d.key];
    else if (d.op === "clear" && result.accepted) overflow[which] = {};
    if (JSON.stringify(overflow) !== before) writeOverflow(record.username, record.appId, overflow);
  }

  /** One app's storage share of the shell origin's quota. localStorage is
   *  one budget for the shell and every app; an app filling it would break
   *  everyone else's saves. */
  var MAX_APP_STORAGE = 2 * 1024 * 1024;
  /** The most the frame's snapshot may carry once refused drafts are added. */
  var MAX_SEED = 1.5 * 1024 * 1024;
  /** The longest frame URL every browser opens. Firefox refuses a URL over
   *  1,048,576 characters (network.standard-url.max-length): the frame stays
   *  blank with nothing in the console. Chromium takes 2 MB. A snapshot that
   *  would make the URL longer goes through the engine instead (#755). */
  var MAX_FRAME_URL = 960 * 1024;
  /** Apply one storage write; the frame learns the outcome (storage-ack) so
   *  a refused draft is not shown as saved. */
  function handleStorage(record, source, d) {
    var store = readStorage(record.username, record.appId);
    var ns = d.which === "session" ? store.session : store.local;
    var result = { accepted: true, reason: null };
    if (d.op === "set" && typeof d.key === "string") {
      var prev = Object.prototype.hasOwnProperty.call(ns, d.key) ? ns[d.key] : undefined;
      ns[d.key] = String(d.value);
      if (JSON.stringify(store).length > MAX_APP_STORAGE) {
        if (prev === undefined) delete ns[d.key]; else ns[d.key] = prev;
        result = { accepted: false, reason: "app-share-full" };
      }
    }
    else if (d.op === "remove" && typeof d.key === "string") delete ns[d.key];
    else if (d.op === "clear") store[d.which === "session" ? "session" : "local"] = {};
    if (result.accepted && !writeStorage(record.username, record.appId, store)) result = { accepted: false, reason: "browser-quota" };
    trackOverflow(record, d, result);
    // a frame seeded through the engine reloads itself from the engine's copy
    if (record.seeded) refreshSeed(record);
    // an older bridge (a page cached across an update) sends no opId and expects no answer
    if (typeof d.opId === "number") {
      send(source, {
        __molfar: 1, type: "storage-ack", opId: d.opId, op: d.op,
        which: d.which === "session" ? "session" : "local",
        key: typeof d.key === "string" ? d.key : null, accepted: result.accepted, reason: result.reason,
      });
    }
  }

  /** The shell's colour theme as an app may see it: the theme's id, its scheme ("dark" or "light") and, for a
   *  custom theme, its colours (hex values only). Read from the same keys the shell's theme module writes
   *  (client/src/theme.ts). Pure data: it gives an app no access to anything. */
  var HEX = /^#[0-9a-f]{3,8}$/i;
  function shellTheme() {
    var id = "vertep";
    var scheme = "dark";
    var vars = null;
    try {
      id = String(localStorage.getItem("molfar-theme") || "vertep").slice(0, 80);
      if (id === "light") scheme = "light";
      else if (id !== "vertep" && id !== "dark") {
        scheme = localStorage.getItem("molfar-theme-scheme") === "light" ? "light" : "dark";
        var raw = JSON.parse(localStorage.getItem("molfar-theme-vars") || "null");
        if (raw && typeof raw === "object") {
          vars = {};
          var n = 0;
          Object.keys(raw).forEach(function (k) {
            if (n < 60 && /^[a-z][a-z0-9-]{0,40}$/.test(k) && typeof raw[k] === "string" && HEX.test(raw[k])) { vars[k] = raw[k]; n++; }
          });
        }
      }
    } catch (err) { /* blocked or unreadable site data: the default theme */ }
    return { id: id, scheme: scheme, vars: vars };
  }

  window.addEventListener("message", function (e) {
    var record = frames.get(e.source);
    if (!record) return;
    var d = e.data;
    if (!d || (d.__molfar !== 1 && d.__chrysalis !== 1)) return;
    if (d.type === "hello") {
      record.helloed = true;
      // the shell's copy of the app's storage rides along: a frame that
      // reloaded itself from an older hash snapshot catches up with it
      var init = { __molfar: 1, type: "init", nonce: record.nonce, storage: readStorage(record.username, record.appId), theme: shellTheme() };
      var waiting = takeView(record.appId);
      if (waiting) init.view = waiting;
      send(e.source, init);
      return;
    }
    // storage is accepted BEFORE the handshake: a write followed immediately
    // by a reload must not die in the frame's queue (see app-bridge.js). The
    // registered source window is the gate, and storage carries no authority
    // beyond the app's own data, so the nonce adds nothing here.
    if (d.type === "storage") {
      handleStorage(record, e.source, d);
      return;
    }
    // the frame was opened with a seed the engine no longer has (it restarted):
    // it stopped before the app ran, so the shell seeds it again and reopens it.
    // Twice in a minute is the most; after that the hash is all it gets.
    if (d.type === "seed-missing") {
      var now = Date.now();
      record.seedMisses = (record.seedMisses || []).filter(function (t) { return now - t < 60000; });
      record.seedMisses.push(now);
      if (record.iframe) CH.loadFrame(record.iframe, record.appId, record.username, record.seedMisses.length > 2);
      return;
    }
    if (d.nonce !== record.nonce) return;
    if (d.type === "fetch") handleFetch(record, e.source, d);
    else if (d.type === "shell") handleShell(record, e.source, d);
    else if (d.type === "open-external") handleOpenExternal(d);
    else if (d.type === "ws-open") handleWsOpen(record, e.source, d);
    else if (d.type === "ws-send") {
      var ws = wsClients.get(wsKey(record.appId, d.wsId));
      if (ws && ws.readyState === 1) ws.send(d.binary ? b64ToBytes(d.data) : d.data);
    } else if (d.type === "ws-close") {
      var closing = wsClients.get(wsKey(record.appId, d.wsId));
      if (closing) { wsClients.delete(wsKey(record.appId, d.wsId)); try { closing.close(d.code, d.reason); } catch { /* already closed */ } }
    }
  });

  /** This app's storage as a starting frame sees it: the shell's copy plus the
   *  drafts the shell refused, marked unsaved. */
  function seedStore(username, appId) {
    var store = readStorage(username, appId);
    // a draft the shell refused before a full reload of the shell comes back
    // in the snapshot as the frame's own value, listed unsaved
    var overflow = readOverflow(username, appId);
    ["local", "session"].forEach(function (w) {
      Object.keys(overflow[w]).forEach(function (k) {
        var item = overflow[w][k];
        if (!item || typeof item.value !== "string") return;
        // a draft that would make the snapshot too big stays in the frame's memory only
        if (JSON.stringify(store).length + item.value.length > MAX_SEED) return;
        store[w][k] = item.value;
        if (!store.unsaved) store.unsaved = { local: {}, session: {} };
        store.unsaved[w][k] = typeof item.reason === "string" ? item.reason : "refused";
      });
    });
    return store;
  }
  function frameBase(appId, username) {
    return "/app/" + encodeURIComponent(username) + "/" + encodeURIComponent(appId) + "/";
  }

  /** Build the frame URL: user-scoped public path plus this app's storage
   *  snapshot in the hash (the frame cannot read the shell's storage). Past
   *  MAX_FRAME_URL use loadFrame, which seeds the frame through the engine. */
  CH.frameSrc = function (appId, username) {
    return frameBase(appId, username) + "#__storage=" + encodeURIComponent(textToB64(JSON.stringify(seedStore(username, appId))));
  };

  /** Hand the engine this app's snapshot; it answers with the token the frame
   *  URL carries. The engine keeps it in memory, for this user only. */
  function putSeed(appId, username) {
    return fetch("/v1/apps/" + encodeURIComponent(appId) + "/frame-seed", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(seedStore(username, appId)),
      credentials: "same-origin",
    }).then(function (r) {
      if (!r.ok) throw new Error("frame seed: HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || typeof j.token !== "string") throw new Error("frame seed: no token");
      return j.token;
    });
  }
  /** Keep the engine's copy current after each write, one request at a time:
   *  the frame's own reload (a rebuild landing) starts from it. A write that
   *  lands during a request is carried by the next one. */
  function refreshSeed(record) {
    if (record.seedBusy) { record.seedAgain = true; return; }
    record.seedBusy = true;
    putSeed(record.appId, record.username).catch(function () { /* the shell's copy settles it after the handshake */ }).then(function () {
      record.seedBusy = false;
      if (record.seedAgain) { record.seedAgain = false; refreshSeed(record); }
    });
  }
  /** Open (or reopen) an app frame. A small snapshot rides the URL's hash as
   *  before. A bigger one is handed to the engine and the URL carries only its
   *  token (`?__seed=`); the page then loads it with a script before the
   *  bridge, so the app still reads its storage at once (#755). `hashOnly`
   *  skips the engine (a seed that keeps going missing). */
  CH.loadFrame = function (iframe, appId, username, hashOnly) {
    var record = frames.get(iframe.contentWindow);
    if (record) record.iframe = iframe;
    var src = CH.frameSrc(appId, username);
    if (src.length <= MAX_FRAME_URL || hashOnly === true || typeof fetch !== "function") {
      if (record) record.seeded = false;
      iframe.src = src;
      return Promise.resolve(false);
    }
    return putSeed(appId, username).then(function (token) {
      if (record) record.seeded = true;
      iframe.src = frameBase(appId, username) + "?__seed=" + encodeURIComponent(token);
      return true;
    }, function () {
      // no engine copy: the long hash still opens in Chromium
      if (record) record.seeded = false;
      iframe.src = src;
      return false;
    });
  };

  /** Register an app iframe. The frame's messages are accepted only from its
   *  contentWindow and only with the nonce minted here. `trusted` = shipped
   *  by the engine (see allowedRequest/eventAllowed). `shell` answers whether
   *  the user opened the shell actions, and only those, to an app that is not
   *  trusted (#783); it is asked on every action, so the switch works at once. */
  CH.serve = function (iframe, appId, username, trusted, shell) {
    var record = { appId: appId, username: username, nonce: randomNonce(), trusted: trusted === true, shell: typeof shell === "function" ? shell : function () { return false; }, iframe: iframe };
    frames.set(iframe.contentWindow, record);
    return function unserve() { frames.delete(iframe.contentWindow); };
  };

  // ---------- a view the shell asks an app to show ----------
  // The shell's Settings lists an app that declares a settings view (manifest `settingsView`, #334). A click opens the
  // app and hands it that name. The frame may not exist yet (its tab is only being made) or may still be booting, so the
  // name waits here until the frame's handshake, for a minute at most; a frame already running hears of it at once.
  var VIEW_NAME = /^[a-z][a-z0-9-]{0,31}$/;
  var VIEW_WAIT_MS = 60000;
  var pendingViews = {};
  function takeView(appId) {
    var w = pendingViews[appId];
    delete pendingViews[appId];
    return w && Date.now() - w.at < VIEW_WAIT_MS ? w.view : null;
  }
  /** Hand `view` (a short name the app declared) to the app's frame. Returns nothing; a bad name is dropped. */
  CH.openView = function (appId, view) {
    if (typeof appId !== "string" || typeof view !== "string" || !VIEW_NAME.test(view)) return;
    var live = false;
    frames.forEach(function (record, win) {
      if (record.appId !== appId || !record.helloed) return;
      live = true;
      send(win, { __molfar: 1, type: "open-view", view: view });
    });
    if (live) delete pendingViews[appId];
    else pendingViews[appId] = { view: view, at: Date.now() };
  };

  /** The shell changed its theme: every app frame hears of it (an app that follows the shell repaints). */
  CH.pushTheme = function () {
    var theme = shellTheme();
    frames.forEach(function (_record, win) {
      send(win, { __molfar: 1, type: "shell-theme", theme: theme });
    });
  };
  CH.shellTheme = shellTheme;

  CH.allowedRequest = allowedRequest;
  CH.eventAllowed = eventAllowed;
  CH.shellRequest = shellRequest;
  CH.overRequest = overRequest;
  CH.storageKey = storageKey;
})();
