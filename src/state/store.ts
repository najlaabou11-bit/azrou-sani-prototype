/**
 * Simple custom store pattern for global state management
 * Alternative to Zustand - lightweight and dependency-free
 */

type Listener<T> = (state: T) => void;
type Unsubscribe = () => void;

export interface Store<T> {
  getState: () => T;
  setState: (partial: Partial<T> | ((state: T) => T)) => void;
  subscribe: (listener: Listener<T>) => Unsubscribe;
}

/**
 * Create a simple store with getState, setState, and subscribe
 */
export function createStore<T extends Record<string, any>>(
  initialState: T
): Store<T> {
  let state = { ...initialState };
  const listeners = new Set<Listener<T>>();

  const getState = (): T => {
    return state;
  };

  const setState = (partial: Partial<T> | ((state: T) => T)): void => {
    const nextState = typeof partial === "function" ? partial(state) : { ...state, ...partial };
    state = nextState;
    listeners.forEach((listener) => listener(state));
  };

  const subscribe = (listener: Listener<T>): Unsubscribe => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    getState,
    setState,
    subscribe,
  };
}

/**
 * React hook factory for using stores in components
 * Returns a tuple [state, setState, subscribe]
 */
export function createStoreHook<T extends Record<string, any>>(store: Store<T>) {
  return (): [T, Store<T>["setState"]] => {
    // This is a placeholder - in React, you'd use useState/useEffect
    // For now, we'll just return the store methods
    return [store.getState(), store.setState];
  };
}

