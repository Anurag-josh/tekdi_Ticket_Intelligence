"""All intake paths share the same analysis and persistence transaction."""

from collections import Counter

from fastapi import HTTPException
from scripts.dataset import CATEGORIES, TEAMS
from sqlalchemy import delete, func, or_, select

from app.ml.pipeline import engine
from app.models.ticket import Ticket
from app.models.workspace import Analysis, Category
from app.schemas.ticket import TicketDetail, TicketSummary

LABELS = ("category", "priority", "team", "sentiment")


def category_list(db):
    return [
        {"name": c.name, "team": c.team, "keywords": c.keywords}
        for c in db.scalars(select(Category).order_by(Category.name))
    ]


def catalog(db):
    return {
        "categories": list(CATEGORIES.values()),
        "custom": category_list(db),
        "teams": list(TEAMS.values()),
    }


def reference_pool(db, exclude=None):
    query = select(Ticket, Analysis.category).join(Analysis)
    if exclude:
        query = query.where(Ticket.id != exclude)
    return [
        dict(
            id=str(t.id),
            title=t.title,
            description=t.description,
            status=t.status,
            category=cat,
            resolution=t.resolution if t.status == "resolved" else None,
        )
        for t, cat in db.execute(query.order_by(Ticket.submitted_at.desc()).limit(200))
    ]


def get(db, ticket_id):
    ticket = db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(404, "Ticket not found")
    return ticket


def fields(a):
    return {k: getattr(a, k) for k in LABELS} if a else {}


def details(db, ticket):
    a = db.get(Analysis, ticket.id)
    result = TicketDetail.model_validate(ticket).model_dump()
    if a:
        result.update(fields(a))
        result["analysis"] = {**fields(a), **a.evidence, "decision": a.decision}
    return result


def analyse(db, ticket, fingerprint=None, pool=None, custom=None):
    if pool is None:
        pool = reference_pool(db, ticket.id)
    output = engine().analyze(
        ticket.title, ticket.description, pool, category_list(db) if custom is None else custom
    )
    labels = {name: output.pop(name) for name in LABELS}
    analysis = Analysis(ticket_id=ticket.id, **labels, evidence=output, fingerprint=fingerprint)
    db.add(analysis)
    db.commit()
    return analysis


def create_ticket(db, payload, **kwargs):
    ticket = Ticket(**payload.model_dump())
    db.add(ticket)
    db.flush()
    analyse(db, ticket, **kwargs)
    return details(db, ticket)


def delete_all_tickets(db):
    db.execute(delete(Analysis))
    result = db.execute(delete(Ticket))
    db.commit()
    return {"deleted": result.rowcount or 0}


def query_rows(filters):
    stmt = select(Ticket, Analysis).outerjoin(Analysis)
    if filters.q:
        stmt = stmt.where(
            or_(
                Ticket.title.icontains(filters.q, autoescape=True),
                Ticket.description.icontains(filters.q, autoescape=True),
            )
        )
    for key in LABELS:
        if value := getattr(filters, key):
            stmt = stmt.where(getattr(Analysis, key) == value)
    if filters.status:
        stmt = stmt.where(Ticket.status == filters.status)
    return stmt


def list_tickets(db, filters, limit, offset):
    query = query_rows(filters)
    count = db.scalar(select(func.count()).select_from(query.subquery()))
    query = query.order_by(Ticket.submitted_at.desc(), Ticket.id.desc()).offset(offset).limit(limit)
    return {
        "total": count,
        "offset": offset,
        "limit": limit,
        "items": [
            {**TicketSummary.model_validate(t).model_dump(), **fields(a)}
            for t, a in db.execute(query)
        ],
    }


def analytics(db, filters):
    labels = {k: Counter() for k in (*LABELS, "status")}
    issues = Counter()
    total = 0
    for ticket, analysis in db.execute(query_rows(filters)):
        total += 1
        labels["status"][ticket.status] += 1
        for k in LABELS:
            labels[k][getattr(analysis, k) if analysis else "Unanalysed"] += 1
        matches = analysis.evidence["matches"] if analysis else []
        ref = next(
            (
                m
                for m in matches
                if m["source"] == "Demo history"
                and m["score"] >= 0.36
                and m["category"] == analysis.category
            ),
            None,
        )
        label = ref["title"] if ref else ticket.title.strip().casefold()
        if not ref and label in {
            "help",
            "request for help",
            "question",
            "please review",
            "support request",
            "follow up",
            "help needed",
        }:
            label = ticket.description.casefold()[:75]
        issues[label] += 1
    return dict(
        total=total,
        resolved=labels["status"]["resolved"],
        unresolved=total - labels["status"]["resolved"],
        **labels,
        frequent=issues.most_common(8),
        recurring=[x for x in issues.most_common(8) if x[1] > 1],
    )
