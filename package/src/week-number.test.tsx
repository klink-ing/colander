import { Temporal } from "@js-temporal/polyfill";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
  DayButton,
  DayCellTemplate,
  Grid,
  GridBody,
  WeekTemplate,
} from "./grid";
import type { WeekNumberStrategy } from "./types";
import { WeekNumberCell } from "./week-number";
import { WeeksView } from "./weeks-view";

const T = Temporal;

afterEach(cleanup);

function weekNumbers(firstWeek: string, getWeekNumber?: WeekNumberStrategy) {
  const { container } = render(
    <WeeksView
      temporal={T}
      weekCount={3}
      defaultFirstWeek={T.PlainDate.from(firstWeek)}
    >
      <Grid>
        <GridBody>
          <WeekTemplate>
            <WeekNumberCell {...(getWeekNumber && { getWeekNumber })} />
            <DayCellTemplate>
              <DayButton />
            </DayCellTemplate>
          </WeekTemplate>
        </GridBody>
      </Grid>
    </WeeksView>,
  );
  return [...container.querySelectorAll("[data-week-number]")].map((el) =>
    el.getAttribute("data-week-number"),
  );
}

describe("WeekNumberCell", () => {
  it.each([
    {
      description: "default: numbers each row by its Thursday (ISO 8601)",
      firstWeek: "2026-03-01",
      expected: { numbers: ["10", "11", "12"] },
    },
    {
      description:
        "default: a Sunday-start row spanning New Year belongs to week 1",
      firstWeek: "2025-12-28",
      expected: { numbers: ["1", "2", "3"] },
    },
  ])("$description", ({ firstWeek, expected }) => {
    expect(weekNumbers(firstWeek)).toEqual(expected.numbers);
  });

  it("getWeekNumber replaces the default and receives the row's days and the Temporal namespace", () => {
    const getWeekNumber = vi.fn<WeekNumberStrategy>((days) => days[0]!.day);
    const numbers = weekNumbers("2026-03-01", getWeekNumber);

    expect(numbers).toEqual(["1", "8", "15"]);
    const [days, temporal] = getWeekNumber.mock.calls[0]!;
    expect({
      length: days.length,
      first: days[0]!.toString(),
      temporal,
    }).toEqual({
      length: 7,
      first: "2026-03-01",
      temporal: T,
    });
  });
});
