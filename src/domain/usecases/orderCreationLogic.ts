// src/domain/usecases/orderCreationLogic.ts
import { ClientOrder } from "@/domain/models";
import { stockStore } from "@/state/stockStore";
import * as stockService from "@/services/stockService";
import { calculateRequiredRawMaterials } from "./materialsAllocation";
import { rawMaterials } from "@/domain/rawMaterials";
import { AllocationAuditEntry } from "@/domain/audit";

export interface AllocationResult {
  success: boolean;
  reason?: string;
  material?: string;
  allocations?: Array<{
    material: string;
    materialName: string;
    allocatedAmount: number;
  }>;
}

export async function processOrderCreation(
  order: Omit<ClientOrder, "id" | "productionStatus" | "rawMaterialStatus">,
  orderId: string
) {
  const { productId, quantity } = order;

  console.log(`[ALLOCATION] Starting simple allocation`, { orderId, productId, quantity });

  // 1. Finished goods allocation (always full)
  const fg = await stockService.getStockLevelByItemId(productId);
  if (!fg) throw new Error("Finished good not found: " + productId);

  const previousFgAllocated = fg.allocatedQty ?? 0;
  const newFgAllocated = previousFgAllocated + quantity;

  // persist allocation for finished good (only allocatedQty)
  await stockService.updateStockLevel(productId, {
    allocatedQty: newFgAllocated,
  });

  // Re-fetch the persisted FG row to get canonical persisted numbers
  const fgAfter = await stockService.getStockLevelByItemId(productId);
  const fgAvailableAfter = fgAfter?.availableQty ?? fg.availableQty ?? 0;
  
  // New productionNeeded calculation logic:
  // 1. allocatedBeforeOrder = previousFgAllocated (already computed above)
  // 2. Compute stockLeftBeforeOrder = fgAvailableAfter - allocatedBeforeOrder
  const allocatedBeforeOrder = previousFgAllocated;
  let stockLeftBeforeOrder = fgAvailableAfter - allocatedBeforeOrder;
  
  // 3. If stockLeftBeforeOrder < 0, set it to 0
  if (stockLeftBeforeOrder < 0) {
    stockLeftBeforeOrder = 0;
  }
  
  // 4. productionNeeded = quantity > stockLeftBeforeOrder ? (quantity - stockLeftBeforeOrder) : 0
  const productionNeeded = quantity > stockLeftBeforeOrder ? (quantity - stockLeftBeforeOrder) : 0;
  
  // Keep fgRemaining for backward compatibility (used in logs and return value)
  const fgRemaining = fgAvailableAfter - newFgAllocated; // can be negative

  const productionRequired = productionNeeded > 0;
  const productionStatus = productionRequired ? "Production requise" : "Prêt";

  console.log(`[FG] Allocation complete`, {
    orderId,
    allocated: quantity,
    remaining: fgRemaining,
    productionNeeded,
  });

  // 2. Raw materials allocation (if production required)
  let rawMaterialsSufficient = true;
  let missingRawMaterials: Array<{ id: string; requiredQty: number }> | undefined = undefined;
  const rawAllocations: any[] = [];

  if (productionRequired) {
    // calculate requirements (async)
    const requirements = await calculateRequiredRawMaterials(productId, productionNeeded);

    missingRawMaterials = [];

    for (const req of requirements) {
      // fetch current RM row
      const rm = await stockService.getStockLevelByItemId(req.id);
      if (!rm) {
        // if material missing in DB, push and continue
        missingRawMaterials.push({ id: req.id, requiredQty: req.requiredQty });
        rawMaterialsSufficient = false;
        continue;
      }

      const prevAllocated = rm.allocatedQty ?? 0;
      const newAllocated = prevAllocated + req.requiredQty;

      // update allocated quantity (persist only allocatedQty)
      await stockService.updateStockLevel(req.id, {
        allocatedQty: newAllocated,
      });

      // re-fetch persisted rm row to use canonical numbers
      const rmAfter = await stockService.getStockLevelByItemId(req.id);
      const rmAvailableAfter = rmAfter?.availableQty ?? rm.availableQty ?? 0;
      const remaining = rmAvailableAfter - newAllocated; // can be negative

      const materialName =
        rawMaterials.find((m) => m.id === req.id)?.name || req.id;

      rawAllocations.push({
        materialId: req.id,
        materialName,
        allocatedAmount: req.requiredQty,
        rmAvailable: rmAvailableAfter,
        rmAllocated: newAllocated,
        rmRemaining: remaining,
      });

      if (remaining < 0) {
        rawMaterialsSufficient = false;
        missingRawMaterials.push({
          id: req.id,
          requiredQty: Math.abs(remaining),
        });
      }
    }
  }

  // Refresh store for UI — store.loadStockLevels uses getStockLevels which maps rows consistently
  await stockStore.loadStockLevels();

  // 3. Raw material status
  const rawMaterialStatus = !productionRequired
    ? "N/A"
    : rawMaterialsSufficient
    ? "Suffisant"
    : "Insuffisant";

  // 4. Build audit entry
  const allocationAuditEntry: Omit<AllocationAuditEntry, "id" | "timestamp"> = {
    orderId,
    productId,
    productionNeeded,
    allocations: rawAllocations,
    status: rawMaterialsSufficient ? ("success" as const) : ("failed" as const),
    reason: rawMaterialsSufficient ? undefined : "raw_insufficient",
    insufficientMaterial: missingRawMaterials?.[0]?.id,
  };

  // 5. Final order object to return
  const finalOrder: ClientOrder = {
    ...order,
    id: "",
    productionStatus,
    rawMaterialStatus,
    deliveryStatus: "En attente",
  };

  // 6. Return result
  return {
    order: finalOrder,
    finishedGoodsAllocated: true,
    remainingQty: fgRemaining,
    productionRequired,
    rawMaterialsSufficient,
    missingRawMaterials,
    allocationResult: {
      success: rawMaterialsSufficient,
      allocations: rawAllocations.map((a) => ({
        material: a.materialId,
        materialName: a.materialName,
        allocatedAmount: a.allocatedAmount,
      })),
      reason: rawMaterialsSufficient ? undefined : "raw_insufficient",
      material: missingRawMaterials?.[0]?.id,
    },
    allocationAuditEntry,
  };
}
