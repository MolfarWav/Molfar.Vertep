/**
 * The fixed questions of the self-test and of the hardware report (scripts/gen-local-bench.ts): short texts in English
 * and Ukrainian with answers that code can check. Never a user's own text, never the network.
 */
export interface GenFixture {
  id: string;
  kind: "routing" | "extraction" | "proposal";
  lang: "en" | "uk";
  system: string;
  user: string;
  schema: Record<string, unknown>;
  /** The right value of each field; a list means any of them. */
  expect: Record<string, string | number | readonly string[]>;
}

const str = { type: "string", maxLength: 80 } as const;
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const PERSON = obj({ name: str, age: { type: "integer" }, city: str, job: str });
const ROUTE = obj({ section: { type: "string", enum: ["memory", "speech", "sync", "models", "themes"] } });
const EDIT = obj({ field: { type: "string", enum: ["name", "greeting", "tags", "description"] }, action: { type: "string", enum: ["replace", "append", "clear"] }, value: str });

const EXTRACT = "Fill the fields from the text. Use only what the text says. Keep the language of the text.";
const ROUTING = "Pick the settings section that answers the question. memory: what is remembered between chats. speech: voices and reading aloud. sync: the same data on several devices. models: connections and keys. themes: colours.";
const PROPOSE = "Turn the request into one change of a character card. value: the new text, empty for clear.";

export const GEN_FIXTURES: readonly GenFixture[] = [
  { id: "extract-en", kind: "extraction", lang: "en", system: EXTRACT, schema: PERSON,
    user: "Mara Voss turned 34 in spring. She mends clocks in a small shop in Lisbon and sings on Fridays.",
    expect: { name: "Mara Voss", age: 34, city: "Lisbon", job: ["clockmaker", "mends clocks", "clock mender", "clock repair", "clock repairer", "watchmaker", "mending clocks"] } },
  { id: "extract-uk", kind: "extraction", lang: "uk", system: EXTRACT, schema: PERSON,
    user: "Остапу Бондаренку 41 рік. Він живе в Полтаві й працює пасічником, а взимку ремонтує човни.",
    expect: { name: ["Остап Бондаренко", "Остапу Бондаренку"], age: 41, city: ["Полтава", "Полтаві"], job: ["пасічник", "пасічником", "бджоляр"] } },
  { id: "route-en", kind: "routing", lang: "en", system: ROUTING, schema: ROUTE, user: "How do I get the same chats on my phone and my laptop?", expect: { section: "sync" } },
  { id: "route-uk", kind: "routing", lang: "uk", system: ROUTING, schema: ROUTE, user: "Як зробити, щоб відповіді читалися вголос?", expect: { section: "speech" } },
  { id: "propose-en", kind: "proposal", lang: "en", system: PROPOSE, schema: EDIT, user: "Rename her to Iris Vale.", expect: { field: "name", action: "replace", value: "Iris Vale" } },
  { id: "propose-uk", kind: "proposal", lang: "uk", system: PROPOSE, schema: EDIT, user: "Додай тег «детектив».", expect: { field: "tags", action: "append", value: ["детектив", "«детектив»"] } },
];
/** What the Test button asks: one short extraction in each language. */
export const SELF_TEST = GEN_FIXTURES.filter((f) => f.kind === "extraction");

export interface GenCheck { valid: boolean; right: number; total: number }

const plain = (v: unknown): string => String(v).normalize("NFC").toLowerCase().replace(/[.«»"'’]/g, "").trim();

/** Checks an answer in code: JSON, every field there with its type, then how many values are right. */
export function checkAnswer(f: GenFixture, text: string): GenCheck {
  const total = Object.keys(f.expect).length;
  let v: unknown;
  try { v = JSON.parse(text); } catch { return { valid: false, right: 0, total }; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return { valid: false, right: 0, total };
  const got = v as Record<string, unknown>;
  const props = f.schema.properties as Record<string, { type: string; enum?: string[] }>;
  const valid = Object.keys(got).every((k) => k in props) && Object.entries(props).every(([k, p]) =>
    p.type === "integer" ? Number.isInteger(got[k]) : typeof got[k] === "string" && (!p.enum || p.enum.includes(got[k] as string)));
  const right = Object.entries(f.expect).filter(([k, want]) =>
    (Array.isArray(want) ? (want as readonly string[]) : [want as string | number]).some((w) => typeof w === "number" ? got[k] === w : k in got && plain(got[k]) === plain(w))).length;
  return { valid, right, total };
}
