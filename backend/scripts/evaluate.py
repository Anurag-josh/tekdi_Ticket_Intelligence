"""Regenerate the reproducible validation, holdout and retrieval reports."""

import json

from app.ml.pipeline import ROOT, Model, rows
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)


def metrics(y, pred):
    labels = sorted(set(y) | set(pred))
    return {
        "n": len(y),
        "correct": sum(a == b for a, b in zip(y, pred)),
        "accuracy": accuracy_score(y, pred),
        "macro_f1": f1_score(y, pred, average="macro", zero_division=0),
        "labels": labels,
        "matrix": confusion_matrix(y, pred, labels=labels).tolist(),
        "per_class": classification_report(y, pred, output_dict=True, zero_division=0),
    }


def evaluate(model, split):
    cases = rows(split)
    actual = [model.analyze(r["title"], r["description"]) for r in cases]
    report = {}
    for key in ["model_category", "category", "sentiment", "priority", "team"]:
        target = "category" if key == "model_category" else key
        truth = [r[target] or "Clarify" for r in cases]
        report[key] = metrics(truth, [r[key] for r in actual])
    report["errors"] = [
        {
            "id": row["ticket_id"],
            "text": row["text"],
            "mistakes": {
                k: [row[k] or "Clarify", pred[k]]
                for k in ("category", "sentiment", "priority", "team")
                if (row[k] or "Clarify") != pred[k]
            },
        }
        for row, pred in zip(cases, actual)
    ]
    report["errors"] = [r for r in report["errors"] if r["mistakes"]]
    return report


def probes(model):
    results = []
    for row in rows("challenge"):
        out = model.analyze("", row["text"])
        ids = [m["id"] for m in out["matches"]]
        action = (
            "clarify"
            if out["priority"] == "Clarify"
            else "recommend"
            if out["recommendations"]
            else "abstain"
        )
        source = out["recommendations"][0]["source_id"] if out["recommendations"] else ""
        results.append(
            {
                "id": row["case"],
                "gold": row["expected_match"],
                "ids": ids,
                "expected": row["expected_action"],
                "action": action,
                "source": source,
                "correct": action == row["expected_action"]
                and (not source or source == row["expected_match"]),
            }
        )
    judged = [r for r in results if r["gold"]]
    return {
        "queries_with_target": len(judged),
        "hit_at_5": sum(r["gold"] in r["ids"] for r in judged),
        "action_and_source_correct": sum(r["correct"] for r in results),
        "suggestions": sum(bool(r["source"]) for r in results),
        "incorrect_suggestions": sum(bool(r["source"]) and not r["correct"] for r in results),
        "cases": results,
    }


def write(report, path):
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    model = Model()
    target = ROOT.parent / "docs/evaluation"
    target.mkdir(parents=True, exist_ok=True)
    for split in ("validation", "test"):
        stats = evaluate(model, split)
        write(stats, target / f"{split}.json")
        print(
            split,
            {k: (v["correct"], round(v["macro_f1"], 3)) for k, v in stats.items() if k != "errors"},
        )
    probe = probes(model)
    write(probe, target / "retrieval.json")
    print({k: v for k, v in probe.items() if k != "cases"})
    comparison = []
    for source, strength in [("train", 1), ("train", 5), ("train_augmented", 5)]:
        result = evaluate(Model(source, strength), "validation")["model_category"]
        comparison.append(
            dict(
                training=source,
                C=strength,
                accuracy=result["accuracy"],
                macro_f1=result["macro_f1"],
            )
        )
    write(comparison, target / "comparison.json")
