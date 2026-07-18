import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { MemoryStore } from "./store.js";
import { OrganicMemory } from "./engine.js";

export const organicMemory = new OrganicMemory(new MemoryStore(path.join(MEMORY_DIR, "organic")));

let seeded;
export async function ensureOrganicSeed() {
  if (seeded) return seeded;
  seeded = (async () => {
    if ((await organicMemory.stats()).memories) return;
    const facts = [
      { type:"semantic", title:"ORION", summary:"ORION prépare Codex avec une mémoire personnelle persistante, locale et lisible.", scope:"project:ORION", category:"project", importance:1, confidence:1, protected:true, source:{kind:"observed", path:MEMORY_DIR} },
      { type:"semantic", title:"Préférence d’architecture", summary:"Privilégier un code léger, lisible, modulaire et sans dépendances inutiles.", scope:"global", category:"preference", importance:1, confidence:1, protected:true, source:{kind:"declared", by:"project-template"} }
    ];
    for (const fact of facts) await organicMemory.remember(fact);
  })();
  return seeded;
}

export async function renderRelevantMemories(query, scope, { strictScope = true } = {}) {
  if (!query?.trim()) return "";
  await ensureOrganicSeed();
  const recalled = await organicMemory.recall(query, { scope, strictScope });
  if (!recalled.length) return "";
  return [
    "# Souvenirs réveillés pour cette demande",
    "",
    ...recalled.map(({ memory }) =>
      `- **${memory.title}** [${memory.type}; statut ${memory.epistemicStatus || "unknown"}; confiance ${memory.confidence.toFixed(2)}; source ${memory.source.kind}] — ${memory.summary}`)
  ].join("\n");
}
