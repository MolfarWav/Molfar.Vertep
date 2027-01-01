/**
 * Text models that run on this computer (#625): the program (llama.cpp's server, one archive per system) and five
 * models in three tiers. Everything is pinned: release or commit, exact size, sha256. Sizes and hashes come from the
 * publishers' own file lists (the GitHub release and the Hugging Face repository at that commit).
 *
 * Three kinds of numbers, never mixed:
 *   publisher  what the model's authors say; shown as their claim
 *   estimate   our arithmetic for memory, rounded up; shown as an estimate
 *   measured   a run on real hardware. null everywhere: nobody has measured these files for us yet. What a user's own
 *              test finds is kept on that computer (index.ts), never here.
 */
export type GenTier = "light" | "medium" | "powerful";
export type GenRole = "quick" | "assistant" | "background";

export interface GenProgram {
  /** The release tag. */
  version: string;
  name: string;
  url: string;
  size: number;
  sha256: string;
  /** The archive holds a GPU backend beside the CPU ones. */
  gpu: "vulkan" | "metal" | null;
}

export interface GenModelDef {
  id: string;
  tier: GenTier;
  title: string;
  /** Hugging Face repository the file comes from, and the commit. */
  repo: string;
  revision: string;
  file: string;
  size: number;
  sha256: string;
  license: string;
  licenseUrl: string;
  architecture: string;
  quantization: string;
  /** The chat template has a thinking switch; off unless the request asks for it. */
  thinking: boolean;
  /** Tasks this size is meant for; any installed model can be picked for any of them. */
  roles: readonly GenRole[];
  publisher: { name: string; languages: string; contextTokens: number };
  /** Bytes of memory one token of context takes. Rounded up: see `estimateRam`. */
  kvBytesPerToken: number;
  measured: null;
}

export const GEN_RELEASE = "b13737";
const LLAMA = `https://github.com/ggml-org/llama.cpp/releases/download/${GEN_RELEASE}/`;
const program = (name: string, size: number, sha256: string, gpu: GenProgram["gpu"]): GenProgram => ({ version: GEN_RELEASE, name, url: LLAMA + name, size, sha256, gpu });

/** By `${process.platform}-${process.arch}`. The release has no build for an Intel Mac. */
export const GEN_PROGRAMS: Readonly<Record<string, GenProgram>> = {
  "win32-x64": program("llama-b13737-bin-win-vulkan-x64.zip", 31199909, "c7aec1dea8bd90db2e972d5283458d0b72c96cbe68cd592bc9fd09a798f552cb", "vulkan"),
  "win32-arm64": program("llama-b13737-bin-win-cpu-arm64.zip", 15617224, "a533f623031b76372ab1444a6014e4d5b706eeb2207d18f5907e1030fee64de9", null),
  "linux-x64": program("llama-b13737-bin-ubuntu-vulkan-x64.tar.gz", 29541745, "4de4b749804c3d6edd1f06cec0f20ae6cff3ebb54b704126da3d9e2d5a56bfad", "vulkan"),
  "linux-arm64": program("llama-b13737-bin-ubuntu-arm64.tar.gz", 20276451, "3eabf31e9e810922964d30d1c7d2dc3e8e540d83741301093f24ca851e6b4a2a", null),
  "darwin-arm64": program("llama-b13737-bin-macos-arm64.tar.gz", 17927366, "9bc58e9b28a32c0eca0e8b464a527ba7b08b8d62da1baa0cb981211797729727", "metal"),
};
export const GEN_PROGRAM_LICENSE = { title: "llama.cpp", license: "MIT", url: "https://github.com/ggml-org/llama.cpp/blob/master/LICENSE" } as const;

const HF = "https://huggingface.co/";
const APACHE = { license: "Apache 2.0", licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0" } as const;
const QWEN = { ...APACHE, architecture: "qwen3.5", thinking: true, publisher: { name: "Qwen", languages: "201 languages and dialects", contextTokens: 262144 }, measured: null } as const;
const GEMMA = { ...APACHE, architecture: "gemma4", thinking: true, publisher: { name: "Google", languages: "140+ languages, 35+ out of the box", contextTokens: 131072 }, measured: null } as const;

export const GEN_MODELS: readonly GenModelDef[] = [
  {
    ...QWEN, id: "qwen3.5-2b", tier: "light", title: "Qwen3.5 2B", quantization: "Q4_K_M", roles: ["quick", "background"],
    repo: "unsloth/Qwen3.5-2B-GGUF", revision: "f6d5376be1edb4d416d56da11e5397a961aca8ae", file: "Qwen3.5-2B-Q4_K_M.gguf",
    size: 1280835840, sha256: "aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223",
    // six attention layers, two key-value heads of 256, two bytes each: 12 KB by the model's page, rounded up
    kvBytesPerToken: 16384,
  },
  {
    ...GEMMA, id: "gemma-4-e2b", tier: "light", title: "Gemma 4 E2B", quantization: "Q4_0", roles: ["quick", "background"],
    repo: "ggml-org/gemma-4-E2B-it-GGUF", revision: "2a8538c2e2d4687953a86c422c7c623cfd022880", file: "gemma-4-E2B-it-Q4_0.gguf",
    size: 2841481184, sha256: "8e30dff3ac4c8434c49a7036fa15564bdbb6044e42bf04550bf1a096ad7e6a52",
    kvBytesPerToken: 32768,
  },
  {
    ...QWEN, id: "qwen3.5-4b", tier: "medium", title: "Qwen3.5 4B", quantization: "Q4_K_M", roles: ["quick", "assistant", "background"],
    repo: "ggml-org/Qwen3.5-4B-GGUF", revision: "8d43d974efc48399cb58957ad49c8b26bf5a109c", file: "Qwen3.5-4B-Q4_K_M.gguf",
    size: 3032091584, sha256: "217002fa8008ef4fc6d548353a3aebef055a96e6ff8e0e2c0953ef8254a89c14",
    kvBytesPerToken: 49152,
  },
  {
    ...GEMMA, id: "gemma-4-e4b", tier: "medium", title: "Gemma 4 E4B", quantization: "Q4_0", roles: ["quick", "assistant", "background"],
    repo: "ggml-org/gemma-4-E4B-it-GGUF", revision: "8903cb408c7df39cde2ed15fac397e6d7be92951", file: "gemma-4-E4B-it-Q4_0.gguf",
    size: 4590807392, sha256: "a555b900214b477d8880e7832e0b8925e139b0159640036b09fe472b6f2097f2",
    kvBytesPerToken: 49152,
  },
  {
    ...QWEN, id: "qwen3.5-9b", tier: "powerful", title: "Qwen3.5 9B", quantization: "Q4_K_M", roles: ["quick", "assistant", "background"],
    repo: "unsloth/Qwen3.5-9B-GGUF", revision: "3885219b6810b007914f3a7950a8d1b469d598a5", file: "Qwen3.5-9B-Q4_K_M.gguf",
    size: 5680522464, sha256: "03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8",
    kvBytesPerToken: 65536,
  },
];

export const modelUrl = (m: GenModelDef, host = HF): string => `${host}${m.repo}/resolve/${m.revision}/${encodeURIComponent(m.file)}`;
export const sourceUrl = (m: GenModelDef): string => `${HF}${m.repo}/tree/${m.revision}`;

/** Context sizes offered, in tokens. A short one is the default: it keeps memory and the first wait small. */
export const GEN_CONTEXTS = [4096, 8192, 16384, 32768] as const;
export const GEN_DEFAULT_CONTEXT = 8192;

/** The program itself and its working buffers, bytes. A guess on the high side until somebody measures. */
const BUFFERS = 700_000_000;
/** Memory a loaded model needs, bytes: the file, the context and the buffers. An estimate, not a measurement. */
export const estimateRam = (size: number, kvBytesPerToken: number, context: number): number => size + kvBytesPerToken * context + BUFFERS;

/** What the system and the other programs keep for themselves, bytes: below this the computer starts to swap. */
const OTHERS = 4_000_000_000;
export type GenFit = "fits" | "tight" | "no";
/** Does it fit beside everything else? `beside` is what an embeddings model on this computer takes when both work. */
export function fitOf(need: number, totalRam: number, beside = 0): GenFit {
  const left = totalRam - need - beside;
  return left >= OTHERS ? "fits" : left >= OTHERS / 2 ? "tight" : "no";
}

/** Checked by a test, so a typo in a hash or an unpinned revision never ships. Returns what is wrong. */
export function catalogProblems(models: readonly GenModelDef[] = GEN_MODELS, programs: Readonly<Record<string, GenProgram>> = GEN_PROGRAMS): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const m of models) {
    if (!/^[a-z0-9][a-z0-9.-]{1,40}$/.test(m.id) || ids.has(m.id)) out.push(`${m.id}: bad or repeated id`);
    ids.add(m.id);
    if (!/^[\w.-]+\/[\w.-]+$/.test(m.repo)) out.push(`${m.id}: repo`);
    if (!/^[0-9a-f]{40}$/.test(m.revision)) out.push(`${m.id}: the revision must be a full commit`);
    if (!/^[\w.-]+\.gguf$/.test(m.file)) out.push(`${m.id}: file`);
    if (!/^[0-9a-f]{64}$/.test(m.sha256)) out.push(`${m.id}: sha256`);
    if (!Number.isSafeInteger(m.size) || m.size <= 0) out.push(`${m.id}: size`);
    if (!m.license || !m.licenseUrl.startsWith("https://")) out.push(`${m.id}: license`);
    if (!m.roles.length || !(m.kvBytesPerToken > 0)) out.push(`${m.id}: roles or memory`);
  }
  for (const [key, p] of Object.entries(programs)) {
    if (!/^[\w.-]+\.(zip|tar\.gz)$/.test(p.name) || !p.url.startsWith("https://") || !p.url.endsWith(p.name)) out.push(`${key}: name or url`);
    if (!/^[0-9a-f]{64}$/.test(p.sha256) || !Number.isSafeInteger(p.size) || p.size <= 0) out.push(`${key}: size or sha256`);
  }
  return out;
}
