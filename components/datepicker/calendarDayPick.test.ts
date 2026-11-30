import { describe, test, expect } from "@jest/globals";
import { isCalendarDayPick } from "./calendarDayPick";

describe("isCalendarDayPick", () => {
  test("a day in the same month is a tapped day, also the same day", () => {
    const previousDate = new Date(2026, 4, 10);
    expect(
      isCalendarDayPick({ previousDate, selectedDate: new Date(2026, 4, 20) }),
    ).toBe(true);
    expect(
      isCalendarDayPick({ previousDate, selectedDate: new Date(2026, 4, 10) }),
    ).toBe(true);
  });

  test("a year or month from the wheel keeps the day of month", () => {
    const previousDate = new Date(2026, 4, 10);
    expect(
      isCalendarDayPick({ previousDate, selectedDate: new Date(2024, 4, 10) }),
    ).toBe(false);
    expect(
      isCalendarDayPick({ previousDate, selectedDate: new Date(2026, 8, 10) }),
    ).toBe(false);
  });

  test("a different day in another month (after browsing with the arrows) is a tapped day", () => {
    expect(
      isCalendarDayPick({
        previousDate: new Date(2026, 4, 10),
        selectedDate: new Date(2026, 6, 3),
      }),
    ).toBe(true);
  });

  test("the wheel moving 31 March to the end of February is not a tapped day", () => {
    expect(
      isCalendarDayPick({
        previousDate: new Date(2026, 2, 31),
        selectedDate: new Date(2026, 1, 28),
      }),
    ).toBe(false);
  });

  test("the wheel clamping to the maximum is not a tapped day, tapping the maximum is", () => {
    const maximumDate = new Date(2026, 10, 15);
    // 20 May → November by the wheel would be 20 Nov, beyond the maximum: clamped to 15 Nov
    expect(
      isCalendarDayPick({
        previousDate: new Date(2026, 4, 20),
        selectedDate: new Date(2026, 10, 15),
        maximumDate,
      }),
    ).toBe(false);
    // 10 May → 15 Nov: the wheel would keep 10 Nov, so the 15th was tapped
    expect(
      isCalendarDayPick({
        previousDate: new Date(2026, 4, 10),
        selectedDate: new Date(2026, 10, 15),
        maximumDate,
      }),
    ).toBe(true);
  });

  test("the wheel clamping to the minimum is not a tapped day", () => {
    expect(
      isCalendarDayPick({
        previousDate: new Date(2026, 4, 3),
        selectedDate: new Date(2026, 1, 10),
        minimumDate: new Date(2026, 1, 10),
      }),
    ).toBe(false);
  });
});
