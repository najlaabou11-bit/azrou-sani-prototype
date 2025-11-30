import { SupplierOrder, Supplier } from "@/domain/models";
import { delay, generateId } from "./utils";
import { supabase } from "@/lib/supabase";
import * as stockService from "@/services/stockService";
import { stockStore } from "@/state/stockStore";
import { reEvaluateOrdersWithInsufficientMaterials } from "@/domain/usecases/orderReEvaluation";
import { orderStore } from "@/state/orderStore";

/**
 * Helper: Convert Supabase supplier_orders row to SupplierOrder domain model
 */
function rowToSupplierOrder(row: any): SupplierOrder {
  return {
    id: row.id,
    supplierId: row.supplier_id,
    rawMaterialId: row.raw_material_id,
    quantityOrdered: Number(row.quantity_ordered),
    unitPrice: Number(row.unit_price),
    expectedDeliveryDate: row.expected_delivery_date || undefined,
    statusLivraison: row.status_livraison,
    statusQuality: row.status_quality,
    defectiveQuantity: Number(row.defective_quantity || 0),
    netReceived: Number(row.net_received || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Helper: Convert SupplierOrder domain model to Supabase row format
 */
function supplierOrderToRow(order: Omit<SupplierOrder, "id" | "createdAt" | "updatedAt">): any {
  return {
    supplier_id: order.supplierId,
    raw_material_id: order.rawMaterialId,
    quantity_ordered: order.quantityOrdered,
    unit_price: order.unitPrice,
    expected_delivery_date: order.expectedDeliveryDate || null,
    status_livraison: order.statusLivraison,
    status_quality: order.statusQuality,
    defective_quantity: order.defectiveQuantity || 0,
    net_received: order.netReceived || 0,
  };
}

/**
 * Helper: Convert Supabase suppliers row to Supplier domain model
 */
function rowToSupplier(row: any): Supplier {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contact_name || undefined,
    email: row.email || undefined,
    phone: row.phone || undefined,
    address: row.address || undefined,
  };
}

/**
 * Get all suppliers
 */
export async function getSuppliers(): Promise<Supplier[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("name");
    
    if (error) {
      console.error("[supplierOrderService] Error fetching suppliers:", error);
      throw new Error(`Failed to fetch suppliers: ${error.message}`);
    }
    
    return (data || []).map(rowToSupplier);
  } catch (error) {
    console.error("[supplierOrderService] Error in getSuppliers:", error);
    throw error;
  }
}

/**
 * Get supplier by ID
 */
export async function getSupplierById(supplierId: string): Promise<Supplier | undefined> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("id", supplierId)
      .single();
    
    if (error) {
      if (error.code === "PGRST116") {
        return undefined;
      }
      console.error("[supplierOrderService] Error fetching supplier:", error);
      throw new Error(`Failed to fetch supplier: ${error.message}`);
    }
    
    if (!data) {
      return undefined;
    }
    
    return rowToSupplier(data);
  } catch (error) {
    console.error("[supplierOrderService] Error in getSupplierById:", error);
    return undefined;
  }
}

/**
 * Create a new supplier order
 */
export async function createSupplierOrder(
  order: Omit<SupplierOrder, "id" | "createdAt" | "updatedAt" | "defectiveQuantity" | "netReceived">
): Promise<SupplierOrder> {
  await delay();
  
  const orderId = generateId("SO");
  const dbRow = supplierOrderToRow({
    ...order,
    defectiveQuantity: 0,
    netReceived: 0,
  });
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .insert([{ id: orderId, ...dbRow }])
      .select()
      .single();
    
    if (error) {
      console.error("[supplierOrderService] Error creating supplier order:", error);
      throw new Error(`Failed to create supplier order: ${error.message}`);
    }
    
    if (!data) {
      throw new Error("Supplier order was not created in database");
    }
    
    return rowToSupplierOrder(data);
  } catch (error) {
    console.error("[supplierOrderService] Error in createSupplierOrder:", error);
    throw error;
  }
}

/**
 * Get all supplier orders
 */
export async function getSupplierOrders(): Promise<SupplierOrder[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .select("*")
      .order("created_at", { ascending: false });
    
    if (error) {
      console.error("[supplierOrderService] Error fetching supplier orders:", error);
      throw new Error(`Failed to fetch supplier orders: ${error.message}`);
    }
    
    return (data || []).map(rowToSupplierOrder);
  } catch (error) {
    console.error("[supplierOrderService] Error in getSupplierOrders:", error);
    throw error;
  }
}

/**
 * Get supplier order by ID
 */
export async function getSupplierOrderById(orderId: string): Promise<SupplierOrder | undefined> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .select("*")
      .eq("id", orderId)
      .single();
    
    if (error) {
      if (error.code === "PGRST116") {
        return undefined;
      }
      console.error("[supplierOrderService] Error fetching supplier order:", error);
      throw new Error(`Failed to fetch supplier order: ${error.message}`);
    }
    
    if (!data) {
      return undefined;
    }
    
    return rowToSupplierOrder(data);
  } catch (error) {
    console.error("[supplierOrderService] Error in getSupplierOrderById:", error);
    return undefined;
  }
}

/**
 * Update supplier order
 */
export async function updateSupplierOrder(
  orderId: string,
  updates: Partial<SupplierOrder>
): Promise<SupplierOrder> {
  await delay();
  
  try {
    const dbUpdates: any = {};
    if (updates.supplierId !== undefined) dbUpdates.supplier_id = updates.supplierId;
    if (updates.rawMaterialId !== undefined) dbUpdates.raw_material_id = updates.rawMaterialId;
    if (updates.quantityOrdered !== undefined) dbUpdates.quantity_ordered = updates.quantityOrdered;
    if (updates.unitPrice !== undefined) dbUpdates.unit_price = updates.unitPrice;
    if (updates.expectedDeliveryDate !== undefined) dbUpdates.expected_delivery_date = updates.expectedDeliveryDate || null;
    if (updates.statusLivraison !== undefined) dbUpdates.status_livraison = updates.statusLivraison;
    if (updates.statusQuality !== undefined) dbUpdates.status_quality = updates.statusQuality;
    if (updates.defectiveQuantity !== undefined) dbUpdates.defective_quantity = updates.defectiveQuantity;
    if (updates.netReceived !== undefined) dbUpdates.net_received = updates.netReceived;
    dbUpdates.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from("supplier_orders")
      .update(dbUpdates)
      .eq("id", orderId)
      .select()
      .single();
    
    if (error) {
      console.error("[supplierOrderService] Error updating supplier order:", error);
      throw new Error(`Failed to update supplier order: ${error.message}`);
    }
    
    if (!data) {
      throw new Error(`Supplier order ${orderId} not found after update`);
    }
    
    return rowToSupplierOrder(data);
  } catch (error) {
    console.error("[supplierOrderService] Error in updateSupplierOrder:", error);
    throw error;
  }
}

/**
 * Get pending deliveries (status_livraison = "En attente")
 */
export async function getPendingDeliveries(): Promise<SupplierOrder[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .select("*")
      .eq("status_livraison", "En attente")
      .order("expected_delivery_date", { ascending: true });
    
    if (error) {
      console.error("[supplierOrderService] Error fetching pending deliveries:", error);
      throw new Error(`Failed to fetch pending deliveries: ${error.message}`);
    }
    
    return (data || []).map(rowToSupplierOrder);
  } catch (error) {
    console.error("[supplierOrderService] Error in getPendingDeliveries:", error);
    throw error;
  }
}

/**
 * Get pending quality checks (status_livraison = "Livré" AND status_quality = "En attente")
 */
export async function getPendingQualityChecks(): Promise<SupplierOrder[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .select("*")
      .eq("status_livraison", "Livré")
      .eq("status_quality", "En attente")
      .order("updated_at", { ascending: false });
    
    if (error) {
      console.error("[supplierOrderService] Error fetching pending quality checks:", error);
      throw new Error(`Failed to fetch pending quality checks: ${error.message}`);
    }
    
    return (data || []).map(rowToSupplierOrder);
  } catch (error) {
    console.error("[supplierOrderService] Error in getPendingQualityChecks:", error);
    throw error;
  }
}

/**
 * Helper: Insert supplier order into billing_ready_supplier
 */
async function insertSupplierReadyForBilling(order: SupplierOrder) {
  // load supplier details
  const supplier = await getSupplierById(order.supplierId);

  const montantBrut = Number(order.quantityOrdered) * Number(order.unitPrice);

  const { error } = await supabase
    .from("billing_ready_supplier")
    .insert([
      {
        supplier_order_id: order.id,
        supplier_id: order.supplierId,
        supplier_name: supplier?.name || "",
        received_at: order.updatedAt || new Date().toISOString(),
        montant_brut: montantBrut,
        notes: null,
      }
    ]);

  if (error) {
    console.error("[billing_ready_supplier] insert error:", error);
    throw error;
  }
}

/**
 * Helper: Check if order is ready and create billing entry if needed
 */
async function tryCreateSupplierBillingEntry(order: SupplierOrder) {
  if (order.statusLivraison === "Livré" && order.statusQuality === "Validé") {
    try {
      // prevent duplicates - use limit(1) instead of maybeSingle
      const { data: existing } = await supabase
        .from("billing_ready_supplier")
        .select("id")
        .eq("supplier_order_id", order.id)
        .limit(1);

      if (!existing || existing.length === 0) {
        await insertSupplierReadyForBilling(order);
        console.log("[billing] supplier order added:", order.id);
      }
    } catch (e) {
      console.error("[supplierOrderService] tryCreateSupplierBillingEntry error:", e);
      // don't throw - this is best-effort
    }
  }
}

/**
 * Create billing entry for given supplier order id (idempotent).
 * Returns true if order existed and function executed (inserted or already present), false if order not found.
 */
export async function createBillingEntryForSupplierOrderId(orderId: string): Promise<boolean> {
  try {
    const order = await getSupplierOrderById(orderId);
    if (!order) {
      console.warn("[supplierOrderService] createBillingEntryForSupplierOrderId: order not found", orderId);
      return false;
    }

    // try to create a billing entry (idempotent)
    try {
      await tryCreateSupplierBillingEntry(order);
    } catch (e) {
      console.error("[supplierOrderService] createBillingEntryForSupplierOrderId: billing insertion error", e);
      // swallow error — caller shouldn't crash business flow
    }

    return true;
  } catch (err) {
    console.error("[supplierOrderService] createBillingEntryForSupplierOrderId failed:", err);
    return false;
  }
}

/**
 * Backfill billing_ready_supplier for all existing validated+delivered supplier orders
 * Idempotent: will skip existing rows.
 */
export async function backfillBillingReadySupplier(): Promise<{ inserted: number }> {
  try {
    // Attempt to insert by selecting rows first then inserting.
    const { data: rows, error: selErr } = await supabase
      .from("supplier_orders")
      .select("id, supplier_id, quantity_ordered, unit_price, updated_at")
      .eq("status_livraison", "Livré")
      .eq("status_quality", "Validé");

    if (selErr) {
      console.error("[supplierOrderService] backfill select failed:", selErr);
      return { inserted: 0 };
    }

    if (!rows || rows.length === 0) {
      return { inserted: 0 };
    }

    // Load all suppliers once for efficiency
    const { data: suppliersData } = await supabase
      .from("suppliers")
      .select("id, name");

    const supplierMap = new Map((suppliersData || []).map((s: any) => [s.id, s.name]));

    const inserts: any[] = [];

    for (const so of rows) {
      // Check if billing entry already exists
      const { data: exists } = await supabase
        .from("billing_ready_supplier")
        .select("id")
        .eq("supplier_order_id", so.id)
        .limit(1);

      if (!exists || (Array.isArray(exists) && exists.length === 0)) {
        inserts.push({
          supplier_order_id: so.id,
          supplier_id: so.supplier_id,
          supplier_name: supplierMap.get(so.supplier_id) || null,
          received_at: so.updated_at || new Date().toISOString(),
          montant_brut: Number(so.quantity_ordered) * Number(so.unit_price),
          notes: null,
        });
      }
    }

    if (inserts.length > 0) {
      const { error: insertErr } = await supabase.from("billing_ready_supplier").insert(inserts);
      if (insertErr) {
        console.error("[supplierOrderService] backfill insert error:", insertErr);
        return { inserted: 0 };
      }
    }

    return { inserted: inserts.length };
  } catch (err) {
    console.error("[supplierOrderService] backfillBillingReadySupplier failed:", err);
    return { inserted: 0 };
  }
}

/**
 * Mark order as delivered (update status_livraison to "Livré")
 */
export async function markAsDelivered(orderId: string): Promise<SupplierOrder> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("supplier_orders")
      .update({
        status_livraison: "Livré",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .select()
      .single();
    
    if (error) {
      console.error("[supplierOrderService] Error marking order as delivered:", error);
      throw new Error(`Failed to mark order as delivered: ${error.message}`);
    }
    
    if (!data) {
      throw new Error(`Supplier order ${orderId} not found`);
    }
    
    const updated = rowToSupplierOrder(data);
    
    // try billing insertion
    try {
      await tryCreateSupplierBillingEntry(updated);
    } catch (e) {
      console.error("Billing insertion failed:", e);
    }
    
    return updated;
  } catch (error) {
    console.error("[supplierOrderService] Error in markAsDelivered:", error);
    throw error;
  }
}

/**
 * Apply quality inspection (calculate net_received and update stock)
 */
export async function applyQualityInspection(
  orderId: string,
  defectiveQuantity: number
): Promise<SupplierOrder> {
  await delay();
  
  try {
    // Get current order
    const currentOrder = await getSupplierOrderById(orderId);
    if (!currentOrder) {
      throw new Error(`Supplier order ${orderId} not found`);
    }
    
    // Calculate net received
    const netReceived = Math.max(0, currentOrder.quantityOrdered - defectiveQuantity);
    
    // Update order with quality inspection results
    const updatedOrder = await updateSupplierOrder(orderId, {
      defectiveQuantity,
      netReceived,
      statusQuality: "Validé",
    });
    
    // After updating order…
    await tryCreateSupplierBillingEntry(updatedOrder);
    
    // Update stock: add net_received to raw_materials.available_qty
    if (netReceived > 0) {
      const stockLevel = await stockService.getStockLevelByItemId(currentOrder.rawMaterialId);
      
      if (stockLevel) {
        const newAvailableQty = (stockLevel.availableQty || 0) + netReceived;
        await stockService.updateStockLevel(currentOrder.rawMaterialId, {
          availableQty: newAvailableQty,
        });
        
        // Reload stock store for UI
        await stockStore.loadStockLevels().catch((e) => {
          console.warn("[supplierOrderService] stockStore.loadStockLevels failed:", e);
        });
      }
    }
    
    // Re-evaluate orders with insufficient materials after stock update
    try {
      // ensure the UI/store has the latest raw material quantities before re-evaluating
      await stockStore.loadStockLevels().catch((e) => {
        console.warn("[supplierOrderService] stockStore.loadStockLevels failed before re-evaluation:", e);
      });

      // Call re-evaluation (this will find client orders that are Insuffisant and update them)
      const result = await reEvaluateOrdersWithInsufficientMaterials();
      console.log("[supplierOrderService] reEvaluateOrdersWithInsufficientMaterials result:", result);

      // reload orders store so UI sees changes
      if (orderStore && typeof orderStore.loadOrders === "function") {
        await orderStore.loadOrders().catch((e) => {
          console.warn("[supplierOrderService] orderStore.loadOrders failed:", e);
        });
      }
    } catch (err) {
      // Do not throw — we only log. Avoid breaking UI.
      console.error("[supplierOrderService] re-evaluation after quality inspection failed:", err);
    }
    
    return updatedOrder;
  } catch (error) {
    console.error("[supplierOrderService] Error in applyQualityInspection:", error);
    throw error;
  }
}

/**
 * Delete supplier order
 */
export async function deleteSupplierOrder(orderId: string): Promise<void> {
  await delay();
  
  try {
    const { error } = await supabase
      .from("supplier_orders")
      .delete()
      .eq("id", orderId);
    
    if (error) {
      console.error("[supplierOrderService] Error deleting supplier order:", error);
      throw new Error(`Failed to delete supplier order: ${error.message}`);
    }
  } catch (error) {
    console.error("[supplierOrderService] Error in deleteSupplierOrder:", error);
    throw error;
  }
}

