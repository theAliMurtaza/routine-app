# Backend Authentication Module (Manual Implementation)

This folder is reserved exclusively for manual developer implementation.

## Contents
- `contracts.py` — Empty Python `Protocol` interfaces (`IPasswordHasher`, `ITokenService`, `IUserRepository`, `IAuthService`).
- `schemas_contract.py` — TypedDict request/response payload contracts aligned with the mobile client.
- `model_stub.py` — Database schema specification & TODOs for the `User` SQLAlchemy model.
- `router_stub.py` — Endpoint contract & TODOs for `/api/v1/auth/*`.

See the root [IMPLEMENTATION_GUIDE.md](../../../../IMPLEMENTATION_GUIDE.md) for full requirements, sequence, acceptance criteria, and documentation links.
