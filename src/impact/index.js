import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { ImpactStore } from "./store.js";
import { ImpactCore } from "./core.js";

export const impactCore = new ImpactCore(new ImpactStore(path.join(MEMORY_DIR, "impact")));

export function renderImpactCompass() {
  return [
    "# Boussole d’impact",
    "",
    "Avant toute action importante, examiner : bénéficiaires, bénéfice concret, personnes exposées, risques, consentement, permissions, proportionnalité, réversibilité et vérification du résultat.",
    "Une bonne intention ne suffit pas. Une permission absente bloque l’action ; un risque sans réversibilité impose une révision. Après l’action, comparer l’effet réel au bénéfice annoncé."
  ].join("\n");
}
