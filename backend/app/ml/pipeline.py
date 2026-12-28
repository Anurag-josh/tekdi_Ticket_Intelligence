"""Offline model fit and inference. No network calls or user-supplied model files."""

import csv
import re
from functools import lru_cache

import numpy as np
from scripts.dataset import CATEGORIES, ROOT
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

from app.ml.language import concepts, impact, intent, route, sentiment, summary
from app.ml.preprocess import model_text

VERSION = "desk-1.1"
REVERSE = {v: k for k, v in CATEGORIES.items()}
DATA = ROOT / "data/processed"


def rows(name):
    with (DATA / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def enrich(text):
    return text + " " + (" ".join("concept" + k for k in sorted(concepts(text))) + " ") * 2


def features():
    return FeatureUnion(
        [
            ("word", TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
        ]
    )


class Model:
    def __init__(self, training="train", strength=5):
        records = rows(training)
        train = [enrich(row["text"]) for row in records]
        self.features = features()
        with threadpool_limits(limits=1):
            X = self.features.fit_transform(train)
            self.classifier = LogisticRegression(C=strength, max_iter=600, random_state=42)
            self.classifier.fit(X, [r["category"] for r in records])
            self.lsa = TruncatedSVD(n_components=48, random_state=42).fit(X)
        self.history = rows("history")
        self.reference = self.encode(self.history)

    def encode(self, records):
        texts = [model_text(r["title"], r["description"]) for r in records]
        vecs = self.features.transform([enrich(t) for t in texts])
        return normalize(vecs), normalize(self.lsa.transform(vecs)), [concepts(t) for t in texts]

    def similarity(self, query, encoded):
        x, dense, keys = query
        matrix, latent, tokens = encoded
        lexical = (matrix @ x.T).toarray().ravel()
        semantic = np.clip((latent @ dense.T).ravel(), 0, 1)
        for i, tags in enumerate(tokens):
            common = len(tags & keys)
            overlap = 2 * common / max(1, len(tags) + len(keys))
            score = 0.4 * lexical[i] + 0.15 * semantic[i] + 0.45 * overlap
            if lexical[i] >= 0.98:
                score = max(score, lexical[i])
            yield float(score), common, float(lexical[i])

    def retrieve(self, query, live=()):
        groups = [(self.history, self.reference, "Demo history")]
        if live:
            groups.append(
                (live, getattr(live, "vectors", None) or self.encode(live), "Local ticket")
            )
        matches, weaker = [], []
        for records, vectors, source in groups:
            for i, (row, (score, common, lexical)) in enumerate(
                zip(records, self.similarity(query, vectors))
            ):
                weak = score < 0.22 or (common < 2 and lexical < 0.22)
                if (
                    common == 1
                    and (vectors[2][i] & query[2])
                    <= {
                        "failed",
                        "everyone",
                        "missing",
                        "delay",
                        "customer",
                        "production",
                        "support",
                        "sales",
                    }
                    and lexical < 0.44
                ):
                    weak = True
                item = {k: row[k] for k in ("id", "title", "category", "status", "resolution")}
                item.update(
                    source=source,
                    score=round(score, 4),
                    weak=weak,
                    supported=bool(
                        not weak
                        and score >= 0.36
                        and (common >= 2 or lexical >= 0.48)
                        and row["status"] == "resolved"
                        and row["resolution"]
                    ),
                )
                (weaker if weak else matches).append(item)
        matches.sort(key=lambda r: r["score"], reverse=True)
        # Show secondary candidates for context only when a relevant match exists.
        # A weak candidate is never eligible for recommending a resolution.
        if 0 < len(matches) < 3:
            weaker.sort(key=lambda r: r["score"], reverse=True)
            matches.extend([r for r in weaker if 0.06 <= r["score"] <= matches[0]["score"]])
            matches = sorted(matches, key=lambda r: r["score"], reverse=True)[:3]
        return matches[:5]

    def analyze(self, title, body, live=(), custom=()):
        text = model_text(title, body)
        keys = concepts(text)
        X = self.features.transform([enrich(text)])
        probabilities = self.classifier.predict_proba(X)[0]
        i = int(probabilities.argmax())
        prob = float(probabilities[i])
        predicted = str(self.classifier.classes_[i])
        code = REVERSE[predicted]
        query = (normalize(X), normalize(self.lsa.transform(X)), keys)
        matches = self.retrieve(query, live)
        best = matches[0] if matches else None
        reason = "Highest estimated category probability from the text model."
        custom_match = next(
            (
                c
                for c in custom
                if any(
                    re.search(r"(?<!\w)" + re.escape(k.casefold()) + r"(?!\w)", text)
                    for k in c["keywords"]
                )
            ),
            None,
        )
        # Specific failure indicators outrank a weak generic request.
        if "debit" in keys and keys & {"failed", "duplicate", "payment"}:
            code, reason = "B", "The report combines a debit with a payment problem."
        elif keys & {"otp", "sso", "reset", "locked"} or re.search(
            r"unauthori|unknown session|someone else|another customer|sign.in|log.?in", text
        ):
            code, reason = "A", "Access, verification or account ownership is affected."
        elif "outage" in keys and "everyone" in keys:
            code, reason = "T", "The report describes a widespread service failure."
        elif "report" in keys and "export" in keys and not intent(text):
            code, reason = "D", "A report export is affected."
        elif "slow" in keys and keys & {"dashboard", "search"} and not intent(text):
            code, reason = "P", "A delayed operation is reported."
        elif intent(text) and not re.search(r"fail|unable|cannot|missing|crash", text):
            code, reason = "F", "The customer requests a change to functionality."
        elif best and best["score"] >= 0.40 and best["category"] in REVERSE:
            code, reason = REVERSE[best["category"]], "Strongest historical match: " + best["id"]
        elif prob < 0.19:
            code, reason = "O", "Insufficient evidence for a specific category."
        category = CATEGORIES[code]
        teams = route(code, text, keys)
        if code == "P" and "search" in keys:
            teams = ["Backend Development", "Database Team"]
        if custom_match:
            category, teams = custom_match["name"], [custom_match["team"]]
            reason = "Matched a configured category phrase."
        unclear = not custom_match and (
            (code == "O" and prob < 0.34) or (not keys and len(body.split()) < 4 and prob < 0.25)
        )
        priority, rationale = impact(text, keys, unclear)
        if priority == "Medium" and code in {"F", "G", "O"} and not custom_match:
            priority, rationale = "Low", "No material disruption is described."
        if (
            code == "P"
            and priority == "Medium"
            and re.search(r"entire|all users|every employee", text)
        ):
            priority, rationale = "High", "A slow operation affects a whole group."
        short = len(re.findall(r"\w+", body)) <= 5
        vague = re.fullmatch(
            r"(please )?(help( me)?|fix (it|this)|see attached|same (issue|thing)( again)?|it happened again|something (went wrong|changed)|it did it again)[.!? ]*",
            body.strip().casefold(),
        )
        if (
            not custom_match
            and not keys
            and (vague or (short and prob < 0.24 and not intent(text)))
            and priority != "Critical"
        ):
            priority, rationale = (
                "Clarify",
                "Ask for the affected service, error message and impact.",
            )
            category, teams, reason = (
                CATEGORIES["O"],
                ["Customer Support"],
                "Too little issue detail.",
            )
        if priority == "Clarify":
            matches = []
        # Only the closest case can support an action. No fallback to a weaker case.
        suggestions = []
        if (
            matches
            and best["supported"]
            and best["category"] == category
            and priority != "Critical"
            and not (category == "Feature Request" and best["source"] == "Demo history")
        ):
            suggestions.append(
                {
                    "source_id": best["id"],
                    "source": best["source"],
                    "text": best["resolution"],
                    "score": best["score"],
                }
            )
        tone, value, mixed = sentiment(body)
        return dict(
            category=category,
            model_category=predicted,
            model_probability=round(prob, 4),
            category_reason=reason,
            sentiment=tone,
            tone_score=value,
            mixed=mixed,
            priority=priority,
            priority_reason=rationale,
            team=teams[0],
            secondary_teams=teams[1:],
            summary=summary(title, body),
            matches=matches,
            recommendations=suggestions,
            version=VERSION,
            fallback=""
            if suggestions
            else (
                "Ask for more detail about the issue and its impact."
                if priority == "Clarify"
                else "No reliable resolution available. Manual review required."
            ),
        )


@lru_cache(maxsize=1)
def engine():
    return Model()
