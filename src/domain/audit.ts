/**
 * Audit Log - Supabase-backed audit log for allocation tracking
 */

import { supabase } from "@/lib/supabase";

export interface AllocationAuditEntry {
  id: string;
  timestamp: string;
  orderId: string;
  productId: string;
  productionNeeded: number;
  allocations: Array<{
    materialId: string;
    materialName: string;
    allocatedAmount: number;
    rmAvailable: number;
    rmAllocated: number;
    rmRemaining: number;
  }>;
  status: "success" | "failed";
  reason?: string;
  insufficientMaterial?: string;
}

/**
 * Helper: Convert Supabase allocation_logs row to AllocationAuditEntry domain model
 */
function rowToAllocationAuditEntry(row: any): AllocationAuditEntry {
  // Extract insufficientMaterial from reason if it exists
  // Format: "raw_insufficient (material: RM001)" or "Insufficient material: RM001"
  let insufficientMaterial: string | undefined;
  let reason = row.reason || undefined;
  
  // Parse reason to extract insufficientMaterial
  if (reason && row.status === "failed") {
    const materialMatch = reason.match(/material:\s*([A-Z0-9]+)/i) || 
                         reason.match(/Insufficient material:\s*([A-Z0-9]+)/i);
    if (materialMatch) {
      insufficientMaterial = materialMatch[1];
      // Clean up reason to remove material info if it was added
      reason = reason.replace(/\s*\(material:\s*[A-Z0-9]+\)/i, "").trim();
      if (reason === "Insufficient material:") {
        reason = undefined;
      }
    }
  }
  
  return {
    id: String(row.id), // Convert bigint to string
    timestamp: new Date(row.timestamp).toISOString(),
    orderId: row.order_id,
    productId: row.product_id,
    productionNeeded: Number(row.production_needed),
    allocations: row.allocations || [],
    status: row.status,
    reason: reason,
    insufficientMaterial: insufficientMaterial,
  };
}

/**
 * Helper: Convert AllocationAuditEntry domain model to Supabase row format
 */
function allocationAuditEntryToRow(entry: Omit<AllocationAuditEntry, "id" | "timestamp">): any {
  // Combine insufficientMaterial into reason if needed
  let reason = entry.reason;
  if (entry.insufficientMaterial && entry.status === "failed") {
    // Include insufficientMaterial in reason, or keep separate if we extend the schema
    // For now, we'll store it in reason with a prefix
    reason = entry.reason 
      ? `${entry.reason} (material: ${entry.insufficientMaterial})`
      : `Insufficient material: ${entry.insufficientMaterial}`;
  }
  
  return {
    order_id: entry.orderId,
    product_id: entry.productId,
    production_needed: entry.productionNeeded,
    allocations: entry.allocations,
    status: entry.status,
    reason: reason || null,
  };
}

/**
 * Add an audit log entry
 */
export async function addAllocationAuditEntry(entry: Omit<AllocationAuditEntry, "id" | "timestamp">): Promise<AllocationAuditEntry> {
  try {
    const dbRow = allocationAuditEntryToRow(entry);
    
    const { data, error } = await supabase
      .from("allocation_logs")
      .insert([dbRow])
      .select()
      .single();
    
    if (error) {
      console.error("[audit] Error creating audit entry:", error);
      throw new Error(`Failed to create audit entry: ${error.message}`);
    }
    
    if (!data) {
      throw new Error("Audit entry was not created in database");
    }
    
    // Convert back to domain model
    return rowToAllocationAuditEntry(data);
  } catch (error) {
    console.error("[audit] Error in addAllocationAuditEntry:", error);
    throw error;
  }
}

/**
 * Get all audit log entries
 */
export async function getAllocationAuditLog(): Promise<AllocationAuditEntry[]> {
  try {
    const { data, error } = await supabase
      .from("allocation_logs")
      .select("*")
      .order("timestamp", { ascending: false });
    
    if (error) {
      console.error("[audit] Error fetching audit log:", error);
      throw new Error(`Failed to fetch audit log: ${error.message}`);
    }
    
    return (data || []).map(rowToAllocationAuditEntry);
  } catch (error) {
    console.error("[audit] Error in getAllocationAuditLog:", error);
    throw error;
  }
}

/**
 * Get audit log entries for a specific order
 */
export async function getAuditLogByOrderId(orderId: string): Promise<AllocationAuditEntry[]> {
  try {
    const { data, error } = await supabase
      .from("allocation_logs")
      .select("*")
      .eq("order_id", orderId)
      .order("timestamp", { ascending: false });
    
    if (error) {
      console.error("[audit] Error fetching audit log by order ID:", error);
      throw new Error(`Failed to fetch audit log: ${error.message}`);
    }
    
    return (data || []).map(rowToAllocationAuditEntry);
  } catch (error) {
    console.error("[audit] Error in getAuditLogByOrderId:", error);
    throw error;
  }
}

/**
 * Clear audit log (for testing only)
 * WARNING: This deletes ALL audit log entries from the database
 */
export async function clearAllocationAuditLog(): Promise<void> {
  try {
    const { error } = await supabase
      .from("allocation_logs")
      .delete()
      .neq("id", 0); // Delete all rows (id will never be 0 for bigserial)
    
    if (error) {
      console.error("[audit] Error clearing audit log:", error);
      throw new Error(`Failed to clear audit log: ${error.message}`);
    }
  } catch (error) {
    console.error("[audit] Error in clearAllocationAuditLog:", error);
    throw error;
  }
}
