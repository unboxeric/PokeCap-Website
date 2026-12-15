---
name: postgres-patterns
description: PostgreSQL database patterns for query optimization, schema design, indexing, and security. Based on Supabase best practices. Use when designing PostgreSQL schemas, indexes, or RLS policies, or when a query is too slow.
metadata:
  origin: ECC
---

# PostgreSQL Patterns

Quick reference for PostgreSQL best practices. For detailed guidance, use the `database-reviewer` agent.

> **In this repository (PokeCap):** the database is hosted Supabase Postgres and the schema lives in `supabase/migrations/`. The project's `CLAUDE.md` wins wherever this reference disagrees with it. In particular:
>
> - Auth is Clerk, so user IDs are text. RLS policies use `((select auth.jwt()) ->> 'sub')` compared to a text column. Never use `auth.uid()`.
> - Existing tables use `uuid` primary keys (`gen_random_uuid()`) and store money as integer cents (`price_cents`). Follow the existing schema over the generic type table below.
> - Server-level settings (`ALTER SYSTEM`, `pg_reload_conf()`) cannot be changed on hosted Supabase; the upstream block for them was removed from this copy.

## When to Activate

- Writing SQL queries or migrations
- Designing database schemas
- Troubleshooting slow queries
- Implementing Row Level Security
- Setting up connection pooling

## Quick Reference

### Index Cheat Sheet

| Query Pattern | Index Type | Example |
|--------------|------------|---------|
| `WHERE col = value` | B-tree (default) | `CREATE INDEX idx ON t (col)` |
| `WHERE col > value` | B-tree | `CREATE INDEX idx ON t (col)` |
| `WHERE a = x AND b > y` | Composite | `CREATE INDEX idx ON t (a, b)` |
| `WHERE jsonb @> '{}'` | GIN | `CREATE INDEX idx ON t USING gin (col)` |
| `WHERE tsv @@ query` | GIN | `CREATE INDEX idx ON t USING gin (col)` |
| Time-series ranges | BRIN | `CREATE INDEX idx ON t USING brin (col)` |

### Data Type Quick Reference

| Use Case | Correct Type | Avoid |
|----------|-------------|-------|
| IDs | `bigint` (generic advice; this repository uses `uuid` with `gen_random_uuid()`, keep doing that) | `int`, random UUID |
| Strings | `text` | `varchar(255)` |
| Timestamps | `timestamptz` | `timestamp` |
| Money | `numeric(10,2)` (generic advice; this repository stores integer cents, for example `price_cents`, keep doing that) | `float` |
| Flags | `boolean` | `varchar`, `int` |

### Common Patterns

**Composite Index Order:**
```sql
-- Equality columns first, then range columns
CREATE INDEX idx ON orders (status, created_at);
-- Works for: WHERE status = 'pending' AND created_at > '2024-01-01'
```

**Covering Index:**
```sql
CREATE INDEX idx ON users (email) INCLUDE (name, created_at);
-- Avoids table lookup for SELECT email, name, created_at
```

**Partial Index:**
```sql
CREATE INDEX idx ON users (email) WHERE deleted_at IS NULL;
-- Smaller index, only includes active users
```

**RLS Policy (Optimized):**
```sql
-- Clerk IDs are text: compare the JWT "sub" claim, never auth.uid().
-- Wrap the call in SELECT so it is evaluated once per query, not once per row.
CREATE POLICY "Customers read their own orders" ON public.orders
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) ->> 'sub') = clerk_user_id);

-- Index the column the policy filters on.
CREATE INDEX orders_clerk_user_id_idx ON public.orders (clerk_user_id);
```

**UPSERT:**
```sql
INSERT INTO settings (user_id, key, value)
VALUES (123, 'theme', 'dark')
ON CONFLICT (user_id, key)
DO UPDATE SET value = EXCLUDED.value;
```

**Cursor Pagination:**
```sql
SELECT * FROM products WHERE id > $last_id ORDER BY id LIMIT 20;
-- O(1) vs OFFSET which is O(n)
```

**Queue Processing:**
```sql
UPDATE jobs SET status = 'processing'
WHERE id = (
  SELECT id FROM jobs WHERE status = 'pending'
  ORDER BY created_at LIMIT 1
  FOR UPDATE SKIP LOCKED
) RETURNING *;
```

### Anti-Pattern Detection

```sql
-- Find unindexed foreign keys
SELECT conrelid::regclass, a.attname
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
WHERE c.contype = 'f'
  AND NOT EXISTS (
    SELECT 1 FROM pg_index i
    WHERE i.indrelid = c.conrelid AND a.attnum = ANY(i.indkey)
  );

-- Find slow queries
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY mean_exec_time DESC;

-- Check table bloat
SELECT relname, n_dead_tup, last_vacuum
FROM pg_stat_user_tables
WHERE n_dead_tup > 1000
ORDER BY n_dead_tup DESC;
```

### Configuration notes (hosted Supabase)

Server-level settings are managed by Supabase and cannot be changed with
`ALTER SYSTEM`. What you can do from a migration:

```sql
-- Per-role timeouts instead of server-wide ones
ALTER ROLE authenticated SET statement_timeout = '8s';

-- Monitoring (already available on Supabase)
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

Grant table privileges explicitly per role (`to anon` / `to authenticated`) in
the same migration that creates a table, and enable RLS on it.

## Related

- Agent: `database-reviewer` - Full database review workflow
- Skill: `database-migrations` - Safe migration patterns

---

*Based on Supabase Agent Skills (credit: Supabase team) (MIT License)*
