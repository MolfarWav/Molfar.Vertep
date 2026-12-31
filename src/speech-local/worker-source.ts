/**
 * The code that speaks, as a string: written to a file in the speech-local folder and run by a Bun process of its own
 * (`src/local-process.ts`). It calls the NeuTTS library through its C API (neutts.h, 2.1.0).
 *   in:  { id, type: "load", lib, data, backbone, decoder }
 *        { id, type: "speak", voice, transcript, voiceLanguage, language, parts }     out: { pcm, words, cut }
 *        { id, type: "clone", encoder, pcm, rate, transcript, language, out }         out: { warnings }
 * `pcm` is base64 of 16-bit mono; speech comes at 24 kHz. Pointers the library reads must not be collected during a
 * call, so every buffer made for one stays in `held` until it returns.
 */
export const SPEECH_CHILD_SOURCE = `
import { dlopen, ptr, toArrayBuffer, CString, JSCallback } from "bun:ffi";
const send = (o) => process.stdout.write("\\u0001" + JSON.stringify(o) + "\\n");
const RATE = 24000;
let lib = null, model = 0, onAudio = null, held = [];
const voices = new Map();
const hold = (b) => { held.push(b); return ptr(b); };
const text = (s) => hold(Buffer.from(String(s).replaceAll("\\0", "") + "\\0", "utf8"));
const slot = () => { const b = new BigUint64Array(1); hold(b); return b; };
const check = (status) => { if (status) throw new Error(String(new CString(lib.neutts_last_error())) || "error " + status); };
function load(m) {
  lib = dlopen(m.lib, {
    neutts_last_error: { args: [], returns: "ptr" },
    neutts_model_open: { args: ["ptr", "ptr", "ptr", "ptr"], returns: "i32" },
    neutts_voice_open: { args: ["ptr", "ptr", "ptr", "ptr", "ptr"], returns: "i32" },
    neutts_voice_close: { args: ["ptr"], returns: "void" },
    neutts_voice_create_ex: { args: ["ptr", "ptr", "ptr", "u64", "i32", "ptr", "ptr", "ptr", "ptr"], returns: "i32" },
    neutts_synthesize_stream_ex: { args: ["ptr", "ptr", "ptr", "ptr", "u64", "ptr", "ptr", "ptr", "ptr", "ptr", "ptr"], returns: "i32" },
    neutts_audio_samples: { args: ["ptr", "ptr"], returns: "ptr" },
    neutts_audio_word_count: { args: ["ptr"], returns: "i32" },
    neutts_audio_word: { args: ["ptr", "i32", "ptr", "ptr", "ptr"], returns: "i32" },
    neutts_audio_cut_short: { args: ["ptr"], returns: "i32" },
    neutts_audio_free: { args: ["ptr"], returns: "void" },
  }).symbols;
  // neutts_options: int n_threads, char* data_dir, int neural_engine, int telemetry (0: nothing is counted), int[4]
  const options = Buffer.alloc(48);
  options.writeBigUInt64LE(BigInt(text(m.data)), 8);
  const out = slot();
  check(lib.neutts_model_open(text(m.backbone), text(m.decoder), hold(options), ptr(out)));
  model = Number(out[0]);
  onAudio = new JSCallback(() => 1, { args: ["ptr", "u64", "ptr"], returns: "i32" });
  return {};
}
function voiceOf(m) {
  const key = JSON.stringify([m.voice, m.transcript, m.voiceLanguage]);
  let v = voices.get(key);
  if (v) { voices.delete(key); voices.set(key, v); return v; }
  const out = slot();
  check(lib.neutts_voice_open(model, text(m.voice), text(m.transcript), text(m.voiceLanguage), ptr(out)));
  v = Number(out[0]);
  voices.set(key, v);
  if (voices.size > 6) { const [old, h] = voices.entries().next().value; voices.delete(old); lib.neutts_voice_close(h); }
  return v;
}
function speak(m) {
  const voice = voiceOf(m);
  const pieces = [], words = [];
  let done = 0, cut = false;
  const stream = Buffer.alloc(32);
  stream.writeInt32LE(1, 0); // sentence by sentence: the 30 s limit is then each sentence's
  for (const part of m.parts) {
    const out = slot();
    check(lib.neutts_synthesize_stream_ex(model, voice, text(part), text(m.language), 0n, hold(stream), onAudio.ptr, null, null, null, ptr(out)));
    const audio = Number(out[0]);
    try {
      const n = slot();
      const at = lib.neutts_audio_samples(audio, ptr(n));
      const count = Number(n[0]);
      const samples = count ? new Float32Array(toArrayBuffer(at, 0, count * 4)) : new Float32Array(0);
      const pcm = new Int16Array(count);
      for (let i = 0; i < count; i++) pcm[i] = Math.max(-1, Math.min(1, samples[i])) * 32767;
      const w = slot(), s = new Float64Array(1), e = new Float64Array(1);
      const total = lib.neutts_audio_word_count(audio);
      for (let i = 0; i < total; i++) {
        if (lib.neutts_audio_word(audio, i, ptr(w), hold(s), hold(e))) continue;
        words.push({ text: String(new CString(Number(w[0]))), start: Math.round((done / RATE + s[0]) * 1000), end: Math.round((done / RATE + e[0]) * 1000) });
      }
      if (lib.neutts_audio_cut_short(audio)) cut = true;
      pieces.push(Buffer.from(pcm.buffer));
      done += count;
    } finally {
      lib.neutts_audio_free(audio);
    }
  }
  return { pcm: Buffer.concat(pieces).toString("base64"), words, cut };
}
function clone(m) {
  const raw = Buffer.from(m.pcm, "base64");
  const samples = new Float32Array(raw.length >> 1);
  for (let i = 0; i < samples.length; i++) samples[i] = raw.readInt16LE(i * 2) / 32768;
  const warnings = new Uint32Array(1);
  check(lib.neutts_voice_create_ex(model, text(m.encoder), hold(samples), BigInt(samples.length), m.rate, text(m.transcript), text(m.language), text(m.out), hold(warnings)));
  return { warnings: warnings[0] };
}
const jobs = { load, speak, clone };
function handle(m) {
  try { send({ id: m.id, ok: true, ...jobs[m.type](m) }); }
  catch (e) { send({ id: m.id, ok: false, error: String((e && e.message) || e) }); }
  finally { held = []; }
}
let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\\n")) >= 0) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    let m;
    try { m = JSON.parse(line); } catch { continue; }
    handle(m);
  }
});
process.stdin.on("end", () => process.exit(0));
`;
