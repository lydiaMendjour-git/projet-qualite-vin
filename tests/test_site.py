"""Le site calcule les prédictions dans le navigateur : ses données doivent rester fidèles au modèle Python."""
import base64
import json

import numpy as np
import pandas as pd
import pytest

from app.exporter import SORTIE
from vin.donnees import charger, preparer
from vin.modele import charger_modele, separer


@pytest.fixture(scope="module")
def site():
    texte = SORTIE.read_text(encoding="utf-8")
    return json.loads(texte[texte.index("{"):].rstrip().rstrip(";"))


def probabilites(modele, X):
    """Même calcul que docs/js/moteur.js, à partir des nombres exportés."""
    c = {k: np.array(modele[k]) for k in ("moyenne", "ecart", "lambda", "moyenne2", "ecart2")}
    z, l = (X - c["moyenne"]) / c["ecart"], c["lambda"]
    positif = ((np.maximum(z, 0) + 1) ** l - 1) / l
    negatif = -((1 - np.minimum(z, 0)) ** (2 - l) - 1) / (2 - l)
    z = (np.where(z >= 0, positif, negatif) - c["moyenne2"]) / c["ecart2"]
    supports, poids = (np.frombuffer(base64.b64decode(modele[k]), "<f4").astype(float) for k in ("supports", "poids"))
    distances = ((z[:, None, :] - supports.reshape(len(poids), -1)[None]) ** 2).sum(axis=2)
    score = np.exp(-modele["gamma"] * distances) @ poids + modele["constante"]
    return 1 / (1 + np.exp(modele["a"] * score + modele["b"]))


def test_modele_exporte_fidele(site):
    X = separer(preparer(charger()))[1].head(200)
    X = X[site["modele"]["variables"]]
    attendu = charger_modele().predict_proba(X)[:, 1]
    assert np.abs(probabilites(site["modele"], X.to_numpy(float)) - attendu).max() < 1e-4


def test_vins_mysteres_viennent_du_jeu_de_test(site):
    df = preparer(charger())
    test = df.loc[separer(df)[1].index]
    montres = pd.DataFrame(site["vinsTest"], columns=["type", "quality", *site["mesures"]])
    assert np.allclose(montres[site["mesures"]], test[site["mesures"]])
    assert montres["quality"].tolist() == test["quality"].tolist()


def test_notes_du_site(site):
    assert sum(site["notes"].values()) == 5320
