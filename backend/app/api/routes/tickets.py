from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_session
from app.ml.pipeline import engine
from app.models.workspace import Analysis, Category
from app.schemas.ticket import (
    Feedback,
    NewCategory,
    TicketCreate,
    TicketDetail,
    TicketPage,
    TicketUpdate,
)
from app.services import ticket_service as service

router = APIRouter(tags=["Tickets"])
DB = Annotated[Session, Depends(get_session)]


class Filters:
    def __init__(
        self,
        q: str = Query("", max_length=160),
        category: str = "",
        priority: str = "",
        team: str = "",
        sentiment: str = "",
        status: str = "",
    ):
        self.q, self.category, self.priority = q.strip(), category, priority
        self.team, self.sentiment, self.status = team, sentiment, status


@router.post("/tickets", response_model=TicketDetail, status_code=201)
def create_ticket(payload: TicketCreate, session: DB):
    return service.create_ticket(session, payload)


@router.get("/tickets", response_model=TicketPage)
def list_tickets(
    session: DB,
    filters: Annotated[Filters, Depends()],
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    return service.list_tickets(session, filters, limit, offset)


@router.delete("/tickets/all")
def delete_all_tickets(session: DB):
    return service.delete_all_tickets(session)


@router.get("/tickets/{ticket_id}", response_model=TicketDetail)
def ticket_detail(ticket_id: UUID, session: DB):
    return service.details(session, service.get(session, ticket_id))


@router.patch("/tickets/{ticket_id}", response_model=TicketDetail)
def update_status(ticket_id: UUID, payload: TicketUpdate, session: DB):
    t = service.get(session, ticket_id)
    if payload.status == "resolved" and not payload.resolution:
        raise HTTPException(422, "Document the actual resolution first.")
    t.status = payload.status
    t.resolution = payload.resolution if payload.status == "resolved" else None
    session.commit()
    return service.details(session, t)


@router.post("/tickets/{ticket_id}/analyze", response_model=TicketDetail)
def analyze_legacy(ticket_id: UUID, session: DB):
    """Analyse a ticket carried forward from the original schema."""
    ticket = service.get(session, ticket_id)
    if not session.get(Analysis, ticket.id):
        service.analyse(session, ticket)
    return service.details(session, ticket)


@router.get("/tickets/{ticket_id}/analysis")
def analysis(ticket_id: UUID, session: DB):
    result = ticket_detail(ticket_id, session)["analysis"]
    if not result:
        raise HTTPException(404, "No analysis stored yet")
    return result


@router.get("/tickets/{ticket_id}/similar")
def similar(ticket_id: UUID, session: DB):
    return analysis(ticket_id, session)["matches"]


@router.get("/tickets/{ticket_id}/recommendations")
def recommendations(ticket_id: UUID, session: DB):
    value = analysis(ticket_id, session)
    return {k: value[k] for k in ("recommendations", "decision", "fallback")}


@router.patch("/tickets/{ticket_id}/feedback", response_model=TicketDetail)
def feedback(ticket_id: UUID, payload: Feedback, session: DB):
    t = service.get(session, ticket_id)
    a = session.get(Analysis, ticket_id)
    if not a or not a.evidence["recommendations"]:
        raise HTTPException(409, "No recommendation to review")
    a.decision = payload.decision
    session.commit()
    return service.details(session, t)


@router.get("/categories")
def categories(session: DB):
    return service.catalog(session)


@router.post("/categories", status_code=201)
def add_category(payload: NewCategory, session: DB):
    info = service.catalog(session)
    names = info["categories"] + [c["name"] for c in info["custom"]]
    if payload.name.casefold() in {n.casefold() for n in names}:
        raise HTTPException(409, "Category already exists")
    if payload.team not in info["teams"]:
        raise HTTPException(422, "Select a known support team")
    if any(set(c["keywords"]) & set(payload.keywords) for c in info["custom"]):
        raise HTTPException(409, "A phrase is already assigned to another category")
    session.add(Category(**payload.model_dump()))
    session.commit()
    return service.catalog(session)


@router.get("/analytics")
def analytics(session: DB, filters: Annotated[Filters, Depends()]):
    return service.analytics(session, filters)


@router.get("/history")
def history():
    return engine().history
