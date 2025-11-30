# Production Flow Implementation Plan (Option A)

## Overview
This plan implements the Production Flow with Option A: Raw materials are deducted when creating the batch (not when launching production).

---

## Key Requirements

### 1. Order Creation (Already Implemented)
- ✅ Reserve raw materials (allocatedQty increases, availableQty DOES NOT change)
- ✅ rawMaterialStatus becomes "Suffisant" only if allocated can be reserved
- ✅ If insufficient, rawMaterialStatus remains "Insuffisant"

### 2. Supplier Delivery Validation (NEW)
- When supplier deliveries are validated:
  - RAW MATERIALS STOCK increases (already implemented)
  - **NEW**: Automatically re-evaluate ALL orders with:
    - productionNeeded > 0
    - rawMaterialStatus = "Insuffisant"
  - If now sufficient → update rawMaterialStatus = "Suffisant"
  - These orders become eligible for Production UI ("À produire")

### 3. Create Batch (MODIFY)
- When inventory user clicks "Créer batch":
  - **Option A**: Deduct raw materials NOW:
    - `availableQty -= requiredQty`
    - `allocatedQty -= requiredQty`
  - Create new production batch record in Supabase
  - Batch status = "en_cours" (not "A_PRODUIRE")

### 4. Finish Production (Already Mostly Implemented)
- Inventory user enters casse (broken/defective qty)
- netProduced = planned_qty - casse
- Add netProduced to finished goods: `availableQty += netProduced`
- Batch → status = "termine"
- Order → productionStatus = "Terminé"

---

## Files to Create

1. `/supabase/migrations/009_create_production_batches.sql`
   - Create production_batches table
   - Add indexes

2. `/supabase/migrations/010_re_evaluate_orders_trigger.sql` (Optional)
   - Trigger or function to re-evaluate orders when stock changes

---

## Files to Modify

### 1. `src/services/productionService.ts`
- Replace in-memory storage with Supabase queries
- Add raw_materials JSONB field support
- Update createBatch to deduct raw materials (Option A)

### 2. `src/domain/usecases/createProductionForOrder.ts`
- Change to Option A: Deduct materials when creating batch
- Create batch with status "en_cours" directly
- Update raw materials: deduct from both availableQty and allocatedQty

### 3. `src/services/supplierOrderService.ts`
- After quality validation, trigger order re-evaluation
- Call function to check and update orders with rawMaterialStatus = "Insuffisant"

### 4. `src/domain/usecases/orderCreationLogic.ts`
- Already implements reservation correctly
- No changes needed (just verification)

### 5. `src/state/productionStore.ts`
- Ensure it works with Supabase-backed service
- No major changes if service interface stays the same

### 6. `src/pages/Inventory.tsx`
- Update "À produire" section filter
- Ensure buttons work correctly

### 7. `src/domain/usecases/productionUsecases.ts`
- Update validateProduction to set order status correctly
- Ensure stock updates work correctly

---

## Database Schema

### production_batches table
```sql
CREATE TABLE production_batches (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES client_orders(id),
  product_id TEXT NOT NULL REFERENCES finished_goods(id),
  planned_qty NUMERIC NOT NULL,
  casse NUMERIC DEFAULT 0,
  net_produced NUMERIC DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('en_cours', 'termine', 'annule')),
  raw_materials JSONB,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_production_batches_order_id ON production_batches(order_id);
CREATE INDEX idx_production_batches_status ON production_batches(status);
```

Note: Using 'en_cours', 'termine', 'annule' (lowercase) to match DB convention, but TypeScript types can still use uppercase if needed.

---

## Implementation Steps

### Step 1: Create SQL Migration
- Create `009_create_production_batches.sql`
- Define table structure
- Add indexes

### Step 2: Update Production Service
- Convert to Supabase
- Add helper functions for row conversion
- Implement createBatch with Option A deduction

### Step 3: Update Create Production For Order
- Modify to deduct materials immediately
- Create batch with status "en_cours"
- Save raw_materials JSONB

### Step 4: Add Order Re-evaluation
- Create function to re-evaluate orders after supplier delivery
- Call from supplierOrderService.applyQualityInspection

### Step 5: Update Finish Production
- Ensure it updates order status correctly
- Verify stock updates

### Step 6: Test & Verify
- Test complete flow
- Verify UI updates correctly

---

## Status Mapping

### Production Batch Status
- "en_cours" = In production (was "EN_PRODUCTION")
- "termine" = Completed (was "TERMINEE")
- "annule" = Cancelled (was "ANNULÉ")

### Order Production Status
- "Prêt" = Ready (sufficient stock)
- "Production requise" = Production required
- "En production" = In production (batch created)
- "Terminé" = Completed

---

## Critical Points

1. **Option A**: Materials deducted when batch is CREATED, not when launched
2. **Auto-evaluation**: Orders re-evaluated after supplier deliveries
3. **Status Flow**: Order status must match batch status
4. **Stock Sync**: Always reload stores after updates
5. **No Breaking Changes**: Maintain existing interfaces where possible

---

## Questions to Resolve

1. Should we use lowercase status in DB ('en_cours') or keep uppercase ('EN_PRODUCTION')?
   - **Decision**: Use lowercase in DB to match snake_case convention, map in TypeScript

2. Should raw_materials JSONB store full material details or just IDs?
   - **Decision**: Store full details for audit trail: `[{id, name, quantity, unit}]`

3. Should re-evaluation be automatic or manual?
   - **Decision**: Automatic when supplier delivery is validated

---

## Next Steps

1. Create migration file
2. Update productionService.ts
3. Update createProductionForOrder.ts
4. Add order re-evaluation logic
5. Test end-to-end flow
6. Show all diffs for approval

