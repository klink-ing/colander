import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { useSyncExternalStoreWithSelector } from "use-sync-external-store/shim/with-selector";

/** A minimal external store. `set` replaces the state and notifies. */
export interface Store<T> {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (next) => {
      if (Object.is(state, next)) return;
      state = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** `useLayoutEffect` in the browser, `useEffect` on the server (no warning). */
export const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Subscribes to the slice of `store` that `select` picks. The component
 * re-renders only when `isEqual` says the slice changed; otherwise the
 * previously returned slice is handed back, keeping its identity.
 */
export function useStoreSelector<T, S>(
  store: Store<T>,
  select: (state: T) => S,
  isEqual: (a: S, b: S) => boolean,
): S {
  return useSyncExternalStoreWithSelector(
    store.subscribe,
    store.get,
    store.get,
    select,
    isEqual,
  );
}

/**
 * Returns a function with a stable identity that always calls the latest
 * `fn`, so contexts holding it don't change when its closure does. Call it
 * from event handlers and effects, not during render.
 */
export function useStableCallback<A extends unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  const latest = useRef(fn);
  // Insertion effects run before every layout effect, so no effect in the
  // tree can call a stale `fn`.
  useInsertionEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
