import type { PrecipitationMeasurement } from "@/api/precipitation.api";
import { parseDateOnly } from "@/utils/date";

/** "YYYY-MM" of a date in local time. */
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Items in month sections, in the order they come (the list is sorted by date already). */
export function groupByMonth<T>(
  items: T[],
  dateOf: (item: T) => Date,
): { key: string; month: Date; data: T[] }[] {
  const sections: { key: string; month: Date; data: T[] }[] = [];
  for (const item of items) {
    const date = dateOf(item);
    const key = monthKey(date);
    const last = sections[sections.length - 1];
    if (last?.key === key) {
      last.data.push(item);
    } else {
      sections.push({
        key,
        month: new Date(date.getFullYear(), date.getMonth(), 1),
        data: [item],
      });
    }
  }
  return sections;
}

/** Monthly totals as the chart expects them: year -> 12 values (mm). */
export function monthlyPrecipitationData(
  totals: { year: number; month: number; amountMm: number }[],
): Record<number, number[]> {
  const byYear: Record<number, number[]> = {};
  for (const total of totals) {
    byYear[total.year] ??= new Array(12).fill(0);
    byYear[total.year][total.month - 1] = total.amountMm;
  }
  return byYear;
}

/** Per year: total, days with precipitation (> 0 mm), and the wettest day. */
export function precipitationYearStats(
  measurements: Pick<PrecipitationMeasurement, "date" | "amountMm">[],
): Record<
  number,
  {
    totalMm: number;
    rainDays: number;
    maxDay: { date: Date; amountMm: number } | null;
  }
> {
  const stats: Record<
    number,
    {
      totalMm: number;
      rainDays: number;
      maxDay: { date: Date; amountMm: number } | null;
    }
  > = {};
  for (const measurement of measurements) {
    const date = parseDateOnly(measurement.date);
    const year = date.getFullYear();
    stats[year] ??= { totalMm: 0, rainDays: 0, maxDay: null };
    const yearStats = stats[year];
    yearStats.totalMm += measurement.amountMm;
    if (measurement.amountMm > 0) yearStats.rainDays += 1;
    // only a day with precipitation is a wettest day, a dry year so far shows the placeholder
    if (
      measurement.amountMm > 0 &&
      (!yearStats.maxDay || measurement.amountMm > yearStats.maxDay.amountMm)
    ) {
      yearStats.maxDay = { date, amountMm: measurement.amountMm };
    }
  }
  for (const yearStats of Object.values(stats)) {
    yearStats.totalMm = Math.round(yearStats.totalMm * 10) / 10;
  }
  return stats;
}
