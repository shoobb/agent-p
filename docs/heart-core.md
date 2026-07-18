# HEART_CORE V1

HEART_CORE est le noyau de continuité et de direction d’ORION. Il ne remplace ni Codex ni la mémoire organique.

## Trois profondeurs

1. **Battement actif** : mission, relation, impulsions et objectifs pertinents. Cette vue courte est injectée avant Codex.
2. **Cœur profond** : principes, objectifs et expériences marquantes accumulées sans petite limite arbitraire.
3. **Racines** : identifiants reliant chaque expérience aux souvenirs organiques et à leur provenance.

## Mutation lente

Une évolution fondamentale commence comme une proposition. Elle ne modifie rien tant qu’elle n’est pas acceptée. Une validation crée une révision contenant l’état avant et après ; `orion heart revert` peut restaurer l’état précédent.

## Expériences

Les conversations significatives — projet, réussite, erreur, décision, architecture ou découverte — deviennent des expériences du cœur. Les échanges ordinaires restent uniquement dans la mémoire organique.

## Impulsions

HEART_CORE compare la demande aux principes et objectifs, puis produit au maximum trois impulsions. Il donne une direction ; le LLM conserve le raisonnement et l’action.

## Stockage

- `memory/heart/state.json` : état courant, lisible et sauvegardable.
- `memory/heart/events.jsonl` : journal immuable de toutes les mutations.

Le moteur utilise uniquement la bibliothèque standard Node.js.
