import { User } from "@/domain/models";
import * as userService from "@/services/userService";
import { createStore } from "./store";

interface UserState {
  users: User[];
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  users: [],
  loading: false,
  error: null,
};

const store = createStore<UserState>(initialState);

export const userStore = {
  ...store,

  /**
   * Load all users
   */
  async loadUsers() {
    store.setState({ loading: true, error: null });
    try {
      const users = await userService.getUsers();
      store.setState({ users, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load users",
        loading: false,
      });
    }
  },

  /**
   * Add a new user
   */
  async addUser(user: Omit<User, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newUser = await userService.createUser(user);
      store.setState({
        users: [...store.getState().users, newUser],
        loading: false,
      });
      return newUser;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create user",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update a user
   */
  async updateUser(userId: string, updates: Partial<User>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedUser = await userService.updateUser(userId, updates);
      store.setState({
        users: store.getState().users.map((u) => (u.id === userId ? updatedUser : u)),
        loading: false,
      });
      return updatedUser;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update user",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Activate a user
   */
  async activateUser(userId: string) {
    return this.updateUser(userId, { active: true });
  },

  /**
   * Deactivate a user
   */
  async deactivateUser(userId: string) {
    return this.updateUser(userId, { active: false });
  },
};

