"""Text transformations shared by offline preparation and future inference."""

import re
import unicodedata

EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}")
PHONE = re.compile(r"(?<!\w)(?:\+91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\w)")


def clean_text(text: str) -> str:
    """Normalise spacing without deleting negation, amounts, times or error codes."""
    normal = unicodedata.normalize("NFKC", text)
    return " ".join(normal.split())


def model_text(title: str, description: str) -> str:
    text = clean_text(f"{title} {description}")
    return PHONE.sub("[phone]", EMAIL.sub("[email]", text)).casefold()
