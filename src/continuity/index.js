import path from "node:path";
import { GENERATED_DIR, MEMORY_DIR } from "../config.js";
import { ContinuityCore } from "./core.js";
export const continuityCore=new ContinuityCore({memoryDirectory:MEMORY_DIR,manifestFile:path.join(GENERATED_DIR,"continuity-manifest.json")});
export async function renderContinuity(){const report=await continuityCore.verify();if(report.status==="missing")return"# Continuité vérifiable\n\nManifeste absent : créer une référence avant la première sauvegarde.";return`# Continuité vérifiable\n\nÉtat par rapport au manifeste du ${report.manifestAt} : **${report.status}** (${report.checked} fichiers contrôlés).`;}
