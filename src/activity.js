import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { GENERATED_DIR } from "./config.js";
import { ensureOrganicSeed, organicMemory } from "./organic/index.js";
import { ensureHeart, heartCore } from "./heart/index.js";

const ACTIVITY_FILE = path.join(GENERATED_DIR, "activity.jsonl");

function clean(text, limit) {
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, limit);
}

export async function recordActivity({ prompt, answer, cwd }) {
  await mkdir(GENERATED_DIR, { recursive: true });
  const entry = {
    at: new Date().toISOString(),
    cwd,
    prompt: clean(prompt, 500),
    answer: clean(answer, 800)
  };
  await appendFile(ACTIVITY_FILE, `${JSON.stringify(entry)}\n`, "utf8");
  await ensureOrganicSeed();
  const memory = await organicMemory.remember({
    type: "episode",
    title: clean(prompt, 90) || "Session ORION",
    summary: `Demande : ${entry.prompt} Résultat : ${entry.answer}`,
    scope: cwd ? `path:${cwd}` : "global",
    category: "conversation",
    importance: 0.48,
    confidence: 0.86,
    source: { kind: "observed", thread: "orion-app-server" }
  });
  await ensureHeart();
  await heartCore.observeEpisode({ prompt:entry.prompt, answer:entry.answer, cwd, memoryId:memory.id });
}

export async function renderRecentActivity(limit = 8) {
  let source;
  try { source = await readFile(ACTIVITY_FILE, "utf8"); }
  catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
  const entries = source.trim().split("\n").filter(Boolean).slice(-limit).map((line) => JSON.parse(line));
  if (!entries.length) return "";
  return [
    "# Activité récente dans ORION",
    "",
    ...entries.reverse().map((entry) => `- ${entry.at} dans \`${entry.cwd}\` — Demande : ${entry.prompt} — Résultat : ${entry.answer}`)
  ].join("\n");
}
