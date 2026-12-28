from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class TicketCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=5000)
    customer_name: str = Field(min_length=1, max_length=100)
    customer_email: EmailStr = Field(max_length=254)


class TicketSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    status: Literal["open", "in_progress", "resolved"]
    submitted_at: datetime
    category: str | None = None
    priority: str | None = None
    sentiment: str | None = None
    team: str | None = None

    @field_validator("submitted_at")
    @classmethod
    def utc_timestamp(cls, value: datetime) -> datetime:
        # SQLite drops timezone metadata. We always write UTC.
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class TicketDetail(TicketSummary):
    customer_name: str
    customer_email: EmailStr
    description: str
    resolution: str | None
    analysis: dict | None = None


class TicketPage(BaseModel):
    items: list[TicketSummary]
    total: int
    offset: int
    limit: int


class ApiError(BaseModel):
    detail: str


class TicketUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    status: Literal["open", "in_progress", "resolved"]
    resolution: str | None = Field(None, max_length=2500)


class Feedback(BaseModel):
    decision: Literal["accepted", "rejected"]


class NewCategory(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=2, max_length=90)
    keywords: list[str] = Field(min_length=1, max_length=12)
    team: str

    @field_validator("keywords")
    @classmethod
    def validate_keywords(cls, words):
        values = list(dict.fromkeys(w.strip().casefold() for w in words))
        if any(len(k) < 3 or len(k) > 70 for k in values):
            raise ValueError("Each phrase needs 3 to 70 characters")
        return values
