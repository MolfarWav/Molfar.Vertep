import { describe, expect, it } from "bun:test";
import { markStableHistory } from "../src/model-cache.js";

const M = { type: "ephemeral", ttl: "1h" };
const text = (t: string, mark?: object) => ({ type: "text", text: t, ...(mark ? { cache_control: mark } : {}) });
const user = (t: string, mark?: object) => ({ role: "user", content: [text(t, mark)] });
type Payload = { messages: { content: unknown }[] };

describe("markStableHistory (#702)", () => {
  it("marks the end of the last reply, with the lifetime of the mark that is there", () => {
    const body = { system: [text("sys", M)], messages: [user("one"), { role: "assistant", content: [text("first")] }, user("[Scene note]"), user("two", M)] };
    const before = JSON.stringify(body);
    const out = markStableHistory(body) as Payload;
    expect(out.messages[1]!.content).toEqual([text("first", M)]);
    expect(out.messages[3]).toEqual(body.messages[3]!);
    expect(JSON.stringify(body)).toBe(before);
  });

  it("reads a reply given as a plain string, as the OpenRouter payload has it", () => {
    const out = markStableHistory({ messages: [{ role: "system", content: [text("sys", M)] }, user("one"), { role: "assistant", content: "first" }, user("two", M)] }) as Payload;
    expect(out.messages[2]!.content).toEqual([text("first", M)]);
  });

  it("two requests in a row share the text up to the second mark", () => {
    const turn = (history: object[], note: string, line: string) => markStableHistory({ system: [text("sys", M)], messages: [...history, user(note), user(line, M)] }) as Payload;
    const history = [user("one"), { role: "assistant", content: [text("first")] }];
    const a = turn(history, "[Scene: morning]", "two");
    const b = turn([...history, user("two"), { role: "assistant", content: [text("second")] }], "[Scene: noon]", "three");
    const bare = (x: Payload, n: number) => JSON.stringify(x.messages.slice(0, n)).replaceAll(JSON.stringify(M), "0").replaceAll(',"cache_control":0', "");
    expect(bare(a, 2)).toBe(bare(b, 2));
    expect(JSON.stringify(a.messages[1])).toContain("cache_control");
  });

  it("leaves alone a payload without marks, with all four spent, with no reply, and a prefill", () => {
    expect(markStableHistory({ messages: [user("one"), { role: "assistant", content: "first" }, user("two")] })).toBeUndefined();
    expect(markStableHistory({ system: [text("a", M), text("b", M)], tools: [{ name: "t", cache_control: M }], messages: [{ role: "assistant", content: "x" }, user("two", M)] })).toBeUndefined();
    expect(markStableHistory({ messages: [user("two", M)] })).toBeUndefined();
    expect(markStableHistory({ system: [text("s", M)], messages: [user("two"), { role: "assistant", content: "She " }] })).toBeUndefined();
    expect(markStableHistory(null)).toBeUndefined();
  });
});
