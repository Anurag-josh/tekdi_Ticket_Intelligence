"""Explainable impact, sentiment and routing policies. No ticket IDs drive predictions."""

import re
from functools import lru_cache

from scripts.dataset import TEAMS
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

# A concept may collect synonyms across input and historical wording.
CONCEPTS = {
    "debit": r"debit|deduct|money left|balance dropped|kat gaye|took my money|charged|charge[sd]?\b",
    "failed": r"fail|declin|unsuccessful|never got|without a successful|not confirmed",
    "duplicate": r"twice|duplicate|two (?:successful |completed )?(?:card |bank )?(?:debit|charge|payment)|repeated entries|more than once|same record",
    "refund": r"refund|reimbursement|money back|returning my money|reversal",
    "delay": r"overdue|late\b|pending|past|promised|deadline|still waiting",
    "payment": r"payment|billing|bank|transaction|upi\b|checkout|payout|paise|merchant|money|paid|fee\b",
    "bill": r"invoice|receipt|tax bill|proof of purchase",
    "missing": r"missing|never|absent|no\b|not (?:received|arriv|get)|nahi|hasn.t|disappear|zero records",
    "otp": r"otp|one.time (?:password|code)|sms|text message|login code|sign.in code",
    "login": r"log.?in|sign.?in|authentication|authenticate|credentials",
    "reset": r"password (?:reset|recovery)|reset.*password|forgot.*password|recovery (?:email|link)",
    "expired": r"expir|invalid link|stale|no longer valid",
    "locked": r"locked|lockout|wrong password|blocked my account|too many (?:times|attempts)",
    "sso": r"\bsso\b|single sign.on|corporate (?:login|sign.in)|identity provider",
    "outage": r"offline|unavailable|outage|\bdown\b|inaccessible|not accessible|service disruption|stopped working",
    "everyone": r"everyone|all (?:customers|users|branches|organisations|regions|merchants|stores)|every (?:user|customer|region|branch|store)|company.wide|nobody|no one",
    "production": r"production|live (?:site|service|system|application)|website|portal",
    "export": r"export|download|save .*as (?:a )?file|save .*csv|retrieve .*report",
    "report": r"report|sales (?:figures|numbers|data)|summary|monthly file",
    "month": r"month|mahine",
    "sales": r"sales|purchases|transactions",
    "csv": r"csv|spreadsheet|rows?\b|entries",
    "slow": r"slow|latency|delay|wait|takes? (?:over )?\d|minutes?|seconds?|buffer|lag\b|needs \d",
    "dashboard": r"dashboard|home panel",
    "search": r"search|look.?up|looking up",
    "customer": r"customer|client",
    "attach": r"attach|upload|submit.*document",
    "pdf": r"pdf|claims? (?:team|unit|portal)",
    "rotate": r"rotat|sideways|landscape",
    "crash": r"crash|closes?|quit|shuts? down|exits?",
    "address": r"address|office location|destination|where my parcel",
    "shipping": r"shipping|parcel|delivery|dispatch",
    "support": r"support|human agent|support line",
    "hours": r"weekend|hours|available|open tomorrow|timings",
    "returns": r"return|sending a purchase back|send an item back",
    "dark": r"dark mode|dark theme|night theme|night mode",
    "records": r"records?|database|table|all client data",
}
PATTERNS = {k: re.compile(v, re.I) for k, v in CONCEPTS.items()}


def concepts(text):
    return {key for key, regex in PATTERNS.items() if regex.search(text)}


def intent(text):
    return bool(
        re.search(
            r"please (?:add|introduce|build|include)|would like|i want|feature request|could you (?:add|include)|can you add|option to|suggest|wish|dark mode|dark theme|add kar",
            text,
        )
    )


def impact(text, keys, uncertain=False):
    broad = "everyone" in keys or re.search(
        r"every (?:office|location)|across (?:the )?(?:company|platform)|entire (?:company|organisation)",
        text,
    )
    many = broad or re.search(
        r"our (?:team|department|whole|entire)|all (?:staff|employees)|payroll|operations|business|managers|cannot close|warehouse|nobody|blocked.*team|every employee",
        text,
    )
    risk = re.search(
        r"unrecogni[sz]ed (?:login|access|session)|unknown session|different customer|someone else|another customer.{0,15}(?:account|private)|privat[e] data exposed|data breach|unauthori[sz]ed|compromised|security incident|hacked|session i do not recogni",
        text,
    )
    if risk and not re.search(r"how (?:can|do) i (?:prevent|avoid)", text):
        return "Critical", "Possible account compromise or cross-customer data exposure."
    # Large-scale data loss warrants immediate investigation even without outage words.
    large_scope = broad or re.search(
        r"\b(?:every|all) (?:organi[sz]ations?|tenants?|accounts?|regions?|branches|workspaces?)\b|system.wide|globally",
        text,
    )
    lost_data = re.search(
        r"\b(?:zero|empty|erased|lost|vanished|disappeared|wiped|deleted|missing|gone)\b", text
    )
    if (
        large_scope
        and lost_data
        and re.search(
            r"\b(?:databases?|records?|tables?|entries|customer data|client data)\b", text
        )
    ):
        return "Critical", "Possible widespread data loss. Escalate for verification."
    if broad and (
        keys & {"outage", "crash"}
        or re.search(
            r"cannot (?:pay|access|log)|unable to (?:access|pay)|lost access|payments .*(stopped|fail)|no access|not working",
            text,
        )
        or {"records", "missing"} <= keys
    ):
        return "Critical", "Reported service or data loss affects the whole user population."
    if (
        ("debit" in keys and keys & {"duplicate", "failed", "payment", "missing"})
        or {"refund", "delay"} <= keys
        or re.search(
            r"payout|settlement|charged after|balance decreased|debited|money.*deduct", text
        )
    ):
        return "High", "Funds, settlement or an overdue refund are affected."
    if (many and not intent(text) and not re.search(r"how (do|can)|what are", text)) or re.search(
        r"business.critical|cannot .*deadline|unable to process orders|approval.*fails|payroll is blocked|cannot finish.*compliance",
        text,
    ):
        return "High", "A group or important business workflow is affected."
    if intent(text) or re.search(
        r"^.{0,55}\b(how (can|do)|where (can|do|is)|is there|what (is|are)|when (is|can)|could you tell|do you|which versions?)\b",
        text,
    ):
        return "Low", "A question or enhancement is requested without reported disruption."
    if uncertain:
        return "Clarify", "Ask what failed, who is affected and whether work is blocked."
    if re.search(r"minor|cosmetic|caption|colour|color|without delaying|help link", text):
        return "Low", "Minor inconvenience with no reported operational impact."
    return "Medium", "A functional problem is reported without evidence of a wider impact."


def route(code, text, keys):
    options = {
        "B": ["FIN", "CS"],
        "A": ["CS", "BE"],
        "P": ["BE", "OPS"],
        "D": ["DB", "BE"],
        "F": ["PROD"],
        "O": ["CS"],
        "G": ["CS"],
        "T": ["BE", "FE"],
    }
    choice = options.get(code, ["CS"])
    if code == "A" and re.search(r"sso|company|single sign|loop|session ends", text):
        choice = ["BE", "CS"]
    if code in {"T", "A", "P"} and (
        "outage" in keys
        or re.search(
            r"security|region|compromis|another customer|unknown session|someone else|across all|unauthori",
            text,
        )
    ):
        choice = ["OPS", "BE"]
    elif code in {"T", "P"} and re.search(
        r"browser|mobile|android|phone|click|layout|button|ui\b|icon|app crash|screen|scroll|animation|camera|typing",
        text,
    ):
        choice = ["FE", "BE"]
    elif code == "D" and "export" in keys and "duplicate" not in keys:
        choice = ["BE", "DB"]
    return [TEAMS[c] for c in choice]


@lru_cache(maxsize=1)
def analyzer():
    return SentimentIntensityAnalyzer()


def sentiment(text):
    parts = re.split(r"(?i)\b(?:but|however|although|yet)\b|(?<=[.!?])\s+", text)
    scores = [analyzer().polarity_scores(part)["compound"] for part in parts if part.strip()]
    if re.search(
        r"(?i)frustrat|unacceptab|fed up|tired of|hate |miserable|expected better|losing patience|pareshan|annoy|upset|disappoint|furious|terrible|unhappy",
        text,
    ):
        scores.append(-0.75)
    if re.search(
        r"(?i)appreciate|thank|wonderful|great service|very helpful|bahut achha|love |grateful",
        text,
    ):
        scores.append(0.7)
    positive, negative = max(scores or [0]), min(scores or [0])
    mixed = positive >= 0.4 and negative <= -0.4
    value = negative if mixed or -negative >= positive else positive
    label = "Negative" if value <= -0.4 else "Positive" if value >= 0.4 else "Neutral"
    return label, round(value, 3), mixed


def summary(title, body):
    """Return exact excerpts with a visible truncation marker for long descriptions."""
    sentences = re.split(r"(?<=[.!?])\s+|\n+", body)

    def score(item):
        i, s = item
        return (
            2 * len(concepts(s))
            + bool(re.search(r"\d|tried|unable|cannot|affect|blocked", s))
            - i * 0.03
        )

    keep = sorted(sorted(enumerate(sentences), key=score, reverse=True)[:2])
    excerpt = " ".join(s.strip() for _, s in keep)
    if len(excerpt) > 280:
        excerpt = excerpt[:280].rsplit(" ", 1)[0] + "…"
    return excerpt if title.casefold() in excerpt.casefold() else title + " — " + excerpt
