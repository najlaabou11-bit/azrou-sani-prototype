import { ProductionBatch, FinishedStockUpdateResult } from "@/domain/types/production";
import {
  calculateRequiredRawMaterials,
  checkRawMaterialSufficiency,
  deductRawMaterialsOnProductionStart,
  releaseReservedRawMaterials,
} from "./rawMaterialsService";
import { stockLevels } from "@/domain/stock";
import { StockLevel } from "@/domain/models";

// In-memory storage for production batches
let productionBatches: ProductionBatch[] = [];

// In-memory stock state for finished goods (synced with mock data)
let finishedGoodsStock: StockLevel[] = stockLevels.filter((s) => s.itemType === "finished");

/**
 * Generate unique batch ID
 */
function generateBatchId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `PRD-${timestamp}-${random}`;
}

/**
 * Create a new production batch
 */
export function createProductionBatch(
  clientOrderId: string | null,
  productId: string,
  plannedQty: number
): ProductionBatch {
  const batch: ProductionBatch = {
    id: generateBatchId(),
    clientOrderId: clientOrderId ?? null,
    productId,
    plannedQty,
    casse: 0,
    netProduced: 0,
    status: "A_PRODUIRE",
    startedAt: null,
    completedAt: null,
  };

  productionBatches.push(batch);
  return batch;
}

/**
 * List production batches with optional filtering
 */
export function listProductionBatches(filter?: {
  status?: string;
  productId?: string;
}): ProductionBatch[] {
  let result = [...productionBatches];

  if (filter?.status) {
    result = result.filter((b) => b.status === filter.status);
  }

  if (filter?.productId) {
    result = result.filter((b) => b.productId === filter.productId);
  }

  return result;
}

/**
 * Get a production batch by ID
 */
export function getProductionBatch(batchId: string): ProductionBatch | undefined {
  return productionBatches.find((b) => b.id === batchId);
}

/**
 * Launch production - checks materials and starts production
 */
export function launchProduction(batchId: string): {
  success: boolean;
  reason?: string;
  updatedBatch?: ProductionBatch;
  missing?: Array<{ id: string; requiredQty: number }>;
} {
  const batch = productionBatches.find((b) => b.id === batchId);

  if (!batch) {
    return { success: false, reason: "Batch not found" };
  }

  if (batch.status !== "A_PRODUIRE") {
    return {
      success: false,
      reason: `Batch is not in A_PRODUIRE status (current: ${batch.status})`,
    };
  }

  // Check raw material sufficiency
  const checkResult = checkRawMaterialSufficiency(batch.productId, batch.plannedQty);

  if (!checkResult.sufficient) {
    return {
      success: false,
      reason: "Insufficient raw materials",
      missing: checkResult.missing,
    };
  }

  // Deduct raw materials (actual consumption)
  deductRawMaterialsOnProductionStart(batch.productId, batch.plannedQty);

  // Update batch status
  batch.status = "EN_PRODUCTION";
  batch.startedAt = new Date().toISOString();

  return {
    success: true,
    updatedBatch: { ...batch },
  };
}

/**
 * Validate production - completes batch and updates finished goods stock
 */
export function validateProduction(
  batchId: string,
  casse: number
): {
  success: boolean;
  reason?: string;
  result?: FinishedStockUpdateResult;
  updatedBatch?: ProductionBatch;
} {
  const batch = productionBatches.find((b) => b.id === batchId);

  if (!batch) {
    return { success: false, reason: "Batch not found" };
  }

  if (batch.status !== "EN_PRODUCTION") {
    return {
      success: false,
      reason: `Batch is not in EN_PRODUCTION status (current: ${batch.status})`,
    };
  }

  // Calculate net produced (ensure non-negative)
  const netProduced = Math.max(0, batch.plannedQty - casse);

  // Update batch
  batch.casse = casse;
  batch.netProduced = netProduced;
  batch.status = "TERMINEE";
  batch.completedAt = new Date().toISOString();

  // Update finished goods stock
  const stockIndex = finishedGoodsStock.findIndex(
    (s) => s.itemId === batch.productId
  );

  if (stockIndex !== -1) {
    const currentStock = finishedGoodsStock[stockIndex];
    const newAvailableQty = currentStock.availableQty + netProduced;

    finishedGoodsStock[stockIndex] = {
      ...currentStock,
      availableQty: newAvailableQty,
    };

    // Also update the main stockLevels array for consistency
    const mainStockIndex = stockLevels.findIndex(
      (s) => s.itemId === batch.productId && s.itemType === "finished"
    );
    if (mainStockIndex !== -1) {
      stockLevels[mainStockIndex].availableQty = newAvailableQty;
    }

    return {
      success: true,
      result: {
        productId: batch.productId,
        addedQty: netProduced,
        newAvailableQty,
      },
      updatedBatch: { ...batch },
    };
  }

  return {
    success: false,
    reason: `Finished goods stock not found for product ${batch.productId}`,
  };
}

/**
 * Cancel production - releases reserved materials if applicable
 */
export function cancelProduction(batchId: string): {
  success: boolean;
  reason?: string;
} {
  const batch = productionBatches.find((b) => b.id === batchId);

  if (!batch) {
    return { success: false, reason: "Batch not found" };
  }

  if (batch.status === "A_PRODUIRE") {
    // Release reserved raw materials if any were reserved
    // Note: In current flow, materials are only reserved when launching, so this may be a no-op
    // But we keep it for safety
    releaseReservedRawMaterials(batch.productId, batch.plannedQty);
    batch.status = "ANNULÉ";
    return { success: true };
  }

  if (batch.status === "EN_PRODUCTION") {
    // Production already started - cannot cancel easily
    // Could implement forced cancel with material loss, but for now we disallow
    return {
      success: false,
      reason: "Cannot cancel batch in EN_PRODUCTION status",
    };
  }

  if (batch.status === "TERMINEE" || batch.status === "ANNULÉ") {
    return {
      success: false,
      reason: `Batch is already ${batch.status}`,
    };
  }

  return { success: false, reason: "Unknown batch status" };
}

/**
 * Get all production batches (for queries/debugging)
 */
export function getAllProductionBatches(): ProductionBatch[] {
  return [...productionBatches];
}

/**
 * Reset production batches (for testing)
 */
export function resetProductionBatches(): void {
  productionBatches = [];
  finishedGoodsStock = stockLevels.filter((s) => s.itemType === "finished");
}

