import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";

/**
 * A minimal external store. `replace` swaps the state without notifying, so
 * an owner can publish during render and call `notify` once it commits.
 */
export interface Store<T> {
  get: () => T;
  replace: (next: T) => void;
  notify: () => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    replace: (next) => {
      state = next;
    },
    notify: () => {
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
  // The last slice this component committed, so a recreated `select` that
  // yields an equal slice still returns the committed object.
  const committed = useRef<{ value: S } | null>(null);

  const getSelection = useMemo(() => {
    let memo: { state: T; selection: S } | null = null;
    return () => {
      const state = store.get();
      if (memo && Object.is(memo.state, state)) return memo.selection;
      const next = select(state);
      const prev = memo ? { value: memo.selection } : committed.current;
      const selection = prev && isEqual(prev.value, next) ? prev.value : next;
      memo = { state, selection };
      return selection;
    };
  }, [store, select, isEqual]);

  const selection = useSyncExternalStore(
    store.subscribe,
    getSelection,
    getSelection,
  );

  useIsoLayoutEffect(() => {
    committed.current = { value: selection };
  }, [selection]);

  return selection;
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
