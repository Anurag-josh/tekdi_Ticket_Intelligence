import pandas as pd
import pytest
from app.ml.preprocess import clean_text, model_text
from app.schemas.ticket import TicketCreate
from scripts.dataset import CATEGORIES, PRIORITIES, SENTIMENTS, TEAMS
from scripts.prepare_data import augment, clean_rows, prepare, verify_split


def read(path):
    return pd.read_csv(path, dtype=str, keep_default_na=False)


@pytest.fixture(scope="module")
def corpus(tmp_path_factory):
    folder = tmp_path_factory.mktemp("sample")
    prepare(folder)
    return folder


def test_preprocessing_preserves_impact():
    assert clean_text("  A\t B\n ") == "A B"
    text = model_text(
        "Order 404", "I did NOT get ₹250 in 2 days. Email me at demo@example.com or 9876543210"
    )
    assert "not get ₹250 in 2 days" in text and "404" in text
    assert "[phone]" in text and "[email]" in text
    assert "example.com" not in text and "9876543210" not in text


def test_balanced_groups(corpus):
    df = read(corpus / "processed/cleaned_tickets.csv")
    verify_split(df)
    assert len(df) == 320 and df.ticket_id.is_unique and df.text.is_unique
    assert df.groupby("group_id").size().eq(2).all()
    assert df[df.group_id.isin(["T03", "T18"])].split.nunique() == 1
    for name, n in {"train": 224, "validation": 48, "test": 48}.items():
        part = read(corpus / f"processed/{name}.csv")
        assert len(part) == n
        assert set(part.ticket_id) == set(df[df.split == name].ticket_id)
        assert set(part.category) == set(CATEGORIES.values())
        assert set(part.priority) == set(PRIORITIES.values())
        assert set(part.sentiment) == set(SENTIMENTS.values())
        assert set(part.team) == set(TEAMS.values())
        assert part.category.value_counts().eq(n // 8).all()
    assert (df.priority.eq("") == df.needs_clarification.eq("yes")).all()


def test_prevent_group_leakage(corpus):
    df = read(corpus / "processed/cleaned_tickets.csv")
    df.loc[df[df.split == "test"].index[0], "split"] = "train"
    with pytest.raises(ValueError, match="Cross-split"):
        verify_split(df)


def test_drop_duplicates_and_reject_conflicts(corpus):
    part = read(corpus / "raw/original_tickets.csv").head(1)
    duplicate = part.assign(title="  " + part.title + "  ", ticket_id="new")
    assert len(clean_rows(pd.concat([part, duplicate]))) == 1
    with pytest.raises(ValueError, match="conflicting"):
        clean_rows(pd.concat([part, duplicate.assign(priority="High")]))
    with pytest.raises(ValueError, match="Conflicting"):
        clean_rows(pd.concat([part, part.assign(title="Unrelated")]))


@pytest.mark.parametrize(
    "field, value",
    [
        ("description", "   "),
        ("title", "a" * 161),
        ("category", "Unknown"),
        ("team", "invalid"),
        ("priority", ""),
        ("sentiment", "unknown"),
    ],
)
def test_input_validation(corpus, field, value):
    df = read(corpus / "raw/original_tickets.csv").head(1)
    df[field] = value
    with pytest.raises(ValueError):
        clean_rows(df)


def test_missing_columns():
    with pytest.raises(ValueError, match="Missing columns"):
        clean_rows(pd.DataFrame({"title": ["one"]}))


def test_augmented_rows_are_train_only(corpus):
    df = read(corpus / "processed/cleaned_tickets.csv")
    aug = read(corpus / "processed/train_augmented.csv")
    assert len(aug) == 2016 and aug.ticket_id.is_unique and aug.text.is_unique
    assert set(aug.parent_id) == set(df[df.split == "train"].ticket_id)
    assert not set(aug.text) & set(df[df.split != "train"].text)
    with pytest.raises(ValueError):
        augment(df)


def test_safe_retrieval_labels(corpus):
    history = read(corpus / "processed/history.csv").set_index("id")
    challenge = read(corpus / "processed/challenge.csv")
    assert len(history) == 22 and len(challenge) == 50
    assert history[history.status == "open"].resolution.eq("").all()
    for row in challenge.itertuples():
        if row.expected_match:
            match = history.loc[row.expected_match]
            assert match.category == row.category
            assert bool(match.resolution) == (row.expected_action == "recommend")
        else:
            assert row.expected_action in {"abstain", "clarify"}
    assert set(challenge.expected_action) == {"recommend", "abstain", "clarify"}


def test_sample_compatible_with_intake(corpus):
    rows = read(corpus / "sample/tickets.csv").to_dict("records")
    assert len(rows) == 8
    for ticket in rows:
        TicketCreate.model_validate(ticket)


def test_deterministic_outputs(corpus, tmp_path):
    prepare(tmp_path)
    for file in corpus.rglob("*"):
        if file.is_file():
            assert file.read_bytes() == (tmp_path / file.relative_to(corpus)).read_bytes()
