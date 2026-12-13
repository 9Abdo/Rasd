from pathlib import Path

from fastapi.testclient import TestClient

from ai_service.app import app


client = TestClient(app)
SERVICE_TOKEN = "test-service-token"
SAMPLE_FILE = (
    Path(__file__).resolve().parents[2] / "data" / "sample_upload.csv"
)


def headers():
    return {"X-AI-Service-Token": SERVICE_TOKEN}


def test_health_is_public():
    assert client.get("/health").json() == {"status": "ok"}


def test_internal_routes_require_service_token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", SERVICE_TOKEN)

    response = client.get("/internal/model")

    assert response.status_code == 401


def test_model_metadata_requires_configured_token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", SERVICE_TOKEN)

    response = client.get("/internal/model", headers=headers())

    assert response.status_code == 200
    assert response.json()["selected_model"] == "XGBClassifier"


def test_analysis_endpoint_returns_predictions(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", SERVICE_TOKEN)
    sample = SAMPLE_FILE.read_bytes()

    response = client.post(
        "/internal/analyze",
        headers=headers(),
        files={"file": ("sample_upload.csv", sample, "text/csv")},
    )

    assert response.status_code == 200
    result = response.json()
    assert result["rows"]
    assert result["summary"]["total"] == len(result["rows"])
    assert result["contacts"]["both"] >= 0
