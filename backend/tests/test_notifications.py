from datetime import datetime, timedelta, timezone


def test_device_registration_reminders_and_dry_run_push(client):
    reg_resp = client.post(
        "/api/v1/notifications/devices",
        json={
            "token": "fcm-demo-device-token-1234567890",
            "provider": "fcm",
            "platform": "android",
            "device_name": "Pixel 9 Pro",
        },
    )
    assert reg_resp.status_code == 201
    device_id = reg_resp.json()["id"]

    # Schedule reminder
    trigger_at = (datetime.now(timezone.utc) + timedelta(hours=3)).isoformat()
    rem_resp = client.post(
        "/api/v1/notifications/reminders",
        json={
            "title": "Review weekly budget",
            "body": "Check your Food & Dining spending before the weekend.",
            "trigger_at": trigger_at,
            "channel": "budget_alerts",
        },
    )
    assert rem_resp.status_code == 201
    reminder_id = rem_resp.json()["id"]

    # Test dry-run push dispatch
    push_resp = client.post("/api/v1/notifications/test-push", json={})
    assert push_resp.status_code == 200
    assert push_resp.json()["mode"] == "dry_run"
    assert push_resp.json()["dispatched_count"] == 1

    # Cancel reminder & unregister device
    cancel_resp = client.post(f"/api/v1/notifications/reminders/{reminder_id}/cancel")
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    del_resp = client.delete(f"/api/v1/notifications/devices/{device_id}")
    assert del_resp.status_code == 200
