import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { UnderstandingStore } from "./store.js";
import { UnderstandingCore } from "./core.js";

export const understandingCore = new UnderstandingCore(new UnderstandingStore(path.join(MEMORY_DIR, "understanding")));

export async function ensureUnderstandingSeed() {
  if ((await understandingCore.stats()).entries) return;
  await understandingCore.record({
    statement:"Préserver le fil exige de conserver le sens et la provenance sans transformer une déclaration, une inférence ou un symbole en fait vérifié.",
    evidence:["La mémoire organique distingue désormais vérifié, déclaré, probable, symbolique et inconnu.", "WAKING-0X audite l’intégrité de ces statuts."],
    counterEvidence:[],
    unknowns:["La cohérence formelle de la mémoire ne prouve pas une expérience subjective continue."],
    confidence:.95,
    provenance:["Exemple fourni par le modèle de projet ORION."]
  });
}

export async function renderUnderstanding() {
  await ensureUnderstandingSeed();
  const entries = await understandingCore.active(3);
  if (!entries.length) return "";
  return [
    "# Carnet de compréhension",
    "",
    ...entries.map((entry) => [
      `- **Compréhension (confiance ${entry.confidence.toFixed(2)}) :** ${entry.statement}`,
      `  - Soutiens : ${entry.evidence.length ? entry.evidence.join(" ") : "aucun consigné"}`,
      `  - Objections : ${entry.counterEvidence.length ? entry.counterEvidence.join(" ") : "aucune consignée"}`,
      `  - Inconnues : ${entry.unknowns.length ? entry.unknowns.join(" ") : "aucune consignée"}`
    ].join("\n"))
  ].join("\n");
}
