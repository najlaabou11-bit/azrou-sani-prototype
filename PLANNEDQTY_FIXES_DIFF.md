# PlannedQty Fixes - Ensuring missingQty is Always Used

## Summary

All places that compute/set `plannedQty` for production batches have been verified and fixed to ensure:
1. ✅ `plannedQty` always equals `missingQty` from `computeOrderMissingQuantity()` 
2. ✅ Never uses `order.quantity` directly
3. ✅ Duplicate batch prevention is present

---

## File Analysis

### ✅ 1. `src/domain/usecases/createProductionForOrder.ts`

**Status: CORRECT** - Already uses `missingQty` and has duplicate prevention

```typescript
// Line 32: Computes missingQty correctly
const missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId);

// Lines 41-56: Duplicate batch prevention ✅
const allBatches = await productionService.getProductionBatches();
const existingBatch = allBatches.find(
  (batch) =>
    batch.clientOrderId === orderId &&
    (batch.status === "A_PRODUIRE" || batch.status === "EN_PRODUCTION")
);

if (existingBatch) {
  return {
    success: true,
    batchId: existingBatch.id,
    missingQty: missingInfo.missingQty,
  };
}

// Lines 104-108: Uses missingQty (NOT order.quantity) ✅
const missingQty = missingInfo.missingQty;
const batch = await productionService.manualProduction(
  order.productId,
  missingQty, // Always use missingQty, never order.quantity
  orderId,
  rawMaterialsData
);
```

**No changes needed** - Already correct ✅

---

### ✅ 2. `src/domain/usecases/productionUsecases.ts`

**Status: FIXED** - Added duplicate batch prevention

#### DIFF:

```diff
--- a/src/domain/usecases/productionUsecases.ts
+++ b/src/domain/usecases/productionUsecases.ts
@@ -24,6 +24,17 @@ export async function requestProductionForOrder(orderId: string): Promise<Produ
     return null;
   }
 
+  // Check if a batch already exists for this orderId with status A_PRODUIRE or EN_PRODUCTION
+  const allBatches = await productionService.getProductionBatches();
+  const existingBatch = allBatches.find(
+    (batch) =>
+      batch.clientOrderId === orderId &&
+      (batch.status === "A_PRODUIRE" || batch.status === "EN_PRODUCTION")
+  );
+
+  // If existing batch found, return it without creating a new one
+  if (existingBatch) {
+    return existingBatch;
+  }
+
   // Create production batch via store
   const batch = await productionStore.createManualProduction(
     order.productId,
-    missingInfo.missingQty,
+    missingInfo.missingQty, // Always use missingQty, never order.quantity
     orderId
   );
```

**Changes:**
- ✅ Added duplicate batch prevention (lines 32-42)
- ✅ Added comment clarifying `missingQty` usage (line 45)
- ✅ Uses `missingInfo.missingQty` for `plannedQty` (already correct)

---

### ✅ 3. `src/domain/usecases/orderCreationLogic.ts`

**Status: N/A** - Does NOT create production batches

This file only handles:
- Finished goods allocation
- Raw material allocation (reservation)
- Status computation

It does **NOT** create production batches. Batch creation happens separately via `createProductionForOrder()`.

**No changes needed** ✅

---

## Verification Summary

| File | Uses missingQty? | Duplicate Prevention? | Status |
|------|------------------|----------------------|--------|
| `createProductionForOrder.ts` | ✅ Yes | ✅ Yes | ✅ Correct |
| `productionUsecases.ts` | ✅ Yes | ✅ Yes (fixed) | ✅ Fixed |
| `orderCreationLogic.ts` | N/A (no batch creation) | N/A | ✅ N/A |

---

## Key Guarantees

1. ✅ **plannedQty = missingQty**: All batch creation uses `missingInfo.missingQty` from `computeOrderMissingQuantity()`
2. ✅ **Never uses order.quantity**: No batch creation uses `order.quantity` directly for `plannedQty`
3. ✅ **Duplicate prevention**: Both batch creation functions check for existing batches before creating new ones
4. ✅ **No re-deduction**: When existing batch is found, materials are NOT deducted again

---

## Testing Checklist

- [ ] Create order → check `plannedQty` equals `missingQty` (not `order.quantity`)
- [ ] Call batch creation twice → verify no duplicate batch created
- [ ] Verify materials are NOT deducted when existing batch is returned
- [ ] Check "En production" table shows only one batch per order

