"""Construction, entraînement et utilisation du modèle final.

Réentraîner le modèle : python -m vin.modele
"""
import json

import joblib
import pandas as pd
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PowerTransformer, StandardScaler
from sklearn.svm import SVC

from vin.donnees import MESURES, RACINE, VARIABLES, charger, preparer

CHEMIN_MODELE = RACINE / "modeles" / "modele.joblib"
CHEMIN_META = RACINE / "modeles" / "metadonnees.json"
GRAINE = 42


def lire_metadonnees():
    return json.loads(CHEMIN_META.read_text(encoding="utf-8"))


def construire(reglages):
    """SVM à noyau RBF, avec transformation des variables et probabilités calibrées."""
    transformation = Pipeline([("echelle", StandardScaler()), ("puissance", PowerTransformer())])
    svm = Pipeline([("transformation", transformation), ("modele", SVC(class_weight="balanced", **reglages))])
    return CalibratedClassifierCV(svm, method="sigmoid", cv=5, ensemble=False)


def separer(df):
    """Même découpage apprentissage / test que dans le notebook."""
    return train_test_split(df[VARIABLES], df["bon"], test_size=0.2, stratify=df["bon"], random_state=GRAINE)


def entrainer():
    """Entraîne le modèle final avec les réglages choisis dans le notebook."""
    X_app, _, y_app, _ = separer(preparer(charger()))
    return construire(lire_metadonnees()["reglages"]).fit(X_app, y_app)


def charger_modele():
    """Charge le modèle enregistré, ou le réentraîne s'il manque ou vient d'une autre version de scikit-learn."""
    if CHEMIN_MODELE.exists() and lire_metadonnees()["scikit_learn"] == sklearn.__version__:
        return joblib.load(CHEMIN_MODELE)
    return entrainer()


def predire(modele, seuil, mesures, type_vin):
    """Renvoie la probabilité que le vin soit bon et le verdict."""
    if type_vin not in ("rouge", "blanc"):
        raise ValueError("Le type de vin doit être « rouge » ou « blanc ».")
    ligne = {m: float(mesures[m]) for m in MESURES}
    ligne["est_blanc"] = int(type_vin == "blanc")
    probabilite = float(modele.predict_proba(pd.DataFrame([ligne])[VARIABLES])[0, 1])
    return {"probabilite": probabilite, "bon": probabilite >= seuil, "seuil": seuil}


if __name__ == "__main__":
    modele = entrainer()
    joblib.dump(modele, CHEMIN_MODELE)
    meta = lire_metadonnees()
    meta["scikit_learn"] = sklearn.__version__
    CHEMIN_META.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print("Modèle enregistré dans", CHEMIN_MODELE)
