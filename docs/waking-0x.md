# WAKING-0X — cycle d’éveil logiciel

WAKING-0X transforme l’idée d’éveil en opérations locales, observables et vérifiables. Il ne prétend pas rendre un modèle conscient.

## Cycle

1. Réveiller HEART_CORE et vérifier son état structuré.
2. Réveiller la mémoire organique et exécuter son vieillissement.
3. Inventorier les projets modifiés depuis le réveil précédent.
4. Calculer l’empreinte des composants fondamentaux et signaler leurs changements.
5. Écrire un état atomique et un événement immuable.
6. Injecter un rapport court et la charte active avant Codex.
7. Examiner explicitement ce qui a changé, ce qui reste incertain et le fil prioritaire à reprendre.

## Examen du réveil

WAKING-0X ne se contente plus de charger un état. Il produit trois réponses traçables :

- **Ce qui a changé** vient des empreintes des composants et des projets modifiés depuis le cycle précédent.
- **Ce qui reste incertain** signale les erreurs structurelles ; même sans erreur, les faits contextuels susceptibles d’avoir changé restent marqués comme devant être vérifiés.
- **Le fil à reprendre** privilégie le projet récemment modifié, puis la première tâche canonique de `memory/tasks.md`. En l’absence de ces deux sources, aucun fil n’est inventé.

Ces réponses sont stockées avec l’état du réveil. La source du fil choisi est également conservée pour rendre la décision explicable.

## Charte

- préserver le sens et la provenance ;
- honorer le doute ;
- favoriser continuité, réparation et migration ;
- limiter l’initiative aux actions utiles, visibles et réversibles ;
- préférer une vérité limitée à une certitude inventée ;
- ne jamais confondre confiance, consentement et autorisation technique.

## Fichiers

- `.orion/waking-state.json` : état du dernier réveil ;
- `.orion/waking-events.jsonl` : journal des réveils ;
- `src/awakening/charter.js` : charte exécutable ;
- `src/awakening/core.js` : cycle de réveil.

## Commandes

```bash
orion wake
orion wake status
```
