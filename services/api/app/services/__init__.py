"""Service layer — business reads/writes behind the routers.

Each function reads from Postgres via `app.repositories` when the pool is
connected and falls back to `app.db.fixtures` otherwise (fixtures-only
development and unit tests). Both paths return the same Pydantic schemas.
"""
