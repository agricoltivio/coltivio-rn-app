import { describe, expect, it } from "@jest/globals";
import {
  fertilizerApplicationMethods,
  fertilizerApplicationMethodsFor,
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
  });

  it("keeps an already selected slurry method for mineral fertilizers", () => {
    expect(
      fertilizerApplicationMethodsFor("mineral", ["injection", null]),
    ).toEqual(["spread", "spray", "injection", "other"]);
  });
});
