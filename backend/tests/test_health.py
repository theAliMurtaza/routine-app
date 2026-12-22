def test_root_endpoint(raw_client):
    response = raw_client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "SpendFlow API"
    assert "X-Request-ID" in response.headers


def test_health_endpoint(raw_client):
    response = raw_client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["adapters"]["auth_mock_mode"] is False
    assert body["adapters"]["expense_mock_mode"] is False
