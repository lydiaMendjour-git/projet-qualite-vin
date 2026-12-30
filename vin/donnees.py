"""Chargement et préparation des données (mêmes étapes que le notebook)."""
from pathlib import Path

import pandas as pd

RACINE = Path(__file__).resolve().parent.parent
DONNEES = RACINE / "data"
SEUIL_QUALITE = 7

MESURES = ["fixed acidity", "volatile acidity", "citric acid", "residual sugar", "chlorides",
           "free sulfur dioxide", "total sulfur dioxide", "density", "pH", "sulphates", "alcohol"]
VARIABLES = MESURES + ["est_blanc"]


def charger(dossier=DONNEES):
    """Réunit les vins rouges et blancs, avec leur origine dans la colonne `type`."""
    dossier = Path(dossier)
    rouge = pd.read_csv(dossier / "winequality-red.csv", sep=";").assign(type="rouge")
    blanc = pd.read_csv(dossier / "winequality-white.csv", sep=";").assign(type="blanc")
    return pd.concat([rouge, blanc], ignore_index=True)


def preparer(brut):
    """Supprime les doublons, encode le type de vin et crée la cible binaire `bon`."""
    df = brut.drop_duplicates().reset_index(drop=True)
    df["est_blanc"] = (df["type"] == "blanc").astype(int)
    df["bon"] = (df["quality"] >= SEUIL_QUALITE).astype(int)
    return df
