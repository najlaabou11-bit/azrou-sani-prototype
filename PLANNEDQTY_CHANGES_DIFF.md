# PlannedQty Verification & Fixes - Diffs

## Summary

Verified all places where `plannedQty` is set for production batches. All now ensure:
- ✅ `plannedQty` = `missingQty` from `computeOrderMissingQuantity()` 
- ✅ Never uses `order.quantity` directly
- ✅ Duplicate batch prevention present

---

## File 1: `src/domain/usecases/createProductionForOrder.ts`

**Status: ✅ Already Correct** - No changes needed

### Verification:

```typescript
// Line 32: Computes missingQty correctly
const missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId);

// Lines 41-56: ✅ Duplicate batch prevention present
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

// Lines 104-108: ✅ Uses missingQty (NOT order.quantity)
const missingQty = missingInfo.missingQty;
const batch = await productionService.manualProduction(
  order.productId,
  missingQty, // Always use missingQty, never order.quantity
  orderId,
  rawMaterialsData
);
```

**No diff needed** - Already correctly implemented ✅

---

## File 2: `src/domain/usecases/productionUsecases.ts`

**Status: ✅ Fixed** - Added duplicate batch prevention

### DIFF:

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

### What Changed:

1. ✅ **Added duplicate batch prevention** (lines 32-42):
   - Fetches all batches from database
   - Checks for existing batch with same `orderId` and status `A_PRODUIRE` or `EN_PRODUCTION`
   - Returns existing batch if found (prevents duplicate creation)

2. ✅ **Added clarifying comment** (line 45):
   - Documents that `missingQty` is used (not `order.quantity`)

3. ✅ **Already uses missingQty correctly**:
   - Line 35: `missingInfo.missingQty` is passed to `createManualProduction()`
   - Never uses `order.quantity` directly

---

## File 3: `src/domain/usecases/orderCreationLogic.ts`

**Status: ✅ N/A** - Does NOT create production batches

This file only handles:
- Finished goods allocation (allocatedQty)
- Raw material allocation (allocatedQty reservation)
- Production status calculation

**It does NOT create production batches.** Batch creation happens separately in:
- `createProductionForOrder()` - for order-based batches
- `createManualProduction()` - for manual/daily production

**No changes needed** ✅

---

## Verification Checklist

| Function | Uses missingQty? | Duplicate Prevention? | Status |
|----------|------------------|----------------------|--------|
| `createProductionForOrder()` | ✅ Yes (line 105) | ✅ Yes (lines 41-56) | ✅ Correct |
| `requestProductionForOrder()` | ✅ Yes (line 45) | ✅ Yes (lines 32-42) | ✅ Fixed |
| `orderCreationLogic.ts` | N/A | N/A | ✅ N/A |

---

## Key Guarantees After Fixes

1. ✅ **plannedQty = missingQty**: All batch creation uses `missingInfo.missingQty` from `computeOrderMissingQuantity()`
2. ✅ **Never uses order.quantity**: No batch creation uses `order.quantity` directly for `plannedQty`
3. ✅ **Duplicate prevention**: Both batch creation functions check for existing batches before creating
4. ✅ **No re-deduction**: When existing batch is found, materials are NOT deducted again
5. ✅ **Canonical stock source**: `computeOrderMissingQuantity()` reads from DB via `stockService.getStockLevelByItemId()`

---

## Testing

- [x] Build successful (2.20s)
- [x] No linter errors
- [ ] Manual test: Create order → verify `plannedQty` equals `missingQty`
- [ ] Manual test: Call batch creation twice → verify no duplicate
- [ ] Manual test: Verify materials NOT deducted when existing batch returned

