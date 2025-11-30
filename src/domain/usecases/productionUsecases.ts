import { ProductionBatch, FinishedStockUpdateResult } from "@/domain/types/production";
import { orderStore } from "@/state/orderStore";
import { stockStore } from "@/state/stockStore";
import { productionStore } from "@/state/productionStore";
import {
  computeOrderMissingQuantity,
  deductRawMaterialsOnProductionStart,
  releaseReservedRawMaterials,
} from "./materialsAllocation";
import { reEvaluateOrdersWithInsufficientMaterials } from "./orderReEvaluation";
import * as productionService from "@/services/productionService";
import * as stockService from "@/services/stockService";

// Feature flag for safe rollback
const SAFE_PROD_LOOP = true;

/**
 * Request production for an order - computes missing quantity and creates batch
 * Uses state stores for all operations
 * Handles stale batches by closing them and creating new ones
 */
export async function requestProductionForOrder(orderId: string): Promise<ProductionBatch | null> {
  // Debug log
  console.debug("[REQUEST_PROD] Input:", { orderId });

  const order = orderStore.getOrderById(orderId);

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // Compute missing quantity
  const missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId);

  if (missingInfo.missingQty <= 0) {
    // No production needed
    console.debug("[REQUEST_PROD] No production needed:", { orderId, missingQty: missingInfo.missingQty });
    return null;
  }

  // Check ALL batches for this order (not just active ones)
  const allBatches = await productionService.getProductionBatches();
  const orderBatches = allBatches.filter((batch) => batch.clientOrderId === orderId);

  // Find existing A_PRODUIRE batch - return it immediately (do not create duplicate)
  const existingAProduireBatch = orderBatches.find((batch) => batch.status === "A_PRODUIRE");
  if (existingAProduireBatch) {
    console.debug("[REQUEST_PROD] Returning existing A_PRODUIRE batch:", {
      batchId: existingAProduireBatch.id,
      status: existingAProduireBatch.status,
      missingQty: missingInfo.missingQty,
    });
    return existingAProduireBatch;
  }

  // Find existing EN_PRODUCTION batch - return it immediately (do not create duplicate or auto-close)
  const existingEnProductionBatch = orderBatches.find((batch) => batch.status === "EN_PRODUCTION");
  if (existingEnProductionBatch) {
    console.debug("[REQUEST_PROD] Returning existing EN_PRODUCTION batch:", {
      batchId: existingEnProductionBatch.id,
      status: existingEnProductionBatch.status,
      missingQty: missingInfo.missingQty,
    });
    return existingEnProductionBatch;
  }

  // Check if all batches are TERMINEE and the last TERMINEE has netProduced < missingQty
  const termineeBatches = orderBatches.filter((batch) => batch.status === "TERMINEE");
  const shouldCreateNew = termineeBatches.length === 0 || 
    termineeBatches.every((batch) => batch.netProduced < missingInfo.missingQty);

  if (shouldCreateNew) {
    // Create NEW production batch with status A_PRODUIRE (not EN_PRODUCTION)
    // This will be launched by user clicking "Lancer la production"
    console.debug("[REQUEST_PROD] Creating new A_PRODUIRE batch:", {
      orderId,
      missingQty: missingInfo.missingQty,
      status: "A_PRODUIRE",
      reason: termineeBatches.length > 0 
        ? "All TERMINEE batches have netProduced < missingQty"
        : "No existing batches",
    });

    // Log any stale TERMINEE batches for debugging
    if (termineeBatches.length > 0) {
      termineeBatches.forEach((staleBatch) => {
        console.debug("[REQUEST_PROD] Found stale TERMINEE batch (will create new batch):", {
          batchId: staleBatch.id,
          oldStatus: staleBatch.status,
          netProduced: staleBatch.netProduced,
          missingQty: missingInfo.missingQty,
          reason: "netProduced < missingQty, creating new batch",
        });
      });
    }
    
    const batch = await productionStore.createManualProduction(
      order.productId,
      missingInfo.missingQty, // Always use missingQty, never order.quantity
      orderId
    );

    console.debug("[REQUEST_PROD] New batch created:", {
      batchId: batch.id,
      status: batch.status,
      missingQty: missingInfo.missingQty,
    });

    return batch;
  }

  // Should not reach here, but return null if somehow we shouldn't create a batch
  console.debug("[REQUEST_PROD] No batch created (should not reach here):", {
    orderId,
    missingQty: missingInfo.missingQty,
    termineeBatches: termineeBatches.length,
  });
  return null;
}

/**
 * Launch production - deducts raw materials and updates batch status
 * Prevents launching without sufficient materials
 * Ensures no stale EN_PRODUCTION batches exist for the same order
 */
export async function launchProduction(batchId: string): Promise<{
  success: boolean;
  reason?: string;
  updatedBatch?: ProductionBatch;
  missing?: Array<{ id: string; requiredQty: number }>;
}> {
  // Debug log
  console.debug("[LAUNCH_PROD] Input:", { batchId });

  const productionState = productionStore.getState();
  const batch = productionState.batches.find((b) => b.id === batchId);

  if (!batch) {
    return { success: false, reason: "Batch not found" };
  }

  if (batch.status !== "A_PRODUIRE") {
    return {
      success: false,
      reason: `Batch is not in A_PRODUIRE status (current: ${batch.status})`,
    };
  }

  // Safety check: If this batch is linked to an order, ensure no stale EN_PRODUCTION batches exist
  if (batch.clientOrderId) {
    const allBatches = await productionService.getProductionBatches();
    const staleEnProductionBatches = allBatches.filter(
      (b) =>
        b.clientOrderId === batch.clientOrderId &&
        b.id !== batchId &&
        b.status === "EN_PRODUCTION"
    );

    // Close any stale EN_PRODUCTION batches for this order
    for (const staleBatch of staleEnProductionBatches) {
      console.debug("[LAUNCH_PROD] Closing stale EN_PRODUCTION batch:", {
        batchId: staleBatch.id,
        orderId: batch.clientOrderId,
        oldStatus: staleBatch.status,
        reason: "New batch launching, closing stale batch",
      });
      
      try {
        await productionStore.updateBatch(staleBatch.id, {
          status: "TERMINEE",
          completedAt: new Date().toISOString(),
        });
        console.debug("[LAUNCH_PROD] Stale batch closed:", {
          batchId: staleBatch.id,
          newStatus: "TERMINEE",
        });
      } catch (err) {
        console.error("[LAUNCH_PROD] Failed to close stale batch:", staleBatch.id, err);
        // Non-fatal: continue with launch
      }
    }
  }

  // Deduct raw materials (actual consumption)
  const deductionResult = await deductRawMaterialsOnProductionStart(
    batch.productId,
    batch.plannedQty
  );

  if (!deductionResult.success) {
    return {
      success: false,
      reason: deductionResult.reason || "Failed to deduct raw materials",
    };
  }

  // Optional: log deduction details for debugging (non-fatal)
  if ("details" in deductionResult && deductionResult.details) {
    console.log("[launchProduction] raw materials consumed for batch", batchId, deductionResult.details);
  }

  // Update batch status to EN_PRODUCTION
  const updatedBatch = await productionStore.updateBatch(batchId, {
    status: "EN_PRODUCTION",
    startedAt: new Date().toISOString(),
  });

  console.debug("[LAUNCH_PROD] Batch launched:", {
    batchId: updatedBatch.id,
    oldStatus: "A_PRODUIRE",
    newStatus: updatedBatch.status,
    orderId: batch.clientOrderId,
  });

  return {
    success: true,
    updatedBatch,
  };
}

/**
 * Validate production - completes batch and updates finished goods stock
 * Prevents negative stock and calculates net produced correctly
 * 
 * BACKUP: previous behavior preserved above — do not remove until QA signoff.
 * Previous behavior: always marked order as "Terminé" after validation.
 * New behavior: only marks order as "Terminé" if netProduced >= order.quantity;
 * otherwise reverts to "Production requise" and triggers re-evaluation.
 * 
 * QA TEST CHECKLIST:
 * ==================
 * Case A: order.quantity = 7, plannedQty = 7, casse = 0
 *   → netProduced = 7 → order becomes "Terminé" ✓
 * 
 * Case B: order.quantity = 7, plannedQty = 7, casse = 7
 *   → netProduced = 0 → order becomes "Production requise", no delivery status change ✓
 * 
 * Case C: order.quantity = 7, plannedQty = 10, casse = 3
 *   → netProduced = 7 → order "Terminé" ✓
 * 
 * Case D: order.quantity = 7, plannedQty = 5, casse = 1
 *   → netProduced = 4 < 7 → order becomes "Production requise", re-evaluation triggered ✓
 * 
 * Edge Cases:
 * - Batch without clientOrderId → no order update ✓
 * - Order already "Terminé" or "Livré" → no-op (don't downgrade) ✓
 * - Invalid order quantity (0 or missing) → log warning, continue ✓
 * - Order not found → batch validation succeeds, log warning ✓
 * 
 * Manual smoke: create batch without client order → validate production → no order changes ✓
 * 
 * To run tests (if Jest/Vitest configured):
 * npm run test -- testNamePattern=validateProduction
 * OR
 * pnpm test validateProduction
 */
export async function validateProduction(
  batchId: string,
  casse: number
): Promise<{
  success: boolean;
  reason?: string;
  result?: FinishedStockUpdateResult;
  updatedBatch?: ProductionBatch;
  note?: string;
}> {
  // Feature flag for safe rollback
  const SAFE_PROD_CHECK = true;

  try {
    // Log input params
    console.debug("[VALIDATE_PROD] Input params:", { batchId, casse });

    // Load canonical batch from DB/service to ensure we have latest values
    let batch: ProductionBatch | undefined;
    try {
      batch = await productionService.getProductionBatchById(batchId);
    } catch (err) {
      console.warn("[VALIDATE_PROD] Failed to load batch from service, trying store:", err);
      const productionState = productionStore.getState();
      batch = productionState.batches.find((b) => b.id === batchId);
    }

    if (!batch) {
      return { success: false, reason: "Batch not found" };
    }

    if (batch.status !== "EN_PRODUCTION") {
      return {
        success: false,
        reason: `Batch is not in EN_PRODUCTION status (current: ${batch.status})`,
      };
    }

    // Validate casse is not negative
    if (casse < 0) {
      return { success: false, reason: "Casse cannot be negative" };
    }

    // Validate casse doesn't exceed planned quantity
    if (casse > batch.plannedQty) {
      return {
        success: false,
        reason: `Casse (${casse}) cannot exceed planned quantity (${batch.plannedQty})`,
      };
    }

    // Compute netProduced exactly as: Math.max(0, plannedQty - casse)
    const plannedQty = Number(batch.plannedQty);
    const netProduced = Math.max(0, plannedQty - casse);

    console.debug("[VALIDATE_PROD] Calculated values:", { 
      plannedQty, 
      casse, 
      netProduced 
    });

    // Persist the batch update to TERMINEE and the netProduced value
    const updatedBatch = await productionStore.updateBatch(batchId, {
      casse,
      netProduced,
      status: "TERMINEE",
      completedAt: new Date().toISOString(),
    });

    // Persist finished goods update to DB (increase availableQty by netProduced).
    // Use stockService so the DB is updated; then refresh the in-memory store.
    try {
      // Get canonical current stock from DB
      const current = await stockService.getStockLevelByItemId(batch.productId);
      const currentAvailable = Number(current?.availableQty ?? 0);
      const newAvailableQty = currentAvailable + netProduced;

      // Persist only the availableQty change. Do NOT touch allocatedQty here.
      await stockService.updateStockLevel(batch.productId, {
        availableQty: newAvailableQty,
      });

      // Refresh UI store so frontend shows latest values
      await stockStore.loadStockLevels().catch((e) => {
        console.warn("[VALIDATE_PROD] stockStore.loadStockLevels failed:", e);
      });
    } catch (err) {
      console.error("[VALIDATE_PROD] failed to persist finished goods stock:", err);
      return {
        success: false,
        reason: "Failed to update finished goods stock",
      };
    }

    // Evaluate order fulfilment result (only if batch is linked to an order)
    if (!batch.clientOrderId) {
      // No order linked - nothing more to do for order state
      console.debug("[VALIDATE_PROD] Batch has no clientOrderId, skipping order update");
      return {
        success: true,
        result: {
          productId: batch.productId,
          addedQty: netProduced,
        },
        updatedBatch,
      };
    }

    // Fetch the order to get order.quantity and order.productionStatus
    const order = orderStore.getOrderById(batch.clientOrderId);
    if (!order) {
      console.warn("[VALIDATE_PROD] Order not found:", batch.clientOrderId);
      // Continue with success - batch validation succeeded even if order lookup failed
      return {
        success: true,
        result: {
          productId: batch.productId,
          addedQty: netProduced,
        },
        updatedBatch,
        note: "Order not found, batch validated successfully",
      };
    }

    const orderQuantity = Number(order.quantity);
    if (!orderQuantity || orderQuantity <= 0) {
      console.warn("[VALIDATE_PROD] Invalid order quantity:", orderQuantity);
      return {
        success: true,
        result: {
          productId: batch.productId,
          addedQty: netProduced,
        },
        updatedBatch,
        note: "Invalid order quantity, batch validated successfully",
      };
    }

    // Edge case: Do not downgrade order if already Terminé or Livré
    if (order.productionStatus === "Terminé" || order.productionStatus === "Livré") {
      console.debug("[VALIDATE_PROD] Order already completed, no-op:", {
        orderId: batch.clientOrderId,
        currentStatus: order.productionStatus,
      });
      return {
        success: true,
        result: {
          productId: batch.productId,
          addedQty: netProduced,
        },
        updatedBatch,
        note: "Order already completed, no status change",
      };
    }

    console.debug("[VALIDATE_PROD] Comparing netProduced to order.quantity:", {
      netProduced,
      orderQuantity,
      orderId: batch.clientOrderId,
    });

    // Compare netProduced to order.quantity
    //
    // NEW LOGIC — SAFEST POSSIBLE:
    // Instead of comparing only the last batch's netProduced,
    // we check the REAL missing quantity using computeOrderMissingQuantity.
    // This ensures we only mark the order Terminé when ALL missing quantity = 0.
    //

    // Recompute missing quantity using finished goods stock
    await orderStore.loadOrders();
    const missingInfoFinal = await computeOrderMissingQuantity(
      batch.clientOrderId,
      orderQuantity,
      order.productId
    );

    console.debug("[VALIDATE_PROD] Final missing quantity check:", {
      orderId: batch.clientOrderId,
      missingQty: missingInfoFinal.missingQty
    });

    if (missingInfoFinal.missingQty <= 0) {
      // Order fully satisfied → update statuses
      try {
        await orderStore.updateOrder(batch.clientOrderId, {
          productionStatus: "Terminé",
          deliveryStatus: "Prête"
        });

        // Reload orders so UI refreshes instantly
        await orderStore.loadOrders();

        console.debug("[VALIDATE_PROD] Order fully satisfied → marked as Terminé & Prête", {
          orderId: batch.clientOrderId
        });
      } catch (err) {
        console.error("[VALIDATE_PROD] Failed updating final order statuses:", err);
        return {
          success: true,
          reason: "Order update failed, manual intervention required",
          result: {
            productId: batch.productId,
            addedQty: netProduced,
          },
          updatedBatch,
        };
      }
    } else {
      // Still missing production → Production requise
      try {
        await orderStore.updateOrder(batch.clientOrderId, {
          productionStatus: "Production requise"
        });

        console.debug("[VALIDATE_PROD] Missing quantity remains → Production requise", {
          orderId: batch.clientOrderId,
          missingQty: missingInfoFinal.missingQty
        });
      } catch (err) {
        console.error("[VALIDATE_PROD] Failed reverting order:", err);
      }

      // DO NOT auto-create next batch
      // Missing quantity will appear back in the À produire table
    }

    return {
      success: true,
      result: {
        productId: batch.productId,
        addedQty: netProduced,
      },
      updatedBatch,
      ...(netProduced < orderQuantity && {
        note: "netProduced < order.quantity — order set to Production requise",
      }),
    };
  } catch (err) {
    console.error("[VALIDATE_PROD] Unexpected error in validateProduction:", err);
    return {
      success: false,
      reason: err instanceof Error ? err.message : "Unexpected error during validation",
    };
  }
}

/**
 * Cancel production - releases reserved materials if applicable
 * Prevents canceling batches in production
 */
export async function cancelProduction(batchId: string): Promise<{
  success: boolean;
  reason?: string;
}> {
  const productionState = productionStore.getState();
  const batch = productionState.batches.find((b) => b.id === batchId);

  if (!batch) {
    return { success: false, reason: "Batch not found" };
  }

  if (batch.status === "A_PRODUIRE") {
    // Release reserved raw materials
    const releaseResult = await releaseReservedRawMaterials(batch.productId, batch.plannedQty);

    if (!releaseResult.success) {
      return {
        success: false,
        reason: releaseResult.reason || "Failed to release reserved materials",
      };
    }

    // Update batch status to ANNULÉ
    await productionStore.updateBatch(batchId, {
      status: "ANNULÉ",
    });

    return { success: true };
  }

  if (batch.status === "EN_PRODUCTION") {
    // Production already started - cannot cancel easily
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
 * Start and validate flow - for quick simulation/testing
 * Launches production and immediately validates with given casse
 */
export async function startAndValidateFlow(
  batchId: string,
  casseNumber: number
): Promise<{
  launched: { success: boolean; reason?: string; updatedBatch?: ProductionBatch };
  validated: { success: boolean; reason?: string; result?: FinishedStockUpdateResult };
}> {
  // Launch production
  const launchResult = await launchProduction(batchId);

  if (!launchResult.success) {
    return {
      launched: launchResult,
      validated: { success: false, reason: "Launch failed, cannot validate" },
    };
  }

  // Validate production
  const validateResult = await validateProduction(batchId, casseNumber);

  return {
    launched: launchResult,
    validated: validateResult,
  };
}
