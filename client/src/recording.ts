// A recording in any format the browser plays, as the 16-bit mono WAV the engine takes.
const RATE = 24000

export async function recordingToWav(blob: Blob): Promise<{ wav: string; seconds: number; url: string }> {
  const ctx = new OfflineAudioContext(1, 1, RATE)
  const sound = await ctx.decodeAudioData(await blob.arrayBuffer()) // comes out at RATE
  const n = sound.length
  const view = new DataView(new ArrayBuffer(44 + n * 2))
  const word = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)) }
  word(0, "RIFF"); view.setUint32(4, 36 + n * 2, true); word(8, "WAVEfmt "); view.setUint32(16, 16, true)
  view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); word(36, "data"); view.setUint32(40, n * 2, true)
  const channels = Array.from({ length: sound.numberOfChannels }, (_, c) => sound.getChannelData(c))
  for (let i = 0; i < n; i++) {
    const v = channels.reduce((a, c) => a + c[i]!, 0) / channels.length
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true)
  }
  const url = await new Promise<string>((ok, fail) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => fail(r.error ?? new Error("unreadable"))
    r.readAsDataURL(new Blob([view.buffer], { type: "audio/wav" }))
  })
  return { wav: url.slice(url.indexOf(",") + 1), seconds: n / RATE, url }
}
