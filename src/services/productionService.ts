import { ProductionRequest } from "@/domain/models";
import { ProductionBatch, FinishedStockUpdateResult } from "@/domain/types/production";
import { productionRequests } from "@/domain/productionRequests";
import { delay, generateId } from "./utils";
import { supabase } from "@/lib/supabase";

// In-memory production requests (keep for now - not migrated yet)
let currentRequests: ProductionRequest[] = [...productionRequests];

/**
 * Status mapping: DB uses lowercase, TypeScript uses uppercase
 */
function mapDbStatusToTypeScript(dbStatus: string): ProductionBatch["status"] {
  const map: Record<string, ProductionBatch["status"]> = {
    'en_cours': 'EN_PRODUCTION',
    'termine': 'TERMINEE',
    'annule': 'ANNULÉ',
    'a_produire': 'A_PRODUIRE', // Legacy support
  };
  return map[dbStatus] || 'A_PRODUIRE';
}

function mapTypeScriptStatusToDb(tsStatus: ProductionBatch["status"]): string {
  const map: Record<ProductionBatch["status"], string> = {
    'A_PRODUIRE': 'en_cours', // Option A: new batches go directly to 'en_cours'
    'EN_PRODUCTION': 'en_cours',
    'TERMINEE': 'termine',
    'ANNULÉ': 'annule',
  };
  return map[tsStatus] || 'en_cours';
}

/**
 * Helper: Convert DB row to ProductionBatch domain model
 */
function rowToProductionBatch(row: any): ProductionBatch {
  return {
    id: row.id,
    clientOrderId: row.order_id || null,
    productId: row.product_id,
    plannedQty: Number(row.planned_qty),
    casse: Number(row.casse || 0),
    netProduced: Number(row.net_produced || 0),
    status: mapDbStatusToTypeScript(row.status),
    rawMaterials: row.raw_materials || [],
    startedAt: row.started_at || null,
    completedAt: row.completed_at || null,
  };
}

/**
 * Helper: Convert ProductionBatch domain model to DB row format
 */
function productionBatchToRow(batch: ProductionBatch): any {
  return {
    id: batch.id,
    order_id: batch.clientOrderId || null,
    product_id: batch.productId,
    planned_qty: batch.plannedQty,
    casse: batch.casse || 0,
    net_produced: batch.netProduced || 0,
    status: mapTypeScriptStatusToDb(batch.status),
    raw_materials: batch.rawMaterials || [],
    started_at: batch.startedAt || null,
    completed_at: batch.completedAt || null,
  };
}

/**
 * Get all production requests (in-memory - not migrated yet)
 */
export async function getProductionRequests(): Promise<ProductionRequest[]> {
  await delay();
  return [...currentRequests];
}

/**
 * Get production request by ID (in-memory - not migrated yet)
 */
export async function getProductionRequestById(requestId: string): Promise<ProductionRequest | undefined> {
  await delay();
  return currentRequests.find((r) => r.id === requestId);
}

/**
 * Create a production request (in-memory - not migrated yet)
 */
export async function createProductionRequest(
  request: Omit<ProductionRequest, "id">
): Promise<ProductionRequest> {
  await delay();
  const newRequest: ProductionRequest = {
    ...request,
    id: generateId("PR"),
  };
  currentRequests.push(newRequest);
  return newRequest;
}

/**
 * Update production request (in-memory - not migrated yet)
 */
export async function updateProductionRequest(
  requestId: string,
  updates: Partial<ProductionRequest>
): Promise<ProductionRequest> {
  await delay();
  const index = currentRequests.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Production request ${requestId} not found`);
  }
  currentRequests[index] = { ...currentRequests[index], ...updates };
  return currentRequests[index];
}

/**
 * Delete production request (in-memory - not migrated yet)
 */
export async function deleteProductionRequest(requestId: string): Promise<void> {
  await delay();
  const index = currentRequests.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Production request ${requestId} not found`);
  }
  currentRequests.splice(index, 1);
}

/**
 * Create manual production batch
 * Default status: A_PRODUIRE (must be launched to EN_PRODUCTION)
 * This allows proper control flow: create → launch → validate
 */
export async function manualProduction(
  productId: string,
  plannedQty: number,
  clientOrderId?: string | null,
  rawMaterials?: Array<{ id: string; name: string; quantity: number; unit: string }>
): Promise<ProductionBatch> {
  await delay();
  
  const batchId = generateId("PRD");
  const batch: ProductionBatch = {
    id: batchId,
    clientOrderId: clientOrderId ?? null,
    productId,
    plannedQty,
    casse: 0,
    netProduced: 0,
    status: "A_PRODUIRE", // New batches start as A_PRODUIRE (user must launch)
    rawMaterials: rawMaterials || [],
    startedAt: null, // Set when launched
    completedAt: null,
  };
  
  try {
    // Debug log
    console.debug("[MANUAL_PROD] Creating batch:", {
      batchId,
      orderId: clientOrderId,
      productId,
      plannedQty,
      status: batch.status,
    });

    const dbRow = productionBatchToRow(batch);
    
    const { data, error } = await supabase
      .from("production_batches")
      .insert([dbRow])
      .select()
      .single();
    
    if (error) {
      console.error("[productionService] Error creating production batch:", error);
      throw new Error(`Failed to create production batch: ${error.message}`);
    }
    
    if (!data) {
      throw new Error("Production batch was not created in database");
    }
    
    const createdBatch = rowToProductionBatch(data);
    console.debug("[MANUAL_PROD] Batch created:", {
      batchId: createdBatch.id,
      status: createdBatch.status,
      plannedQty: createdBatch.plannedQty,
    });
    
    return createdBatch;
  } catch (error) {
    console.error("[productionService] Error in manualProduction:", error);
    throw error;
  }
}

/**
 * Get all production batches
 */
export async function getProductionBatches(): Promise<ProductionBatch[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("production_batches")
      .select("*")
      .order("created_at", { ascending: false });
    
    if (error) {
      console.error("[productionService] Error fetching production batches:", error);
      throw new Error(`Failed to fetch production batches: ${error.message}`);
    }
    
    return (data || []).map(rowToProductionBatch);
  } catch (error) {
    console.error("[productionService] Error in getProductionBatches:", error);
    throw error;
  }
}

/**
 * Get production batch by ID
 */
export async function getProductionBatchById(batchId: string): Promise<ProductionBatch | undefined> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("production_batches")
      .select("*")
      .eq("id", batchId)
      .single();
    
    if (error) {
      if (error.code === "PGRST116") {
        return undefined;
      }
      console.error("[productionService] Error fetching production batch:", error);
      throw new Error(`Failed to fetch production batch: ${error.message}`);
    }
    
    if (!data) {
      return undefined;
    }
    
    return rowToProductionBatch(data);
  } catch (error) {
    console.error("[productionService] Error in getProductionBatchById:", error);
    return undefined;
  }
}

/**
 * Update production batch
 */
export async function updateProductionBatch(
  batchId: string,
  updates: Partial<ProductionBatch>
): Promise<ProductionBatch> {
  await delay();
  
  try {
    const dbUpdates: any = {};
    if (updates.clientOrderId !== undefined) dbUpdates.order_id = updates.clientOrderId || null;
    if (updates.productId !== undefined) dbUpdates.product_id = updates.productId;
    if (updates.plannedQty !== undefined) dbUpdates.planned_qty = updates.plannedQty;
    if (updates.casse !== undefined) dbUpdates.casse = updates.casse;
    if (updates.netProduced !== undefined) dbUpdates.net_produced = updates.netProduced;
    if (updates.status !== undefined) dbUpdates.status = mapTypeScriptStatusToDb(updates.status);
    if (updates.rawMaterials !== undefined) dbUpdates.raw_materials = updates.rawMaterials || [];
    if (updates.startedAt !== undefined) dbUpdates.started_at = updates.startedAt || null;
    if (updates.completedAt !== undefined) dbUpdates.completed_at = updates.completedAt || null;
    dbUpdates.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from("production_batches")
      .update(dbUpdates)
      .eq("id", batchId)
      .select()
      .single();
    
    if (error) {
      console.error("[productionService] Error updating production batch:", error);
      throw new Error(`Failed to update production batch: ${error.message}`);
    }
    
    if (!data) {
      throw new Error(`Production batch ${batchId} not found after update`);
    }
    
    return rowToProductionBatch(data);
  } catch (error) {
    console.error("[productionService] Error in updateProductionBatch:", error);
    throw error;
  }
}

/**
 * Allocate materials for production (placeholder - real logic elsewhere)
 */
export async function allocateMaterials(batchId: string): Promise<{ success: boolean; reason?: string }> {
  await delay();
  // Placeholder - actual allocation logic would be in materials service
  return { success: true };
}

/**
 * Fulfill order production
 */
export async function fulfillOrderProduction(
  batchId: string,
  casse: number
): Promise<FinishedStockUpdateResult> {
  await delay();
  const batch = await getProductionBatchById(batchId);
  if (!batch) {
    throw new Error(`Production batch ${batchId} not found`);
  }
  const netProduced = Math.max(0, batch.plannedQty - casse);
  await updateProductionBatch(batchId, {
    casse,
    netProduced,
    status: "TERMINEE",
    completedAt: new Date().toISOString(),
  });
  // This would update stock through stock service
  return {
    productId: batch.productId,
    addedQty: netProduced,
    newAvailableQty: 0, // Would be calculated from stock service
  };
}
