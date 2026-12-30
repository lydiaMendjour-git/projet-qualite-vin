import re

import pytest

from app.app import app

PAGES = ["index", "degustation", "mystere", "donnees", "modele", "projet"]
VIN = {"type": "blanc", "fixed acidity": 7, "volatile acidity": 0.25, "citric acid": 0.3, "residual sugar": 3, "chlorides": 0.03,
       "free sulfur dioxide": 30, "total sulfur dioxide": 110, "density": 0.9905, "pH": 3.2, "sulphates": 0.5, "alcohol": 12.8}


@pytest.fixture
def client():
    return app.test_client()


def test_accueil(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "Ce vin est-il bon" in r.text


@pytest.mark.parametrize("page", PAGES)
def test_page_et_ses_fichiers(client, page):
    """Chaque page s'ouvre, et tous ses scripts, images, styles et liens internes existent."""
    r = client.get(f"/{page}.html")
    assert r.status_code == 200
    liens = re.findall(r'(?:src|href)="([^"#:]+)"', r.text)
    assert liens
    for lien in liens:
        assert client.get("/" + lien).status_code == 200, lien


@pytest.mark.parametrize("page", PAGES)
def test_page_traduite(client, page):
    """Les textes de la page ont une version anglaise."""
    texte = client.get(f"/{page}.html").text
    assert texte.count("data-en=") >= 4
    assert 'data-en=""' not in texte


def test_prediction(client):
    r = client.post("/api/predire", json=VIN).get_json()
    assert 0 <= r["probabilite"] <= 1
    assert r["avertissements"] == []


def test_plus_d_alcool_plus_de_chances(client):
    fort, faible = (client.post("/api/predire", json={**VIN, "alcohol": a}).get_json()["probabilite"] for a in (12.8, 9))
    assert fort > faible


def test_virgule_decimale_acceptee(client):
    a, b = (client.post("/api/predire", json={**VIN, "alcohol": v}).get_json() for v in ("12,5", 12.5))
    assert a == b


@pytest.mark.parametrize("valeur", ["abc", "", "-1", "nan"])
def test_saisie_invalide_refusee(client, valeur):
    r = client.post("/api/predire", json={**VIN, "alcohol": valeur})
    assert r.status_code == 400
    assert "alcohol" in r.get_json()["erreurs"][0]


def test_type_inconnu_refuse(client):
    assert client.post("/api/predire", json={**VIN, "type": "rosé"}).status_code == 400


def test_corps_non_json_refuse(client):
    assert client.post("/api/predire", data="bonjour").status_code == 400


def test_valeur_hors_plage_signalee(client):
    r = client.post("/api/predire", json={**VIN, "alcohol": 40}).get_json()
    assert "alcohol" in r["avertissements"][0]
