def test_auth_register_login_refresh_logout_and_protection(raw_client):
    # Protected route rejects missing token
    unauth = raw_client.get("/api/v1/tasks")
    assert unauth.status_code == 401
    assert unauth.json()["error"]["code"] == "UNAUTHORIZED"

    # Register
    reg_resp = raw_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Jamie Rivera",
            "email": "JAMIE@SpendFlow.app",
            "password": "StrongPass1",
        },
    )
    assert reg_resp.status_code == 201
    reg_data = reg_resp.json()
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == "jamie@spendflow.app"
    access_token = reg_data["access_token"]
    refresh_token = reg_data["refresh_token"]

    # Duplicate email returns 409 Conflict
    dup_resp = raw_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Jamie Duplicate",
            "email": "jamie@spendflow.app",
            "password": "StrongPass1",
        },
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["error"]["code"] == "CONFLICT"

    # GET /me succeeds with access token
    me_resp = raw_client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"}
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["full_name"] == "Jamie Rivera"

    # Refresh token cannot be used as access token
    wrong_type = raw_client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {refresh_token}"}
    )
    assert wrong_type.status_code == 401

    # Invalid password login returns 401
    bad_login = raw_client.post(
        "/api/v1/auth/login",
        json={"email": "jamie@spendflow.app", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    good_login = raw_client.post(
        "/api/v1/auth/login",
        json={"email": "jamie@spendflow.app", "password": "StrongPass1"},
    )
    assert good_login.status_code == 200

    # Refresh rotates refresh token (old refresh becomes invalid)
    ref_resp = raw_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": refresh_token}
    )
    assert ref_resp.status_code == 200
    rotated_refresh = ref_resp.json()["refresh_token"]
    assert rotated_refresh != refresh_token

    reuse_old = raw_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": refresh_token}
    )
    assert reuse_old.status_code == 401

    # Logout revokes rotated refresh token
    logout_resp = raw_client.post(
        "/api/v1/auth/logout", json={"refresh_token": rotated_refresh}
    )
    assert logout_resp.status_code == 200

    after_logout = raw_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": rotated_refresh}
    )
    assert after_logout.status_code == 401
