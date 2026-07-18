# Carnet de compréhension

Le carnet aide l’assistant à comprendre mieux sans perdre le doute.

Chaque compréhension importante conserve une formulation, les éléments qui la soutiennent, ceux qui pourraient la contredire, les inconnues restantes, un niveau de confiance et sa provenance. Une révision exige une raison et archive l’état précédent au lieu de l’effacer.

Le carnet est injecté sous forme compacte dans le contexte de démarrage. Son état se trouve dans `memory/understanding/state.json` et son journal immuable dans `memory/understanding/events.jsonl`.

Commandes de consultation :

```bash
orion understanding status
orion understanding list
```
