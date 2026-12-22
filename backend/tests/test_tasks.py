from datetime import datetime, timedelta, timezone


def test_task_crud_lifecycle(client):
    due = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    create_resp = client.post(
        "/api/v1/tasks",
        json={
            "title": "Pay quarterly internet invoice",
            "description": "Verify fiber promo rate before autopay",
            "category": "Finance",
            "priority": "high",
            "due_date": due,
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    task_id = created["id"]
    assert created["title"] == "Pay quarterly internet invoice"
    assert created["priority"] == "high"
    assert created["status"] == "todo"

    # List & filter
    list_resp = client.get("/api/v1/tasks", params={"priority": "high", "search": "internet"})
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1

    # Update
    patch_resp = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"priority": "urgent", "status": "in_progress"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["priority"] == "urgent"
    assert patch_resp.json()["status"] == "in_progress"

    # Toggle completion
    toggle_resp = client.post(f"/api/v1/tasks/{task_id}/toggle")
    assert toggle_resp.status_code == 200
    assert toggle_resp.json()["status"] == "completed"
    assert toggle_resp.json()["completed_at"] is not None

    # Stats
    stats_resp = client.get("/api/v1/tasks/stats")
    assert stats_resp.status_code == 200
    assert stats_resp.json()["completed"] == 1
    assert stats_resp.json()["completion_rate_pct"] == 100.0

    # Delete
    del_resp = client.delete(f"/api/v1/tasks/{task_id}")
    assert del_resp.status_code == 200

    # Verify 404 structured error envelope
    not_found = client.get(f"/api/v1/tasks/{task_id}")
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "NOT_FOUND"


def test_task_validation_error_envelope(client):
    resp = client.post("/api/v1/tasks", json={"title": ""})
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"
