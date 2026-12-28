from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Analysis(Base):
    __tablename__ = "analyses"
    ticket_id: Mapped[UUID] = mapped_column(ForeignKey("tickets.id"), primary_key=True)
    category: Mapped[str] = mapped_column(String(90))
    team: Mapped[str] = mapped_column(String(60))
    sentiment: Mapped[str] = mapped_column(String(12))
    priority: Mapped[str] = mapped_column(String(15))
    evidence: Mapped[dict] = mapped_column(JSON)
    decision: Mapped[str | None] = mapped_column(String(10))
    fingerprint: Mapped[str | None] = mapped_column(String(64), unique=True)


class Category(Base):
    __tablename__ = "categories"
    name: Mapped[str] = mapped_column(String(90), primary_key=True)
    keywords: Mapped[list] = mapped_column(JSON)
    team: Mapped[str] = mapped_column(String(60))


class Job(Base):
    __tablename__ = "jobs"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    created: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    state: Mapped[str] = mapped_column(String(20))
    total: Mapped[int]
    results: Mapped[list] = mapped_column(JSON, default=list)
