/** Install and update replies that took long start before their outcome is
 *  known, so the status line says 200 and the real one comes in the body
 *  (src/server/late-reply.ts). This gives back what the route answered. */
export function unwrapLateReply(res: { status: number; headers: { get(name: string): string | null } }, json: any): { status: number; json: any } {
  if (res.headers.get("x-late-reply") !== "1") return { status: res.status, json }
  // the engine stopped mid-download: the reply ended without an answer
  if (typeof json?.status !== "number") return { status: 502, json: null }
  return { status: json.status, json: json.body ?? null }
}
