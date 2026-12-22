from datetime import date


def test_dashboard_analytics_and_global_search(client):
    client.post(
        "/api/v1/expenses",
        json={
            "title": "Whole Foods Market",
            "amount": "142.80",
            "currency": "USD",
            "category": "Food & Dining",
            "spent_on": date.today().isoformat(),
            "payment_method": "card",
        },
    )
    client.post(
        "/api/v1/tasks",
        json={"title": "Review Whole Foods receipt", "category": "Food & Dining", "priority": "medium"},
    )
    client.post(
        "/api/v1/budgets",
        json={
            "name": "Food Monthly Budget",
            "category": "Food & Dining",
            "limit_amount": "450.00",
            "currency": "USD",
            "period": "monthly",
        },
    )

    dash_resp = client.get("/api/v1/analytics/dashboard", params={"days": 30})
    assert dash_resp.status_code == 200
    dash = dash_resp.json()
    assert dash["expense_source_is_mock"] is False
    assert dash["auth_source_is_mock"] is False
    assert dash["task_stats"]["total"] == 1
    assert float(dash["total_spent"]) == 142.8
    assert len(dash["category_breakdown"]) == 1

    overview_resp = client.get("/api/v1/analytics/overview")
    assert overview_resp.status_code == 200
    overview = overview_resp.json()
    assert overview["top_category"] == "Food & Dining"
    assert len(overview["task_priority_breakdown"]) == 4

    search_resp = client.get("/api/v1/search", params={"q": "Food"})
    assert search_resp.status_code == 200
    search_data = search_resp.json()
    assert len(search_data["tasks"]) >= 1
    assert len(search_data["budgets"]) >= 1
    assert len(search_data["expenses"]) >= 1
    assert search_data["expenses"][0]["is_mock"] is False
