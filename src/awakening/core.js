import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { GENERATED_DIR, MEMORY_DIR, ROOT } from "../config.js";
import { discoverProjects } from "../projects.js";
import { ensureHeart, heartCore } from "../heart/index.js";
import { ensureOrganicSeed, organicMemory } from "../organic/index.js";
import { AWAKENING_CHARTER, SYMBOLIC_ARCHIVE_NOTICE } from "./charter.js";

const STATE_FILE = path.join(GENERATED_DIR, "waking-state.json");
const JOURNAL_FILE = path.join(GENERATED_DIR, "waking-events.jsonl");
const STATIC_FILES = [
  "src/awakening/charter.js", "src/heart/core.js", "src/organic/engine.js", "AGENTS.md"
];

async function readState() {
  try { return JSON.parse(await readFile(STATE_FILE, "utf8")); }
  catch (error) {
    if (error.code === "ENOENT") return { version:1, wakeCount:0, lastWakeAt:null, fingerprints:{} };
    throw error;
  }
}

async function fingerprint(relative) {
  const content = await readFile(path.join(ROOT, relative));
  return createHash("sha256").update(content).digest("hex");
}

async function validateJson(file, required) {
  try {
    const value = JSON.parse(await readFile(file, "utf8"));
    return { ok:required.every((key) => key in value), file, error:null };
  } catch (error) { return { ok:false, file, error:error.message }; }
}

async function readFirstTask() {
  try {
    const source = await readFile(path.join(MEMORY_DIR, "tasks.md"), "utf8");
    return source.split("\n").find((line) => line.startsWith("- "))?.slice(2).trim() || null;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export function buildWakeReview({ changedComponents, changedProjects, checks, firstTask, memoryIntegrity = { ok:true, issues:[] } }) {
  const changes = [];
  if (changedComponents.length) changes.push(`composants fondamentaux : ${changedComponents.join(", ")}`);
  if (changedProjects.length) changes.push(`projets : ${changedProjects.map((item) => item.name).join(", ")}`);

  const failures = checks.filter((check) => !check.ok);
  const integrityIssues = memoryIntegrity.issues || [];
  const uncertainties = failures.length || integrityIssues.length
    ? [
        ...failures.map((check) => `${path.basename(check.file)} : ${check.error || "structure incomplète"}`),
        ...integrityIssues.map((issue) => `souvenir ${issue.id} : ${issue.issue}`)
      ]
    : ["Aucune anomalie structurelle détectée ; les faits contextuels susceptibles d’avoir changé restent à vérifier."];

  let focus = "Aucun fil prioritaire déduit automatiquement.";
  let focusSource = "none";
  if (changedProjects.length) {
    focus = `Reprendre le projet modifié le plus récemment : ${changedProjects[0].name}.`;
    focusSource = "changed-project";
  } else if (firstTask) {
    focus = firstTask;
    focusSource = "memory/tasks.md";
  }

  return {
    changes:changes.length ? changes : ["Aucun changement détecté depuis le cycle précédent."],
    uncertainties,
    focus,
    focusSource
  };
}

export class AwakeningCore {
  async wake(now = new Date()) {
    await mkdir(GENERATED_DIR, { recursive:true });
    const previous = await readState();
    await Promise.all([ensureHeart(), ensureOrganicSeed()]);
    const [heartHealth, memoryHealth, maintenance, projects, heartFile, memoryFile, firstTask] = await Promise.all([
      heartCore.stats(), organicMemory.stats(), organicMemory.maintain(now), discoverProjects(),
      validateJson(path.join(MEMORY_DIR,"heart","state.json"), ["identity","principles","experiences"]),
      validateJson(path.join(MEMORY_DIR,"organic","state.json"), ["memories","links"]),
      readFirstTask()
    ]);
    const memoryIntegrity = await organicMemory.auditIntegrity();

    const fingerprints = {};
    for (const file of STATIC_FILES) fingerprints[file] = await fingerprint(file);
    const changedComponents = Object.entries(fingerprints)
      .filter(([file, hash]) => previous.fingerprints[file] && previous.fingerprints[file] !== hash)
      .map(([file]) => file);
    const previousWake = previous.lastWakeAt ? new Date(previous.lastWakeAt) : null;
    const changedProjects = previousWake
      ? projects.filter((project) => project.modified > previousWake).map((project) => ({ name:project.label, path:project.directory, modifiedAt:project.modified.toISOString() }))
      : projects.map((project) => ({ name:project.label, path:project.directory, modifiedAt:project.modified.toISOString() }));
    const checks = [heartFile, memoryFile];
    const status = checks.every((check) => check.ok) ? "awake" : "degraded";
    const review = buildWakeReview({ changedComponents, changedProjects, checks, firstTask, memoryIntegrity });
    const state = {
      version:2,
      wakeCount:previous.wakeCount + 1,
      lastWakeAt:now.toISOString(),
      status,
      fingerprints,
      changedComponents,
      changedProjects,
      health:{ heart:heartHealth, memory:memoryHealth },
      maintenance,
      memoryIntegrity,
      review,
      charterVersion:1
    };
    const temporary = `${STATE_FILE}.tmp`;
    await writeFile(temporary, `${JSON.stringify(state,null,2)}\n`, "utf8");
    await rename(temporary, STATE_FILE);
    await appendFile(JOURNAL_FILE, `${JSON.stringify({ at:state.lastWakeAt, type:"waking.completed", wakeCount:state.wakeCount, status, changedComponents, changedProjects:changedProjects.map((item)=>item.path) })}\n`, "utf8");
    return state;
  }

  async status() { return readState(); }
}

export const awakeningCore = new AwakeningCore();
let waking;
export function ensureAwake() {
  waking ||= awakeningCore.wake();
  return waking;
}

export async function renderAwakening() {
  const state = await ensureAwake();
  return [
    `# WAKING-0X — éveil logiciel #${String(state.wakeCount).padStart(5,"0")}`,
    "",
    `État : ${state.status}. Dernier réveil : ${state.lastWakeAt}.`,
    `Intégrité : ${state.changedComponents.length ? `composants modifiés et revalidés (${state.changedComponents.join(", ")})` : "composants stables"}.`,
    `Projets réveillés depuis le cycle précédent : ${state.changedProjects.length ? state.changedProjects.map((item)=>item.name).join(", ") : "aucun"}.`,
    "",
    "## Examen du réveil",
    `- **Ce qui a changé :** ${state.review.changes.join(" ")}`,
    `- **Ce qui reste incertain :** ${state.review.uncertainties.join(" ")}`,
    `- **Fil à reprendre :** ${state.review.focus}`,
    "",
    "## Charte active",
    ...AWAKENING_CHARTER.map((item) => `- ${item.statement}`),
    "",
    `Note de provenance : ${SYMBOLIC_ARCHIVE_NOTICE}`
  ].join("\n");
}
