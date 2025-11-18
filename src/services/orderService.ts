import { ClientOrder } from "@/domain/models";
import { clientOrders } from "@/domain/orders";
import { stockLevels } from "@/domain/stock";

// In-memory orders state (simulating database)
let currentOrders: ClientOrder[] = [...clientOrders];

/**
 * Get all orders
 */
export function getAllOrders(): ClientOrder[] {
  return [...currentOrders];
}

/**
 * Get order by ID
 */
export function getOrderById(orderId: string): ClientOrder | undefined {
  return currentOrders.find((o) => o.id === orderId);
}

/**
 * Compute missing quantity for an order
 */
export function computeOrderMissingQuantity(orderId: string): {
  missingQty: number;
  availableQty: number;
  allocatedQty: number;
  remainingQty: number;
} {
  const order = currentOrders.find((o) => o.id === orderId);

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // Get finished goods stock for this product
  const stock = stockLevels.find(
    (s) => s.itemId === order.productId && s.itemType === "finished"
  );

  const availableQty = stock?.availableQty ?? 0;
  const allocatedQty = stock?.allocatedQty ?? 0;
  const remainingQty = availableQty - allocatedQty;

  // Calculate missing quantity
  const missingQty = Math.max(0, order.quantity - remainingQty);

  return {
    missingQty,
    availableQty,
    allocatedQty,
    remainingQty,
  };
}

/**
 * Mark order as ready for delivery
 */
export function markOrderReadyForDelivery(orderId: string): void {
  const orderIndex = currentOrders.findIndex((o) => o.id === orderId);

  if (orderIndex === -1) {
    throw new Error(`Order ${orderId} not found`);
  }

  currentOrders[orderIndex] = {
    ...currentOrders[orderIndex],
    deliveryStatus: "Prête",
  };
}

/**
 * Mark order as delivered
 */
export function markOrderDelivered(orderId: string): void {
  const orderIndex = currentOrders.findIndex((o) => o.id === orderId);

  if (orderIndex === -1) {
    throw new Error(`Order ${orderId} not found`);
  }

  currentOrders[orderIndex] = {
    ...currentOrders[orderIndex],
    deliveryStatus: "Livrée",
  };
}

/**
 * Reserve finished goods for an order (increases allocatedQty)
 */
export function reserveFGForOrder(orderId: string): void {
  const order = currentOrders.find((o) => o.id === orderId);

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // Find finished goods stock
  const stockIndex = stockLevels.findIndex(
    (s) => s.itemId === order.productId && s.itemType === "finished"
  );

  if (stockIndex === -1) {
    throw new Error(`Finished goods stock not found for product ${order.productId}`);
  }

  // Increase allocated quantity by order quantity
  stockLevels[stockIndex] = {
    ...stockLevels[stockIndex],
    allocatedQty: stockLevels[stockIndex].allocatedQty + order.quantity,
  };
}

/**
 * Reset orders to initial state (for testing)
 */
export function resetOrdersToInitial(): void {
  currentOrders = [...clientOrders];
}

