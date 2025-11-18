import { ProductionBatch, FinishedStockUpdateResult } from "@/domain/types/production";
import {
  createProductionBatch,
  launchProduction,
  validateProduction,
  listProductionBatches,
} from "@/services/productionService";
import { clientOrders } from "@/domain/orders";
import { stockLevels } from "@/domain/stock";

/**
 * Request production for an order - computes missing quantity and creates batch
 */
export function requestProductionForOrder(orderId: string): ProductionBatch | null {
  const order = clientOrders.find((o) => o.id === orderId);

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // Get current finished goods stock for this product
  const currentStock = stockLevels.find(
    (s) => s.itemId === order.productId && s.itemType === "finished"
  );

  const currentAvailable = currentStock?.availableQty ?? 0;

  // Get already planned quantity (batches in A_PRODUIRE or EN_PRODUCTION for this product)
  const plannedBatches = listProductionBatches({ productId: order.productId });
  const alreadyPlanned = plannedBatches
    .filter((b) => b.status === "A_PRODUIRE" || b.status === "EN_PRODUCTION")
    .reduce((sum, b) => sum + b.plannedQty, 0);

  // Calculate missing quantity
  const missingQty = Math.max(0, order.quantity - currentAvailable - alreadyPlanned);

  if (missingQty <= 0) {
    // No production needed
    return null;
  }

  // Create production batch
  const batch = createProductionBatch(orderId, order.productId, missingQty);
  return batch;
}

/**
 * Start and validate flow - for quick simulation/testing
 * Launches production and immediately validates with given casse
 */
export function startAndValidateFlow(
  batchId: string,
  casseNumber: number
): {
  launched: { success: boolean; reason?: string };
  validated: { success: boolean; reason?: string; result?: FinishedStockUpdateResult };
} {
  // Launch production
  const launchResult = launchProduction(batchId);

  if (!launchResult.success) {
    return {
      launched: launchResult,
      validated: { success: false, reason: "Launch failed, cannot validate" },
    };
  }

  // Validate production
  const validateResult = validateProduction(batchId, casseNumber);

  return {
    launched: launchResult,
    validated: validateResult,
  };
}

