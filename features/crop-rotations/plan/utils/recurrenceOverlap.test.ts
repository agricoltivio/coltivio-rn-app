import { recurrenceOverlapsItself } from "./recurrenceOverlap";

describe("recurrenceOverlapsItself", () => {
  it("is false for a yearly rotation ending the day before its next occurrence", () => {
    expect(
      recurrenceOverlapsItself(new Date(2025, 2, 1), new Date(2026, 1, 28), 1),
    ).toBe(false);
  });

  it("is true for a yearly rotation ending on the day its next occurrence starts", () => {
    expect(
      recurrenceOverlapsItself(new Date(2025, 2, 1), new Date(2026, 2, 1), 1),
    ).toBe(true);
  });

  it("is true for a yearly rotation lasting a year and a half", () => {
    expect(
      recurrenceOverlapsItself(new Date(2025, 0, 1), new Date(2026, 5, 30), 1),
    ).toBe(true);
  });

  it("is false for the same rotation repeating every two years", () => {
    expect(
      recurrenceOverlapsItself(new Date(2025, 0, 1), new Date(2026, 5, 30), 2),
    ).toBe(false);
  });

  it("ignores the time of day of loaded dates", () => {
    // UTC midnight read in Switzerland is 01:00 or 02:00 local time
    expect(
      recurrenceOverlapsItself(
        new Date(2025, 2, 1, 1),
        new Date(2026, 1, 28, 0),
        1,
      ),
    ).toBe(false);
  });

  it("is false without a valid interval", () => {
    expect(
      recurrenceOverlapsItself(new Date(2025, 0, 1), new Date(2027, 0, 1), 0),
    ).toBe(false);
  });
});
