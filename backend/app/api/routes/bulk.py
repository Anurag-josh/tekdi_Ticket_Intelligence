"""Bounded CSV imports. Responses are persisted so the UI can resume polling."""

import csv
import hashlib
from io import StringIO
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.routes.tickets import DB
from app.ml.pipeline import engine
from app.ml.preprocess import clean_text
from app.models.workspace import Analysis, Job
from app.schemas.ticket import TicketCreate
from app.services import ticket_service as service

router = APIRouter(prefix="/bulk", tags=["CSV"])
REQUIRED = ["title", "description", "customer_name", "customer_email"]
MAX_BYTES = 2_000_000


class FrozenHistory(list):
    """Share one immutable-in-practice reference pool across rows in a batch."""


def parse(data):
    try:
        reader = csv.DictReader(StringIO(data.decode("utf-8-sig"), newline=""), strict=True)
        cols = reader.fieldnames or []
        if (
            len(cols) != len(set(cols))
            or not set(REQUIRED).issubset(cols)
            or set(cols) - set(REQUIRED + ["external_id"])
        ):
            raise HTTPException(
                422,
                "Use title, description, customer_name, customer_email and optional external_id.",
            )
        records = []
        for row in reader:
            if len(records) >= 500:
                raise HTTPException(413, "Maximum 500 rows per file")
            records.append((reader.line_num, row))
        if not records:
            raise HTTPException(422, "No data rows in CSV")
        return records
    except (UnicodeError, csv.Error) as exc:
        raise HTTPException(422, "Expected a well-formed UTF-8 CSV file") from exc


def process_one(db, number, row, pool, custom):
    result = {"line": number, "result": "invalid"}
    if None in row or None in row.values() or any("\x00" in v for v in row.values()):
        return {**result, "error": "Check column count and text encoding"}
    try:
        payload = TicketCreate.model_validate({k: row[k] for k in REQUIRED})
    except ValidationError as err:
        return {**result, "error": " / ".join(str(x["loc"][0]) + " invalid" for x in err.errors())}
    ext = row.get("external_id", "").strip()
    identity = (
        "id:" + ext
        if ext
        else "body:" + "\x1f".join(clean_text(row[k]).casefold() for k in REQUIRED)
    )
    fingerprint = hashlib.sha256(identity.encode()).hexdigest()
    lookup = select(Analysis).where(Analysis.fingerprint == fingerprint)
    existing = db.scalar(lookup)
    if not existing:
        try:
            data = service.create_ticket(
                db, payload, fingerprint=fingerprint, pool=pool, custom=custom
            )
        except IntegrityError:
            db.rollback()
            existing = db.scalar(lookup)
            if not existing:
                raise
    if existing:
        data = service.details(db, service.get(db, existing.ticket_id))
    a = data["analysis"]
    return {
        "line": number,
        "result": "duplicate" if existing else "created",
        "ticket_id": str(data["id"]),
        "title": data["title"],
        **{
            k: a[k]
            for k in (
                "category",
                "model_category",
                "model_probability",
                "priority",
                "priority_reason",
                "sentiment",
                "team",
                "summary",
            )
        },
        "recommendation": next((r["text"] for r in a["recommendations"]), a["fallback"]),
        "source": next((r["source_id"] for r in a["recommendations"]), ""),
    }


def process(db_engine, job_id, rows):
    with Session(db_engine, expire_on_commit=False) as db:
        job = db.get(Job, job_id)
        try:
            job.state = "running"
            db.commit()
            custom = service.category_list(db)
            pool = FrozenHistory(service.reference_pool(db))
            if pool:
                pool.vectors = engine().encode(pool)
            results = []
            for line, row in rows:
                results.append(process_one(db, line, row, pool, custom))
                if len(results) % 10 == 0:
                    job.results = list(results)
                    db.commit()
            job.results, job.state = results, "complete"
            db.commit()
        except Exception:
            db.rollback()
            job.state = "failed"
            db.commit()
            raise


def overview(job):
    return {
        "id": job.id,
        "state": job.state,
        "total": job.total,
        "processed": len(job.results),
        "errors": [r for r in job.results if r["result"] == "invalid"],
        **{
            key: sum(r["result"] == key for r in job.results)
            for key in ("created", "duplicate", "invalid")
        },
    }


@router.post(
    "/upload",
    status_code=202,
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {"text/csv": {"schema": {"type": "string", "format": "binary"}}},
        }
    },
)
async def upload(request: Request, tasks: BackgroundTasks):
    if request.headers.get("content-type", "").split(";")[0].lower() != "text/csv":
        raise HTTPException(415, "Send the CSV as text/csv")
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > MAX_BYTES:
            raise HTTPException(413, "Maximum CSV size is 2 MB")
    rows = parse(body)
    with Session(request.app.state.engine, expire_on_commit=False) as db:
        job = Job(state="queued", total=len(rows))
        db.add(job)
        db.commit()
        tasks.add_task(process, request.app.state.engine, job.id, rows)
        return overview(job)


def find(db, job_id):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "CSV job not found")
    return job


@router.get("/{job_id}/status")
def status(job_id: UUID, session: DB):
    return overview(find(session, job_id))


@router.get("/{job_id}/download")
def download(job_id: UUID, session: DB):
    job = find(session, job_id)
    if job.state != "complete":
        raise HTTPException(409, "Processing has not finished")
    stream = StringIO(newline="")
    keys = [
        "line",
        "result",
        "ticket_id",
        "title",
        "category",
        "model_category",
        "model_probability",
        "priority",
        "priority_reason",
        "sentiment",
        "team",
        "summary",
        "recommendation",
        "source",
        "error",
    ]
    writer = csv.DictWriter(stream, keys)
    writer.writeheader()
    for record in job.results:
        writer.writerow(
            {
                k: "'" + str(v) if str(v).lstrip().startswith(("=", "+", "-", "@")) else v
                for k, v in record.items()
            }
        )
    return Response(
        stream.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="analysis-{job_id}.csv"'},
    )
