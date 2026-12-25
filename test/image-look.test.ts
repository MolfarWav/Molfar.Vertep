/** #725: the agent's tools were text only, so a picture in the workspace, or one attached in a chat with a text model, was a blind guess. */
import { afterAll, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { imageLookTool, unseenImagesNote, type LookModel } from "../src/agent/image-look.js";
import { groupOf } from "../src/agent/small-window.js";
import { buildUserTools, type AskRequest } from "../src/agent/tools.js";
import { putAsset } from "../src/assets/store.js";
import type { GenerateRequest, GenerateResult } from "../src/models.js";
import { validateConnectionInput } from "../src/connections.js";
import { bootstrapUserDir } from "../src/paths.js";

const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "look-"));
const paths = bootstrapUserDir(dataRoot, "mia");
afterAll(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("pixels")]);
fs.mkdirSync(path.join(paths.root, "notes"), { recursive: true });
fs.writeFileSync(path.join(paths.root, "notes", "shot.png"), png);
fs.writeFileSync(path.join(paths.root, "notes", "fake.png"), "<html>not a picture</html>");
fs.writeFileSync(path.join(dataRoot, "outside.png"), png);

const setup = (over: Partial<NonNullable<Awaited<ReturnType<LookModel["resolve"]>>>> | null = {}, answer?: string, result: Partial<GenerateResult> = {}) => {
  const sent: GenerateRequest[] = [];
  const asked: AskRequest[] = [];
  const look: LookModel = {
    resolve: async () => (over === null ? null : { ref: "or/eyes", confirm: false, price: () => 0.001, ...over }),
    generate: async (req) => (sent.push(req), { text: "A red error box: port 3000 is busy.", model: "eyes", ...result } as GenerateResult),
  };
  const ask = answer === undefined ? undefined : async (q: AskRequest) => (asked.push(q), answer);
  const t = buildUserTools("mia", paths, { dataDir: paths.root, look, ...(ask ? { ask } : {}) }).find((x) => x.name === "image_look")!;
  const run = async (params: unknown) => ((await t.execute("t", params as never, undefined as never)).content[0] as { text: string }).text;
  return { run, sent, asked };
};

describe("image_look (#725)", () => {
  it("sends the file's bytes and the question to the model that sees, and returns its words", async () => {
    const { run, sent } = setup();
    const text = await run({ path: "notes/shot.png", question: "What does the error say?" });
    expect(text).toContain("port 3000 is busy");
    expect(text).toContain("or/eyes");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.images).toEqual([{ data: png.toString("base64"), mimeType: "image/png" }]);
    expect(sent[0]!.messages.at(-1)!.content).toContain("What does the error say?");
    expect(sent[0]!.model).toBe("or/eyes");
  });

  it("reads a picture kept as an asset", async () => {
    const id = putAsset(paths, png, "image/png", "a.png", null).id;
    const { run, sent } = setup();
    await run({ path: `/v1/assets/${id}` });
    expect(sent[0]!.images![0]!.data).toBe(png.toString("base64"));
    await expect(run({ path: `/v1/assets/${"0".repeat(64)}` })).rejects.toThrow("No picture");
  });

  it("sends nothing that is not a picture, is outside the workspace or is missing", async () => {
    const { run, sent } = setup();
    for (const p of ["notes/fake.png", "../../outside.png", path.join(dataRoot, "outside.png"), "auth.json", "notes/none.png", "notes", ""]) {
      await expect(run({ path: p })).rejects.toThrow();
    }
    expect(sent).toHaveLength(0);
  });

  it("asks before a model the user did not choose, and takes no for an answer", async () => {
    const yes = setup({ confirm: true }, "Send");
    await yes.run({ path: "notes/shot.png" });
    expect(yes.asked[0]!.question).toContain("or/eyes");
    expect(yes.sent).toHaveLength(1);
    const no = setup({ confirm: true }, "it is private");
    expect(await no.run({ path: "notes/shot.png" })).toContain("it is private");
    const nobody = setup({ confirm: true });
    expect(await nobody.run({ path: "notes/shot.png" })).toContain("Not sent");
    expect(no.sent.length + nobody.sent.length).toBe(0);
  });

  it("says where to pick a model when none sees, and passes a failure on", async () => {
    expect(await setup(null).run({ path: "notes/shot.png" })).toContain("Vision model");
    await expect(setup({}, undefined, { model: "error", error: "no credit" }).run({ path: "notes/shot.png" })).rejects.toThrow("no credit");
  });

  it("is absent without a model service and sits with the picture tools", () => {
    expect(buildUserTools("mia", paths, { dataDir: paths.root }).some((t) => t.name === "image_look")).toBe(false);
    expect(groupOf("image_look")).toBe("image");
    expect(imageLookTool).toBeFunction();
  });

  it("tells a text model where the attached pictures are", () => {
    expect(unseenImagesNote("hi", ["/v1/assets/a", "/v1/assets/b"], ["text"])).toMatch(/^hi\n\n.*\/v1\/assets\/a, \/v1\/assets\/b.*image_look/s);
    expect(unseenImagesNote("hi", ["/v1/assets/a"], ["text", "image"])).toBe("hi");
    expect(unseenImagesNote("hi", undefined, ["text"])).toBe("hi");
  });
});

describe("a connection's model marked as seeing (#725)", () => {
  const conn = (vision: unknown) => ({ name: "Local", api: "openai-completions", baseUrl: "http://127.0.0.1:9/v1", models: [{ id: "my-model", vision }] });

  it("keeps the mark and refuses anything but yes or no", () => {
    const good = validateConnectionInput(conn(true) as never);
    expect(good.ok && good.value.models).toEqual([{ id: "my-model", vision: true }]);
    expect(validateConnectionInput(conn("yes") as never).ok).toBe(false);
  });
});
