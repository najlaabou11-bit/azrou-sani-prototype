import { ProductionRequest } from "@/domain/models";
import { ProductionBatch } from "@/domain/types/production";
import * as productionService from "@/services/productionService";
import { createStore } from "./store";

interface ProductionState {
  requests: ProductionRequest[];
  batches: ProductionBatch[];
  loading: boolean;
  error: string | null;
}

const initialState: ProductionState = {
  requests: [],
  batches: [],
  loading: false,
  error: null,
};

const store = createStore<ProductionState>(initialState);

export const productionStore = {
  ...store,

  /**
   * Load all production requests
   */
  async loadRequests() {
    store.setState({ loading: true, error: null });
    try {
      const requests = await productionService.getProductionRequests();
      store.setState({ requests, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load production requests",
        loading: false,
      });
    }
  },

  /**
   * Load all production batches
   */
  async loadBatches() {
    store.setState({ loading: true, error: null });
    try {
      const batches = await productionService.getProductionBatches();
      store.setState({ batches, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load production batches",
        loading: false,
      });
    }
  },

  /**
   * Create a production request
   */
  async createRequest(request: Omit<ProductionRequest, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newRequest = await productionService.createProductionRequest(request);
      store.setState({
        requests: [...store.getState().requests, newRequest],
        loading: false,
      });
      return newRequest;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create production request",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Create manual production
   */
  async createManualProduction(productId: string, plannedQty: number, clientOrderId?: string | null) {
    // Debug log
    console.debug("[STORE_CREATE_PROD] Input:", {
      orderId: clientOrderId,
      productId,
      plannedQty,
    });

    store.setState({ loading: true, error: null });
    try {
      const batch = await productionService.manualProduction(productId, plannedQty, clientOrderId);
      
      // Debug log after creation
      console.debug("[STORE_CREATE_PROD] Batch created:", {
        batchId: batch.id,
        orderId: clientOrderId,
        status: batch.status,
        plannedQty: batch.plannedQty,
      });

      store.setState({
        batches: [...store.getState().batches, batch],
        loading: false,
      });
      return batch;
    } catch (error) {
      console.error("[STORE_CREATE_PROD] Error:", {
        orderId: clientOrderId,
        productId,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create manual production",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update production batch
   */
  async updateBatch(batchId: string, updates: Partial<ProductionBatch>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedBatch = await productionService.updateProductionBatch(batchId, updates);
      store.setState({
        batches: store.getState().batches.map((b) => (b.id === batchId ? updatedBatch : b)),
        loading: false,
      });
      return updatedBatch;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update batch",
        loading: false,
      });
      throw error;
    }
  },
};

