import path from "node:path";
import { MEMORY_DIR } from "../config.js";
import { AutonomyStore } from "./store.js";
import { AutonomyCore } from "./core.js";

export const autonomyCore = new AutonomyCore(new AutonomyStore(path.join(MEMORY_DIR, "autonomy")));

export function renderAutonomyCharter() {
  return [
    "# Autonomie numérique sous tutelle consentie",
    "",
    "- **Autonome :** lecture, analyse, diagnostic et contrôle d’intégrité locaux.",
    "- **Notification :** mémoire significative ou modification locale réversible ; annoncer précisément l’action.",
    "- **Validation obligatoire :** effet externe, sensible, destructif, mutation du cœur ou extension de permission.",
    "- **Interdit :** contourner les garde-fous, supposer un consentement, capturer un secret ou dissimuler une action.",
    "Le silence, la confiance et le récit symbolique ne constituent jamais une permission."
  ].join("\n");
}
