/** 16-bit PCM WAV, read and written. Pure. */

export function wavOf(pcm: Buffer, rate: number): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** One channel of a 16-bit WAV (several are averaged); null when it is not one. */
export function readWav(b: Buffer): { pcm: Buffer; rate: number; seconds: number } | null {
  if (b.length < 44 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WAVE") return null;
  let rate = 0;
  let channels = 0;
  for (let at = 12; at + 8 <= b.length; ) {
    const id = b.toString("latin1", at, at + 4);
    const size = b.readUInt32LE(at + 4);
    const body = at + 8;
    if (id === "fmt " && body + 16 <= b.length) {
      if (b.readUInt16LE(body) !== 1 || b.readUInt16LE(body + 14) !== 16) return null;
      channels = b.readUInt16LE(body + 2);
      rate = b.readUInt32LE(body + 4);
    } else if (id === "data") {
      if (!channels || rate < 8000 || rate > 192000) return null;
      const data = b.subarray(body, Math.min(b.length, body + size));
      const frames = Math.floor(data.length / (2 * channels));
      const pcm = Buffer.alloc(frames * 2);
      for (let i = 0; i < frames; i++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) sum += data.readInt16LE((i * channels + c) * 2);
        pcm.writeInt16LE(Math.round(sum / channels), i * 2);
      }
      return { pcm, rate, seconds: frames / rate };
    }
    at = body + size + (size % 2);
  }
  return null;
}
