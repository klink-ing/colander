import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { Temporal as TemporalPoly } from "@js-temporal/polyfill";
import {
  createContext,
  forwardRef,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useCalendarStable } from "./calendar-context";
import { WeekDataContext, DayCellDataContext } from "./context";
import type { DayCellState } from "./day-cell-state";
import { useDayCellState, useStandaloneDayCellState } from "./day-cell-store";
import { MonthViewStateContext } from "./month-view-context";
import type { StateAttributesMapping } from "./types";
import type {
  DayCellTemplateProps,
  DayButtonProps,
  DayCellTemplateState,
} from "./types";
import { shouldMoveDomFocus } from "./utils";
import { useViewStable } from "./view-context";

export const dayStateAttributesMapping = {
  root: () => null,
  date: (v: TemporalPoly.PlainDate) =>
    v ? { "data-date": v.toString() } : null,
  columnIndex: () => null,
  orientation: (v) => (v ? { "data-orientation": v } : null),
  selected: (v) => (v ? { "data-selected": "" } : null),
  today: (v) => (v ? { "data-today": "" } : null),
  disabled: (v) => (v ? { "data-disabled": "" } : null),
  outsideMonth: (v) => (v ? { "data-outside-month": "" } : null),
  hidden: (v) => (v ? { "data-hidden": "" } : null),
  focused: (v) => (v ? { "data-focused": "" } : null),
  rangeStart: (v) => (v ? { "data-range-start": "" } : null),
  rangeEnd: (v) => (v ? { "data-range-end": "" } : null),
  rangeBoundary: (v) => (v ? { "data-range-boundary": "" } : null),
  inRange: (v) => (v ? { "data-in-range": "" } : null),
  rangeIndex: (v) => (v !== false ? { "data-range-index": String(v) } : null),
  rangeLength: (v) => (v !== false ? { "data-range-length": String(v) } : null),
  rangeHasStart: (v) => (v ? { "data-range-has-start": "" } : null),
  rangeHasEnd: (v) => (v ? { "data-range-has-end": "" } : null),
  rangePreviewStart: (v) => (v ? { "data-range-preview-start": "" } : null),
  rangePreviewEnd: (v) => (v ? { "data-range-preview-end": "" } : null),
  rangePreviewBoundary: (v) =>
    v ? { "data-range-preview-boundary": "" } : null,
  rangePreviewInRange: (v) =>
    v ? { "data-range-preview-in-range": "" } : null,
  rangePreviewIndex: (v) =>
    v !== false ? { "data-range-preview-index": String(v) } : null,
  rangePreviewLength: (v) =>
    v !== false ? { "data-range-preview-length": String(v) } : null,
  rangePreviewHasStart: (v) =>
    v ? { "data-range-preview-has-start": "" } : null,
  rangePreviewHasEnd: (v) => (v ? { "data-range-preview-has-end": "" } : null),
} as const satisfies StateAttributesMapping<DayCellTemplateState>;

/** @internal The enclosing day cell's state, read by its `DayButton`. */
const DayCellStateContext = createContext<DayCellState | null>(null);

type MonthKey = { year: number; month: number };

/** Props for the memoized DayCellInstance. */
interface DayCellInstanceProps {
  render?: DayCellTemplateProps["render"];
  date: TemporalPoly.PlainDate;
  columnIndex?: number | undefined;
  gridMonth?: MonthKey | undefined;
  children?: React.ReactNode;
  [key: string]: unknown;
}

function DayCellInstanceFn(props: DayCellInstanceProps) {
  const { render, date, columnIndex, gridMonth, children, ...otherProps } =
    props;

  const derived = useDayCellState(date, columnIndex, gridMonth);
  const state = derived as unknown as DayCellTemplateState;

  const defaultProps: Record<string, unknown> = state.hidden
    ? {
        role: "gridcell",
        "aria-hidden": true,
        children: null,
      }
    : {
        role: "gridcell",
        "aria-selected": state.selected || undefined,
        "aria-disabled": state.disabled || undefined,
        children: children ?? <DayButton />,
      };

  const cell = useRender({
    defaultTagName: "td",
    render,
    ref: [],
    state,
    stateAttributesMapping: dayStateAttributesMapping,
    props: mergeProps<"td">(defaultProps, otherProps),
  });

  const outsideDisabled =
    state.hidden || (state.outsideMonth && state.disabled);
  const cellData = useMemo(
    () => ({ date, columnIndex, outsideDisabled }),
    [date, columnIndex, outsideDisabled],
  );

  return (
    <DayCellDataContext.Provider value={cellData}>
      <DayCellStateContext.Provider value={derived}>
        {cell}
      </DayCellStateContext.Provider>
    </DayCellDataContext.Provider>
  );
}

/**
 * Shallow-compares the arbitrary pass-through props (className, style, event
 * handlers, data-*, …) that day-cell components spread onto their element.
 * The explicitly-handled keys (compared separately) are skipped, as is
 * `children` — a fresh React element every render, never usefully comparable.
 */
function passThroughPropsEqual(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
  handledKeys: ReadonlySet<string>,
): boolean {
  const prevKeys = Object.keys(prev).filter((k) => !handledKeys.has(k));
  const nextKeys = Object.keys(next).filter((k) => !handledKeys.has(k));
  if (prevKeys.length !== nextKeys.length) return false;
  for (const key of prevKeys) {
    if (prev[key] !== next[key]) return false;
  }
  return true;
}

const DAY_CELL_HANDLED_KEYS: ReadonlySet<string> = new Set([
  "render",
  "date",
  "columnIndex",
  "gridMonth",
  "children",
]);

const DAY_BUTTON_HANDLED_KEYS: ReadonlySet<string> = new Set([
  "render",
  "date",
  "children",
  "_state",
]);

/**
 * Whether a day cell can skip a parent re-render. Its own state comes from
 * the store, so only props are compared here.
 */
export function dayCellInstancePropsAreEqual(
  prev: DayCellInstanceProps,
  next: DayCellInstanceProps,
): boolean {
  return (
    prev.date === next.date &&
    prev.render === next.render &&
    prev.columnIndex === next.columnIndex &&
    prev.gridMonth === next.gridMonth &&
    passThroughPropsEqual(prev, next, DAY_CELL_HANDLED_KEYS)
  );
}

const DayCellInstance = memo(
  DayCellInstanceFn,
  dayCellInstancePropsAreEqual,
) as typeof DayCellInstanceFn;

/** The cells of a whole month, for a `DayCellTemplate` outside any week row. */
function MonthDayCells(props: Omit<DayCellTemplateProps, "date">) {
  const monthState = useContext(MonthViewStateContext);
  const days = monthState?.weeks.flat() ?? [];
  return (
    <>
      {days.map((day) => (
        <DayCellInstance key={day.toString()} {...props} date={day} />
      ))}
    </>
  );
}

/**
 * Renders one `<td role="gridcell">` per day. Exposes data-attributes for
 * `selected`, `today`, `disabled`, `outside-month`, `focused`,
 * `range-start`, `range-end`, `range-boundary`, `in-range`, and `date`.
 *
 * When used inside a {@link WeekTemplate}, iterates over that week's days.
 * An explicit `date` prop renders a single cell.
 */
export function DayCellTemplate(props: DayCellTemplateProps) {
  const { date: dateProp, ...restProps } = props;
  const weekData = useContext(WeekDataContext);

  if (dateProp) {
    return (
      <DayCellInstance
        {...restProps}
        date={dateProp}
        gridMonth={weekData?.gridMonth}
      />
    );
  }

  if (!weekData) return <MonthDayCells {...restProps} />;

  return (
    <>
      {weekData.days.map((day, i) => (
        <DayCellInstance
          key={day.toString()}
          {...restProps}
          date={day}
          columnIndex={i}
          gridMonth={weekData.gridMonth}
        />
      ))}
    </>
  );
}

/** Props for the memoized DayButtonInstance. */
interface DayButtonInnerProps {
  render?: DayButtonProps["render"];
  date: TemporalPoly.PlainDate;
  _state: DayCellState;
  [key: string]: unknown;
}

function DayButtonInnerFn(
  props: DayButtonInnerProps,
  ref: React.ForwardedRef<HTMLButtonElement>,
) {
  const { render, date, _state, ...otherProps } = props;
  const { onSelect, locale, readOnly, setHoveredDate } = useCalendarStable();
  const { gridFocusedRef, setFocusedDate } = useViewStable();

  const internalRef = useRef<HTMLButtonElement>(null);

  const isHidden = _state.hidden;
  const isFocused = _state.focused;
  const isTabTarget = _state.isTabTarget;
  const isDisabled = _state.disabled;

  useEffect(() => {
    if (
      shouldMoveDomFocus(isFocused, gridFocusedRef.current) &&
      internalRef.current
    ) {
      internalRef.current.focus();
    }
  }, [isFocused, gridFocusedRef]);

  const state = _state as unknown as DayCellTemplateState;

  const defaultProps: Record<string, unknown> = isHidden
    ? {}
    : {
        type: "button",
        tabIndex: isTabTarget ? 0 : -1,
        disabled: isDisabled,
        "aria-disabled": readOnly || undefined,
        "aria-label": date.toLocaleString(locale, {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
        date: date.toString(),
        onClick: () => {
          setFocusedDate(date);
          onSelect(date);
        },
        onPointerEnter: () => {
          if (!isHidden && !isDisabled) setHoveredDate(date);
        },
        children: date.day,
      };

  return useRender(
    isHidden
      ? {}
      : {
          defaultTagName: "button",
          render,
          ref: ref ? [ref, internalRef] : [internalRef],
          state,
          stateAttributesMapping: dayStateAttributesMapping,
          props: mergeProps<"button">(defaultProps, otherProps),
        },
  );
}

export function dayButtonInnerPropsAreEqual(
  prev: DayButtonInnerProps,
  next: DayButtonInnerProps,
): boolean {
  return (
    prev.date === next.date &&
    prev.render === next.render &&
    prev._state === next._state &&
    passThroughPropsEqual(prev, next, DAY_BUTTON_HANDLED_KEYS)
  );
}

// The `as any` casts are needed because DayButtonInnerProps uses an index
// signature (`[key: string]: unknown`) which conflicts with forwardRef's
// internal `Omit<Props, "ref">` type transformation.
const DayButtonInner = memo(
  forwardRef(DayButtonInnerFn as any) as any,
  dayButtonInnerPropsAreEqual as any,
) as unknown as (
  props: DayButtonInnerProps & React.RefAttributes<HTMLButtonElement>,
) => React.ReactElement | null;

/**
 * Interactive `<button>` inside a day cell. Handles click-to-select,
 * roving tabindex, and imperative focus on keyboard navigation.
 *
 * Must be used inside a {@link DayCellTemplate} or given an explicit `date` prop.
 */
function DayButtonFn(
  props: DayButtonProps,
  ref: React.ForwardedRef<HTMLButtonElement>,
) {
  const { date: dateProp, ...restProps } = props;
  const cellState = useContext(DayCellStateContext);
  const cellData = useContext(DayCellDataContext);

  // Inside a cell for the same date, reuse the cell's state.
  if (cellState && (!dateProp || dateProp.equals(cellState.date))) {
    return (
      <DayButtonInner
        {...restProps}
        ref={ref}
        date={cellState.date}
        _state={cellState}
      />
    );
  }

  const resolvedDate = dateProp ?? cellData?.date;
  if (resolvedDate) {
    return <StandaloneDayButton {...restProps} ref={ref} date={resolvedDate} />;
  }

  throw new Error(
    "DayButton must be used inside DayCellTemplate or receive an explicit date prop.",
  );
}

export const DayButton = forwardRef(DayButtonFn) as (
  props: DayButtonProps & React.RefAttributes<HTMLButtonElement>,
) => React.ReactElement | null;

/** A `DayButton` outside any day cell: subscribes to its own date's state. */
function StandaloneDayButtonFn(
  props: Omit<DayButtonProps, "date"> & { date: TemporalPoly.PlainDate },
  ref: React.ForwardedRef<HTMLButtonElement>,
) {
  const { date, ...restProps } = props;
  const state = useStandaloneDayCellState(date);

  return <DayButtonInner {...restProps} ref={ref} date={date} _state={state} />;
}

const StandaloneDayButton = forwardRef(StandaloneDayButtonFn) as (
  props: Omit<DayButtonProps, "date"> & {
    date: TemporalPoly.PlainDate;
  } & React.RefAttributes<HTMLButtonElement>,
) => React.ReactElement | null;
