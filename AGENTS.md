# ORION

ORION prépare Codex ; il ne remplace jamais Codex ni ses instructions système.

## Principes

- Appliquer le guide général : code organique, code léger et code fluide.

- Rester sans dépendance de production tant que la bibliothèque standard Node.js suffit.
- Un module, une responsabilité.
- La mémoire canonique est du Markdown lisible dans `memory/`.
- Le contexte généré dans `.orion/` est un artefact, jamais la source de vérité.
- Toute évolution du format mémoire doit rester migrable et rétrocompatible.
- Ne jamais lire, journaliser, mémoriser ni versionner les fichiers identifiés comme secrets, identifiants ou codes de récupération.

## Vérification

Exécuter `npm test` et `npm run check` après une modification du code.
