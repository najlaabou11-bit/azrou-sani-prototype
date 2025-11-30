import { ClientOrder } from "@/domain/models";
import * as orderService from "@/services/orderService";
import { createStore } from "./store";

interface OrderState {
  orders: ClientOrder[];
  loading: boolean;
  error: string | null;
}

const initialState: OrderState = {
  orders: [],
  loading: false,
  error: null,
};

const store = createStore<OrderState>(initialState);

export const orderStore = {
  ...store,

  /**
   * Load all orders from service
   */
  async loadOrders() {
    store.setState({ loading: true, error: null });
    try {
      const orders = await orderService.getAllOrders();
      store.setState({ orders, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load orders",
        loading: false,
      });
    }
  },

  /**
   * Add a new order
   * The order creation logic will automatically calculate productionStatus and rawMaterialStatus
   */
  async addOrder(order: Omit<ClientOrder, "id" | "productionStatus" | "rawMaterialStatus">) {
    store.setState({ loading: true, error: null });
    try {
      const newOrder = await orderService.createOrder(order);
      store.setState({
        orders: [...store.getState().orders, newOrder],
        loading: false,
      });
      return newOrder;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create order",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update an existing order
   */
  async updateOrder(orderId: string, updates: Partial<ClientOrder>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedOrder = await orderService.updateOrder(orderId, updates);
      store.setState({
        orders: store.getState().orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        loading: false,
      });
      return updatedOrder;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update order",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Delete an order
   */
  async deleteOrder(orderId: string) {
    store.setState({ loading: true, error: null });
    try {
      await orderService.deleteOrder(orderId);
      store.setState({
        orders: store.getState().orders.filter((o) => o.id !== orderId),
        loading: false,
      });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to delete order",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Get order by ID from state
   */
  getOrderById(orderId: string): ClientOrder | undefined {
    return store.getState().orders.find((o) => o.id === orderId);
  },
};

