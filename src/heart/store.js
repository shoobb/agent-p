import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const EMPTY = {
  version: 1,
  identity: null,
  principles: [],
  objectives: [],
  experiences: [],
  proposals: [],
  revisions: []
};

export class HeartStore {
  #queue = Promise.resolve();

  constructor(directory) {
    this.directory = directory;
    this.stateFile = path.join(directory, "state.json");
    this.eventsFile = path.join(directory, "events.jsonl");
  }

  async load() {
    try { return JSON.parse(await readFile(this.stateFile, "utf8")); }
    catch (error) {
      if (error.code === "ENOENT") return structuredClone(EMPTY);
      throw error;
    }
  }

  async update(event, mutation) {
    const operation = this.#queue.then(async () => {
      await mkdir(this.directory, { recursive: true });
      const state = await this.load();
      const result = await mutation(state);
      const temporary = `${this.stateFile}.tmp`;
      await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, "utf8");
      await rename(temporary, this.stateFile);
      await appendFile(this.eventsFile, `${JSON.stringify({ at:new Date().toISOString(), ...event })}\n`, "utf8");
      return result;
    });
    this.#queue = operation.catch(() => {});
    return operation;
  }
}
