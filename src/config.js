import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const MEMORY_DIR = path.join(ROOT, "memory");
export const GENERATED_DIR = path.join(ROOT, ".orion");
export const CONTEXT_FILE = path.join(GENERATED_DIR, "context.md");
export const MAX_CONTEXT_CHARS = 24_000;

export const MEMORY_FILES = [
  "identity.md",
  "projects.md",
  "decisions.md",
  "tasks.md",
  "journal.md"
];
