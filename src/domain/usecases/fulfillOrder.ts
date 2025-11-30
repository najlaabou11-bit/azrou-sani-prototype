import { orderStore } from "@/state/orderStore";
import { stockStore } from "@/state/stockStore";
import { computeOrderMissingQuantity } from "./materialsAllocation";

/**
 * Fulfill order - complete business logic
 * Checks FG availability, prevents double-fulfillment, deducts FG, updates order status
 */
export async function fulfillOrder(orderId: string): Promise<{
  success: boolean;
  reason?: string;
}> {
  // Get order from state
  const order = orderStore.getOrderById(orderId);

  if (!order) {
    return { success: false, reason: `Order ${orderId} not found` };
  }

  // Prevent double-fulfillment: check if already fulfilled
  if (order.deliveryStatus === "Livrée") {
    return { success: false, reason: "Order already delivered" };
  }

  // Compute missing quantity again (check current stock)
  const missingInfo = await computeOrderMissingQuantity(orderId, order.quantity, order.productId);

  if (missingInfo.missingQty > 0) {
    return {
      success: false,
      reason: `Stock fini insuffisant. Missing: ${missingInfo.missingQty}, Available: ${missingInfo.remainingQty}`,
    };
  }

  // Get current stock level (from store or domain as fallback)
  const stockState = stockStore.getState();
  let stock = stockState.stockLevels.find(
    (s) => s.itemId === order.productId && s.itemType === "finished"
  );
  
  // Fallback to domain data if store is empty
  if (!stock) {
    stock = stockLevels.find((s) => s.itemId === order.productId && s.itemType === "finished");
  }

  if (!stock) {
    return {
      success: false,
      reason: `Finished goods stock not found for product ${order.productId}`,
    };
  }

  // Validate sufficient available quantity (not just remaining after allocation)
  if (stock.availableQty < order.quantity) {
    return {
      success: false,
      reason: `Insufficient finished goods. Required: ${order.quantity}, Available: ${stock.availableQty}`,
    };
  }

  try {
    // Reserve finished goods for order (increase allocatedQty)
    const newAllocatedQty = stock.allocatedQty + order.quantity;

    // Prevent over-allocation
    if (newAllocatedQty > stock.availableQty) {
      return {
        success: false,
        reason: `Cannot allocate more than available. Available: ${stock.availableQty}, Requested allocation: ${newAllocatedQty}`,
      };
    }

    await stockStore.updateStockLevel(order.productId, {
      allocatedQty: newAllocatedQty,
    });

    // Mark order ready for delivery
    await orderStore.updateOrder(orderId, {
      deliveryStatus: "Prête",
      productionStatus: "Prêt",
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      reason: error instanceof Error ? error.message : "Failed to fulfill order",
    };
  }
}
