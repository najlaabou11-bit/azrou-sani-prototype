import {
  checkRawMaterialSufficiency,
  reserveRawMaterialsForProduction,
  deductRawMaterialsOnProductionStart,
  releaseReservedRawMaterials,
  getAllRawMaterials,
} from "@/services/rawMaterialsService";
import { RawMaterialCheckResult } from "@/domain/types/materials";

/**
 * Request production allocation - checks sufficiency and reserves materials
 * Returns status for UI: "Suffisant" or "Insuffisant"
 */
export function requestProductionAllocation(
  orderId: string,
  productId: string,
  qtyMissing: number
): "Suffisant" | "Insuffisant" {
  const checkResult: RawMaterialCheckResult = checkRawMaterialSufficiency(
    productId,
    qtyMissing
  );

  if (checkResult.sufficient) {
    // Reserve raw materials
    reserveRawMaterialsForProduction(productId, qtyMissing);
    return "Suffisant";
  }

  return "Insuffisant";
}

/**
 * Start production - deducts raw materials (actual consumption)
 * Returns updated remaining raw materials
 */
export function startProduction(
  orderId: string,
  productId: string,
  qty: number
): Array<{ id: string; remainingQty: number }> {
  // Deduct raw materials (decreases both availableQty and allocatedQty)
  deductRawMaterialsOnProductionStart(productId, qty);

  // Return updated remaining quantities
  const allMaterials = getAllRawMaterials();
  return allMaterials.map((rm) => ({
    id: rm.id,
    remainingQty: rm.remainingQty,
  }));
}

/**
 * Cancel production - releases reserved raw materials
 */
export function cancelProduction(
  orderId: string,
  productId: string,
  qty: number
): void {
  releaseReservedRawMaterials(productId, qty);
}

