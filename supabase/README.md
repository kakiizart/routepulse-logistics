# supabase/

Database migrations, seed data, and Row Level Security (RLS) policies.

> **Status:** active. Schema in `migrations/0001`–`0002`; multi-tenant auth,
> tenancy, and RLS in `migrations/0003`–`0005` (Task 16A). `policies.sql` is the
> human-readable RLS index pointing at those migrations.

We use plain Postgres in Docker for local dev (see [`infra/`](../infra)) so that everything in
this folder is portable. Anything that runs against Supabase later (auth, RLS, edge functions)
will be additive — the SQL stays the same.

## Layout

```
supabase/
├── migrations/   # *.sql files, applied in lexical order on first Postgres start
├── seed/         # Erie, PA sample data — drivers, vehicles, shipments, stops
└── policies/     # RLS policies (Phase 7)
```

`infra/docker-compose.yml` mounts `migrations/` at `/docker-entrypoint-initdb.d` so any `*.sql`
file dropped here is executed when the container is created. Existing volumes won't re-run —
wipe with `docker volume rm routepulse_postgres_data` if you need a clean slate.
