# Classification de la qualité du vin

Prédit si un vin est bon (note ≥ 7 sur 10) à partir de 11 mesures physico-chimiques et de son type, rouge ou blanc.
Projet du cours Machine Learning 1 (2026-2027).

Auteurs : Lydia MENDJOUR, Abir OUADHOUR.

Modèle final : SVM à noyau RBF. Sur le jeu de test : AUC 0,852, F1 0,588, rappel 74 %, précision 49 %.

![Application web](rapport/figures/11_application_a.png)

L'application « Le verre et la note » remplit un verre selon la probabilité que le vin soit bon. Elle explique son verdict,
propose de deviner la note d'un vin mystère, et existe en français et en anglais, en mode sombre et en mode clair.

## Contenu

| Dossier | Rôle |
|---|---|
| `notebook/` | Notebook complet, déjà exécuté |
| `rapport/` | Rapport technique (Word et PDF), figures et résultats chiffrés |
| `data/` | Les deux fichiers de données |
| `vin/` | Code réutilisable : préparation des données et modèle |
| `modeles/` | Modèle entraîné et ses réglages |
| `app/` | Application web |
| `tests/` | Tests unitaires |

## Lancer avec Docker

    docker build -t projet-vin .
    docker run --rm -p 5000:5000 projet-vin

Ouvrir ensuite http://localhost:5000.

## Lancer avec Python (3.12 ou plus récent)

    python -m venv .venv
    source .venv/bin/activate        # Windows : .venv\Scripts\activate
    pip install -r requirements-dev.txt

    python -m app.app                # application web sur http://localhost:5000
    python -m pytest                 # tests
    jupyter notebook notebook/projet_qualite_vin.ipynb
    python -m vin.modele             # réentraîner le modèle

## Interroger l'application par programme

    curl -X POST http://localhost:5000/api/predire -H "Content-Type: application/json" \
      -d '{"type":"blanc","fixed acidity":7,"volatile acidity":0.25,"citric acid":0.3,"residual sugar":3,"chlorides":0.03,"free sulfur dioxide":30,"total sulfur dioxide":110,"density":0.9905,"pH":3.2,"sulphates":0.5,"alcohol":12.8}'

## Données

Cortez et al., Wine Quality, UCI Machine Learning Repository : https://archive.ics.uci.edu/ml/datasets/Wine+Quality
