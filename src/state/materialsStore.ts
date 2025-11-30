import { RawMaterial } from "@/domain/models";
import * as materialsService from "@/services/materialsService";
import { createStore } from "./store";

interface MaterialsState {
  materials: RawMaterial[];
  loading: boolean;
  error: string | null;
}

const initialState: MaterialsState = {
  materials: [],
  loading: false,
  error: null,
};

const store = createStore<MaterialsState>(initialState);

export const materialsStore = {
  ...store,

  /**
   * Load all materials
   */
  async loadMaterials() {
    store.setState({ loading: true, error: null });
    try {
      const materials = await materialsService.getMaterials();
      store.setState({ materials, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load materials",
        loading: false,
      });
    }
  },

  /**
   * Add a new material
   */
  async addMaterial(material: Omit<RawMaterial, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newMaterial = await materialsService.createMaterial(material);
      store.setState({
        materials: [...store.getState().materials, newMaterial],
        loading: false,
      });
      return newMaterial;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create material",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update a material
   */
  async updateMaterial(materialId: string, updates: Partial<RawMaterial>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedMaterial = await materialsService.updateMaterial(materialId, updates);
      store.setState({
        materials: store.getState().materials.map((m) => (m.id === materialId ? updatedMaterial : m)),
        loading: false,
      });
      return updatedMaterial;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update material",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Delete a material
   */
  async deleteMaterial(materialId: string) {
    store.setState({ loading: true, error: null });
    try {
      await materialsService.deleteMaterial(materialId);
      store.setState({
        materials: store.getState().materials.filter((m) => m.id !== materialId),
        loading: false,
      });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to delete material",
        loading: false,
      });
      throw error;
    }
  },
};

