import { CashMovement } from "@/domain/models";
import { cashMovements } from "@/domain/cash";
import { delay, generateId } from "./utils";

// In-memory cash state
let currentMovements: CashMovement[] = [...cashMovements];

/**
 * Get all cash movements
 */
export async function getCashMovements(): Promise<CashMovement[]> {
  await delay();
  return [...currentMovements];
}

/**
 * Get cash movement by ID
 */
export async function getCashMovementById(movementId: string): Promise<CashMovement | undefined> {
  await delay();
  return currentMovements.find((m) => m.id === movementId);
}

/**
 * Get cash movements by date range
 */
export async function getCashMovementsByDateRange(
  startDate: string,
  endDate: string
): Promise<CashMovement[]> {
  await delay();
  return currentMovements.filter((m) => {
    const movementDate = m.date.split(" ")[0]; // Extract date part
    return movementDate >= startDate && movementDate <= endDate;
  });
}

/**
 * Get cash movements by type
 */
export async function getCashMovementsByType(type: "ENTREE" | "SORTIE"): Promise<CashMovement[]> {
  await delay();
  return currentMovements.filter((m) => m.type === type);
}

/**
 * Create a new cash movement
 */
export async function createCashMovement(movement: Omit<CashMovement, "id">): Promise<CashMovement> {
  await delay();
  const newMovement: CashMovement = {
    ...movement,
    id: generateId("CASH"),
  };
  currentMovements.push(newMovement);
  return newMovement;
}

/**
 * Update a cash movement
 */
export async function updateCashMovement(
  movementId: string,
  updates: Partial<CashMovement>
): Promise<CashMovement> {
  await delay();
  const index = currentMovements.findIndex((m) => m.id === movementId);
  if (index === -1) {
    throw new Error(`Cash movement ${movementId} not found`);
  }
  currentMovements[index] = { ...currentMovements[index], ...updates };
  return currentMovements[index];
}

/**
 * Delete a cash movement
 */
export async function deleteCashMovement(movementId: string): Promise<void> {
  await delay();
  const index = currentMovements.findIndex((m) => m.id === movementId);
  if (index === -1) {
    throw new Error(`Cash movement ${movementId} not found`);
  }
  currentMovements.splice(index, 1);
}

