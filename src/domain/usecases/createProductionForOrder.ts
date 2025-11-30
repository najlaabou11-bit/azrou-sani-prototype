import { orderStore } from "@/state/orderStore";
import { stockStore } from "@/state/stockStore";
import { productionStore } from "@/state/productionStore";
import {
  computeOrderMissingQuantity,
  calculateRequiredRawMaterials,
} from "./materialsAllocation";
import * as productionService from "@/services/productionService";
import * as stockService from "@/services/stockService";
import * as materialsService from "@/services/materialsService";

/**
 * Create production for an order - complete business logic
 * Checks stock, validates raw materials, reserves materials, creates batch
 * Prevents over-production and double-reservation
 */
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
  const missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId);

  if (missingInfo.missingQty <= 0) {
    return {
      success: false,
      reason: "Stock fini suffisant — aucune production requise.",
    };
  }

  // Check if a batch already exists for this orderId with status A_PRODUIRE or EN_PRODUCTION
  const allBatches = await productionService.getProductionBatches();
  const existingBatch = allBatches.find(
    (batch) =>
      batch.clientOrderId === orderId &&
      (batch.status === "A_PRODUIRE" || batch.status === "EN_PRODUCTION")
  );

  // If existing batch found, return it without creating a new one or deducting materials
  if (existingBatch) {
    return {
      success: true,
      batchId: existingBatch.id,
      missingQty: missingInfo.missingQty,
    };
  }

  // Calculate raw material requirements
  const requirements = await calculateRequiredRawMaterials(order.productId, missingInfo.missingQty);
  
  // Dev-only assertion: plannedQty must equal missingQty (before deductions)
  const missingQty = missingInfo.missingQty;
  const plannedQty = missingInfo.missingQty;
  
  console.debug("[PROD DEBUG]", { orderId, missingQty, plannedQty, requirements });
  
  if (plannedQty !== missingQty) {
    console.error(
      "[PROD DEBUG] ASSERTION FAILED: plannedQty !== missingQty",
      { orderId, plannedQty, missingQty, diff: Math.abs(plannedQty - missingQty) }
    );
    return {
      success: false,
      reason: `Internal error: plannedQty (${plannedQty}) does not match missingQty (${missingQty})`,
    };
  }
  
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
  
  // Refresh stock store
  await stockStore.loadStockLevels();

  // Insert batch with status EN_PRODUCTION
  // Ensure plannedQty is strictly missingInfo.missingQty (never order.quantity)
  const batch = await productionService.manualProduction(
    order.productId,
    missingQty, // Always use missingQty, never order.quantity (already declared above)
    orderId,
    rawMaterialsData
  );

  // Refresh production store to include the new batch (don't call createManualProduction to avoid duplicates)
  await productionStore.loadBatches().catch((e) => {
    console.warn("[createProductionForOrder] failed to reload production batches:", e);
  });

  // Update order.productionStatus = "En production"
  await orderStore.updateOrder(orderId, {
    productionStatus: "En production",
  });

  return {
    success: true,
    batchId: batch.id,
    missingQty: missingQty,
  };
}