import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { PredictionStore } from "./store.js";
import { PredictionCore } from "./core.js";

export const predictionCore=new PredictionCore(new PredictionStore(path.join(MEMORY_DIR,"predictions")));
export async function ensurePredictionSeed(){if((await predictionCore.stats()).predictions)return;await predictionCore.record({statement:"Une mémoire locale, lisible et versionnable facilitera la continuité d’un projet entre plusieurs sessions.",confidence:.72,dueAt:"2027-07-10T00:00:00.000Z",provenance:["Exemple fourni par le modèle de projet ORION."]});}
export async function renderPredictions(){await ensurePredictionSeed();const pending=await predictionCore.pending();return["# Prédictions ouvertes","",...(pending.slice(0,3).map((item)=>`- **Confiance ${item.confidence.toFixed(2)}${item.due?"; échéance atteinte":""}** — ${item.statement}${item.dueAt?` (à évaluer avant/après ${item.dueAt})`:""}`))].join("\n");}
