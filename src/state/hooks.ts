import { useEffect, useState } from "react";
import type { Store } from "./store";

/**
 * React hook for subscribing to store changes
 * Returns the current state and forces re-render on updates
 */
export function useStore<T>(store: Store<T>): T {
  const [state, setState] = useState<T>(store.getState());

  useEffect(() => {
    const unsubscribe = store.subscribe((newState) => {
      setState(newState);
    });

    // Update state immediately in case it changed between render and effect
    setState(store.getState());

    return unsubscribe;
  }, [store]);

  return state;
}

/**
 * Create a typed hook for a specific store
 */
export function createUseStore<T>(store: Store<T>) {
  return () => useStore(store);
}
