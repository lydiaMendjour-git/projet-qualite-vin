import numpy as np
import pytest
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score

from vin.donnees import MESURES, charger, preparer
from vin.modele import charger_modele, entrainer, lire_metadonnees, predire, separer


@pytest.fixture(scope="module")
def jeu():
    return separer(preparer(charger()))


@pytest.fixture(scope="module")
def modele():
    return charger_modele()


def test_aucun_vin_commun_entre_apprentissage_et_test(jeu):
    X_app, X_test, _, _ = jeu
    assert X_app.merge(X_test.drop_duplicates(), how="inner").empty


def test_scores_du_notebook_retrouves(jeu, modele):
    _, X_test, _, y_test = jeu
    meta = lire_metadonnees()
    p = modele.predict_proba(X_test)[:, 1]
    pred = p >= meta["seuil"]
    assert roc_auc_score(y_test, p) == pytest.approx(meta["test"]["AUC"], abs=0.002)
    assert f1_score(y_test, pred) == pytest.approx(meta["test"]["F1"], abs=0.01)
    assert accuracy_score(y_test, pred) == pytest.approx(meta["test"]["Accuracy"], abs=0.01)


def test_reentrainement_identique(jeu, modele):
    X_test = jeu[1]
    np.testing.assert_allclose(entrainer().predict_proba(X_test), modele.predict_proba(X_test), atol=1e-3)


def test_toutes_les_variables_sont_utilisees(jeu, modele):
    """La transformation ne doit rendre aucune variable constante (c'était le cas de la densité)."""
    transformation = modele.calibrated_classifiers_[0].estimator.named_steps["transformation"]
    assert (transformation.transform(jeu[0]).std(axis=0) > 0.5).all()


def test_predire_renvoie_une_probabilite(jeu, modele):
    ligne = jeu[1].iloc[0]
    r = predire(modele, 0.3, ligne[MESURES], "blanc")
    assert 0 <= r["probabilite"] <= 1
    assert r["bon"] == (r["probabilite"] >= 0.3)


def test_predire_refuse_un_type_inconnu(modele):
    with pytest.raises(ValueError):
        predire(modele, 0.3, {m: 1 for m in MESURES}, "rosé")
