import { Temporal } from "@js-temporal/polyfill";
import { describe, it, expect } from "vite-plus/test";
import {
  dayCellInstancePropsAreEqual,
  dayButtonInnerPropsAreEqual,
} from "./day-cell";

const date = Temporal.PlainDate.from("2026-03-15");
const gridMonth = { year: 2026, month: 3 };
const render = () => null;
const onPointerDown = () => {};

describe("dayCellInstancePropsAreEqual", () => {
  // A cell's state comes from the store, so only its props decide whether it
  // can skip a parent re-render.
  it.each([
    {
      description: "unchanged props are equal",
      prev: { date, gridMonth, render, className: "a", onPointerDown },
      next: { date, gridMonth, render, className: "a", onPointerDown },
      expected: true,
    },
    {
      description: "children are ignored (fresh React elements every render)",
      prev: { date, children: <span>a</span> },
      next: { date, children: <span>b</span> },
      expected: true,
    },
    {
      description: "a changed pass-through prop differs",
      prev: { date, className: "a" },
      next: { date, className: "b" },
      expected: false,
    },
    {
      description: "a new pass-through handler identity differs",
      prev: { date, onPointerDown: () => {} },
      next: { date, onPointerDown: () => {} },
      expected: false,
    },
    {
      description: "a new render function identity differs",
      prev: { date, render: () => null },
      next: { date, render: () => null },
      expected: false,
    },
    {
      description: "a new gridMonth identity differs",
      prev: { date, gridMonth: { year: 2026, month: 3 } },
      next: { date, gridMonth: { year: 2026, month: 3 } },
      expected: false,
    },
    {
      description: "a different column differs",
      prev: { date, columnIndex: 0 },
      next: { date, columnIndex: 1 },
      expected: false,
    },
  ])("$description", ({ prev, next, expected }) => {
    expect(dayCellInstancePropsAreEqual(prev as never, next as never)).toBe(
      expected,
    );
  });
});

describe("dayButtonInnerPropsAreEqual", () => {
  const _state = {};
  it.each([
    {
      description: "unchanged props and state are equal",
      prev: { date, _state, "data-x": "1" },
      next: { date, _state, "data-x": "1" },
      expected: true,
    },
    {
      description: "a changed pass-through prop differs",
      prev: { date, _state, "data-x": "1" },
      next: { date, _state, "data-x": "2" },
      expected: false,
    },
    {
      description: "a new cell state object differs",
      prev: { date, _state: {} },
      next: { date, _state: {} },
      expected: false,
    },
  ])("$description", ({ prev, next, expected }) => {
    expect(dayButtonInnerPropsAreEqual(prev as never, next as never)).toBe(
      expected,
    );
  });
});
