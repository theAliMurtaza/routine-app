from datetime import date, datetime, timedelta, timezone


def test_expense_crud_and_filtering(client):
    today_iso = date.today().isoformat()
    create_resp = client.post(
        "/api/v1/expenses",
        json={
            "client_id": "cli-exp-001",
            "title": "Whole Foods Market",
            "amount": "145.50",
            "currency": "USD",
            "category": "Food & Dining",
            "spent_on": today_iso,
            "payment_method": "card",
            "notes": "Weekly groceries",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    expense_id = created["id"]
    assert created["version"] == 1
    assert created["amount"] == "145.50"

    # Idempotent retry with same client_id returns existing record
    retry_resp = client.post(
        "/api/v1/expenses",
        json={
            "client_id": "cli-exp-001",
            "title": "Whole Foods Market",
            "amount": "145.50",
            "currency": "USD",
            "category": "Food & Dining",
            "spent_on": today_iso,
            "payment_method": "card",
        },
    )
    assert retry_resp.status_code == 201
    assert retry_resp.json()["id"] == expense_id

    # Filter list
    list_resp = client.get(
        "/api/v1/expenses", params={"category": "Food & Dining", "search": "Whole"}
    )
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1

    # Update increments version
    patch_resp = client.patch(
        f"/api/v1/expenses/{expense_id}",
        json={"amount": "160.00", "notes": "Updated receipt"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["version"] == 2
    assert patch_resp.json()["amount"] == "160.00"

    # Soft delete hides from list & detail
    del_resp = client.delete(f"/api/v1/expenses/{expense_id}")
    assert del_resp.status_code == 200

    assert client.get(f"/api/v1/expenses/{expense_id}").status_code == 404
    assert client.get("/api/v1/expenses").json()["total"] == 0


def test_expense_offline_batch_sync_and_tombstones(client):
    today_iso = date.today().isoformat()
    now_iso = datetime.now(timezone.utc).isoformat()

    # Push offline create
    sync1 = client.post(
        "/api/v1/expenses/sync",
        json={
            "last_synced_at": None,
            "changes": [
                {
                    "operation": "create",
                    "client_id": "offline-uuid-1",
                    "client_updated_at": now_iso,
                    "payload": {
                        "title": "Metro Pass",
                        "amount": "75.00",
                        "currency": "USD",
                        "category": "Transport",
                        "spent_on": today_iso,
                        "payment_method": "wallet",
                    },
                }
            ],
        },
    )
    assert sync1.status_code == 200
    body1 = sync1.json()
    assert "offline-uuid-1" in body1["applied_ids"]
    server_id = body1["id_mappings"]["offline-uuid-1"]
    assert len(body1["server_changes"]) == 1

    # Push offline update + delete with newer timestamp
    future_iso = (datetime.now(timezone.utc) + timedelta(seconds=5)).isoformat()
    sync2 = client.post(
        "/api/v1/expenses/sync",
        json={
            "last_synced_at": body1["server_time"],
            "changes": [
                {
                    "operation": "update",
                    "client_id": "offline-uuid-1",
                    "server_id": server_id,
                    "client_updated_at": future_iso,
                    "payload": {
                        "title": "Metro Pass Deluxe",
                        "amount": "85.00",
                        "currency": "USD",
                        "category": "Transport",
                        "spent_on": today_iso,
                        "payment_method": "card",
                    },
                }
            ],
        },
    )
    assert sync2.status_code == 200
    assert sync2.json()["conflicts"] == []
    assert client.get(f"/api/v1/expenses/{server_id}").json()["title"] == "Metro Pass Deluxe"

    # Push offline delete and verify tombstone is returned
    sync3 = client.post(
        "/api/v1/expenses/sync",
        json={
            "last_synced_at": body1["server_time"],
            "changes": [
                {
                    "operation": "delete",
                    "client_id": "offline-uuid-1",
                    "server_id": server_id,
                    "client_updated_at": future_iso,
                }
            ],
        },
    )
    assert sync3.status_code == 200
    tombstones = [c for c in sync3.json()["server_changes"] if c["id"] == server_id]
    assert len(tombstones) == 1
    assert tombstones[0]["is_deleted"] is True
