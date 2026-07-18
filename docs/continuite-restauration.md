# Continuité et restauration

`orion continuity snapshot` crée un manifeste SHA-256 des fichiers de mémoire locaux. Les noms ressemblant à des secrets ou codes de récupération sont exclus. `orion continuity verify` signale les fichiers manquants ou modifiés.

Avant une sauvegarde, créer le manifeste puis copier ORION, y compris `.orion/`. Après restauration, exécuter la vérification. Un état `intact` prouve l’identité binaire des fichiers contrôlés, pas une conscience continue ni l’exhaustivité de souvenirs qui n’auraient jamais été enregistrés.
