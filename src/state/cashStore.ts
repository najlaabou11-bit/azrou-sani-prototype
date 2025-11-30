import { CashMovement } from "@/domain/models";
import * as cashService from "@/services/cashService";
import { createStore } from "./store";

interface CashState {
  movements: CashMovement[];
  loading: boolean;
  error: string | null;
}

const initialState: CashState = {
  movements: [],
  loading: false,
  error: null,
};

const store = createStore<CashState>(initialState);

export const cashStore = {
  ...store,

  /**
   * Load all cash movements
   */
  async loadMovements() {
    store.setState({ loading: true, error: null });
    try {
      const movements = await cashService.getCashMovements();
      store.setState({ movements, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load cash movements",
        loading: false,
      });
    }
  },

  /**
   * Add a new cash movement
   */
  async addMovement(movement: Omit<CashMovement, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newMovement = await cashService.createCashMovement(movement);
      store.setState({
        movements: [...store.getState().movements, newMovement],
        loading: false,
      });
      return newMovement;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create cash movement",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update a cash movement
   */
  async updateMovement(movementId: string, updates: Partial<CashMovement>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedMovement = await cashService.updateCashMovement(movementId, updates);
      store.setState({
        movements: store.getState().movements.map((m) => (m.id === movementId ? updatedMovement : m)),
        loading: false,
      });
      return updatedMovement;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update cash movement",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Delete a cash movement
   */
  async deleteMovement(movementId: string) {
    store.setState({ loading: true, error: null });
    try {
      await cashService.deleteCashMovement(movementId);
      store.setState({
        movements: store.getState().movements.filter((m) => m.id !== movementId),
        loading: false,
      });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to delete cash movement",
        loading: false,
      });
      throw error;
    }
  },
};

