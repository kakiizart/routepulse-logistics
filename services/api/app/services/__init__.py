"""Service layer — business reads/writes behind the routers.

Each module currently reads from `app.db.fixtures`; swapping in SQL queries against
`app.db.postgres` later only touches these modules, not the routers.
"""
