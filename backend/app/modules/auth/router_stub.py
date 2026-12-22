"""
Authentication REST API Endpoint Contract (STUB — NO Functional Endpoints Implemented).

RESERVED FOR MANUAL IMPLEMENTATION:
Create `app/modules/auth/router.py` implementing an `APIRouter(prefix="/auth", tags=["Authentication"])`
and register it in `app/api/v1/router.py`.

Expected Endpoints:
- POST /api/v1/auth/register   -> RegisterRequestContract -> 201 AuthTokenPairContract
- POST /api/v1/auth/login      -> LoginRequestContract    -> 200 AuthTokenPairContract
- POST /api/v1/auth/refresh    -> RefreshTokenRequestContract -> 200 AuthTokenPairContract
- POST /api/v1/auth/logout     -> RefreshTokenRequestContract -> 200 MessageResponse
- GET  /api/v1/auth/me         -> Bearer Access Token     -> 200 UserProfileContract

TODO(manual-auth):
- [ ] Implement rate limiting / brute-force protection considerations on login
- [ ] Normalize emails to lowercase before lookup/storage
- [ ] Return 409 ConflictError if email is already registered
- [ ] Return 401 UnauthorizedError for invalid credentials or expired/revoked tokens
- [ ] Wire `app/adapters/auth_adapter.py::get_current_user` to validate Bearer JWTs
"""
