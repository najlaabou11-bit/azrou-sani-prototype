import { FinishedProduct, ProductionFormula } from "@/domain/models";
import * as productsService from "@/services/productsService";
import { createStore } from "./store";

interface ProductsState {
  products: FinishedProduct[];
  formulas: ProductionFormula[];
  loading: boolean;
  error: string | null;
}

const initialState: ProductsState = {
  products: [],
  formulas: [],
  loading: false,
  error: null,
};

const store = createStore<ProductsState>(initialState);

export const productsStore = {
  ...store,

  /**
   * Load all products
   */
  async loadProducts() {
    store.setState({ loading: true, error: null });
    try {
      const products = await productsService.getProducts();
      store.setState({ products, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load products",
        loading: false,
      });
    }
  },

  /**
   * Load all production formulas
   */
  async loadFormulas() {
    store.setState({ loading: true, error: null });
    try {
      const formulas = await productsService.getAllProductionFormulas();
      store.setState({ formulas, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load formulas",
        loading: false,
      });
    }
  },

  /**
   * Add a new product
   */
  async addProduct(product: Omit<FinishedProduct, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newProduct = await productsService.createProduct(product);
      store.setState({
        products: [...store.getState().products, newProduct],
        loading: false,
      });
      return newProduct;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create product",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update a product
   */
  async updateProduct(productId: string, updates: Partial<FinishedProduct>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedProduct = await productsService.updateProduct(productId, updates);
      store.setState({
        products: store.getState().products.map((p) => (p.id === productId ? updatedProduct : p)),
        loading: false,
      });
      return updatedProduct;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update product",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Upsert production formula
   */
  async upsertFormula(formula: ProductionFormula) {
    store.setState({ loading: true, error: null });
    try {
      const updatedFormula = await productsService.upsertProductionFormula(formula);
      const existingIndex = store.getState().formulas.findIndex((f) => f.productId === formula.productId);
      if (existingIndex >= 0) {
        store.setState({
          formulas: store.getState().formulas.map((f, i) => (i === existingIndex ? updatedFormula : f)),
          loading: false,
        });
      } else {
        store.setState({
          formulas: [...store.getState().formulas, updatedFormula],
          loading: false,
        });
      }
      return updatedFormula;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to upsert formula",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update production formula
   */
  async updateFormula(productId: string, updates: Partial<ProductionFormula>) {
    store.setState({ loading: true, error: null });
    try {
      const { supabase } = await import("@/lib/supabase");
      
      // Convert domain model updates to database format
      const dbUpdates: any = {};
      if (updates.cementKgPerUnit !== undefined) dbUpdates.cement = updates.cementKgPerUnit;
      if (updates.sandM3PerUnit !== undefined) dbUpdates.sand = updates.sandM3PerUnit;
      if (updates.gravelM3PerUnit !== undefined) dbUpdates.gravel = updates.gravelM3PerUnit;
      if (updates.waterLPerUnit !== undefined) dbUpdates.water = updates.waterLPerUnit;
      if (updates.petrolLPerUnit !== undefined) dbUpdates.petrol = updates.petrolLPerUnit;

      const { error } = await supabase
        .from("formulas")
        .update(dbUpdates)
        .eq("product_id", productId);

      if (error) {
        throw new Error(error.message || "Failed to update formula");
      }

      // Reload formulas
      await this.loadFormulas();
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update formula",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Delete production formula
   */
  async deleteFormula(productId: string) {
    store.setState({ loading: true, error: null });
    try {
      const { supabase } = await import("@/lib/supabase");
      
      const { error } = await supabase
        .from("formulas")
        .delete()
        .eq("product_id", productId);

      if (error) {
        throw new Error(error.message || "Failed to delete formula");
      }

      // Reload formulas
      await this.loadFormulas();
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to delete formula",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Create production formula
   */
  async createFormula(formula: ProductionFormula) {
    store.setState({ loading: true, error: null });
    try {
      const { supabase } = await import("@/lib/supabase");
      
      const { error } = await supabase
        .from("formulas")
        .insert({
          product_id: formula.productId,
          cement: formula.cementKgPerUnit,
          sand: formula.sandM3PerUnit,
          gravel: formula.gravelM3PerUnit,
          water: formula.waterLPerUnit,
          petrol: formula.petrolLPerUnit,
        });

      if (error) {
        throw new Error(error.message || "Failed to create formula");
      }

      // Reload formulas
      await this.loadFormulas();
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create formula",
        loading: false,
      });
      throw error;
    }
  },
};

