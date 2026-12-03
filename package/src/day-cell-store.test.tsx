// @vitest-environment jsdom
import { Temporal } from "@js-temporal/polyfill";
import { act, fireEvent, render } from "@testing-library/react";
import { Suspense, startTransition, useState, type ReactNode } from "react";
import { describe, expect, it } from "vite-plus/test";
import { DayButton, DayCellTemplate } from "./day-cell";
import { Grid, GridBody, WeekTemplate } from "./grid";
import { MonthView } from "./month-view";
import type { DayCellTemplateState } from "./types";

const temporal = {
  Now: Temporal.Now,
  PlainDate: Temporal.PlainDate,
  PlainDateTime: Temporal.PlainDateTime,
  PlainMonthDay: Temporal.PlainMonthDay,
  PlainYearMonth: Temporal.PlainYearMonth,
};
const base = {
  temporal,
  locale: "en-US",
  timeZone: "America/New_York",
  format: "PlainDate" as const,
};
const d = (s: string) => Temporal.PlainDate.from(s);

/** March 2026 without fixed weeks renders 5 rows of 7 cells. */
const MARCH_CELLS = 35;

/** Counts render-function calls; cleared between the setup and the action. */
let renders = 0;

const readsNothing = (props: object) => {
  renders++;
  return <td {...props} />;
};
const readsRoot = (props: object, state: DayCellTemplateState) => {
  renders++;
  return <td {...props} data-root-selected={String(state.root.selected)} />;
};
const buttonReadsNothing = (props: object) => {
  renders++;
  return <button {...props} />;
};
const buttonReadsRoot = (props: object, state: DayCellTemplateState) => {
  renders++;
  return <button {...props} data-root-selected={String(state.root.selected)} />;
};

function Cells(props: { children: ReactNode }) {
  return (
    <Grid>
      <GridBody>
        <WeekTemplate>{props.children}</WeekTemplate>
      </GridBody>
    </Grid>
  );
}

function rootValues(container: HTMLElement) {
  return new Set(
    [...container.querySelectorAll("[data-root-selected]")].map((el) =>
      el.getAttribute("data-root-selected"),
    ),
  );
}

describe("day cells subscribe to the store per date", () => {
  it.each([
    {
      description:
        "a cell render that ignores root re-renders the two cells that changed",
      cells: <DayCellTemplate render={readsNothing} />,
      expected: { renders: 2, rootValues: [] },
    },
    {
      description:
        "a cell render that reads root re-renders every cell, none stale",
      cells: <DayCellTemplate render={readsRoot} />,
      expected: { renders: MARCH_CELLS, rootValues: ["2026-03-20"] },
    },
    {
      description:
        "a DayButton child that ignores root re-renders the two buttons that changed",
      cells: (
        <DayCellTemplate>
          <DayButton render={buttonReadsNothing} />
        </DayCellTemplate>
      ),
      expected: { renders: 2, rootValues: [] },
    },
    {
      description:
        "a DayButton child that reads root re-renders every button, none stale",
      cells: (
        <DayCellTemplate>
          <DayButton render={buttonReadsRoot} />
        </DayCellTemplate>
      ),
      expected: { renders: MARCH_CELLS, rootValues: ["2026-03-20"] },
    },
  ])("$description", ({ cells, expected }) => {
    const ui = (value: Temporal.PlainDate) => (
      <MonthView {...base} value={value}>
        <Cells>{cells}</Cells>
      </MonthView>
    );
    const { container, rerender } = render(ui(d("2026-03-15")));
    renders = 0;

    rerender(ui(d("2026-03-20")));

    expect({
      renders,
      rootValues: [...rootValues(container)],
    }).toEqual(expected);
  });

  it("moving focus with the keyboard re-renders only the two buttons it moved between", () => {
    const { container } = render(
      <MonthView {...base} defaultValue={d("2026-03-15")}>
        <Cells>
          <DayCellTemplate>
            <DayButton render={buttonReadsNothing} />
          </DayCellTemplate>
        </Cells>
      </MonthView>,
    );
    renders = 0;

    const grid = container.querySelector('[role="grid"]')!;
    act(() => {
      grid.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });

    expect({
      renders,
      focused: container
        .querySelector("button[data-focused]")
        ?.getAttribute("data-date"),
    }).toEqual({ renders: 2, focused: "2026-03-16" });
  });

  it("a hover preview re-renders only the cells entering the preview", () => {
    const { container } = render(
      <MonthView
        {...base}
        selectionMode="range"
        month={Temporal.PlainYearMonth.from("2026-03")}
      >
        <Cells>
          <DayCellTemplate>
            <DayButton render={buttonReadsNothing} />
          </DayCellTemplate>
        </Cells>
      </MonthView>,
    );
    const button = (date: string) =>
      container.querySelector(`button[data-date="${date}"]`)!;
    fireEvent.click(button("2026-03-10"));
    renders = 0;

    fireEvent.pointerOver(button("2026-03-14"));

    expect({
      renders,
      previewed: container.querySelectorAll(
        "button[data-range-preview-in-range]",
      ).length,
    }).toEqual({ renders: 5, previewed: 5 });
  });

  it("cells mounted by a month change see that month's state on first render", () => {
    const { container } = render(
      <MonthView {...base} defaultValue={d("2026-03-31")}>
        <Cells>
          <DayCellTemplate>
            <DayButton />
          </DayCellTemplate>
        </Cells>
      </MonthView>,
    );

    const grid = container.querySelector('[role="grid"]')!;
    act(() => {
      grid.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    act(() => {
      grid.dispatchEvent(
        new KeyboardEvent("keydown", { key: "PageDown", bubbles: true }),
      );
    });

    expect({
      focused: container
        .querySelector("button[data-focused]")
        ?.getAttribute("data-date"),
      firstInMonth: container
        .querySelector("td:not([data-outside-month])")
        ?.getAttribute("data-date"),
    }).toEqual({ focused: "2026-05-01", firstInMonth: "2026-05-01" });
  });

  it("a standalone DayButton tracks its own date's state", () => {
    const ui = (value: Temporal.PlainDate) => (
      <MonthView {...base} value={value}>
        <DayButton date={d("2026-03-20")} />
      </MonthView>
    );
    const { container, rerender } = render(ui(d("2026-03-15")));
    const button = () => container.querySelector("button")!;
    const before = button().hasAttribute("data-selected");

    rerender(ui(d("2026-03-20")));

    expect({ before, after: button().hasAttribute("data-selected") }).toEqual({
      before: false,
      after: true,
    });
  });

  it("a suspended transition's value stays out of cells that re-render meanwhile", async () => {
    const never = new Promise(() => {});
    function SuspendOn20(props: { value: Temporal.PlainDate }) {
      if (props.value.day === 20) throw never;
      return null;
    }
    let setValue!: (value: Temporal.PlainDate) => void;
    let setClassName!: (className: string) => void;
    function UserCells() {
      const [className, set] = useState("a");
      setClassName = set;
      return (
        <Cells>
          <DayCellTemplate className={className}>
            <DayButton />
          </DayCellTemplate>
        </Cells>
      );
    }
    function App() {
      const [value, set] = useState(d("2026-03-15"));
      setValue = set;
      return (
        <>
          <MonthView {...base} value={value}>
            <UserCells />
          </MonthView>
          <Suspense fallback={null}>
            <SuspendOn20 value={value} />
          </Suspense>
        </>
      );
    }
    const { container } = render(<App />);

    // The transition renders the calendar with 03-20, then suspends, so it
    // never commits. A re-render of the cells alone must still show 03-15.
    await act(async () => {
      startTransition(() => setValue(d("2026-03-20")));
    });
    act(() => setClassName("b"));

    expect(
      [...container.querySelectorAll("button[data-selected]")].map((b) =>
        b.getAttribute("data-date"),
      ),
    ).toEqual(["2026-03-15"]);
  });
});
