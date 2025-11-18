import {
  checkRawMaterialSufficiency,
  reserveRawMaterialsForProduction,
} from "@/services/rawMaterialsService";
import { createProductionBatch } from "@/services/productionService";

/**
 * Create manual daily production (independent of orders)
 */
export function createManualProduction(
  productId: string,
  plannedQty: number
): {
  success: boolean;
  reason?: string;
  missing?: Array<{ id: string; requiredQty: number }>;
  batchId?: string;
  plannedQty?: number;
} {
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

  // Reserve raw materials
  reserveRawMaterialsForProduction(productId, plannedQty);

  // Create production batch with clientOrderId = null (daily production)
  const batch = createProductionBatch(null, productId, plannedQty);

  return {
    success: true,
    batchId: batch.id,
    plannedQty,
  };
}

