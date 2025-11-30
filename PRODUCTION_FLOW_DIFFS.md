# Production Flow Implementation - All Diffs

This document shows all planned changes before implementation. **PLEASE REVIEW AND APPROVE** before I apply them.

---

## Summary of Changes

### Files to Create:
1. `supabase/migrations/009_create_production_batches.sql` ✅ (Already created)

### Files to Modify:
1. `src/domain/types/production.ts` - Add rawMaterials field to ProductionBatch
2. `src/services/productionService.ts` - Convert to Supabase, add Option A logic
3. `src/domain/usecases/createProductionForOrder.ts` - Implement Option A
4. `src/services/supplierOrderService.ts` - Add order re-evaluation after quality validation
5. `src/domain/usecases/productionUsecases.ts` - Update validateProduction
6. (Optional) Create helper function for order re-evaluation

---

## DIFF 1: Update ProductionBatch Type

**File:** `src/domain/types/production.ts`

```diff
// Types for production pipeline logic

export interface ProductionBatch {
  id: string;
  clientOrderId?: string | null;
  productId: string;
  plannedQty: number;
  casse: number; // default 0
  netProduced: number; // plannedQty - casse
  status: "A_PRODUIRE" | "EN_PRODUCTION" | "TERMINEE" | "ANNULÉ";
+ rawMaterials?: Array<{
+   id: string;
+   name: string;
+   quantity: number;
+   unit: string;
+   }>; // Raw materials used in this batch (JSONB from DB)
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface FinishedStockUpdateResult {
  productId: string;
  addedQty: number;
  newAvailableQty: number;
}
```

---

## DIFF 2: Convert productionService.ts to Supabase

**File:** `src/services/productionService.ts`

This is a MAJOR refactoring. Current file uses in-memory arrays. New version will use Supabase.

**Key Changes:**
- Remove in-memory `currentBatches` array
- Add Supabase queries for all batch operations
- Add helper functions to convert between DB rows and ProductionBatch
- Map status values: DB uses lowercase ('en_cours'), TypeScript uses uppercase ('EN_PRODUCTION')

**Full replacement will be provided in next step - showing key structure:**

```diff
import { ProductionRequest } from "@/domain/models";
import { ProductionBatch, FinishedStockUpdateResult } from "@/domain/types/production";
-import { productionRequests } from "@/domain/productionRequests";
import { delay, generateId } from "./utils";
+import { supabase } from "@/lib/supabase";

-// In-memory production state
-let currentRequests: ProductionRequest[] = [...productionRequests];
-let currentBatches: ProductionBatch[] = [];

+// Helper: Convert DB row to ProductionBatch
+function rowToProductionBatch(row: any): ProductionBatch {
+  return {
+    id: row.id,
+    clientOrderId: row.order_id || null,
+    productId: row.product_id,
+    plannedQty: Number(row.planned_qty),
+    casse: Number(row.casse || 0),
+    netProduced: Number(row.net_produced || 0),
+    status: mapDbStatusToTypeScript(row.status), // 'en_cours' -> 'EN_PRODUCTION'
+    rawMaterials: row.raw_materials || [],
+    startedAt: row.started_at || null,
+    completedAt: row.completed_at || null,
+  };
+}
+
+// Helper: Convert ProductionBatch to DB row
+function productionBatchToRow(batch: ProductionBatch): any {
+  return {
+    id: batch.id,
+    order_id: batch.clientOrderId || null,
+    product_id: batch.productId,
+    planned_qty: batch.plannedQty,
+    casse: batch.casse || 0,
+    net_produced: batch.netProduced || 0,
+    status: mapTypeScriptStatusToDb(batch.status), // 'EN_PRODUCTION' -> 'en_cours'
+    raw_materials: batch.rawMaterials || [],
+    started_at: batch.startedAt || null,
+    completed_at: batch.completedAt || null,
+  };
+}
+
+// Status mapping functions
+function mapDbStatusToTypeScript(dbStatus: string): ProductionBatch["status"] {
+  const map: Record<string, ProductionBatch["status"]> = {
+    'en_cours': 'EN_PRODUCTION',
+    'termine': 'TERMINEE',
+    'annule': 'ANNULÉ',
+  };
+  return map[dbStatus] || 'A_PRODUIRE';
+}
+
+function mapTypeScriptStatusToDb(tsStatus: ProductionBatch["status"]): string {
+  const map: Record<ProductionBatch["status"], string> = {
+    'A_PRODUIRE': 'en_cours', // When creating batch, it goes directly to 'en_cours' (Option A)
+    'EN_PRODUCTION': 'en_cours',
+    'TERMINEE': 'termine',
+    'ANNULÉ': 'annule',
+  };
+  return map[tsStatus] || 'en_cours';
+}
```

**NOTE:** The full file replacement is large. Should I show the complete new file content?

---

## DIFF 3: Modify createProductionForOrder.ts (Option A)

**File:** `src/domain/usecases/createProductionForOrder.ts`

**Key Change:** When creating batch, deduct materials immediately (Option A).

```diff
export async function createProductionForOrder(orderId: string): Promise<{
  success: boolean;
  reason?: string;
  missing?: Array<{ id: string; requiredQty: number }>;
  batchId?: string;
  missingQty?: number;
}> {
  // Get order from state
  const order = orderStore.getOrderById(orderId);

  if (!order) {
    return { success: false, reason: `Order ${orderId} not found` };
  }

  // Compute missing quantity from finished goods stock
  const missingInfo = computeOrderMissingQuantity(orderId, order.quantity, order.productId);

  if (missingInfo.missingQty <= 0) {
    return {
      success: false,
      reason: "Stock fini suffisant — aucune production requise.",
    };
  }

  // Check raw material sufficiency
  const checkResult = checkRawMaterialSufficiency(order.productId, missingInfo.missingQty);

  if (!checkResult.sufficient) {
    return {
      success: false,
      reason: "Matières premières insuffisantes",
      missing: checkResult.missing,
    };
  }

-  // Reserve raw materials (prevents double-reservation)
-  const reservationResult = await reserveRawMaterialsForProduction(
-    order.productId,
-    missingInfo.missingQty
-  );
-
-  if (!reservationResult.success) {
-    return {
-      success: false,
-      reason: reservationResult.reason || "Failed to reserve raw materials",
-      missing: checkResult.missing,
-    };
-  }
+  // OPTION A: Deduct raw materials immediately when creating batch
+  const requirements = await calculateRequiredRawMaterials(order.productId, missingInfo.missingQty);
+  
+  // Prepare raw materials data for batch record
+  const rawMaterialsData: Array<{id: string, name: string, quantity: number, unit: string}> = [];
+  
+  // Deduct materials: decrease both availableQty and allocatedQty
+  for (const req of requirements) {
+    const stock = await stockService.getStockLevelByItemId(req.id);
+    if (!stock || stock.itemType !== "raw") {
+      return {
+        success: false,
+        reason: `Material ${req.id} not found`,
+      };
+    }
+    
+    const newAvailableQty = Math.max(0, (stock.availableQty || 0) - req.requiredQty);
+    const newAllocatedQty = Math.max(0, (stock.allocatedQty || 0) - req.requiredQty);
+    
+    await stockService.updateStockLevel(req.id, {
+      availableQty: newAvailableQty,
+      allocatedQty: newAllocatedQty,
+    });
+    
+    // Store material details for batch record
+    const material = await materialsStore.getMaterialById(req.id);
+    rawMaterialsData.push({
+      id: req.id,
+      name: material?.name || req.id,
+      quantity: req.requiredQty,
+      unit: material?.unit || "",
+    });
+  }
+  
+  await stockStore.loadStockLevels();

  // Create production batch via service (with raw materials data)
  const batch = await productionService.manualProduction(
    order.productId,
    missingInfo.missingQty,
-    orderId
+    orderId,
+    rawMaterialsData // Pass raw materials data
  );

  // Update production store
  await productionStore.createManualProduction(order.productId, missingInfo.missingQty, orderId);

  // Update order status to "En production" (batch is created, production started)
  await orderStore.updateOrder(orderId, {
-    productionStatus: "Production requise",
+    productionStatus: "En production",
    rawMaterialStatus: "Suffisant",
  });

  return {
    success: true,
    batchId: batch.id,
    missingQty: missingInfo.missingQty,
  };
}
```

---

## DIFF 4: Add Order Re-evaluation Function

**New File:** `src/domain/usecases/orderReEvaluation.ts`

```typescript
import * as orderService from "@/services/orderService";
import { stockStore } from "@/state/stockStore";
import { calculateRequiredRawMaterials } from "./materialsAllocation";
import * as stockService from "@/services/stockService";

/**
 * Re-evaluate orders with insufficient raw materials after stock increase
 * Called after supplier delivery validation
 */
export async function reEvaluateOrdersWithInsufficientMaterials(): Promise<{
  evaluated: number;
  updated: number;
}> {
  // Get all orders with productionNeeded > 0 AND rawMaterialStatus = "Insuffisant"
  const allOrders = await orderService.getAllOrders();
  
  const ordersToEvaluate = allOrders.filter(
    (order) => 
      order.productionStatus === "Production requise" &&
      order.rawMaterialStatus === "Insuffisant"
  );
  
  let updatedCount = 0;
  
  for (const order of ordersToEvaluate) {
    // Calculate how much production is needed
    const currentFg = await stockService.getStockLevelByItemId(order.productId);
    if (!currentFg) continue;
    
    const fgRemaining = (currentFg.availableQty || 0) - (currentFg.allocatedQty || 0);
    const productionNeeded = fgRemaining < 0 ? Math.abs(fgRemaining) : 0;
    
    if (productionNeeded <= 0) continue;
    
    // Check if raw materials are now sufficient
    const requirements = await calculateRequiredRawMaterials(order.productId, productionNeeded);
    let sufficient = true;
    
    for (const req of requirements) {
      const rm = await stockService.getStockLevelByItemId(req.id);
      if (!rm) {
        sufficient = false;
        break;
      }
      
      const remaining = (rm.availableQty || 0) - (rm.allocatedQty || 0);
      if (remaining < req.requiredQty) {
        sufficient = false;
        break;
      }
    }
    
    // If sufficient, update order status
    if (sufficient) {
      await orderService.updateOrder(order.id, {
        rawMaterialStatus: "Suffisant",
      });
      updatedCount++;
    }
  }
  
  // Reload orders store
  await orderStore.loadOrders();
  
  return {
    evaluated: ordersToEvaluate.length,
    updated: updatedCount,
  };
}
```

**Then update:** `src/services/supplierOrderService.ts`

```diff
export async function applyQualityInspection(
  orderId: string,
  defectiveQuantity: number
): Promise<SupplierOrder> {
  // ... existing code ...
  
  // Update stock: add net_received to raw_materials.available_qty
  if (netReceived > 0) {
    // ... existing stock update code ...
  }
  
+  // Re-evaluate orders with insufficient materials
+  await import("@/domain/usecases/orderReEvaluation").then((m) =>
+    m.reEvaluateOrdersWithInsufficientMaterials()
+  );
  
  return updatedOrder;
}
```

---

## DIFF 5: Update validateProduction

**File:** `src/domain/usecases/productionUsecases.ts`

```diff
  // If batch is linked to an order, update order status
  if (batch.clientOrderId) {
    const order = orderStore.getOrderById(batch.clientOrderId);
    if (order) {
      await orderStore.updateOrder(batch.clientOrderId, {
-        productionStatus: "Prêt",
+        productionStatus: "Terminé",
      });
    }
  }
```

---

## DIFF 6: Update Inventory Page Filter

**File:** `src/pages/Inventory.tsx`

Update "À produire" section to show only orders where `rawMaterialStatus === "Suffisant"`:

```diff
  const toProduce = (orderState.orders || [])
    .filter((order) => {
      const currentFg = (stockState.stockLevels || []).find(
        (s) => s.itemId === order.productId && s.itemType === "finished"
      );
      if (!currentFg) return false;
      const remaining = (currentFg.availableQty || 0) - (currentFg.allocatedQty || 0);
      const missing = remaining < 0 ? Math.abs(remaining) : 0;
-      return missing > 0 && order.productionStatus === "Production requise";
+      return (
+        missing > 0 &&
+        order.productionStatus === "Production requise" &&
+        order.rawMaterialStatus === "Suffisant"
+      );
    })
```

---

## Questions Before Implementation

1. **Status Mapping**: Should we use lowercase in DB ('en_cours') and map to uppercase in TypeScript, or use uppercase everywhere?
   - **Recommendation**: Use lowercase in DB, map in service layer (cleaner DB)

2. **Batch Status on Creation**: Should new batches be created with status "en_cours" (Option A) or "A_PRODUIRE"?
   - **Requirement says**: Option A - deduct immediately, so status should be "en_cours" (EN_PRODUCTION)

3. **Order Status on Batch Creation**: Should it be "En production" or "Production requise"?
   - **Requirement says**: "En production" when batch is created

4. **Order Status on Completion**: Should it be "Terminé" or "Prêt"?
   - **Requirement says**: "Terminé" (but current code uses "Prêt")

---

## Next Steps

1. ✅ Migration file created
2. ⏳ Wait for approval
3. ⏳ Apply all changes
4. ⏳ Test end-to-end flow

**PLEASE REVIEW THE ABOVE DIFFS AND LET ME KNOW:**
- Any changes needed?
- Approval to proceed?
- Answers to questions above?

