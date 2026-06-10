"""Database layer: Postgres pool, Redis client, and the in-memory fixture store.

Until DB wiring lands end-to-end, services read from `app.db.fixtures`, which mirrors
`supabase/seed.sql` and `packages/shared/src/sample-data` exactly.
"""
