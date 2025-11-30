// src/domain/usecases/materialsAllocation.ts
import { RawMaterialCheckResult, RawMaterialRequirement } from "@/domain/types/materials";
import { stockStore } from "@/state/stockStore";
import { productsStore } from "@/state/productsStore";
import { ProductionFormula } from "@/domain/models";
import { productionFormulas } from "@/domain/products";
import { stockLevels } from "@/domain/stock";
import * as stockService from "@/services/stockService";
import { supabase } from "@/lib/supabase";

/**
 * Raw material IDs mapping
 */
const RM_IDS = {
  CEMENT: "RM001",
  SAND: "RM002",
  GRAVEL: "RM003",
  WATER: "RM004",
  PETROL: "RM005",
} as const;

/**
 * Fetch formula row from Supabase
 */
async function fetchFormulaFromSupabase(productId: string): Promise<ProductionFormula | null> {
  try {
    const { data, error } = await supabase
      .from("formulas")
      .select("*")
      .eq("product_id", productId)
      .maybeSingle();

    if (error || !data) return null;

    console.log("[Supabase Formula Loaded]", data);

    return {
      productId: data.product_id,
      cementKgPerUnit: Number(data.cement) || 0,
      sandM3PerUnit: Number(data.sand) || 0,
      gravelM3PerUnit: Number(data.gravel) || 0,
      waterLPerUnit: Number(data.water) || 0,
      petrolLPerUnit: Number(data.petrol) || 0,  // FIXED HERE
    };
  } catch (e) {
    console.error("[materialsAllocation] fetchFormulaFromSupabase error:", e);
    return null;
  }
}

/**
 * Get production formula from supabase, store, or fallback
 */
async function getProductionFormula(productId: string): Promise<ProductionFormula> {
  const supa = await fetchFormulaFromSupabase(productId);
  if (supa) return supa;

  const state = productsStore.getState();
  const storeFormula = state.formulas?.find((f) => f.productId === productId);
  if (storeFormula) return storeFormula;

  const fallback = productionFormulas.find((f) => f.productId === productId);
  if (fallback) return fallback;

  throw new Error(`Production formula not found for product ${productId}`);
}

/**
 * Calculate raw material requirements
 */
export async function calculateRequiredRawMaterials(
  productId: string,
  quantityToProduce: number
): Promise<RawMaterialRequirement[]> {
  const formula = await getProductionFormula(productId);

  return [
    { id: RM_IDS.CEMENT, requiredQty: formula.cementKgPerUnit * quantityToProduce },
    { id: RM_IDS.SAND, requiredQty: formula.sandM3PerUnit * quantityToProduce },
    { id: RM_IDS.GRAVEL, requiredQty: formula.gravelM3PerUnit * quantityToProduce },
    { id: RM_IDS.WATER, requiredQty: formula.waterLPerUnit * quantityToProduce },
    { id: RM_IDS.PETROL, requiredQty: formula.petrolLPerUnit * quantityToProduce }, // FIXED FIELD
  ];
}

/**
 * Internal: get stock level
 */
function getStockLevel(itemId: string, itemType: "raw" | "finished") {
  const state = stockStore.getState();
  let stock = state.stockLevels?.find((s) => s.itemId === itemId && s.itemType === itemType);
  if (!stock) {
    stock = stockLevels.find((s) => s.itemId === itemId && s.itemType === itemType);
  }
  return stock;
}

/**
 * Finished goods "missing quantity" calculation
 * Computes missingQty from canonical stock numbers (available - allocated)
 */
export async function computeOrderMissingQuantity(
  orderId: string,
  orderQuantity: number, // Kept for compatibility but no longer used in calculation
  productId: string
) {
  // Read current finished goods row via stockService.getStockLevelByItemId(productId)
  const stock = await stockService.getStockLevelByItemId(productId);
  
  if (!stock || stock.itemType !== "finished") {
    return {
      missingQty: 0,
      availableQty: 0,
      allocatedQty: 0,
      remainingQty: 0,
    };
  }

  // Compute remaining = (availableQty || 0) - (allocatedQty || 0)
  const availableQty = stock.availableQty ?? 0;
  const allocatedQty = stock.allocatedQty ?? 0;
  const remainingQty = availableQty - allocatedQty;

  // Set missingQty = remaining < 0 ? Math.abs(remaining) : 0
  const missingQty = remainingQty < 0 ? Math.abs(remainingQty) : 0;

  return { missingQty, availableQty, allocatedQty, remainingQty };
}

/**
 * Async raw material sufficiency check
 */
export async function checkRawMaterialSufficiency(
  productId: string,
  quantityToProduce: number
): Promise<RawMaterialCheckResult> {
  const requirements = await calculateRequiredRawMaterials(productId, quantityToProduce);
  const missing: RawMaterialRequirement[] = [];

  for (const req of requirements) {
    const stock = getStockLevel(req.id, "raw");
    if (!stock) {
      missing.push({ id: req.id, requiredQty: req.requiredQty });
      continue;
    }

    const remainingQty = (stock.availableQty ?? 0) - (stock.allocatedQty ?? 0);

    if (remainingQty < req.requiredQty) {
      missing.push({ id: req.id, requiredQty: req.requiredQty - remainingQty });
    }
  }

  return { sufficient: missing.length === 0, missing };
}

/**
 * Reserve raw materials (DB update)
 */
export async function reserveRawMaterialsForProduction(
  productId: string,
  quantityToProduce: number
) {
  const requirements = await calculateRequiredRawMaterials(productId, quantityToProduce);

  for (const req of requirements) {
    const stock = getStockLevel(req.id, "raw");
    if (!stock) {
      return { success: false, reason: `Material ${req.id} not found` };
    }
    const remaining = (stock.availableQty ?? 0) - (stock.allocatedQty ?? 0);
    if (remaining < req.requiredQty) {
      return {
        success: false,
        reason: `Insufficient material ${req.id}. Required: ${req.requiredQty}, Available: ${remaining}`,
      };
    }
  }

  try {
    for (const req of requirements) {
      const current = await stockService.getStockLevelByItemId(req.id);
      if (!current || current.itemType !== "raw") {
        return { success: false, reason: `Material ${req.id} not found in service` };
      }

      const newAllocated = (current.allocatedQty ?? 0) + req.requiredQty;
      await stockService.updateStockLevel(req.id, { allocatedQty: newAllocated });
    }

    await stockStore.loadStockLevels();
    return { success: true };
  } catch (e) {
    return { success: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Deduct raw materials on production start
 */
export async function deductRawMaterialsOnProductionStart(
  productId: string,
  quantityToProduce: number
) {
  const requirements = await calculateRequiredRawMaterials(productId, quantityToProduce);

  try {
    for (const req of requirements) {
      const s = await stockService.getStockLevelByItemId(req.id);
      if (!s || s.itemType !== "raw") {
        return { success: false, reason: `Material ${req.id} not found` };
      }

      const newAvailable = Math.max(0, (s.availableQty ?? 0) - req.requiredQty);
      const newAllocated = Math.max(0, (s.allocatedQty ?? 0) - req.requiredQty);

      await stockService.updateStockLevel(req.id, {
        availableQty: newAvailable,
        allocatedQty: newAllocated,
      });
    }

    await stockStore.loadStockLevels();
    return { success: true };
  } catch (err) {
    return { success: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Release raw materials (for cancellation)
 */
export async function releaseReservedRawMaterials(
  productId: string,
  quantityToProduce: number
) {
  const requirements = await calculateRequiredRawMaterials(productId, quantityToProduce);

  try {
    for (const req of requirements) {
      const s = await stockService.getStockLevelByItemId(req.id);
      if (!s || s.itemType !== "raw") continue;

      const newAllocated = Math.max(0, (s.allocatedQty ?? 0) - req.requiredQty);
      await stockService.updateStockLevel(req.id, { allocatedQty: newAllocated });
    }

    await stockStore.loadStockLevels();
    return { success: true };
  } catch (err) {
    return { success: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Request production allocation (wrapper)
 */
export async function requestProductionAllocation(
  orderId: string,
  productId: string,
  qtyMissing: number
) {
  const result = await reserveRawMaterialsForProduction(productId, qtyMissing);
  return result.success ? "Suffisant" : "Insuffisant";
}
