import { computeOrderMissingQuantity, getOrderById } from "@/services/orderService";
import {
  checkRawMaterialSufficiency,
  reserveRawMaterialsForProduction,
} from "@/services/rawMaterialsService";
import { createProductionBatch } from "@/services/productionService";

/**
 * Create production for an order - checks stock and raw materials, creates batch if needed
 */
export function createProductionForOrder(orderId: string): {
  success: boolean;
  reason?: string;
  missing?: Array<{ id: string; requiredQty: number }>;
  batchId?: string;
  missingQty?: number;
} {
  // Load order
  const order = getOrderById(orderId);

  if (!order) {
    return { success: false, reason: `Order ${orderId} not found` };
  }

  // Compute missing quantity
  const { missingQty } = computeOrderMissingQuantity(orderId);

  if (missingQty <= 0) {
    return {
      success: false,
      reason: "Stock fini suffisant — aucune production requise.",
    };
  }

  // Check raw material sufficiency
  const checkResult = checkRawMaterialSufficiency(order.productId, missingQty);

  if (!checkResult.sufficient) {
    return {
      success: false,
      reason: "Matières premières insuffisantes",
      missing: checkResult.missing,
    };
  }

  // Reserve raw materials
  reserveRawMaterialsForProduction(order.productId, missingQty);

  // Create production batch
  const batch = createProductionBatch(orderId, order.productId, missingQty);

  return {
    success: true,
    batchId: batch.id,
    missingQty,
  };
}

