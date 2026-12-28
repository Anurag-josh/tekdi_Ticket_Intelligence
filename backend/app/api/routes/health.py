from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_session
from app.models.ticket import Ticket
from app.models.workspace import Analysis, Category, Job
from app.schemas.ticket import ApiError

router = APIRouter(tags=["Setup"])


@router.get("/health")
def health() -> dict[str, Literal["ok"]]:
    """Check the API process independently of the database."""
    return {"status": "ok"}


@router.get("/ready", responses={503: {"model": ApiError}})
def ready(session: Annotated[Session, Depends(get_session)]) -> dict[str, Literal["ready"]]:
    """Check connectivity and read access to the migrated tickets table."""
    session.execute(select(Ticket).limit(0))
    for table in (Analysis, Category, Job):
        session.execute(select(table).limit(0))
    return {"status": "ready"}
