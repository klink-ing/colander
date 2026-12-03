import type { Temporal } from "@js-temporal/polyfill";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useCalendarStable, useCalendarState } from "./calendar-context";
import { GridContext, WeekDataContext } from "./context";
import {
  computeDayCellState,
  dayCellStateEqual,
  type DayCellInputs,
  type DayCellState,
} from "./day-cell-state";
import { createStore, useIsoLayoutEffect, useStoreSelector } from "./store";
import type { Store } from "./store";
import { useViewContext, useViewStable, useViewState } from "./view-context";

/** Everything a day cell's state is derived from, apart from its own position. */
interface DayCellStoreState {
  inputs: Omit<DayCellInputs, "orientation">;
  viewType: "month" | "weeks";
  /** The month a cell outside a multi-month grid belongs to. */
  viewMonth: { year: number; month: number };
  weekStartDay: number;
}

type MonthKey = { year: number; month: number };

/** @internal The view's day-cell store. Its identity never changes. */
export const DayCellStoreContext =
  createContext<Store<DayCellStoreState> | null>(null);

/**
 * Publishes the calendar and view state that day cells derive from. Cells
 * subscribe per date, so a change re-renders only the cells it affects instead
 * of every cell under a context.
 *
 * The store is seeded on the first render and updated only after a change
 * commits, never during render: a render React discards (a suspended
 * transition) must not leak into cells that re-render meanwhile. Cells that
 * render in the same pass as a change read the previous state first, then
 * re-render from the layout effect before the browser paints.
 */
export function DayCellStoreProvider(props: { children?: React.ReactNode }) {
  const {
    disabled,
    isDateDisabled,
    selectionMode,
    temporal: T,
    today,
    weekStartDay,
  } = useCalendarStable();
  const { selectedDates, rangeStart, rangeEnd, previewStart, previewEnd } =
    useCalendarState();
  const { viewType, focusedDate, tabTargetDate } = useViewContext();
  const { rootState, currentDateTime } = useViewState();
  const { outsideDays } = useViewStable();
  const todayKey = today().toString();
  const { year, month } = currentDateTime;

  const snapshot = useMemo<DayCellStoreState>(
    () => ({
      inputs: {
        T,
        today: T.PlainDate.from(todayKey),
        rootState,
        selectionMode,
        selectedDates,
        rangeStart,
        rangeEnd,
        previewStart,
        previewEnd,
        disabled,
        isDateDisabled,
        focusedDate,
        tabTargetDate,
        outsideDays,
      },
      viewType,
      viewMonth: { year, month },
      weekStartDay,
    }),
    [
      T,
      todayKey,
      rootState,
      selectionMode,
      selectedDates,
      rangeStart,
      rangeEnd,
      previewStart,
      previewEnd,
      disabled,
      isDateDisabled,
      focusedDate,
      tabTargetDate,
      outsideDays,
      viewType,
      year,
      month,
      weekStartDay,
    ],
  );

  const [store] = useState(() => createStore(snapshot));
  useIsoLayoutEffect(() => store.set(snapshot), [store, snapshot]);

  return (
    <DayCellStoreContext.Provider value={store}>
      {props.children}
    </DayCellStoreContext.Provider>
  );
}

/**
 * Hands `state` to render functions with `root` as a non-enumerable getter
 * that calls `onReadRoot`. Base UI's data-attribute pass only walks
 * enumerable keys, so `root` counts as read only when user code reads it.
 */
function withLazyRoot(
  state: DayCellState,
  onReadRoot: () => void,
): DayCellState {
  const { root, ...rest } = state;
  return Object.defineProperty(rest, "root", {
    get() {
      onReadRoot();
      return root;
    },
    enumerable: false,
  }) as DayCellState;
}

/**
 * Subscribes to one day cell's state. The cell re-renders only when a field
 * it renders changes; `root` joins that comparison once a render function has
 * read `state.root`, so cells that never read it ignore focus and selection
 * changes elsewhere in the grid.
 */
export function useDayCellState(
  date: Temporal.PlainDate,
  columnIndex?: number,
  gridMonth?: MonthKey,
): DayCellState {
  const store = useContext(DayCellStoreContext);
  if (!store) {
    throw new Error("Day cells must be used inside MonthView or WeeksView.");
  }
  const { orientation } = useContext(GridContext);
  const readsRoot = useRef(false);

  const select = useCallback(
    (s: DayCellStoreState): DayCellState => {
      const daysInWeek = date.daysInWeek;
      return computeDayCellState(
        date,
        {
          columnIndex:
            columnIndex ??
            ((date.dayOfWeek % daysInWeek) - s.weekStartDay + daysInWeek) %
              daysInWeek,
          // A weeks view has no "current month": each cell is in its own.
          month:
            s.viewType === "weeks"
              ? { year: date.year, month: date.month }
              : (gridMonth ?? s.viewMonth),
        },
        { ...s.inputs, orientation },
      );
    },
    [date, columnIndex, gridMonth, orientation],
  );

  const isEqual = useCallback(
    (a: DayCellState, b: DayCellState) =>
      a.date === b.date &&
      a.columnIndex === b.columnIndex &&
      a.orientation === b.orientation &&
      dayCellStateEqual(a, b) &&
      (!readsRoot.current || a.root === b.root),
    [],
  );

  const state = useStoreSelector(store, select, isEqual);
  return useMemo(
    () =>
      withLazyRoot(state, () => {
        readsRoot.current = true;
      }),
    [state],
  );
}

/** Like {@link useDayCellState}, taking the grid month from the enclosing week. */
export function useStandaloneDayCellState(
  date: Temporal.PlainDate,
): DayCellState {
  const weekData = useContext(WeekDataContext);
  return useDayCellState(date, undefined, weekData?.gridMonth);
}
