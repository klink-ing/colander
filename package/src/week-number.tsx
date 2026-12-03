import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { forwardRef, useContext, useMemo } from "react";
import { useCalendarStable } from "./calendar-context";
import { WeekDataContext } from "./context";
import type { StateAttributesMapping } from "./types";
import type {
  WeekNumberCellState,
  WeekNumberCellProps,
  WeekNumberHeaderState,
  WeekNumberHeaderProps,
  WeekNumberStrategy,
} from "./types";
import { getISOWeekNumber } from "./utils";
import { useViewState } from "./view-context";

const weekNumberCellStateAttributesMapping = {
  root: () => null,
  weekNumber: (v) => ({ "data-week-number": String(v) }),
} as const satisfies StateAttributesMapping<WeekNumberCellState>;

/**
 * Default strategy: ISO 8601, generalized to the week's midpoint day.
 *
 * A week belongs to the year containing the majority of its days, i.e. the
 * year containing its midpoint day (day ⌈N/2⌉ of an N-day week — Thursday
 * for 7-day ISO weeks). The midpoint day of the row is located and its week
 * number computed via {@link getISOWeekNumber}.
 */
const defaultWeekNumberStrategy: WeekNumberStrategy = (weekDays, T) => {
  let midDay = weekDays[0];
  if (midDay === undefined) return 0;
  const midpoint = Math.ceil(midDay.daysInWeek / 2);
  for (const d of weekDays) {
    if (d.dayOfWeek === midpoint) {
      midDay = d;
      break;
    }
  }
  return getISOWeekNumber(midDay, T);
};

function WeekNumberCellFn(
  props: WeekNumberCellProps,
  ref: React.ForwardedRef<HTMLTableCellElement>,
) {
  const { render, getWeekNumber, ...otherProps } = props;
  const weekData = useContext(WeekDataContext);
  const { rootState } = useViewState();
  const { temporal: T } = useCalendarStable();

  const days = weekData?.days ?? [];

  const strategy = getWeekNumber ?? defaultWeekNumberStrategy;
  const weekNumber = useMemo(() => strategy(days, T), [strategy, days, T]);

  const state = useMemo<WeekNumberCellState>(
    () => ({
      root: rootState as unknown as WeekNumberCellState["root"],
      weekNumber,
    }),
    [rootState, weekNumber],
  );

  const defaultProps: Record<string, unknown> = {
    role: "rowheader",
    "aria-label": `Week ${weekNumber}`,
    children: weekNumber,
  };

  return useRender({
    defaultTagName: "td",
    render,
    ref: ref ? [ref] : [],
    state,
    stateAttributesMapping: weekNumberCellStateAttributesMapping,
    props: mergeProps<"td">(defaultProps, otherProps),
  });
}

/**
 * Renders the week number for a week row. Must be used inside a
 * {@link WeekTemplate}. Renders a `<td>` with `role="rowheader"`.
 *
 * ## Week numbering
 *
 * By default, week numbers follow ISO 8601: a week belongs to the year that
 * contains the majority of its days, which is the year containing the week's
 * midpoint day (Thursday for a Monday–Sunday 7-day week), and week 1 is the
 * week containing the year's first midpoint day (equivalently, January 4).
 * This holds regardless of which day the displayed week row starts on.
 *
 * For calendars whose weeks are not 7 days, the default generalizes the same
 * rule: the midpoint is day ⌈N/2⌉ of an N-day week and the week-1 anchor is
 * January (N − ⌈N/2⌉ + 1). Note that no standard defines week numbering for
 * such calendars, so the default is a best-effort extrapolation.
 *
 * Pass `getWeekNumber` to override the numbering entirely (e.g. US-style
 * numbering where week 1 contains January 1, or fiscal-year weeks). It
 * receives the week row's dates in display order plus the calendar's
 * Temporal namespace, and must return the number to display.
 */
export const WeekNumberCell = forwardRef(WeekNumberCellFn) as (
  props: WeekNumberCellProps & React.RefAttributes<HTMLTableCellElement>,
) => React.ReactElement | null;

const weekNumberHeaderStateAttributesMapping = {
  root: () => null,
} as const satisfies StateAttributesMapping<WeekNumberHeaderState>;

function WeekNumberHeaderFn(
  props: WeekNumberHeaderProps,
  ref: React.ForwardedRef<HTMLTableCellElement>,
) {
  const { render, ...otherProps } = props;
  const { rootState } = useViewState();

  const state = useMemo<WeekNumberHeaderState>(
    () => ({ root: rootState as unknown as WeekNumberHeaderState["root"] }),
    [rootState],
  );

  const defaultProps: Record<string, unknown> = {
    scope: "col",
    "aria-label": "Week number",
    children: "#",
  };

  return useRender({
    defaultTagName: "th",
    render,
    ref: ref ? [ref] : [],
    state,
    stateAttributesMapping: weekNumberHeaderStateAttributesMapping,
    props: mergeProps<"th">(defaultProps, otherProps),
  });
}

/**
 * Column header for the week number column. Renders a `<th scope="col">`.
 */
export const WeekNumberHeader = forwardRef(WeekNumberHeaderFn) as (
  props: WeekNumberHeaderProps & React.RefAttributes<HTMLTableCellElement>,
) => React.ReactElement | null;
