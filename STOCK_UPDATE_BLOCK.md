# Stock Update Block - createProductionForOrder.ts

## ✅ Verification Complete

The code correctly:
1. ✅ Uses `calculateRequiredRawMaterials(productId, missingQty)` to get requirements
2. ✅ Uses `req.requiredQty` directly (no multiplication)
3. ✅ Uses the exact formulas specified

---

## Stock Update Block (Lines 58-98)

```typescript
  // Calculate raw material requirements
  const requirements = await calculateRequiredRawMaterials(order.productId, missingInfo.missingQty);
  
  // Prepare raw materials data for batch record
  const rawMaterialsData: Array<{id: string, name: string, quantity: number, unit: string}> = [];
  
  // For each requirement: deduct from available and allocated, update stock level
  // Deduction happens EXACTLY once per batch creation
  for (const req of requirements) {
    const stock = await stockService.getStockLevelByItemId(req.id);
    if (!stock || stock.itemType !== "raw") {
      return {
        success: false,
        reason: `Material ${req.id} not found`,
      };
    }
    
    // Get current values (ensure we work with numbers)
    const currentAvailable = Number(stock.availableQty ?? 0);
    const currentAllocated = Number(stock.allocatedQty ?? 0);
    const requiredQty = Number(req.requiredQty);
    
    // Deduct ONLY req.requiredQty from availableQty (no clamping - allow mathematically correct negative)
    const newAvailableQty = currentAvailable - requiredQty;
    // Prevent negative allocatedQty: newAllocatedQty = Math.max(0, allocated - req.requiredQty)
    const newAllocatedQty = Math.max(0, currentAllocated - requiredQty);
    
    await stockService.updateStockLevel(req.id, {
      availableQty: newAvailableQty,
      allocatedQty: newAllocatedQty,
    });
    
    // Store material details for batch record
    const material = await materialsService.getMaterialById(req.id);
    rawMaterialsData.push({
      id: req.id,
      name: material?.name || req.id,
      quantity: req.requiredQty,
      unit: material?.unit || "",
    });
  }
```

---

## Verification Details

### ✅ Requirements Source (Line 59)
```typescript
const requirements = await calculateRequiredRawMaterials(order.productId, missingInfo.missingQty);
```
- ✅ Uses `missingInfo.missingQty` (not `order.quantity`)
- ✅ `missingInfo` comes from `computeOrderMissingQuantity()`

### ✅ Required Quantity (Line 78)
```typescript
const requiredQty = Number(req.requiredQty);
```
- ✅ Uses `req.requiredQty` directly from requirements array
- ✅ No multiplication or additional calculation

### ✅ Stock Update Formulas (Lines 81-83)
```typescript
const newAvailableQty = currentAvailable - requiredQty;
const newAllocatedQty = Math.max(0, currentAllocated - requiredQty);
```
- ✅ Exact formulas as specified:
  - `newAvailableQty = currentAvailable - req.requiredQty`
  - `newAllocatedQty = Math.max(0, currentAllocated - req.requiredQty)`

---

## Status: ✅ CORRECT

**No changes needed** - The code already implements the exact logic specified:
- Requirements calculated from `missingQty`
- `req.requiredQty` used directly (no multiplication)
- Exact formulas used for stock updates

