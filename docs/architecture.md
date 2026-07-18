# Architecture d’ORION

## Principe

La mémoire est séparée en trois niveaux :

1. `AGENTS.md` : règles durables propres à un dépôt, chargées nativement par Codex.
2. `memory/*.md` : mémoire personnelle canonique, explicite et portable.
3. `.orion/context.md` : projection bornée et régénérable injectée au démarrage.

Le lanceur reste un adaptateur mince. La construction du contexte ne dépend ni de Codex ni d’un modèle, ce qui permettra d’ajouter Ollama, d’autres agents, du RAG ou une base vectorielle derrière une interface de sélection sans migrer la mémoire source.

La mémoire organique ajoute un état structuré et un journal immuable autour du noyau Markdown. Consultez `memoire-organique.md` pour son cycle de vie.

HEART_CORE se place au-dessus de cette mémoire : il produit un battement compact pour chaque demande, conserve en profondeur les expériences marquantes et garde des racines vers leurs souvenirs sources. Codex raisonne ; HEART_CORE oriente ; la mémoire organique se souvient.

## Modules

- `context.js` lit, ordonne, borne et matérialise le contexte.
- `memory.js` réalise les écritures explicites.
- `launcher.js` adapte ce contexte à Codex CLI.
- `cli.js` expose l’interface utilisateur.
- `projects.js` découvre les projets locaux sans base de données.
- `activity.js` conserve un journal compact des derniers échanges utiles.
- `organic/store.js` assure les écritures atomiques et le journal d’événements.
- `organic/engine.js` gère souvenirs, liens, rappel et vieillissement.
- `organic/text.js` fournit l’indexation lexicale locale.
- `heart/store.js` conserve l’état du cœur et son journal immuable.
- `heart/core.js` gère principes, objectifs, expériences, impulsions et révisions.

## Étapes futures

La prochaine couche sera un catalogue de projets et un sélecteur déterministe. Les résumés automatiques viendront ensuite, avec validation du format et conservation des sources. Une indexation vectorielle ne sera ajoutée que lorsque le volume rendra la sélection textuelle insuffisante.
