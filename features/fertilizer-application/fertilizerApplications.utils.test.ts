import { describe, expect, it } from "@jest/globals";
import {
  fertilizerApplicationMethods,
  fertilizerApplicationMethodsFor,
  methodFitsFertilizer,
} from "./fertilizerApplications.utils";

describe("fertilizerApplicationMethodsFor", () => {
  it("offers every method for organic or unknown fertilizers", () => {
    expect(fertilizerApplicationMethodsFor("organic")).toEqual(
      fertilizerApplicationMethods,
    );
    expect(fertilizerApplicationMethodsFor(undefined)).toEqual(
      fertilizerApplicationMethods,
    );
  });

  it("hides slurry methods for mineral fertilizers", () => {
    expect(fertilizerApplicationMethodsFor("mineral")).toEqual([
      "spread",
      "spray",
      "other",
    ]);
    expect(fertilizerApplicationMethodsFor("mineral", null)).toEqual([
      "spread",
      "spray",
      "other",
    ]);
  });

  it("keeps the current slurry method for mineral fertilizers", () => {
    expect(fertilizerApplicationMethodsFor("mineral", "trailing_hose")).toEqual(
      ["spread", "spray", "trailing_hose", "other"],
    );
  });
});

describe("methodFitsFertilizer", () => {
  it("rejects slurry methods on mineral fertilizers", () => {
    expect(methodFitsFertilizer("mineral", "trailing_hose")).toBe(false);
    expect(methodFitsFertilizer("mineral", "injection")).toBe(false);
  });

  it("accepts other combinations", () => {
    expect(methodFitsFertilizer("mineral", "spread")).toBe(true);
    expect(methodFitsFertilizer("organic", "trailing_shoe")).toBe(true);
    expect(methodFitsFertilizer(undefined, "splash_plate")).toBe(true);
  });
});
