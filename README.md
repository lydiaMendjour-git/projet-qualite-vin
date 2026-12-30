# Classification de la qualité du vin

Prédit si un vin est bon (note ≥ 7 sur 10) à partir de 11 mesures physico-chimiques et de son type, rouge ou blanc.
Projet du cours Machine Learning 1 (2026-2027).

Auteurs : Lydia MENDJOUR, Abir OUADHOUR.

Modèle final : SVM à noyau RBF. Sur le jeu de test : AUC 0,852, F1 0,588, rappel 74 %, précision 49 %.

**Site en ligne : https://lydiamendjour-git.github.io/projet-qualite-vin/**

![Page d'accueil du site](rapport/figures/11_application_a.png)

Le site « Le verre et la note » a six pages :

- **Accueil** : un verre se remplit au fil du défilement et raconte le projet en quatre chiffres.
- **Dégustation** : on règle les onze mesures, on verse le vin, puis la note apparaît avec un commentaire personnalisé.
- **Vins mystères** : cinq vrais vins à deviner, contre le modèle.
- **Les données**, **Le modèle** et **Le projet** : les résultats, expliqués simplement.

Il existe en français et en anglais, en mode sombre et en mode clair. Le calcul se fait dans le navigateur, sans serveur.

![La note révélée](rapport/figures/11_application_c.png)

## Contenu

| Dossier | Rôle |
|---|---|
| `notebook/` | Notebook complet, déjà exécuté |
| `rapport/` | Rapport technique (Word et PDF), figures et résultats chiffrés |
| `data/` | Les deux fichiers de données |
| `vin/` | Code réutilisable : préparation des données et modèle |
| `modeles/` | Modèle entraîné et ses réglages |
| `docs/` | Le site web, publié avec GitHub Pages |
| `app/` | Serveur local (Flask) et export du modèle vers le site |
| `tests/` | Tests unitaires |

## Ouvrir le site sans rien installer

Télécharger le dépôt, puis double-cliquer sur `docs/index.html` : le site s'ouvre dans le navigateur.

## Lancer avec Docker

    docker build -t projet-vin .
    docker run --rm -p 5000:5000 projet-vin

Ouvrir ensuite http://localhost:5000.

## Lancer avec Python (3.12 ou plus récent)

    python -m venv .venv
    source .venv/bin/activate        # Windows : .venv\Scripts\activate
    pip install -r requirements-dev.txt

    python -m app.app                # site et API sur http://localhost:5000
    python -m pytest                 # tests
    jupyter notebook notebook/projet_qualite_vin.ipynb
    python -m vin.modele             # réentraîner le modèle
    python -m app.exporter           # mettre à jour les données du site

## Interroger l'application par programme

    curl -X POST http://localhost:5000/api/predire -H "Content-Type: application/json" \
      -d '{"type":"blanc","fixed acidity":7,"volatile acidity":0.25,"citric acid":0.3,"residual sugar":3,"chlorides":0.03,"free sulfur dioxide":30,"total sulfur dioxide":110,"density":0.9905,"pH":3.2,"sulphates":0.5,"alcohol":12.8}'

## Données

Cortez et al., Wine Quality, UCI Machine Learning Repository : https://archive.ics.uci.edu/ml/datasets/Wine+Quality

Les photos du site viennent de Pexels et de Wikimedia Commons : auteurs et licences sur la page « Le projet ».
