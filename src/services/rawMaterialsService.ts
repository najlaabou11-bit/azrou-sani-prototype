import { StockLevel, ProductionFormula } from "@/domain/models";
import { RawMaterialCheckResult, RawMaterialRequirement } from "@/domain/types/materials";
import { stockLevels } from "@/domain/stock";
import { productionFormulas } from "@/domain/products";
import { rawMaterials } from "@/domain/rawMaterials";

// Raw material IDs mapping
const RM_IDS = {
  CEMENT: "RM001", // Ciment
  SAND: "RM002",   // Sable
  GRAVEL: "RM003", // Gravier
  WATER: "RM004",  // Eau
  PETROL: "RM005", // Pétrel
} as const;

// In-memory stock state (simulating database)
let currentStock: StockLevel[] = [...stockLevels];

/**
 * Get all raw materials with their current quantities
 */
export function getAllRawMaterials() {
  return rawMaterials.map((rm) => {
    const stock = currentStock.find((s) => s.itemId === rm.id && s.itemType === "raw");
    return {
      ...rm,
      availableQty: stock?.availableQty ?? 0,
      allocatedQty: stock?.allocatedQty ?? 0,
      remainingQty: (stock?.availableQty ?? 0) - (stock?.allocatedQty ?? 0),
      minThreshold: stock?.minThreshold,
    };
  });
}

/**
 * Calculate required raw materials for a given product and quantity
 */
export function calculateRequiredRawMaterials(
  productId: string,
  quantityToProduce: number
): RawMaterialRequirement[] {
  const formula = productionFormulas.find((f) => f.productId === productId);
  
  if (!formula) {
    throw new Error(`Production formula not found for product ${productId}`);
  }

  return [
    {
      id: RM_IDS.CEMENT,
      requiredQty: formula.cementKgPerUnit * quantityToProduce,
    },
    {
      id: RM_IDS.SAND,
      requiredQty: formula.sandM3PerUnit * quantityToProduce,
    },
    {
      id: RM_IDS.GRAVEL,
      requiredQty: formula.gravelM3PerUnit * quantityToProduce,
    },
    {
      id: RM_IDS.WATER,
      requiredQty: formula.waterLPerUnit * quantityToProduce,
    },
    {
      id: RM_IDS.PETROL,
      requiredQty: formula.petrolLPerUnit * quantityToProduce,
    },
  ];
}

/**
 * Check if raw materials are sufficient for production
 */
export function checkRawMaterialSufficiency(
  productId: string,
  quantityToProduce: number
): RawMaterialCheckResult {
  const requirements = calculateRequiredRawMaterials(productId, quantityToProduce);
  const missing: RawMaterialRequirement[] = [];

  for (const req of requirements) {
    const stock = currentStock.find((s) => s.itemId === req.id && s.itemType === "raw");
    if (!stock) {
      missing.push({ id: req.id, requiredQty: req.requiredQty });
      continue;
    }

    const remainingQty = stock.availableQty - stock.allocatedQty;
    if (remainingQty < req.requiredQty) {
      missing.push({
        id: req.id,
        requiredQty: req.requiredQty - remainingQty,
      });
    }
  }

  return {
    sufficient: missing.length === 0,
    missing,
  };
}

/**
 * Reserve raw materials for production (increases allocatedQty)
 */
export function reserveRawMaterialsForProduction(
  productId: string,
  quantityToProduce: number
): void {
  const requirements = calculateRequiredRawMaterials(productId, quantityToProduce);

  for (const req of requirements) {
    const stockIndex = currentStock.findIndex(
      (s) => s.itemId === req.id && s.itemType === "raw"
    );
    
    if (stockIndex !== -1) {
      currentStock[stockIndex] = {
        ...currentStock[stockIndex],
        allocatedQty: currentStock[stockIndex].allocatedQty + req.requiredQty,
      };
    }
  }
}

/**
 * Deduct raw materials when production starts (decreases availableQty and allocatedQty)
 */
export function deductRawMaterialsOnProductionStart(
  productId: string,
  quantityToProduce: number
): void {
  const requirements = calculateRequiredRawMaterials(productId, quantityToProduce);

  for (const req of requirements) {
    const stockIndex = currentStock.findIndex(
      (s) => s.itemId === req.id && s.itemType === "raw"
    );
    
    if (stockIndex !== -1) {
      const current = currentStock[stockIndex];
      currentStock[stockIndex] = {
        ...current,
        availableQty: current.availableQty - req.requiredQty,
        allocatedQty: current.allocatedQty - req.requiredQty,
      };
    }
  }
}

/**
 * Release reserved raw materials (decreases allocatedQty)
 */
export function releaseReservedRawMaterials(
  productId: string,
  quantityToProduce: number
): void {
  const requirements = calculateRequiredRawMaterials(productId, quantityToProduce);

  for (const req of requirements) {
    const stockIndex = currentStock.findIndex(
      (s) => s.itemId === req.id && s.itemType === "raw"
    );
    
    if (stockIndex !== -1) {
      const current = currentStock[stockIndex];
      currentStock[stockIndex] = {
        ...current,
        allocatedQty: Math.max(0, current.allocatedQty - req.requiredQty),
      };
    }
  }
}

/**
 * Get current stock snapshot (for queries)
 */
export function getCurrentStock(): StockLevel[] {
  return [...currentStock];
}

/**
 * Reset stock to initial state (for testing/reset purposes)
 */
export function resetStockToInitial(): void {
  currentStock = [...stockLevels];
}

