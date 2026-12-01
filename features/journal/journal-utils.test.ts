import { describe, test, expect } from "@jest/globals";
import {
  groupByMonth,
  monthlyPrecipitationData,
  precipitationYearStats,
} from "./journal-utils";

describe("groupByMonth", () => {
  test("puts consecutive items of the same month into one section", () => {
    const items = [
      { id: "a", date: new Date(2024, 5, 20) },
      { id: "b", date: new Date(2024, 5, 2) },
      { id: "c", date: new Date(2024, 4, 31) },
      { id: "d", date: new Date(2023, 4, 1) },
    ];
    const sections = groupByMonth(items, (item) => item.date);
    expect(sections.map((section) => section.key)).toEqual([
      "2024-06",
      "2024-05",
      "2023-05",
    ]);
    expect(sections[0].data.map((item) => item.id)).toEqual(["a", "b"]);
    expect(sections[0].month).toEqual(new Date(2024, 5, 1));
  });
});

describe("monthlyPrecipitationData", () => {
  test("fills 12 months per year, missing months are 0", () => {
    expect(
      monthlyPrecipitationData([
        { year: 2024, month: 1, amountMm: 40 },
        { year: 2024, month: 12, amountMm: 85.5 },
        { year: 2025, month: 6, amountMm: 120 },
      ]),
    ).toEqual({
      2024: [40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 85.5],
      2025: [0, 0, 0, 0, 0, 120, 0, 0, 0, 0, 0, 0],
    });
  });
});

describe("precipitationYearStats", () => {
  test("sums per year, counts days with precipitation and finds the wettest day", () => {
    const stats = precipitationYearStats([
      { date: "2024-06-01T00:00:00.000Z", amountMm: 0 },
      { date: "2024-06-02T00:00:00.000Z", amountMm: 12.3 },
      { date: "2024-06-03T00:00:00.000Z", amountMm: 0.1 },
      { date: "2025-01-05T00:00:00.000Z", amountMm: 4 },
    ]);
    expect(stats[2024].totalMm).toBe(12.4);
    expect(stats[2024].rainDays).toBe(2);
    expect(stats[2024].maxDay).toEqual({
      date: new Date(2024, 5, 2),
      amountMm: 12.3,
    });
    expect(stats[2025].rainDays).toBe(1);
  });

  test("a year with only dry days so far has no wettest day", () => {
    const stats = precipitationYearStats([
      { date: "2026-01-01T00:00:00.000Z", amountMm: 0 },
      { date: "2026-01-02T00:00:00.000Z", amountMm: 0 },
    ]);
    expect(stats[2026].maxDay).toBeNull();
    expect(stats[2026].rainDays).toBe(0);
  });
});
