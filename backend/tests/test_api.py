from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.core.config import ROOT
from app.main import create_app
from fastapi.testclient import TestClient

SAMPLE = {
    "title": "  Monthly report export  ",
    "description": "The April report will not download.",
    "customer_name": "Demo User",
    "customer_email": "demo@example.com",
}


@pytest.fixture
def database(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    config = Config(str(ROOT / "alembic.ini"))
    command.upgrade(config, "head")
    return config


@pytest.fixture
def client(database):
    with TestClient(create_app()) as connection:
        yield connection


def test_live_but_not_migrated(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'empty.db'}")
    with TestClient(create_app()) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/api/ready").status_code == 503
        result = client.post("/api/tickets", json=SAMPLE)
        assert result.status_code == 503
        assert SAMPLE["customer_email"] not in result.text


def test_schema_and_docs(client):
    assert client.get("/api/ready").json() == {"status": "ready"}
    paths = client.get("/api/openapi.json").json()["paths"]
    assert set(paths["/api/tickets"]) == {"get", "post"}


def test_persist_after_restart(database):
    with TestClient(create_app()) as client:
        response = client.post("/api/tickets", json=SAMPLE)
        assert response.status_code == 201
        ticket = response.json()
        assert ticket["title"] == SAMPLE["title"].strip()
        assert ticket["status"] == "open" and ticket["resolution"] is None
        assert ticket["submitted_at"].endswith("Z")
    with TestClient(create_app()) as client:
        assert client.get("/api/tickets/" + ticket["id"]).json() == ticket


def test_list_pagination(client):
    assert client.get("/api/tickets").json()["total"] == 0
    ids = [client.post("/api/tickets", json=SAMPLE).json()["id"] for _ in range(2)]
    assert ids[0] != ids[1]
    page = client.get("/api/tickets?limit=1&offset=1").json()
    assert page["total"] == 2 and len(page["items"]) == 1
    assert "customer_email" not in page["items"][0]
    assert client.get("/api/tickets?limit=101").status_code == 422


@pytest.mark.parametrize(
    "change",
    [
        {"title": "   "},
        {"description": "x" * 5001},
        {"customer_email": "invalid"},
        {"status": "resolved"},
        {"customer_name": ""},
        {"title": "z" * 161},
    ],
)
def test_reject_bad_ticket(client, change):
    response = client.post("/api/tickets", json={**SAMPLE, **change})
    assert response.status_code == 422
    assert "input" not in response.json()["detail"][0]
    assert client.get("/api/tickets").json()["total"] == 0


def test_unknown_ticket(client):
    assert client.get(f"/api/tickets/{uuid4()}").status_code == 404
    assert client.get("/api/tickets/not-a-uuid").status_code == 422


def test_migration_round_trip(database):
    command.downgrade(database, "base")
    command.upgrade(database, "head")
    command.check(database)


def test_delete_all_tickets(client):
    for _ in range(2):
        assert client.post("/api/tickets", json=SAMPLE).status_code == 201
    assert client.get("/api/tickets").json()["total"] == 2
    deleted = client.delete("/api/tickets/all")
    assert deleted.status_code == 200
    assert deleted.json() == {"deleted": 2}
    assert client.get("/api/tickets").json()["total"] == 0
    assert client.delete("/api/tickets/all").json() == {"deleted": 0}
