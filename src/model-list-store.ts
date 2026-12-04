import fs from "node:fs";
import path from "node:path";
import type { ModelsStore, ModelsStoreEntry, ModelsStoreOperationOptions } from "@earendil-works/pi-ai";
import { log } from "./logger.js";

/**
 * The last good model list of each connection (pi-ai's ModelsStore), kept in one file next to the user's keys, outside the workspace.
 *
 * A connection set to "auto" (NanoGPT, OpenRouter, a custom endpoint) gets its models from the provider's own `/models`. Without this
 * file the list lived only in memory: an engine that started with no network (or a `/models` that timed out) had no models of that
 * connection at all until the next restart, and every call named "not available" even though the key was fine. pi-ai restores the
 * stored list first and only then asks the network, so a failed ask now leaves the last good list in place.
 */
export class FileModelsStore implements ModelsStore {
  private cache: Record<string, ModelsStoreEntry> | null = null;

  constructor(private readonly file: string) {}

  private load(): Record<string, ModelsStoreEntry> {
    if (this.cache) return this.cache;
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, "utf8")) as unknown;
      this.cache = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, ModelsStoreEntry>) : {};
    } catch {
      this.cache = {};
    }
    return this.cache;
  }

  private save(): void {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.cache ?? {}));
      fs.renameSync(tmp, this.file);
    } catch (e) {
      // a list that cannot be kept is a slower start, never a failed call
      log.warn(`[models] could not save the model lists: ${(e as Error).message}`);
    }
  }

  async read(providerId: string, options?: ModelsStoreOperationOptions): Promise<ModelsStoreEntry | undefined> {
    options?.signal?.throwIfAborted();
    const entry = this.load()[providerId];
    return entry ? structuredClone(entry) : undefined;
  }

  async write(providerId: string, entry: ModelsStoreEntry, options?: ModelsStoreOperationOptions): Promise<void> {
    options?.signal?.throwIfAborted();
    this.load()[providerId] = structuredClone(entry);
    this.save();
  }

  async delete(providerId: string, options?: ModelsStoreOperationOptions): Promise<void> {
    options?.signal?.throwIfAborted();
    if (!(providerId in this.load())) return;
    delete this.load()[providerId];
    this.save();
  }
}
