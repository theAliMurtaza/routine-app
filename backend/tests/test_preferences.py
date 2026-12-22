def test_preferences_default_and_update(client):
    get_resp = client.get("/api/v1/preferences")
    assert get_resp.status_code == 200
    prefs = get_resp.json()
    assert prefs["theme_mode"] == "system"
    assert prefs["currency_code"] == "PKR"

    patch_resp = client.patch(
        "/api/v1/preferences",
        json={
            "theme_mode": "dark",
            "currency_code": "eur",
            "default_alert_threshold_pct": 75,
            "weekly_summary_enabled": False,
        },
    )
    assert patch_resp.status_code == 200
    updated = patch_resp.json()
    assert updated["theme_mode"] == "dark"
    assert updated["currency_code"] == "EUR"
    assert updated["default_alert_threshold_pct"] == 75
    assert updated["weekly_summary_enabled"] is False
