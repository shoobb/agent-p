import { appendFile } from "node:fs/promises";
import path from "node:path";
import { MEMORY_DIR, MEMORY_FILES } from "./config.js";

export async function remember(scope, text, now = new Date()) {
  const filename = `${scope}.md`;
  if (!MEMORY_FILES.includes(filename)) {
    throw new Error(`mémoire inconnue « ${scope} » (${MEMORY_FILES.map((f) => f.replace(".md", "")).join(", ")})`);
  }
  if (!text.trim()) throw new Error("le texte à mémoriser est vide");
  const entry = `\n- ${now.toISOString().slice(0, 10)} — ${text.trim()}\n`;
  await appendFile(path.join(MEMORY_DIR, filename), entry, "utf8");
}
