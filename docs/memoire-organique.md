# Mémoire organique V1

La mémoire d’ORION sépare le noyau humain des souvenirs évolutifs.

## Noyau

Les fichiers Markdown de `memory/` restent la vérité lisible et protégée : identité, projets, décisions, tâches et journal.

## Souvenirs

`memory/organic/state.json` matérialise les souvenirs et leurs relations. Chaque souvenir possède un type, une portée, une catégorie, un résumé, des mots-clés, une importance, une confiance, une provenance, un état, des compteurs d’utilisation et des dates de vie.

Chaque souvenir porte également un statut épistémique explicite :

- `verified` : observation appuyée par une source observable ;
- `declared` : déclaration conservée fidèlement, sans certifier que son contenu est objectivement vrai ;
- `probable` : inférence ou synthèse raisonnable ;
- `symbolic` : récit, identité ou héritage assumé comme symbolique ;
- `unknown` : provenance ou statut insuffisant pour conclure.

Le statut est dérivé de la provenance. Un contenu déclaré ou inféré ne peut donc pas devenir silencieusement `verified`. Les choix explicites `symbolic` et `unknown` permettent en outre de préserver un sens important sans le transformer en fait.

Les états disponibles en V1 sont `active`, `dormant` et `archived`. Un souvenir protégé reste actif. L’ancienneté réduit progressivement la force des souvenirs ordinaires sans les supprimer.

## Journal immuable

`memory/organic/events.jsonl` enregistre chaque création, rappel et maintenance. L’état JSON peut ainsi évoluer sans perdre l’histoire de la mémoire.

## Réveil

La demande est réduite à des mots significatifs. ORION combine ensuite pertinence, portée, importance, confiance, récence et état de vie. Seuls les meilleurs souvenirs sont injectés dans Codex. Une activation augmente le compteur de rappel, mais ne modifie pas directement l’importance déclarée.

## Relations

Les souvenirs partageant un contexte ou des mots importants sont reliés. Les observations répétées renforcent le lien. La V1 utilise une liste d’arêtes légère plutôt qu’une base graphe.

## Capture

Une conversation terminée devient un épisode compact avec sa demande, son résultat et son répertoire. Les fichiers de projet restent des preuves observables indépendantes de la conversation.

## Maintenance

`orion memory maintain` recalcule les états de vie et retire uniquement les liens devenus négligeables. Aucun souvenir n’est supprimé.

La maintenance migre aussi les souvenirs anciens vers les statuts épistémiques. Au réveil, un audit recherche les provenances absentes et les vérifications non étayées ; toute anomalie rejoint la section « ce qui reste incertain » de WAKING-0X.

Cette V1 n’utilise ni embeddings ni base vectorielle. Ces index pourront être ajoutés plus tard comme accélérateurs régénérables, jamais comme source de vérité.
