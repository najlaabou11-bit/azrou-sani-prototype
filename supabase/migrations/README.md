# Supabase Migrations

This directory contains SQL migration files for the Azrou Sani MIS database schema.

## Migration Order

Execute migrations in the following order:

1. `001_create_finished_goods.sql` - Creates finished_goods table
2. `002_create_raw_materials.sql` - Creates raw_materials table
3. `003_create_formulas.sql` - Creates formulas table (depends on finished_goods)
4. `004_create_client_orders.sql` - Creates client_orders table (depends on finished_goods)
5. `005_create_allocation_logs.sql` - Creates allocation_logs table (depends on client_orders and finished_goods)
6. `006_seed_initial_data.sql` - Seeds initial data (depends on all tables)

## How to Execute

### Option 1: Via Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste each migration file content
4. Execute in order (001 → 006)

### Option 2: Via Supabase CLI
```bash
# If you have Supabase CLI installed
supabase db push
```

### Option 3: Via psql
```bash
# Connect to your Supabase database
psql -h db.pzsexhderflbijwohjsy.supabase.co -U postgres -d postgres

# Then execute each file
\i 001_create_finished_goods.sql
\i 002_create_raw_materials.sql
\i 003_create_formulas.sql
\i 004_create_client_orders.sql
\i 005_create_allocation_logs.sql
\i 006_seed_initial_data.sql
```

## Rollback

If you need to rollback, execute these in reverse order:

```sql
-- Rollback in reverse order
DROP TABLE IF EXISTS allocation_logs CASCADE;
DROP TABLE IF EXISTS client_orders CASCADE;
DROP TABLE IF EXISTS formulas CASCADE;
DROP TABLE IF EXISTS raw_materials CASCADE;
DROP TABLE IF EXISTS finished_goods CASCADE;
```

## Notes

- All migrations use `IF NOT EXISTS` to be idempotent
- Foreign key constraints ensure data integrity
- Check constraints enforce valid status values
- Indexes are created for performance
- Seed data migration uses `ON CONFLICT` to be safe for re-runs

## Verification

After running migrations, verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('finished_goods', 'raw_materials', 'formulas', 'client_orders', 'allocation_logs')
ORDER BY table_name;
```

