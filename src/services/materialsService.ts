import { RawMaterial } from "@/domain/models";
import { rawMaterials } from "@/domain/rawMaterials";
import { RawMaterialCheckResult, RawMaterialRequirement } from "@/domain/types/materials";
import { delay, generateId } from "./utils";

// In-memory materials state
let currentMaterials: RawMaterial[] = [...rawMaterials];

/**
 * Get all raw materials
 */
export async function getMaterials(): Promise<RawMaterial[]> {
  await delay();
  return [...currentMaterials];
}

/**
 * Get material by ID
 */
export async function getMaterialById(materialId: string): Promise<RawMaterial | undefined> {
  await delay();
  return currentMaterials.find((m) => m.id === materialId);
}

/**
 * Create a new raw material
 */
export async function createMaterial(material: Omit<RawMaterial, "id">): Promise<RawMaterial> {
  await delay();
  const newMaterial: RawMaterial = {
    ...material,
    id: generateId("RM"),
  };
  currentMaterials.push(newMaterial);
  return newMaterial;
}

/**
 * Update a raw material
 */
export async function updateMaterial(materialId: string, updates: Partial<RawMaterial>): Promise<RawMaterial> {
  await delay();
  const index = currentMaterials.findIndex((m) => m.id === materialId);
  if (index === -1) {
    throw new Error(`Material ${materialId} not found`);
  }
  currentMaterials[index] = { ...currentMaterials[index], ...updates };
  return currentMaterials[index];
}

/**
 * Delete a raw material
 */
export async function deleteMaterial(materialId: string): Promise<void> {
  await delay();
  const index = currentMaterials.findIndex((m) => m.id === materialId);
  if (index === -1) {
    throw new Error(`Material ${materialId} not found`);
  }
  currentMaterials.splice(index, 1);
}

/**
 * Check raw material sufficiency (placeholder - real logic in rawMaterialsService)
 */
export async function checkMaterialSufficiency(
  productId: string,
  quantityToProduce: number
): Promise<RawMaterialCheckResult> {
  await delay();
  // This is a placeholder - actual implementation would be in rawMaterialsService
  return {
    sufficient: true,
    missing: [],
  };
}

/**
 * Update stock reservation for materials
 */
export async function updateStockReservation(
  materialId: string,
  allocatedQty: number
): Promise<void> {
  await delay();
  // This would interact with stock service
  // Placeholder implementation
}

