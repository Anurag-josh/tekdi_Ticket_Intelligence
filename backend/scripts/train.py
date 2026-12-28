"""Optional offline model export for inspection. Runtime fits from reviewed CSV."""

from app.ml.pipeline import ROOT, Model
from joblib import dump

if __name__ == "__main__":
    folder = ROOT / "artifacts"
    folder.mkdir(exist_ok=True)
    model = Model()
    dump(
        {"features": model.features, "classifier": model.classifier, "lsa": model.lsa},
        folder / "pipeline.joblib",
        compress=3,
    )
    print("Exported", folder / "pipeline.joblib")
