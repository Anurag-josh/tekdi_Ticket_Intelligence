import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import SQLAlchemyError

from app.api.routes import bulk, health, tickets
from app.core.config import ROOT, Settings
from app.core.errors import database_error, invalid_input
from app.db.session import build_engine
from app.schemas.ticket import ApiError


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        engine = build_engine(config.database_url.get_secret_value())
        application.state.engine = engine
        try:
            yield
        finally:
            engine.dispose()

    application = FastAPI(
        title="Support Ticket Intelligence",
        version="1.0.0",
        description="Local triage, evidence review, analytics and CSV processing. Synthetic data only.",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
        lifespan=lifespan,
    )
    application.add_exception_handler(SQLAlchemyError, database_error)
    application.add_exception_handler(RequestValidationError, invalid_input)
    application.include_router(health.router, prefix="/api")
    application.include_router(bulk.router, prefix="/api")
    application.include_router(
        tickets.router,
        prefix="/api",
        responses={503: {"model": ApiError, "description": "Database unavailable"}},
    )
    if os.environ.get("SERVE_UI") == "1":
        application.mount(
            "/", StaticFiles(directory=ROOT.parent / "frontend/dist", html=True), name="ui"
        )
    return application


app = create_app()
