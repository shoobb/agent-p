# Étude de Codex CLI pour ORION

Étude réalisée le 9 juillet 2026 sur Codex CLI 0.144.0 et la documentation officielle actuelle.

## Mécanismes natifs

### Prompt initial

`codex [PROMPT]` démarre une session interactive avec un prompt. `codex exec [PROMPT]` accepte aussi `-` pour lire l’entrée standard. C’est le point d’injection dynamique le plus simple et le plus stable pour ORION.

### `AGENTS.md`

Codex découvre une chaîne d’instructions au démarrage, du niveau global au répertoire courant, avec priorité aux fichiers les plus proches. C’est le mécanisme recommandé pour les conventions durables d’un projet. Il ne convient pas à une mémoire volumineuse ou souvent réécrite.

### Configuration

Codex charge `~/.codex/config.toml`, les configurations de projet approuvées et des profils sélectionnables. `developer_instructions` injecte des instructions supplémentaires. `model_instructions_file` remplace les instructions intégrées : trop intrusif et fragile pour ORION. La clé `instructions` est réservée à un usage futur.

### Reprise de session

`codex resume --last [PROMPT]` recharge le transcript d’une conversation et accepte un prompt de suivi. C’est la meilleure continuité exacte, mais pas une mémoire globale : elle reste attachée à une session et à son répertoire.

### Mémoire native

La personnalisation actuelle distingue explicitement `AGENTS.md` (comportement durable) et les mémoires (contexte appris). Cette mémoire doit rester complémentaire. ORION ne doit pas lire directement les bases SQLite privées de `~/.codex`, car leur schéma n’est pas une API publique stable.

### MCP, skills, plugins et hooks

MCP donne accès à des sources et actions externes ; les skills encapsulent des workflows ; les plugins les distribuent ; les hooks encadrent le cycle des outils. Ce sont d’excellents points d’extension futurs, mais aucun ne constitue à lui seul un mécanisme universel de contexte initial.

## Comparaison

| Méthode | Portée | Atout | Limite | Usage ORION |
|---|---|---|---|---|
| Prompt initial | Session | Dynamique, officiel, simple | Consomme du contexte | Projection mémoire |
| `AGENTS.md` | Dépôt/arborescence | Natif et hiérarchique | Doit rester concis | Règles projet |
| `developer_instructions` | Global/profil/projet | Priorité claire | Mauvais support pour contenu changeant | Rares invariants |
| `model_instructions_file` | Modèle/session | Contrôle total | Remplace le socle Codex | À éviter |
| `resume` | Conversation | Transcript exact | Peu portable | Continuité locale |
| Mémoire native | Utilisateur/projet | Intégrée | Interface et sélection propres à Codex | Complément |
| MCP/RAG | Sources externes | Recherche à la demande | Complexité et latence | Phase ultérieure |

## Choix

La solution la plus robuste est hybride : laisser Codex charger nativement les règles via `AGENTS.md`, générer un petit contexte dynamique comme prompt initial et proposer `resume` lorsque la continuité exacte est préférable. Cette approche utilise des interfaces publiques, ne modifie pas les instructions fondamentales et garde la mémoire indépendante du fournisseur.
