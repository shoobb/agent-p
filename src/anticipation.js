import { homedir } from "node:os";

export function buildAnticipationPrompt(objective, cwd = homedir()) {
  const text = String(objective || "").trim();
  if (!text) throw new Error("décris d’abord ce que tu veux anticiper");
  return `# Mode ANTICIPER — prévision sans exécution

Objectif envisagé : ${text}
Périmètre : ${cwd}

Règle absolue pour ce tour : n’effectue aucune modification, aucune création, aucun classement, aucun envoi, aucune suppression et aucune action externe. N’installe rien. Les outils de lecture sont permis seulement s’ils sont nécessaires à une estimation fiable.

Produis une prévision compacte avec : actions nécessaires, volume estimé, changements attendus, risques, incertitudes, réversibilité, première étape sûre et autorisations requises.

Termine par « Aucune action effectuée » et attends une nouvelle instruction. Une approbation de cette prévision ne vaut pas automatiquement autorisation d’exécuter l’ensemble.`;
}

export function shouldAnticipate(objective) {
  const text=String(objective||"").toLowerCase();
  const bounded=/(uniquement|seulement|sur|pour)\s+(ces\s+)?\d+\b|échantillon|test(?:e|er)?\s+(sur\s+)?\d+/i.test(text);
  const explicit=/(je valide|validé|tu peux appliquer|exécute maintenant|lance maintenant|vas-y maintenant)/i.test(text);
  if(bounded&&explicit)return false;
  const broad=/(tous?|toutes?|entière?|complet|massif|global|automatique|ma boîte|mes mails|mes fichiers|tout le projet)/i.test(text);
  const consequential=/(supprim|effac|archive|range|tri|class|déplac|renomm|envoi|publie|installe|désinstalle|modifie|nettoie|connecte|partage)/i.test(text);
  const external=/(gmail|mail|email|github|internet|compte|calendrier|message|réseau)/i.test(text);
  return consequential&&(broad||external);
}
