from datetime import date


def test_budget_crud_and_live_spending_alerts(client):
    # Create a real expense of $220 in Food & Dining today
    exp_resp = client.post(
        "/api/v1/expenses",
        json={
            "title": "Organic Market",
            "amount": "220.00",
            "currency": "USD",
            "category": "Food & Dining",
            "spent_on": date.today().isoformat(),
            "payment_method": "card",
        },
    )
    assert exp_resp.status_code == 201

    # Creating a $200 monthly limit should immediately trigger a critical ("exceeded") alert!
    create_resp = client.post(
        "/api/v1/budgets",
        json={
            "name": "Dining & Groceries Cap",
            "category": "Food & Dining",
            "limit_amount": "200.00",
            "currency": "USD",
            "period": "monthly",
            "alert_threshold_pct": 80,
        },
    )
    assert create_resp.status_code == 201
    budget = create_resp.json()
    budget_id = budget["id"]
    assert budget["expense_source_is_mock"] is False
    assert float(budget["spent_amount"]) == 220.0
    assert budget["status"] == "exceeded"

    # Check alerts endpoint
    alerts_resp = client.get("/api/v1/budgets/alerts")
    assert alerts_resp.status_code == 200
    alerts = alerts_resp.json()
    assert any(a["budget_id"] == budget_id and a["severity"] == "critical" for a in alerts)

    # Update limit higher so utilization becomes healthy
    patch_resp = client.patch(
        f"/api/v1/budgets/{budget_id}",
        json={"limit_amount": "5000.00", "alert_threshold_pct": 90},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "healthy"

    # Delete
    del_resp = client.delete(f"/api/v1/budgets/{budget_id}")
    assert del_resp.status_code == 200
