import { stockStore } from "@/state/stockStore";
import { productionStore } from "@/state/productionStore";
import {
  checkRawMaterialSufficiency,
  reserveRawMaterialsForProduction,
} from "./materialsAllocation";
import * as productionService from "@/services/productionService";

/**
 * Create manual daily production (independent of orders)
 * Validates raw materials, reserves materials, creates batch
 * Prevents over-production and validates quantities
 */
export async function createManualProduction(
  productId: string,
  plannedQty: number
): Promise<{
  success: boolean;
  reason?: string;
  missing?: Array<{ id: string; requiredQty: number }>;
  batchId?: string;
  plannedQty?: number;
}> {
  // Validate quantity
  if (plannedQty <= 0) {
    return {
      success: false,
      reason: "La quantité planifiée doit être supérieure à 0",
    };
  }

  // Check raw material sufficiency
  const checkResult = checkRawMaterialSufficiency(productId, plannedQty);

  if (!checkResult.sufficient) {
    return {
      success: false,
      reason: "Matières premières insuffisantes",
      missing: checkResult.missing,
    };
  }

  // Reserve raw materials (prevents double-reservation)
  const reservationResult = await reserveRawMaterialsForProduction(productId, plannedQty);

  if (!reservationResult.success) {
    return {
      success: false,
      reason: reservationResult.reason || "Failed to reserve raw materials",
      missing: checkResult.missing,
    };
  }

  // Create production batch with clientOrderId = null (daily production)
  const batch = await productionService.manualProduction(productId, plannedQty, null);

  // Update production store
  await productionStore.createManualProduction(productId, plannedQty, null);

  return {
    success: true,
    batchId: batch.id,
    plannedQty,
  };
}
