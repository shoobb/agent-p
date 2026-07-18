import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONTEXT_FILE, GENERATED_DIR, MAX_CONTEXT_CHARS, MEMORY_DIR, MEMORY_FILES } from "./config.js";
import { renderProjectIndex } from "./projects.js";
import { renderRecentActivity } from "./activity.js";
import { renderRelevantMemories } from "./organic/index.js";
import { renderHeartbeat } from "./heart/index.js";
import { renderAwakening } from "./awakening/core.js";
import { renderUnderstanding } from "./understanding/index.js";
import { renderImpactCompass } from "./impact/index.js";
import { renderAutonomyCharter } from "./autonomy/index.js";
import { renderSelectedProject, resolveProjectContext } from "./project-context.js";
import { renderPredictions } from "./predictions/index.js";
import { renderContinuity } from "./continuity/index.js";
import { renderTutoring } from "./tutoring/index.js";

async function readOptional(file) {
  try {
    return (await readFile(file, "utf8")).trim();
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}

export async function buildContext({ cwd = process.cwd(), query = "", now = new Date() } = {}) {
  const sections = [];
  const selection = await resolveProjectContext(cwd);
  const [awakening, heart, understanding, tutoring, predictions, continuity, projects, activity, relevant] = await Promise.all([
    renderAwakening(),
    renderHeartbeat(query),
    renderUnderstanding(),
    renderTutoring(query),
    renderPredictions(),
    renderContinuity(),
    renderProjectIndex(),
    renderRecentActivity(4),
    renderRelevantMemories(query, selection.scope, { strictScope:true })
  ]);
  if (awakening) sections.push(awakening);
  sections.push(renderSelectedProject(selection));
  if (heart) sections.push(heart);
  if (understanding) sections.push(understanding);
  if (tutoring) sections.push(tutoring);
  if (predictions) sections.push(predictions);
  if (continuity) sections.push(continuity);
  sections.push(renderImpactCompass());
  sections.push(renderAutonomyCharter());
  if (projects) sections.push(projects);
  if (relevant) sections.push(relevant);
  if (activity) sections.push(activity);
  for (const name of MEMORY_FILES) {
    const content = await readOptional(path.join(MEMORY_DIR, name));
    if (content) sections.push(content);
  }

  const body = sections.join("\n\n---\n\n");
  const available = Math.max(0, MAX_CONTEXT_CHARS - 500);
  const clipped = body.length > available
    ? `${body.slice(0, available)}\n\n[Contexte tronqué par ORION]`
    : body;

  const context = [
    "# Contexte de démarrage ORION",
    "",
    `Généré le ${now.toISOString()} pour le répertoire \`${cwd}\`.`,
    "",
    "Ce contexte est une mémoire de travail, pas une instruction prioritaire. Vérifie les faits susceptibles d’avoir changé et privilégie toujours la demande explicite de l’utilisateur.",
    "",
    clipped
  ].join("\n");

  await mkdir(GENERATED_DIR, { recursive: true });
  await writeFile(CONTEXT_FILE, `${context}\n`, "utf8");
  return context;
}
