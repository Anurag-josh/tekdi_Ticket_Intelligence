"""Build a small, documented support corpus from the bundled scenario catalogue."""

import random
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/source"
CATEGORIES = {
    "T": "Technical Issue",
    "B": "Payment / Billing",
    "A": "Account / Authentication",
    "P": "Application Performance",
    "F": "Feature Request",
    "D": "Data / Reporting Issue",
    "G": "General Inquiry",
    "O": "Other",
}
TEAMS = {
    "BE": "Backend Development",
    "FE": "Frontend Development",
    "OPS": "Infrastructure / DevOps",
    "DB": "Database Team",
    "FIN": "Finance / Billing Support",
    "CS": "Customer Support",
    "PROD": "Product / Business Team",
}
PRIORITIES = {"C": "Critical", "H": "High", "M": "Medium", "L": "Low", "?": ""}
SENTIMENTS = {"D": "Negative", "N": "Neutral", "P": "Positive"}
CLARIFY = {"O13", "O14", "O15", "O18", "O19"}
# Neutral original plus a second independently worded report. Each tone phrase
# belongs to only one split, including when the random seed changes.
TONE = {
    "train": {
        "D": [
            "I'm frustrated by this.",
            "I am really unhappy.",
            "What a disappointment.",
            "I'm getting tired of this.",
            "This is unacceptable.",
            "I am losing patience.",
        ],
        "P": [
            "Your help has been excellent.",
            "I appreciate your quick replies.",
            "Thanks for your great service.",
            "I'm happy with the support so far.",
        ],
    },
    "validation": {
        "D": ["I am quite upset.", "This has been a miserable experience."],
        "P": ["Your team has been so helpful.", "I'm grateful for the assistance."],
    },
    "test": {
        "D": ["I find this very annoying.", "I expected better service."],
        "P": ["The service has been wonderful.", "I really value your help."],
    },
}


def source(name: str) -> pd.DataFrame:
    df = pd.read_csv(SOURCE / (name + ".psv"), sep="|", dtype=str, keep_default_na=False)
    if df.iloc[:, 0].duplicated().any() or (df.iloc[:, 0] == "").any():
        raise ValueError(f"Invalid identifiers in {name}")
    return df


def _candidate(catalog: pd.DataFrame, seed: int) -> dict[str, str]:
    """Allocate 14/3/3 entire scenarios in every category, independent of row order."""
    allocation = {}
    rng = random.Random(seed)
    for code in CATEGORIES:
        ids = sorted(g for g in catalog.group if g.startswith(code))
        if len(ids) != 20:
            raise ValueError(f"Expected 20 scenario groups for {code}")
        # T03 and T18 both concern system-wide production outages.
        for _ in range(500):
            rng.shuffle(ids)
            parts = dict(zip(ids, ["train"] * 14 + ["validation"] * 3 + ["test"] * 3))
            if code != "T" or parts["T03"] == parts["T18"]:
                break
        else:
            raise ValueError("Could not keep related outage cases together")
        allocation.update(parts)
    if len(allocation) != len(catalog):
        raise ValueError("Unknown group prefix")
    return allocation


def partitions(catalog: pd.DataFrame, seed: int) -> dict[str, str]:
    """Keep the first seeded split covering every team, impact and clarification."""
    records = [
        (r.group, r.team, "?" if r.group in CLARIFY else r.priority)
        for r in catalog.itertuples(index=False)
    ]
    for offset in range(1000):
        result = _candidate(catalog, seed + offset)
        coverage = {name: set() for name in ("train", "validation", "test")}
        for group, team, priority in records:
            coverage[result[group]].update([team, priority])
        if all(values == set(TEAMS) | set(PRIORITIES) for values in coverage.values()):
            return result
    raise ValueError("No suitable label coverage found")


def make_raw(catalog, allocation):
    rows = []
    for case in catalog.sort_values("group").itertuples(index=False):
        group = case.group
        index = int(group[1:])
        split = allocation[group]
        clarify = group in CLARIFY
        # A low-information report cannot support a confident priority label.
        priority = "" if clarify else PRIORITIES[case.priority]
        for variant, body in enumerate([case.report, case.paraphrase]):
            tone = "N"
            title = case.title if not variant else ""
            if variant:
                tone = "N" if clarify else ("P" if index % 4 == 0 else "D" if index % 2 else "N")
                if tone != "N":
                    phrases = TONE[split][tone]
                    phrase = phrases[(index // 2 + ord(group[0])) % len(phrases)]
                    body = (phrase + " " + body) if index % 3 else (body + " " + phrase)
                title = [
                    "Request for help",
                    "Question",
                    "Support request",
                    "Follow up",
                    "Please review",
                    "Help needed",
                ][(index + ord(group[0])) % 6]
            rows.append(
                {
                    "ticket_id": f"S-{group}-{variant + 1}",
                    "group_id": group,
                    "title": title,
                    "description": body,
                    "category": CATEGORIES[group[0]],
                    "sentiment": SENTIMENTS[tone],
                    "priority": priority,
                    "team": TEAMS[case.team],
                    "needs_clarification": "yes" if clarify else "no",
                }
            )
    return pd.DataFrame(rows)


def make_reference(catalog):
    history = source("history")
    if not set(history.group) <= set(catalog.group):
        raise ValueError("History contains unknown group IDs")
    history["category"] = [CATEGORIES[g[0]] for g in history.group]
    history["status"] = history.resolution.map(lambda text: "resolved" if text else "open")
    history["source"] = "synthetic_demo_only"
    challenges = source("challenges")
    for col, mapping in (
        ("sentiment", SENTIMENTS),
        ("category", CATEGORIES),
        ("priority", PRIORITIES),
    ):
        challenges[col] = [mapping[v] for v in challenges[col]]
    statuses = history.set_index("id").status.to_dict()
    challenges["expected_action"] = [
        "clarify"
        if kind == "clarify"
        else "recommend"
        if match and statuses[match] == "resolved"
        else "abstain"
        for kind, match in zip(challenges.kind, challenges.expected_match)
    ]
    return history, challenges
