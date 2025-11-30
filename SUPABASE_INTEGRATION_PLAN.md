# Supabase Integration Plan for Azrou Sani MIS

## Overview
This plan outlines the safe integration of Supabase as the persistent database layer, replacing in-memory storage while preserving all existing logic and Phase 1-10 architecture.

---

## PHASE 1: Database Schema Creation

### SQL Migrations to Create

**File: `supabase/migrations/001_create_finished_goods.sql`**
```sql
CREATE TABLE IF NOT EXISTS finished_goods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  available_qty NUMERIC NOT NULL DEFAULT 0,
  allocated_qty NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_finished_goods_updated_at ON finished_goods(updated_at);
```

**File: `supabase/migrations/002_create_raw_materials.sql`**
```sql
CREATE TABLE IF NOT EXISTS raw_materials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  available_qty NUMERIC NOT NULL DEFAULT 0,
  allocated_qty NUMERIC NOT NULL DEFAULT 0,
  min_threshold NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_raw_materials_updated_at ON raw_materials(updated_at);
```

**File: `supabase/migrations/003_create_formulas.sql`**
```sql
CREATE TABLE IF NOT EXISTS formulas (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES finished_goods(id) ON DELETE CASCADE,
  cement NUMERIC NOT NULL DEFAULT 0,
  sand NUMERIC NOT NULL DEFAULT 0,
  gravel NUMERIC NOT NULL DEFAULT 0,
  water NUMERIC NOT NULL DEFAULT 0,
  petrel NUMERIC NOT NULL DEFAULT 0,
  UNIQUE(product_id)
);

CREATE INDEX IF NOT EXISTS idx_formulas_product_id ON formulas(product_id);
```

**File: `supabase/migrations/004_create_client_orders.sql`**
```sql
CREATE TABLE IF NOT EXISTS client_orders (
  id TEXT PRIMARY KEY,
  client TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES finished_goods(id),
  quantity NUMERIC NOT NULL,
  amount NUMERIC NOT NULL,
  production_status TEXT NOT NULL CHECK (production_status IN ('Prêt', 'Production requise', 'N/A', 'En production', 'Livré')),
  raw_material_status TEXT NOT NULL CHECK (raw_material_status IN ('Suffisant', 'Insuffisant', 'N/A')),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('En attente', 'Prête', 'Livrée')),
  driver TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_orders_product_id ON client_orders(product_id);
CREATE INDEX IF NOT EXISTS idx_client_orders_created_at ON client_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_client_orders_production_status ON client_orders(production_status);
```

**File: `supabase/migrations/005_create_allocation_logs.sql`**
```sql
CREATE TABLE IF NOT EXISTS allocation_logs (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES client_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES finished_goods(id),
  production_needed NUMERIC NOT NULL,
  allocations JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
  reason TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_allocation_logs_order_id ON allocation_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_allocation_logs_timestamp ON allocation_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_allocation_logs_status ON allocation_logs(status);
```

**File: `supabase/migrations/006_seed_initial_data.sql`**
```sql
-- This will be populated from existing domain data
-- Will be created after confirming migration approach
```

### Migration Execution Strategy
- All migrations will be created as SQL files
- **NO automatic execution** - will provide instructions for manual execution via Supabase dashboard
- Will include rollback scripts if needed

---

## PHASE 2: Supabase Client Integration

### Files Status
✅ **Already Complete**: `src/lib/supabase.ts` exists and is configured

### No Changes Needed
- Supabase client is already set up
- Package is already installed

---

## PHASE 3: Replace In-Memory Storage with Supabase

### Files to Modify

#### 1. `src/services/stockService.ts`
**Current**: Uses in-memory `currentStock` array and `stockLevels` from domain
**New**: Will query Supabase tables `finished_goods` and `raw_materials`

**Changes**:
- Replace `getStockLevels()` → Query Supabase `finished_goods` + `raw_materials`
- Replace `getStockLevelByItemId()` → Query specific table by ID
- Replace `updateStockLevel()` → Update Supabase with `.update()`
- Keep all function signatures identical
- Keep all business logic identical
- Add error handling for Supabase errors

**Mapping**:
- `itemType: "finished"` → `finished_goods` table
- `itemType: "raw"` → `raw_materials` table
- `availableQty` → `available_qty`
- `allocatedQty` → `allocated_qty`
- `minThreshold` → `min_threshold` (raw materials only)

#### 2. `src/services/orderService.ts`
**Current**: Uses in-memory `currentOrders` array
**New**: Will query Supabase `client_orders` table

**Changes**:
- Replace `getAllOrders()` → Query Supabase `client_orders`
- Replace `getOrderById()` → Query by ID
- Replace `createOrder()` → Insert into Supabase
- Replace `updateOrder()` → Update Supabase
- Replace `deleteOrder()` → Delete from Supabase
- Keep all function signatures identical
- Keep all business logic identical

**Mapping**:
- `clientName` → `client`
- `amountDh` → `amount`
- `driverName` → `driver`
- `productionStatus` → `production_status`
- `rawMaterialStatus` → `raw_material_status`
- `deliveryStatus` → `delivery_status`

#### 3. `src/services/productsService.ts`
**Current**: Uses domain data for products and formulas
**New**: Will query Supabase `finished_goods` and `formulas` tables

**Changes**:
- Replace product queries → Query `finished_goods`
- Replace formula queries → Query `formulas`
- Keep all function signatures identical

#### 4. `src/domain/usecases/orderCreationLogic.ts`
**Current**: Calls `stockService` which uses in-memory storage
**New**: Will work with Supabase-backed `stockService` (no direct changes needed)

**Changes**:
- **NO LOGIC CHANGES** - will automatically use Supabase via updated `stockService`
- All transaction-like behavior preserved
- All rollback logic preserved
- All logging preserved

#### 5. `src/domain/audit.ts`
**Current**: In-memory audit log
**New**: Will write to Supabase `allocation_logs` table

**Changes**:
- Replace `addAllocationAuditEntry()` → Insert into `allocation_logs`
- Replace `getAllocationAuditLog()` → Query `allocation_logs`
- Replace `getAuditLogByOrderId()` → Query by `order_id`
- Keep all function signatures identical

---

## PHASE 4: Update UI Data Fetching

### Files to Modify

#### 1. `src/state/stockStore.ts`
**Current**: Calls `stockService` which uses in-memory storage
**New**: Will automatically use Supabase via updated `stockService`

**Changes**:
- **NO CHANGES NEEDED** - will automatically work with Supabase-backed service
- All store logic preserved
- All React hooks preserved

#### 2. `src/state/orderStore.ts`
**Current**: Calls `orderService` which uses in-memory storage
**New**: Will automatically use Supabase via updated `orderService`

**Changes**:
- **NO CHANGES NEEDED** - will automatically work with Supabase-backed service

#### 3. UI Components (No Changes)
- `src/components/logistics/FinishedProductsStock.tsx` - No changes
- `src/components/logistics/RawMaterialsStock.tsx` - No changes
- `src/components/logistics/ClientOrdersTable.tsx` - No changes
- All UI components use stores, which use services, which will now use Supabase

---

## PHASE 5: Data Migration & Seeding

### Initial Data Seeding

**File: `supabase/migrations/006_seed_initial_data.sql`**
- Will populate tables with existing domain data from:
  - `src/domain/stock.ts` → `finished_goods` + `raw_materials`
  - `src/domain/products.ts` → `finished_goods` + `formulas`
  - `src/domain/orders.ts` → `client_orders` (optional, can start empty)

### Migration Script
**File: `src/scripts/migrateToSupabase.ts`**
- Script to copy existing in-memory data to Supabase
- Can be run once to initialize database
- Will be provided but NOT executed automatically

---

## Implementation Strategy

### Safety Measures

1. **Backward Compatibility**
   - Keep all function signatures identical
   - Keep all return types identical
   - Keep all error handling patterns

2. **Gradual Migration**
   - Can add feature flag to switch between in-memory and Supabase
   - Or migrate all at once (simpler, but requires testing)

3. **Error Handling**
   - Wrap all Supabase calls in try/catch
   - Convert Supabase errors to existing error format
   - Maintain existing error messages where possible

4. **Testing**
   - All existing logic preserved
   - Only storage layer changes
   - Can test with Supabase local instance first

### Files Summary

**New Files to Create:**
1. `supabase/migrations/001_create_finished_goods.sql`
2. `supabase/migrations/002_create_raw_materials.sql`
3. `supabase/migrations/003_create_formulas.sql`
4. `supabase/migrations/004_create_client_orders.sql`
5. `supabase/migrations/005_create_allocation_logs.sql`
6. `supabase/migrations/006_seed_initial_data.sql`
7. `src/scripts/migrateToSupabase.ts` (optional)

**Files to Modify:**
1. `src/services/stockService.ts` - Replace in-memory with Supabase
2. `src/services/orderService.ts` - Replace in-memory with Supabase
3. `src/services/productsService.ts` - Replace domain data with Supabase
4. `src/domain/audit.ts` - Replace in-memory with Supabase

**Files That Will Work Automatically (No Changes):**
- All UI components (use stores → services → Supabase)
- All use cases (use services → Supabase)
- All state stores (use services → Supabase)

---

## Risk Assessment

### Low Risk
- Service layer changes (isolated, well-defined interfaces)
- UI components (no changes needed)
- Business logic (no changes needed)

### Medium Risk
- Data migration (requires careful seeding)
- Error handling (need to map Supabase errors)

### Mitigation
- Provide rollback scripts
- Test with sample data first
- Keep in-memory code as fallback option (commented)

---

## Next Steps

1. **Review this plan** ✅
2. **Confirm SQL schema** (any changes needed?)
3. **Confirm file modifications** (any concerns?)
4. **Execute Phase 1** (create migration files)
5. **Review migration SQL** before execution
6. **Execute Phase 3** (modify services)
7. **Test integration**
8. **Execute Phase 4** (verify UI works)
9. **Execute Phase 5** (seed data)

---

## Questions Before Proceeding

1. Should we keep in-memory storage as fallback, or fully replace it?
2. Do you want to review each migration SQL file before I create it?
3. Should I create a feature flag to switch between in-memory and Supabase?
4. Do you want to test with Supabase local instance first, or go directly to production?
5. Should I preserve the domain data files (`src/domain/stock.ts`, etc.) for reference?

---

**Ready to proceed? Please confirm:**
- [ ] SQL schema looks correct
- [ ] File modification list is acceptable
- [ ] Approach is safe
- [ ] Ready for Phase 1 (migration file creation)

