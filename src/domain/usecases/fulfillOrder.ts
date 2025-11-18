import {
  computeOrderMissingQuantity,
  reserveFGForOrder,
  markOrderReadyForDelivery,
  getOrderById,
} from "@/services/orderService";

/**
 * Fulfill order - reserves finished goods and marks order ready for delivery
 */
export function fulfillOrder(orderId: string): {
  success: boolean;
  reason?: string;
} {
  // Load order
  const order = getOrderById(orderId);

  if (!order) {
    return { success: false, reason: `Order ${orderId} not found` };
  }

  // Compute missing quantity again
  const { missingQty } = computeOrderMissingQuantity(orderId);

  if (missingQty > 0) {
    return {
      success: false,
      reason: "Stock fini insuffisant.",
    };
  }

  // Reserve finished goods for order
  reserveFGForOrder(orderId);

  // Mark order ready for delivery
  markOrderReadyForDelivery(orderId);

  return { success: true };
}

