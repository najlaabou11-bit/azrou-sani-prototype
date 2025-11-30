# calculateRequiredRawMaterials - Call Mapping

## Function Signature

```typescript
export async function calculateRequiredRawMaterials(
  productId: string,
  quantityToProduce: number  // Expected: missingQty (quantity that needs to be produced)
): Promise<RawMaterialRequirement[]>
```

**Expected Value:** `missingQty` - the quantity that needs to be produced (not `order.quantity` or `allocatedQty + missingQty`)

---

## Direct Calls to `calculateRequiredRawMaterials()`

### ✅ 1. `src/domain/usecases/createProductionForOrder.ts` (Line 59)

```typescript
const requirements = await calculateRequiredRawMaterials(order.productId, missingInfo.missingQty);
```

- **Value passed:** `missingInfo.missingQty`
- **Source:** `missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId)`
- **Status:** ✅ **CORRECT** - Passes `missingQty`

---

### ✅ 2. `src/domain/usecases/orderReEvaluation.ts` (Line 111)

```typescript
const requirements = await calculateRequiredRawMaterials(productId, neededForProduction);
```

- **Value passed:** `neededForProduction`
- **Source:** 
  ```typescript
  const remainingFg = fgAvailable - fgAllocated;
  const neededForProduction = remainingFg < 0 ? Math.abs(remainingFg) : 0;
  ```
- **Status:** ✅ **CORRECT** - Equivalent to `missingQty` (calculated from stock state)

---

### ✅ 3. `src/domain/usecases/orderCreationLogic.ts` (Line 63)

```typescript
const requirements = await calculateRequiredRawMaterials(productId, productionNeeded);
```

- **Value passed:** `productionNeeded`
- **Source:**
  ```typescript
  const fgRemaining = fgAvailableAfter - newFgAllocated;
  const productionNeeded = fgRemaining < 0 ? Math.abs(fgRemaining) : 0;
  ```
- **Status:** ✅ **CORRECT** - Equivalent to `missingQty` (calculated from stock state)

---

### ✅ 4. `src/components/modals/ClientOrderModal.tsx` (Line 110)

```typescript
const requirements = await calculateRequiredRawMaterials(productId, fgPreview.missingQty);
```

- **Value passed:** `fgPreview.missingQty`
- **Source:** Calculated from finished goods preview (missing quantity)
- **Status:** ✅ **CORRECT** - Passes `missingQty`

---

## Indirect Calls (via wrapper functions)

### ✅ 5. `checkRawMaterialSufficiency()` → `calculateRequiredRawMaterials()`

**Caller:** `src/domain/usecases/createManualProduction.ts` (Line 33)

```typescript
const checkResult = checkRawMaterialSufficiency(productId, plannedQty);
```

- **Value passed:** `plannedQty`
- **Context:** Manual production (not order-based)
- **Status:** ✅ **CORRECT** - For manual production, `plannedQty` is user-entered quantity (valid use case)

---

### ✅ 6. `reserveRawMaterialsForProduction()` → `calculateRequiredRawMaterials()`

**Caller 1:** `src/domain/usecases/createManualProduction.ts` (Line 44)

```typescript
const reservationResult = await reserveRawMaterialsForProduction(productId, plannedQty);
```

- **Value passed:** `plannedQty`
- **Context:** Manual production
- **Status:** ✅ **CORRECT** - Valid for manual production

**Caller 2:** `src/domain/usecases/materialsAllocation.ts` - `requestProductionAllocation()` (Line 263)

```typescript
const result = await reserveRawMaterialsForProduction(productId, qtyMissing);
```

- **Value passed:** `qtyMissing`
- **Context:** Production allocation request
- **Status:** ✅ **CORRECT** - Passes `qtyMissing` (equivalent to `missingQty`)

---

### ✅ 7. `deductRawMaterialsOnProductionStart()` → `calculateRequiredRawMaterials()`

**Caller:** `src/domain/usecases/productionUsecases.ts` - `launchProduction()` (Line 80)

```typescript
const deductionResult = await deductRawMaterialsOnProductionStart(
  batch.productId,
  batch.plannedQty
);
```

- **Value passed:** `batch.plannedQty`
- **Context:** Batch already created with `plannedQty = missingQty`
- **Status:** ✅ **CORRECT** - `batch.plannedQty` was set to `missingQty` when batch was created

---

### ✅ 8. `releaseReservedRawMaterials()` → `calculateRequiredRawMaterials()`

**Caller:** `src/domain/usecases/productionUsecases.ts` - `cancelProduction()` (Line 222)

```typescript
const releaseResult = await releaseReservedRawMaterials(batch.productId, batch.plannedQty);
```

- **Value passed:** `batch.plannedQty`
- **Context:** Canceling a batch that was created with `plannedQty = missingQty`
- **Status:** ✅ **CORRECT** - Uses the batch's `plannedQty` which equals `missingQty`

---

## Summary

| Call Location | Value Passed | Source | Status |
|--------------|--------------|--------|--------|
| `createProductionForOrder.ts` | `missingInfo.missingQty` | `computeOrderMissingQuantity()` | ✅ CORRECT |
| `orderReEvaluation.ts` | `neededForProduction` | `remainingFg < 0 ? Math.abs(remainingFg) : 0` | ✅ CORRECT |
| `orderCreationLogic.ts` | `productionNeeded` | `fgRemaining < 0 ? Math.abs(fgRemaining) : 0` | ✅ CORRECT |
| `ClientOrderModal.tsx` | `fgPreview.missingQty` | UI preview calculation | ✅ CORRECT |
| `createManualProduction.ts` → `checkRawMaterialSufficiency` | `plannedQty` | Manual production (user input) | ✅ CORRECT |
| `createManualProduction.ts` → `reserveRawMaterialsForProduction` | `plannedQty` | Manual production (user input) | ✅ CORRECT |
| `requestProductionAllocation()` → `reserveRawMaterialsForProduction` | `qtyMissing` | Missing quantity | ✅ CORRECT |
| `launchProduction()` → `deductRawMaterialsOnProductionStart` | `batch.plannedQty` | Batch created with `missingQty` | ✅ CORRECT |
| `cancelProduction()` → `releaseReservedRawMaterials` | `batch.plannedQty` | Batch created with `missingQty` | ✅ CORRECT |

---

## Conclusion

✅ **All callers pass correct values:**
- Direct calls: All pass `missingQty` or equivalent (`neededForProduction`, `productionNeeded`)
- Wrapper function calls: 
  - For order-based production: All pass `missingQty` or values calculated from stock state
  - For manual production: Pass `plannedQty` (valid - user-entered quantity for manual batches)

✅ **No fixes needed** - All calls are correct!

---

## Notes

- `orderCreationLogic.ts` uses `productionNeeded` which is calculated inline (same logic as `missingQty`)
- `orderReEvaluation.ts` uses `neededForProduction` which is calculated inline (same logic as `missingQty`)
- Both values are equivalent to `missingQty` since they compute: `remaining < 0 ? Math.abs(remaining) : 0`
- Manual production functions (`createManualProduction.ts`) correctly use `plannedQty` as it's user-entered, not order-based

