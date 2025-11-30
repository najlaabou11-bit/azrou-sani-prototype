import { createStore } from "./store";
import * as stockService from "@/services/stockService";

interface StockState {
  stockLevels: any[];         
  finishedGoods: any[];
  rawMaterials: any[];
  loading: boolean;
  error: string | null;
}

const initialState: StockState = {
  stockLevels: [],       
  finishedGoods: [],
  rawMaterials: [],
  loading: false,
  error: null,
};

const store = createStore<StockState>(initialState);

export const stockStore = {
  ...store,

  /**
   * Load ALL stock (finished goods + raw materials)
   */
  async loadStockLevels() {
    store.setState({ loading: true, error: null });

    try {
      const result = await stockService.getStockLevels();

      // ADD: Console logs to debug what's really being returned
      console.log("📦 stockService.getStockLevels() returned:", result);

      // If the service already returns a flat array, store it directly
      if (Array.isArray(result)) {
        console.log("📦 Detected flat array. Storing stockLevels directly.");
        store.setState({
          stockLevels: result,
          finishedGoods: result.filter(r => r.itemType === "finished"),
          rawMaterials: result.filter(r => r.itemType === "raw"),
          loading: false,
        });
        return;
      }

      // Otherwise, assume the old format { finishedGoods, rawMaterials }
      const { finishedGoods = [], rawMaterials = [] } = result || {};

      console.log("📦 finishedGoods:", finishedGoods);
      console.log("📦 rawMaterials:", rawMaterials);

      const combined = [
        ...finishedGoods.map(item => ({ ...item, itemType: "finished" })),
        ...rawMaterials.map(item => ({ ...item, itemType: "raw" })),
      ];

      console.log("📦 Combined stockLevels:", combined);

      store.setState({
        finishedGoods,
        rawMaterials,
        stockLevels: combined,
        loading: false,
      });

    } catch (error) {
      console.error("❌ Error loading stock levels:", error);

      store.setState({
        error: error instanceof Error ? error.message : "Failed to load stock levels",
        loading: false,
      });
    }
  },

  /**
   * Update ONE stock item
   */
  async updateStockLevel(itemId: string, updates: any) {
    store.setState({ loading: true, error: null });

    try {
      await stockService.updateStockLevel(itemId, updates);

      const result = await stockService.getStockLevels();

      console.log("📦 After update → new stockLevels:", result);

      if (Array.isArray(result)) {
        store.setState({
          stockLevels: result,
          finishedGoods: result.filter(r => r.itemType === "finished"),
          rawMaterials: result.filter(r => r.itemType === "raw"),
          loading: false,
        });
        return;
      }

      const { finishedGoods = [], rawMaterials = [] } = result || {};

      const combined = [
        ...finishedGoods.map(item => ({ ...item, itemType: "finished" })),
        ...rawMaterials.map(item => ({ ...item, itemType: "raw" })),
      ];

      store.setState({
        finishedGoods,
        rawMaterials,
        stockLevels: combined,
        loading: false,
      });

    } catch (error) {
      console.error("❌ Failed to update stock:", error);

      store.setState({
        error:
          error instanceof Error
            ? error.message
            : "Failed to update stock level",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Get item by ID (raw or finished)
   */
  getStockLevelByItemId(itemId: string) {
    return store.getState().stockLevels.find(i => i.id === itemId);
  },
};
