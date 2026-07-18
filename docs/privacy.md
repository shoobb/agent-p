# Données locales et publication sûre

ORION est conçu pour séparer le logiciel partageable des données personnelles.

- `memory.example/` est un modèle public et neutre.
- `memory/` contient la mémoire créée par chaque utilisateur ; il est ignoré par Git.
- `.orion/` ne contient que des projections et journaux régénérables ; il est ignoré par Git.
- Les fichiers dont le nom évoque un secret, un jeton, un mot de passe, un identifiant ou un code de récupération ne doivent jamais être ajoutés à une mémoire ou à un dépôt.

Avant de partager une dérivation, exécutez `git status`, inspectez les fichiers ajoutés, puis publiez uniquement le code, la documentation et des exemples anonymes.
