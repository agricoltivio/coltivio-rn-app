import {
  FertilizerApplicationMethod,
  FertilizerApplicationSummary,
} from "@/api/fertilizerApplications.api";
import { Fertilizer } from "@/api/fertilizers.api";

const slurryApplicationMethods: FertilizerApplicationMethod[] = [
  "trailing_hose",
  "trailing_shoe",
  "injection",
  "splash_plate",
];

export const fertilizerApplicationMethods: FertilizerApplicationMethod[] = [
  "spread",
  "spray",
  ...slurryApplicationMethods,
  "other",
];

// Slurry techniques make no sense for mineral fertilizers. The current method
// stays selectable so a saved value is never silently dropped on load.
export function fertilizerApplicationMethodsFor(
  fertilizerType: Fertilizer["type"] | undefined,
  currentMethod?: FertilizerApplicationMethod | null,
): FertilizerApplicationMethod[] {
  if (fertilizerType !== "mineral") return fertilizerApplicationMethods;
  return fertilizerApplicationMethods.filter(
    (method) =>
      !slurryApplicationMethods.includes(method) || method === currentMethod,
  );
}

// Checked when the user picks another fertilizer, so a slurry method is
// cleared instead of kept on a mineral fertilizer.
export function methodFitsFertilizer(
  fertilizerType: Fertilizer["type"] | undefined,
  method: FertilizerApplicationMethod,
): boolean {
  return !(
    fertilizerType === "mineral" && slurryApplicationMethods.includes(method)
  );
}

export type FertilizerChartData = Record<
  string,
  { unit: string; monthly: Record<number, number[]> }
>;

// fertilizerName -> { unit, monthly totals per year }, across every year
// present in the summaries. Callers pick which years to render vs. which to
// use as a historical reference (e.g. an all-years average).
export function aggregateFertilizerApplicationsByName(
  summaries: FertilizerApplicationSummary[],
): FertilizerChartData {
  const result: FertilizerChartData = {};
  for (const s of summaries) {
    for (const af of s.appliedFertilizers) {
      if (af.totalAmount === 0) continue;
      if (!result[af.fertilizerName]) {
        result[af.fertilizerName] = { unit: af.unit, monthly: {} };
      }
      const entry = result[af.fertilizerName];
      if (!entry.monthly[s.year]) {
        entry.monthly[s.year] = new Array(12).fill(0);
      }
      entry.monthly[s.year][s.month] += af.totalAmount;
    }
  }
  return result;
}
