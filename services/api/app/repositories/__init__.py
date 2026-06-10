"""Repository layer — async Postgres reads, one module per aggregate.

Each function executes SQL against `app.db.postgres` and maps rows onto the same
Pydantic schemas the fixtures use, so the wire format is identical either way.
The service layer decides repository vs. fixture; repositories never fall back.
"""
