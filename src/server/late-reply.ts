/**
 * Replies to requests that may take many minutes: installing or updating an
 * app downloads its whole repository first, and on a slow connection that is
 * longer than a silent request survives. Firefox drops one after 5 minutes
 * and a reverse proxy usually after 1, although the engine is still working.
 *
 * Work that finishes soon is answered as usual. After `afterMs` the response
 * starts anyway and carries a space every `everyMs`, which JSON ignores. Its
 * status line is spent by then, so the real status travels in the body, next
 * to the answer, and the LATE_REPLY header tells the shell to unwrap it
 * (client/src/late-reply.ts).
 */
export const LATE_REPLY = "x-late-reply";

/** Well under the 60 seconds proxies commonly wait, and under the listener's
 *  own idle timeout. */
const BEAT_MS = 20_000;

export async function lateReply(work: Promise<Response>, onError: (e: unknown) => void, afterMs = BEAT_MS, everyMs = BEAT_MS): Promise<Response> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = Symbol("late");
  const first = await Promise.race([work, new Promise<typeof late>((resolve) => { timer = setTimeout(() => resolve(late), afterMs); })]).finally(() => clearTimeout(timer));
  if (first !== late) return first;

  const encoder = new TextEncoder();
  let beat: ReturnType<typeof setInterval> | undefined;
  let gone = false;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(" "));
      beat = setInterval(() => controller.enqueue(encoder.encode(" ")), everyMs);
      let answer: string;
      try {
        const res = await work;
        answer = JSON.stringify({ status: res.status, body: await res.json() });
      } catch (e) {
        onError(e);
        answer = JSON.stringify({ status: 500, body: { error: "internal error (see the engine log)" } });
      }
      clearInterval(beat);
      if (gone) return;
      controller.enqueue(encoder.encode(answer));
      controller.close();
    },
    // the page went away; the work itself goes on, as it does for a plain request
    cancel() {
      gone = true;
      clearInterval(beat);
    },
  });
  // no-transform: compression would hold the spaces back
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "no-store, no-transform", [LATE_REPLY]: "1" } });
}
