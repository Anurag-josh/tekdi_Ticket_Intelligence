"""Run from backend with python -m scripts.prepare_data."""

import argparse
from pathlib import Path

import pandas as pd
from app.ml.preprocess import clean_text, model_text

from scripts.dataset import (
    CATEGORIES,
    PRIORITIES,
    ROOT,
    SENTIMENTS,
    TEAMS,
    make_raw,
    make_reference,
    partitions,
    source,
)
from scripts.eda import make_report

SPLITS = ("train", "validation", "test")
COLUMNS = [
    "ticket_id",
    "group_id",
    "title",
    "description",
    "category",
    "sentiment",
    "priority",
    "team",
    "needs_clarification",
]


def variations():
    # These surface changes preserve the stated issue and its business impact.
    return [
        lambda title, body: (title, body),
        lambda title, body: (title, "Hello support, " + body),
        lambda title, body: ("Please review this", body + " Could you take a look?"),
        lambda title, body: ("Help desk", "My request is the following. " + body),
        lambda title, body: (title, body + " Please reply by email."),
        lambda title, body: ("Message from mobile", body + " Sent from my phone."),
        lambda title, body: (title, "I am contacting the service desk. " + body),
        lambda title, body: ("Note for the team", body + " Can someone assist?"),
        lambda title, body: (title, "Regarding my request, " + body + " Regards."),
    ]


def clean_rows(raw):
    missing = set(COLUMNS) - set(raw.columns)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")
    df = raw[COLUMNS].fillna("").astype(str).copy()
    for column in COLUMNS:
        df[column] = df[column].map(clean_text)
    fields = [col for col in COLUMNS if col != "priority"]
    if (df[fields] == "").any().any():
        raise ValueError("Blank required field")
    if (df.title.str.len() > 160).any() or (df.description.str.len() > 5000).any():
        raise ValueError("Text exceeds ticket limits")
    options = {
        "category": CATEGORIES.values(),
        "sentiment": SENTIMENTS.values(),
        "priority": PRIORITIES.values(),
        "team": TEAMS.values(),
        "needs_clarification": ["yes", "no"],
    }
    for col, values in options.items():
        if not df[col].isin(values).all():
            raise ValueError(f"Unknown label in {col}")
    if ((df.priority == "") != (df.needs_clarification == "yes")).any():
        raise ValueError("Priority and clarification flag disagree")
    df["text"] = [model_text(t, d) for t, d in zip(df.title, df.description)]
    if df.groupby("ticket_id").nunique().gt(1).any().any():
        raise ValueError("Conflicting values for the same ticket ID")
    labels = ["group_id", "category", "priority", "sentiment", "team", "needs_clarification"]
    if df.groupby("text")[labels].nunique().gt(1).any().any():
        raise ValueError("Identical text has conflicting labels or groups")
    return df.sort_values("ticket_id").drop_duplicates("text").reset_index(drop=True)


def verify_split(df):
    if set(df.split) != set(SPLITS):
        raise ValueError("Incomplete partition")
    for col in ["ticket_id", "text", "group_id"]:
        if df.groupby(col).split.nunique().max() != 1:
            raise ValueError(f"Cross-split leak in {col}")
    if not df.groupby("group_id").category.nunique().eq(1).all():
        raise ValueError("A scenario spans multiple categories")
    for name, part in df.groupby("split"):
        if set(part.category) != set(CATEGORIES.values()):
            raise ValueError(f"Missing categories in {name}")


def augment(train):
    """Optional robustness examples. Never use for evaluating a model."""
    if set(train.split) != {"train"}:
        raise ValueError("Augmentation is restricted to training records")
    blocks = []
    for i, transform in enumerate(variations()):
        block = train.copy()
        block["parent_id"] = block.ticket_id
        if i:
            block["ticket_id"] += f"-v{i}"
            block["title"], block["description"] = zip(
                *[transform(t, d) for t, d in zip(block.title, block.description)]
            )
            block["text"] = [model_text(t, d) for t, d in zip(block.title, block.description)]
        blocks.append(block)
    return pd.concat(blocks, ignore_index=True)


def prepare(output: Path, seed=42):
    raw_dir = output / "raw"
    processed = output / "processed"
    for folder in [raw_dir, processed, output / "sample"]:
        folder.mkdir(exist_ok=True, parents=True)
    catalog = source("scenarios")
    allocation = partitions(catalog, seed)
    raw = make_raw(catalog, allocation)
    raw.to_csv(raw_dir / "original_tickets.csv", index=False)
    data = clean_rows(raw)
    data["split"] = data.group_id.map(allocation)
    verify_split(data)
    data = data.sample(frac=1, random_state=seed).reset_index(drop=True)
    history, challenge = make_reference(catalog)
    train = data[data.split == "train"]
    extra = augment(train)
    if set(extra.text) & set(data[data.split != "train"].text):
        raise ValueError("Augmentation leaked into evaluation")
    data.to_csv(processed / "cleaned_tickets.csv", index=False)
    for split in SPLITS:
        data[data.split == split].to_csv(processed / f"{split}.csv", index=False)
    extra.to_csv(processed / "train_augmented.csv", index=False)
    history.to_csv(processed / "history.csv", index=False)
    challenge.to_csv(processed / "challenge.csv", index=False)
    sample = train.groupby("category", sort=True).head(1)[["title", "description"]].copy()
    sample["customer_name"] = "Demo User"
    sample["customer_email"] = [f"demo{i}@example.com" for i in range(len(sample))]
    sample.to_csv(output / "sample/tickets.csv", index=False)
    return make_report(output, raw, data, extra, history, challenge, seed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "data")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    results = prepare(args.output, args.seed)
    print("Base tickets:", results["tickets"], "Split counts:", results["split"])
    print("Report:", args.output / "reports/eda.html")
