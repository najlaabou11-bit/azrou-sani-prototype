import { SupplierOrder, Supplier } from "@/domain/models";
import * as supplierOrderService from "@/services/supplierOrderService";
import { createStore } from "./store";

interface SupplierOrderState {
  supplierOrders: SupplierOrder[];
  suppliers: Supplier[];
  loading: boolean;
  error: string | null;
}

const initialState: SupplierOrderState = {
  supplierOrders: [],
  suppliers: [],
  loading: false,
  error: null,
};

const store = createStore<SupplierOrderState>(initialState);

export const supplierOrderStore = {
  ...store,

  /**
   * Load all supplier orders
   */
  async loadOrders() {
    store.setState({ loading: true, error: null });
    try {
      const orders = await supplierOrderService.getSupplierOrders();
      store.setState({ supplierOrders: orders, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load supplier orders",
        loading: false,
      });
    }
  },

  /**
   * Load all suppliers
   */
  async loadSuppliers() {
    try {
      const suppliers = await supplierOrderService.getSuppliers();
      store.setState({ suppliers });
    } catch (error) {
      console.error("Failed to load suppliers:", error);
    }
  },

  /**
   * Create a new supplier order
   */
  async createOrder(
    order: Omit<SupplierOrder, "id" | "createdAt" | "updatedAt" | "defectiveQuantity" | "netReceived">
  ) {
    store.setState({ loading: true, error: null });
    try {
      const newOrder = await supplierOrderService.createSupplierOrder(order);
      store.setState({
        supplierOrders: [...store.getState().supplierOrders, newOrder],
        loading: false,
      });
      return newOrder;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create supplier order",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Mark order as delivered
   */
  async markDelivered(orderId: string) {
    store.setState({ loading: true, error: null });
    try {
      const updatedOrder = await supplierOrderService.markAsDelivered(orderId);
      store.setState({
        supplierOrders: store.getState().supplierOrders.map((o) =>
          o.id === orderId ? updatedOrder : o
        ),
        loading: false,
      });

      try {
        // best-effort: ensure billing entry exists for this order
        supplierOrderService.createBillingEntryForSupplierOrderId(orderId).catch((e) => {
          console.warn("[supplierOrderStore] createBillingEntryForSupplierOrderId failed:", e);
        });
      } catch (e) {
        // ignore
      }

      return updatedOrder;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to mark order as delivered",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Validate quality inspection
   */
  async validateQuality(orderId: string, defectiveQuantity: number) {
    store.setState({ loading: true, error: null });
    try {
      const updatedOrder = await supplierOrderService.applyQualityInspection(orderId, defectiveQuantity);
      store.setState({
        supplierOrders: store.getState().supplierOrders.map((o) =>
          o.id === orderId ? updatedOrder : o
        ),
        loading: false,
      });

      try {
        supplierOrderService.createBillingEntryForSupplierOrderId(orderId).catch((e) => {
          console.warn("[supplierOrderStore] createBillingEntryForSupplierOrderId failed:", e);
        });
      } catch (e) {
        // ignore
      }

      return updatedOrder;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to validate quality inspection",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Get pending deliveries
   */
  async loadPendingDeliveries() {
    store.setState({ loading: true, error: null });
    try {
      const orders = await supplierOrderService.getPendingDeliveries();
      // Update state with pending deliveries, but keep other orders
      const currentOrders = store.getState().supplierOrders;
      const updatedOrders = [...currentOrders];
      orders.forEach((order) => {
        const index = updatedOrders.findIndex((o) => o.id === order.id);
        if (index >= 0) {
          updatedOrders[index] = order;
        } else {
          updatedOrders.push(order);
        }
      });
      store.setState({ supplierOrders: updatedOrders, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load pending deliveries",
        loading: false,
      });
    }
  },

  /**
   * Get pending quality checks
   */
  async loadPendingQualityChecks() {
    store.setState({ loading: true, error: null });
    try {
      const orders = await supplierOrderService.getPendingQualityChecks();
      // Update state with pending quality checks
      const currentOrders = store.getState().supplierOrders;
      const updatedOrders = [...currentOrders];
      orders.forEach((order) => {
        const index = updatedOrders.findIndex((o) => o.id === order.id);
        if (index >= 0) {
          updatedOrders[index] = order;
        } else {
          updatedOrders.push(order);
        }
      });
      store.setState({ supplierOrders: updatedOrders, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load pending quality checks",
        loading: false,
      });
    }
  },

  /**
   * Backfill billing entries for all validated supplier orders
   */
  async backfillBillingEntries() {
    store.setState({ loading: true, error: null });
    try {
      const res = await supplierOrderService.backfillBillingReadySupplier();
      // reload orders so UI shows any changes
      await supplierOrderStore.loadOrders();
      store.setState({ loading: false });
      return res;
    } catch (err) {
      store.setState({ loading: false, error: err instanceof Error ? err.message : "Backfill failed" });
      return { inserted: 0 };
    }
  },
};

