"""Exporte le modèle et les données du site dans docs/js/donnees.js.

Le site calcule ainsi les prédictions dans le navigateur, sans serveur : il peut être publié avec GitHub Pages.
Relancer après un nouvel entraînement : python -m app.exporter
"""
import base64
import json

import numpy as np

from vin.donnees import MESURES, RACINE, VARIABLES, charger, preparer
from vin.modele import charger_modele, lire_metadonnees, separer

SORTIE = RACINE / "docs" / "js" / "donnees.js"


def encoder(tableau):
    return base64.b64encode(np.asarray(tableau, dtype="<f4").tobytes()).decode()


def exporter_modele(modele):
    """Tous les nombres nécessaires pour refaire le calcul du SVM calibré."""
    calibre = modele.calibrated_classifiers_[0]
    transformation, svm = calibre.estimator.named_steps["transformation"], calibre.estimator.named_steps["modele"]
    echelle, puissance = transformation.named_steps["echelle"], transformation.named_steps["puissance"]
    return {
        "variables": VARIABLES,
        "moyenne": echelle.mean_.tolist(), "ecart": echelle.scale_.tolist(), "lambda": puissance.lambdas_.tolist(),
        "moyenne2": puissance._scaler.mean_.tolist(), "ecart2": puissance._scaler.scale_.tolist(),
        "supports": encoder(svm.support_vectors_), "poids": encoder(svm.dual_coef_[0]),
        "gamma": float(svm._gamma), "constante": float(svm.intercept_[0]),
        "a": float(calibre.calibrators[0].a_), "b": float(calibre.calibrators[0].b_),
        "seuil": lire_metadonnees()["seuil"],
    }


def exporter_donnees():
    df = preparer(charger())
    par_type = dict(list(df.groupby("type")))
    test = df.loc[separer(df)[1].index]
    histogrammes = {}
    for m in MESURES:
        bas, haut = df[m].quantile([0.005, 0.995])
        bords = np.linspace(bas, haut, 25)
        histogrammes[m] = {"bas": float(bas), "haut": float(haut),
                           **{nom: (100 * np.histogram(d[m], bords)[0] / len(d)).round(2).tolist()
                              for nom, d in (("bon", df[df["bon"] == 1]), ("autre", df[df["bon"] == 0]))}}
    resultats = json.loads((RACINE / "rapport" / "resultats.json").read_text(encoding="utf-8"))
    variables = test[VARIABLES]
    return {
        # Répartition des probabilités données aux vins de test : sert à situer un vin parmi eux.
        "rangs": np.quantile(charger_modele().predict_proba(variables)[:, 1], np.linspace(0, 1, 101)).round(4).tolist(),
        "bornes": {m: [float(df[m].min()), float(df[m].max())] for m in MESURES},
        "typique": {t: {m: float(d[m].median()) for m in MESURES} for t, d in par_type.items()},
        # Les curseurs couvrent 98 % des vins de chaque type.
        "plages": {t: {m: d[m].quantile([0.01, 0.99]).tolist() for m in MESURES} for t, d in par_type.items()},
        "notes": {str(n): int(v) for n, v in df["quality"].value_counts().sort_index().items()},
        "histogrammes": histogrammes,
        "correlations": {m: round(float(df[m].corr(df["bon"])), 3) for m in MESURES},
        # Vins du jeu de test : [type, note, mesures...]. Le modèle n'a pas appris dessus.
        "vinsTest": [[v["type"], int(v["quality"]), *(float(v[m]) for m in MESURES)] for _, v in test.iterrows()],
        "resultats": {"test": resultats["test"], "importance": resultats["importance"], "par_note": resultats["par_note"]},
    }


def exporter():
    contenu = {"mesures": MESURES, **exporter_donnees(), "modele": exporter_modele(charger_modele())}
    return "// Fichier généré par app/exporter.py : ne pas modifier à la main.\nconst DONNEES = " + json.dumps(contenu, ensure_ascii=False) + ";\n"


if __name__ == "__main__":
    SORTIE.write_text(exporter(), encoding="utf-8")
    print("Site mis à jour :", SORTIE)
