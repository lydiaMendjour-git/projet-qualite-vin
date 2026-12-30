import pytest

from app.app import EXEMPLE, VINS_TEST, app


@pytest.fixture
def client():
    return app.test_client()


def test_page_d_accueil(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "Le verre et la note" in r.text


@pytest.mark.parametrize("fichier", ["style.css", "textes.js", "app.js", "gloock.woff2", "figtree.woff2"])
def test_fichiers_de_la_page_disponibles(client, fichier):
    assert client.get(f"/static/{fichier}").status_code == 200


def test_explication_coherente_avec_la_prediction(client):
    vin = {**EXEMPLE, "type": "blanc", "alcohol": 12.5}
    simple = client.post("/api/predire", json=vin).get_json()
    complet = client.post("/api/expliquer", json=vin).get_json()
    assert complet["probabilite"] == simple["probabilite"]
    assert complet["effets"]["pH"] == 0          # valeur typique : aucun effet
    assert complet["effets"]["alcohol"] != 0
    assert all(0 <= p <= 1 for courbe in complet["courbes"].values() for p in courbe)


def test_vin_mystere_vient_du_jeu_de_test(client):
    vin = client.get("/api/vin-mystere").get_json()
    trouve = VINS_TEST[(VINS_TEST["type"] == vin["type"]) & (VINS_TEST["quality"] == vin["note"])]
    assert (trouve[list(vin["mesures"])] == list(vin["mesures"].values())).all(axis=1).any()


def test_virgule_decimale_acceptee(client):
    a = client.post("/api/predire", json={**EXEMPLE, "alcohol": "12,5", "type": "blanc"}).get_json()
    b = client.post("/api/predire", json={**EXEMPLE, "alcohol": 12.5, "type": "blanc"}).get_json()
    assert a == b


@pytest.mark.parametrize("valeur", ["abc", "", "-1", "nan"])
def test_saisie_invalide_refusee(client, valeur):
    r = client.post("/api/predire", json={**EXEMPLE, "alcohol": valeur, "type": "blanc"})
    assert r.status_code == 400
    assert "Alcool" in r.get_json()["erreurs"][0]


def test_type_inconnu_refuse(client):
    assert client.post("/api/predire", json={**EXEMPLE, "type": "rosé"}).status_code == 400


def test_valeur_hors_plage_signalee(client):
    r = client.post("/api/predire", json={**EXEMPLE, "alcohol": 40, "type": "blanc"}).get_json()
    assert "Alcool" in r["avertissements"][0]


def test_messages_en_anglais(client):
    r = client.post("/api/predire", json={**EXEMPLE, "alcohol": "abc", "type": "blanc", "langue": "en"})
    assert r.get_json()["erreurs"] == ["Alcohol: enter a positive number."]
