import pandas as pd
import pytest

from vin.donnees import MESURES, VARIABLES, charger, preparer


@pytest.fixture(scope="module")
def brut():
    return charger()


def test_chargement_complet(brut):
    assert (brut["type"] == "rouge").sum() == 1599
    assert (brut["type"] == "blanc").sum() == 4898
    assert set(MESURES) <= set(brut.columns)
    assert brut.isna().sum().sum() == 0


def test_doublons_supprimes(brut):
    df = preparer(brut)
    assert len(df) == 5320
    assert not df.duplicated().any()


def test_cible_binaire_a_partir_de_7():
    base = {m: 1.0 for m in MESURES}
    brut = pd.DataFrame([{**base, "quality": q, "type": "rouge"} for q in (6, 7, 8)])
    assert preparer(brut)["bon"].tolist() == [0, 1, 1]


def test_encodage_du_type():
    base = {m: 1.0 for m in MESURES}
    brut = pd.DataFrame([{**base, "quality": 5, "type": t} for t in ("rouge", "blanc")])
    assert preparer(brut)["est_blanc"].tolist() == [0, 1]


def test_la_note_n_est_pas_une_variable():
    assert "quality" not in VARIABLES and "bon" not in VARIABLES
