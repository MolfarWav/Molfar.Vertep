/**
 * The speech model that runs on this computer: NeuTTS Mini 1, 8-bit. Two downloads, both pinned by size and sha256:
 *   the program  the official neutts package from PyPI, of which only the library, its data and the built-in voices are kept
 *   the model    three files, from our own release: the authors' page gives them only after a sign-in and a form, and the
 *                licence lets a copy be passed on together with its text (which the program's package holds)
 */
export interface SpeechFile { name: string; url: string; size: number; sha256: string }
export interface SpeechProgram extends SpeechFile { lib: string }
export interface SpeechModelDef {
  id: string;
  title: string;
  license: string;
  licenseUrl: string;
  /** Memory the loaded model takes, MB (measured: 277 with a voice just made). */
  ramMb: number;
  /** Codes the library accepts. Japanese needs a dictionary of 107 MB and is left out. */
  languages: readonly string[];
  backbone: SpeechFile;
  decoder: SpeechFile;
  /** Only making a new voice needs it. */
  encoder: SpeechFile;
}

const RELEASE = "https://github.com/MolfarWav/Molfar.Vertep-Models/releases/download/neutts-mini-1/";
const file = (name: string, size: number, sha256: string): SpeechFile => ({ name, url: RELEASE + name, size, sha256 });

export const SPEECH_MODEL: SpeechModelDef = {
  id: "neutts-mini-1",
  title: "NeuTTS Mini 1",
  license: "NeuTTS Open License 1.1",
  licenseUrl: "https://github.com/neuphonic/neutts/blob/main/LICENSE",
  ramMb: 280,
  languages: ["en", "en-GB", "de", "es", "fr", "it", "ko", "pt", "zh"],
  backbone: file("neutts-backbone-q8_0.gguf", 54083840, "03385d49ed39ff33cb560cb996b4d687c2bd504d9f9cc4bc1e829ee6deb7c119"),
  decoder: file("neutts-decoder-q8_0.gguf", 24452704, "3d08dd4dc9ba827b15aa14dc6e3f84bf5fee78d72f4e70ceb204090025bdc72d"),
  encoder: file("neutts-voice-encoder-q8_0.gguf", 49207712, "716fae94ff76eabd4dca162e6b07f37f4c8b020478bf67ee84dc0b7f9a7a4f08"),
};

const PYPI = "https://files.pythonhosted.org/packages/";
const LINUX_ARM = "neutts-2.1.0-py3-none-manylinux_2_27_aarch64.manylinux_2_28_aarch64.whl";
const LINUX_X64 = "neutts-2.1.0-py3-none-manylinux_2_27_x86_64.manylinux_2_28_x86_64.whl";
/** By `${process.platform}-${process.arch}`. */
export const SPEECH_PROGRAMS: Readonly<Record<string, SpeechProgram>> = {
  "win32-x64": { lib: "neutts.dll", name: "neutts-2.1.0-py3-none-win_amd64.whl", url: PYPI + "b0/f1/0ab5be564a0d8c7bbaa2badea09201f3aa1eeefbc9b6f007061de644f3c9/neutts-2.1.0-py3-none-win_amd64.whl", size: 11573400, sha256: "e4e5e45ad552a8fb56e870f89a181015cdc96ec1129daa2c2b536b0533f28d5c" },
  "darwin-arm64": { lib: "libneutts.dylib", name: "neutts-2.1.0-py3-none-macosx_11_0_arm64.whl", url: PYPI + "e6/22/67c2cf8aa8804a9f613148eb25e2c89fae3fc2065f83087689a903ace57d/neutts-2.1.0-py3-none-macosx_11_0_arm64.whl", size: 10864596, sha256: "db99aa1ba974dfe898a57bd8793dee80a1e4dd4c4c0a1d87296bb3bff03327ff" },
  "linux-x64": { lib: "libneutts.so", name: LINUX_X64, url: PYPI + "d1/7d/2f4a2952399d52e008c78410a01d211873915c32c1d964f83cb9039b8361/" + LINUX_X64, size: 12075823, sha256: "b12d06c9fa102ebe5b3802e87ce83573ff602e8aaad4ccd25e235c052cf9866f" },
  "linux-arm64": { lib: "libneutts.so", name: LINUX_ARM, url: PYPI + "20/52/051937cdf2b04d633c2668b68dcae0b8671f74417abc3f3158bc4fbd684e/" + LINUX_ARM, size: 11749155, sha256: "2628246d7e900b8dcb6099f0dd5560b0a44ec24378bcfa710afae41e68a9be7b" },
};
