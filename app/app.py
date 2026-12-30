"""Application web : sert le site du dossier docs/ et une adresse de prédiction pour les programmes.

Lancer depuis la racine du projet : python -m app.app, puis ouvrir http://localhost:5000
"""
import math

from flask import Flask, jsonify, request

from vin.donnees import MESURES, RACINE, charger, preparer
from vin.modele import charger_modele, lire_metadonnees, predire

app = Flask(__name__, static_folder=str(RACINE / "docs"), static_url_path="")
app.json.sort_keys = False
MODELE = charger_modele()
SEUIL = lire_metadonnees()["seuil"]
_donnees = preparer(charger())
BORNES = {m: (float(_donnees[m].min()), float(_donnees[m].max())) for m in MESURES}


def lire_mesures(source):
    """Vérifie les saisies. Renvoie (mesures, erreurs, avertissements)."""
    mesures, erreurs, avertissements = {}, [], []
    for m in MESURES:
        try:
            valeur = float(str(source.get(m, "")).replace(",", "."))
        except ValueError:
            valeur = math.nan
        if not math.isfinite(valeur) or valeur < 0:
            erreurs.append(f"{m} : entrez un nombre positif.")
            continue
        mesures[m] = valeur
        bas, haut = BORNES[m]
        if not bas <= valeur <= haut:
            avertissements.append(f"{m} : {valeur:g} est hors des valeurs connues du modèle ({bas:g} à {haut:g}).")
    if source.get("type") not in ("rouge", "blanc"):
        erreurs.append("type : choisissez rouge ou blanc.")
    return mesures, erreurs, avertissements


@app.get("/")
def accueil():
    return app.send_static_file("index.html")


@app.post("/api/predire")
def api_predire():
    donnees = request.get_json(silent=True)
    if not isinstance(donnees, dict):
        return jsonify(erreurs=["Envoyez un objet JSON."]), 400
    mesures, erreurs, avertissements = lire_mesures(donnees)
    if erreurs:
        return jsonify(erreurs=erreurs), 400
    return jsonify(**predire(MODELE, SEUIL, mesures, donnees["type"]), avertissements=avertissements)


if __name__ == "__main__":
    print("Application prête : ouvrez http://localhost:5000 (Ctrl+C pour arrêter)")
    app.run(host="127.0.0.1", port=5000)
