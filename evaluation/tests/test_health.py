"""
tests/test_health.py — Health endpoint smoke test.
"""

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_returns_ok():
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "ok"
    assert "timestamp" in body
    assert body["service"] == "playwright-ai-evaluation"
