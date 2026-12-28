import csv
import io
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.core.config import ROOT
from app.main import create_app
from app.ml.pipeline import engine, rows
from fastapi.testclient import TestClient

ISSUE = {
    "title": "Payment problem",
    "description": "My payment was deducted but my order failed.",
    "customer_name": "Demo",
    "customer_email": "test@example.com",
}


@pytest.fixture
def web(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'db.sqlite'}")
    command.upgrade(Config(str(ROOT / "alembic.ini")), "head")
    with TestClient(create_app()) as client:
        yield client


def test_impact_and_mixed_tone():
    m = engine()
    calm = m.analyze("Availability", "The production site is down for all users.")
    assert calm["priority"] == "Critical" and not calm["recommendations"]
    angry = m.analyze("Theme", "I hate this bright screen. Please add dark mode.")
    assert angry["priority"] == "Low" and angry["sentiment"] == "Negative"
    mixed = m.analyze("Account", "I love the app but I am frustrated that my OTP never arrives.")
    assert mixed["mixed"] and mixed["category"] == "Account / Authentication"


def test_abstention_and_reference():
    vague = engine().analyze("Help", "Please help")
    assert vague["priority"] == "Clarify" and not vague["recommendations"]
    matching = engine().analyze("Reports", "I cannot download my monthly sales report.")
    assert matching["matches"][0]["id"] == "H03"
    assert matching["recommendations"][0]["text"] == matching["matches"][0]["resolution"]


def test_all_probes_use_evidence():
    for case in rows("challenge"):
        result = engine().analyze("", case["text"])
        assert len(result["matches"]) <= 5
        for rec in result["recommendations"]:
            match = result["matches"][0]
            assert match["id"] == rec["source_id"] and match["resolution"] == rec["text"]
            assert match["status"] == "resolved" and match["supported"]


def test_end_to_end(web):
    response = web.post("/api/tickets", json=ISSUE)
    assert response.status_code == 201
    t = response.json()
    assert t["priority"] == "High" and t["category"] == "Payment / Billing"
    path = "/api/tickets/" + t["id"]
    assert web.get(path + "/similar").json()[0]["id"] == "H01"
    for choice in ["accepted", "rejected"]:
        assert web.patch(path + "/feedback", json={"decision": choice}).status_code == 200
        assert web.get(path + "/recommendations").json()["decision"] == choice
    assert web.patch(path, json={"status": "resolved"}).status_code == 422
    assert web.patch(path, json={"status": "in_progress"}).status_code == 200
    assert (
        web.patch(
            path, json={"status": "resolved", "resolution": "Reviewed the settlement."}
        ).status_code
        == 200
    )
    summary = web.get("/api/analytics?priority=High&q=payment").json()
    assert summary["resolved"] == 1 and summary["unresolved"] == 0
    other = web.post("/api/tickets", json=ISSUE).json()
    assert any(m["id"] == t["id"] for m in other["analysis"]["matches"])
    assert all(m["id"] != other["id"] for m in other["analysis"]["matches"])
    assert web.get("/api/analytics").json()["recurring"]
    assert web.get("/api/tickets?status=resolved").json()["total"] == 1
    assert web.get("/api/tickets?priority=Critical").json()["total"] == 0


def test_custom_categories(web):
    data = {"name": "Learning portal", "team": "Customer Support", "keywords": ["course enrolment"]}
    assert web.post("/api/categories", json=data).status_code == 201
    assert web.post("/api/categories", json=data).status_code == 409
    record = web.post(
        "/api/tickets", json={**ISSUE, "description": "I cannot find my course enrolment."}
    ).json()
    assert record["category"] == data["name"]
    assert (
        web.patch(
            "/api/tickets/" + record["id"] + "/feedback", json={"decision": "accepted"}
        ).status_code
        == 409
    )


def test_csv_duplicate_error_export(web):
    batch = (
        "title,description,customer_name,customer_email,external_id\n"
        "=formula,My OTP never arrives,Demo,demo@example.com,123\n"
        "Duplicate,My OTP never arrives,Demo,demo@example.com,123\n"
        "No mail,Hi,Demo,not-an-email,999\n"
    )
    headers = {"content-type": "text/csv"}
    for attempt in [0, 1]:
        job = web.post("/api/bulk/upload", headers=headers, content=batch)
        assert job.status_code == 202
        path = "/api/bulk/" + job.json()["id"]
        result = web.get(path + "/status").json()
        assert result["state"] == "complete" and result["created"] == 1 - attempt
        assert result["duplicate"] == 1 + attempt and result["invalid"] == 1
        assert result["errors"][0]["line"] == 4
        data = list(csv.DictReader(io.StringIO(web.get(path + "/download").text)))
        assert data[0]["title"] == "'=formula" and len(data) == 3
    assert web.get("/api/analytics").json()["total"] == 1


def test_csv_rejections(web):
    path = "/api/bulk/upload"
    assert web.post(path, content="x").status_code == 415
    for payload, code in [(b"wrong,col\nx,y", 422), (b"\xff", 422), (b"x" * 2000001, 413)]:
        assert (
            web.post(path, content=payload, headers={"content-type": "text/csv"}).status_code
            == code
        )
    assert web.get("/api/bulk/" + str(uuid4()) + "/status").status_code == 404


def test_widespread_loss_and_individual_missing_field():
    major = engine().analyze("Data incident", "Account records have vanished across all tenants.")
    assert major["priority"] == "Critical" and not major["recommendations"]
    minor = engine().analyze("Export", "One field is missing from my personal CSV.")
    assert minor["priority"] != "Critical"


def test_secondary_candidates_cannot_support_a_fix():
    result = engine().analyze(ISSUE["title"], ISSUE["description"])
    assert 3 <= len(result["matches"]) <= 5
    for m in result["matches"]:
        assert not (m["weak"] and m["supported"])
