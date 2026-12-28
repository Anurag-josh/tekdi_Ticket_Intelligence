from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session


class Base(DeclarativeBase):
    pass


def build_engine(url: str) -> Engine:
    sqlite = url.startswith("sqlite")
    options = {"check_same_thread": False} if sqlite else {"connect_timeout": 5}
    engine = create_engine(url, connect_args=options, pool_pre_ping=True, hide_parameters=True)
    if sqlite:

        @event.listens_for(engine, "connect")
        def enable_foreign_keys(connection, _record):
            connection.execute("PRAGMA foreign_keys=ON")

    return engine


def get_session(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine) as session:
        yield session
