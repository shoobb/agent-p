import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { HeartStore } from "./store.js";
import { HeartCore } from "./core.js";

export const heartCore = new HeartCore(new HeartStore(path.join(MEMORY_DIR, "heart")));

let seeded;
export function ensureHeart() {
  seeded ||= heartCore.seed();
  return seeded;
}

export async function renderHeartbeat(query = "") {
  await ensureHeart();
  const [heart, impulses] = await Promise.all([heartCore.heartbeat(), heartCore.impulses(query)]);
  return [
    "# HEART_CORE — battement actif",
    "",
    `Mission : ${heart.identity.mission}`,
    `Relation : ${heart.identity.relationship}`,
    "",
    "## Impulsions pertinentes",
    ...impulses.map((impulse) => `- ${impulse.text}`),
    "",
    `Propositions d’évolution en attente : ${heart.pendingProposals}`
  ].join("\n");
}
