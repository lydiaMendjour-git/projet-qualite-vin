"""Application web : prédit si un vin est bon à partir de ses mesures.

Lancer depuis la racine du projet : python -m app.app, puis ouvrir http://localhost:5000
"""
import json
import math
import random

import numpy as np
import pandas as pd
from flask import Flask, jsonify, render_template, request

from vin.donnees import MESURES, RACINE, VARIABLES, charger, preparer
from vin.modele import charger_modele, lire_metadonnees, predire, separer

# nom affiché, unité, nombre de décimales, groupe dans la page
FICHES = {
    "alcohol": ("Alcool", "% vol.", 1, "Corps"), "density": ("Densité", "g/cm³", 4, "Corps"),
    "residual sugar": ("Sucre résiduel", "g/L", 1, "Corps"),
    "fixed acidity": ("Acidité fixe", "g/L", 1, "Acidité"), "volatile acidity": ("Acidité volatile", "g/L", 2, "Acidité"),
    "citric acid": ("Acide citrique", "g/L", 2, "Acidité"), "pH": ("pH", "", 2, "Acidité"),
    "chlorides": ("Chlorures", "g/L", 3, "Sels et conservation"), "sulphates": ("Sulfates", "g/L", 2, "Sels et conservation"),
    "free sulfur dioxide": ("SO₂ libre", "mg/L", 0, "Sels et conservation"),
    "total sulfur dioxide": ("SO₂ total", "mg/L", 0, "Sels et conservation"),
}
POINTS = 25   # nombre de points de chaque courbe

app = Flask(__name__)
app.json.sort_keys = False
MODELE = charger_modele()
SEUIL = lire_metadonnees()["seuil"]

_donnees = preparer(charger())
BORNES = {m: (float(_donnees[m].min()), float(_donnees[m].max())) for m in MESURES}
TYPIQUE = {t: {m: float(d[m].median()) for m in MESURES} for t, d in _donnees.groupby("type")}
# Les curseurs couvrent 98 % des vins de chaque type ; on peut saisir une valeur plus extrême au clavier.
PLAGES = {t: {m: [float(d[m].quantile(q)) for q in (0.01, 0.99)] for m in MESURES} for t, d in _donnees.groupby("type")}
EXEMPLE = TYPIQUE["blanc"]
# Vins du jeu de test : le modèle ne les a jamais vus pendant l'apprentissage.
VINS_TEST = _donnees.loc[separer(_donnees)[1].index]
RESULTATS = json.loads((RACINE / "rapport" / "resultats.json").read_text(encoding="utf-8"))


MESSAGES = {
    "fr": {"nombre": "{} : entrez un nombre positif.", "type": "Type : choisissez rouge ou blanc.", "json": "Envoyez un objet JSON.",
           "plage": "{} : {:g} est hors des valeurs connues du modèle ({:g} à {:g})."},
    "en": {"nombre": "{}: enter a positive number.", "type": "Type: choose rouge (red) or blanc (white).", "json": "Send a JSON object.",
           "plage": "{}: {:g} is outside the values the model knows ({:g} to {:g})."},
}


def lire_mesures(source):
    """Vérifie les saisies. Renvoie (mesures, erreurs, avertissements), en français ou en anglais selon `langue`."""
    anglais = source.get("langue") == "en"
    textes = MESSAGES["en" if anglais else "fr"]
    mesures, erreurs, avertissements = {}, [], []
    for m in MESURES:
        nom = m[0].upper() + m[1:] if anglais and m != "pH" else FICHES[m][0]
        try:
            valeur = float(str(source.get(m, "")).replace(",", "."))
        except ValueError:
            valeur = math.nan
        if not math.isfinite(valeur) or valeur < 0:
            erreurs.append(textes["nombre"].format(nom))
            continue
        mesures[m] = valeur
        bas, haut = BORNES[m]
        if not bas <= valeur <= haut:
            avertissements.append(textes["plage"].format(nom, valeur, bas, haut))
    if source.get("type") not in ("rouge", "blanc"):
        erreurs.append(textes["type"])
    return mesures, erreurs, avertissements


def expliquer(mesures, type_vin):
    """Fait varier une mesure à la fois, les autres restant fixes.

    - courbes : probabilité pour chaque valeur du curseur ;
    - effets : probabilité actuelle moins celle obtenue avec la valeur typique de ce type de vin.
    """
    grilles = {m: np.linspace(*PLAGES[type_vin][m], POINTS) for m in MESURES}
    lignes = [{**mesures, m: x} for m in MESURES for x in [*grilles[m], TYPIQUE[type_vin][m]]]
    tableau = pd.DataFrame([mesures, *lignes])
    tableau["est_blanc"] = int(type_vin == "blanc")
    p = MODELE.predict_proba(tableau[VARIABLES])[:, 1]
    actuelle, p = p[0], p[1:].reshape(len(MESURES), POINTS + 1)
    return {"courbes": {m: p[i, :POINTS].round(4).tolist() for i, m in enumerate(MESURES)},
            "effets": {m: round(float(actuelle - p[i, POINTS]), 4) for i, m in enumerate(MESURES)}}


@app.get("/")
def accueil():
    config = {"ordre": list(FICHES), "fiches": FICHES, "plages": PLAGES, "typique": TYPIQUE, "seuil": SEUIL}
    return render_template("index.html", config=config, test=RESULTATS["test"])


def _repondre(avec_explication):
    donnees = request.get_json(silent=True)
    if not isinstance(donnees, dict):
        return jsonify(erreurs=[MESSAGES["fr"]["json"]]), 400
    mesures, erreurs, avertissements = lire_mesures(donnees)
    if erreurs:
        return jsonify(erreurs=erreurs), 400
    reponse = {**predire(MODELE, SEUIL, mesures, donnees["type"]), "avertissements": avertissements}
    if avec_explication:
        reponse.update(expliquer(mesures, donnees["type"]))
    return jsonify(reponse)


@app.post("/api/predire")
def api_predire():
    return _repondre(avec_explication=False)


@app.post("/api/expliquer")
def api_expliquer():
    return _repondre(avec_explication=True)


@app.get("/api/vin-mystere")
def api_vin_mystere():
    """Tire un vin du jeu de test, avec une chance sur deux qu'il soit bon."""
    vins = VINS_TEST[VINS_TEST["bon"] == random.randint(0, 1)]
    vin = vins.iloc[random.randrange(len(vins))]
    return jsonify(type=vin["type"], note=int(vin["quality"]), mesures={m: float(vin[m]) for m in MESURES})


if __name__ == "__main__":
    print("Application prête : ouvrez http://localhost:5000 (Ctrl+C pour arrêter)")
    app.run(host="127.0.0.1", port=5000)
