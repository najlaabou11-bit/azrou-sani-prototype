import { ClientOrder } from "@/domain/models";
import { delay, generateId } from "./utils";
import { processOrderCreation } from "@/domain/usecases/orderCreationLogic";
import { supabase } from "@/lib/supabase";
import { addAllocationAuditEntry } from "@/domain/audit";

/** Convert DB row → ClientOrder */
function rowToClientOrder(row: any): ClientOrder {
  return {
    id: row.id,
    clientName: row.client,
    productId: row.product_id,
    quantity: Number(row.quantity),
    amount: Number(row.amount),
    productionStatus: row.production_status,
    rawMaterialStatus: row.raw_material_status,
    deliveryStatus: row.delivery_status,
    driverName: row.driver || undefined,
  };
}

/** Convert ClientOrder → DB row */
function clientOrderToRow(order: ClientOrder): any {
  return {
    id: order.id,
    client: order.clientName,
    product_id: order.productId,
    quantity: order.quantity,
    amount: order.amount,
    production_status: order.productionStatus,
    raw_material_status: order.rawMaterialStatus,
    delivery_status: order.deliveryStatus,
    driver: order.driverName || null,
  };
}

/** Get all orders */
export async function getAllOrders(): Promise<ClientOrder[]> {
  await delay();
  const { data, error } = await supabase
    .from("client_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[orderService] getAllOrders error:", error);
    throw new Error(error.message || "Failed to fetch orders");
  }
  return (data || []).map(rowToClientOrder);
}

/** Get order by ID */
export async function getOrderById(orderId: string): Promise<ClientOrder | undefined> {
  await delay();
  const { data, error } = await supabase
    .from("client_orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error(`[orderService] getOrderById ${orderId} error:`, error);
    throw new Error(error.message || `Failed to fetch order ${orderId}`);
  }
  return data ? rowToClientOrder(data) : undefined;
}

/** Create order (linear allocation, audit written after insert) */
export async function createOrder(
  order: Omit<ClientOrder, "id" | "productionStatus" | "rawMaterialStatus">
): Promise<ClientOrder> {
  await delay();

  // Step 1: create order ID
  const orderId = generateId("ORD");

  // Step 2: run allocation logic (processOrderCreation returns allocationAuditEntry)
  const result = await processOrderCreation(order, orderId);

  const newOrder: ClientOrder = {
    ...result.order,
    id: orderId,
  };

  // Step 3: insert the order in DB
  const dbRow = clientOrderToRow(newOrder);

  const { data, error } = await supabase
    .from("client_orders")
    .insert([dbRow])
    .select()
    .single();

  if (error) {
    console.error("[ORDER_SERVICE] Insert error:", error);
    throw new Error(error.message || "Failed to create order");
  }

  if (!data) {
    console.error("[ORDER_SERVICE] Insert returned no data for order:", orderId);
    throw new Error("Order was not created in database");
  }

  // Step 4: only after insert, write audit log (if present)
  if (result.allocationAuditEntry) {
    try {
      // ensure audit has the real order id (some implementations return temp id)
      result.allocationAuditEntry.orderId = orderId;

      await addAllocationAuditEntry(result.allocationAuditEntry);
    } catch (e) {
      // Audit insertion must not block order creation — log and continue
      console.error("[ORDER_SERVICE] Failed to insert allocation audit entry:", e);
    }
  }

  // Return the saved order converted to domain model
  return rowToClientOrder(data);
}

/** Update order */
export async function updateOrder(
  orderId: string,
  updates: Partial<ClientOrder>
): Promise<ClientOrder> {
  await delay();

  const dbUpdates: any = {};
  if (updates.clientName !== undefined) dbUpdates.client = updates.clientName;
  if (updates.productId !== undefined) dbUpdates.product_id = updates.productId;
  if (updates.quantity !== undefined) dbUpdates.quantity = updates.quantity;
  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.productionStatus !== undefined) dbUpdates.production_status = updates.productionStatus;
  if (updates.rawMaterialStatus !== undefined) dbUpdates.raw_material_status = updates.rawMaterialStatus;
  if (updates.deliveryStatus !== undefined) dbUpdates.delivery_status = updates.deliveryStatus;
  if (updates.driverName !== undefined) dbUpdates.driver = updates.driverName || null;

  const { data, error } = await supabase
    .from("client_orders")
    .update(dbUpdates)
    .eq("id", orderId)
    .select()
    .single();

  if (error) {
    console.error("[orderService] updateOrder error:", error);
    throw new Error(error.message || `Failed to update order ${orderId}`);
  }

  return rowToClientOrder(data);
}

/** Delete order */
export async function deleteOrder(orderId: string): Promise<void> {
  await delay();
  const { error } = await supabase
    .from("client_orders")
    .delete()
    .eq("id", orderId);

  if (error) {
    console.error("[orderService] deleteOrder error:", error);
    throw new Error(error.message || `Failed to delete order ${orderId}`);
  }
}
