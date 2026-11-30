import { describe, test, expect } from "@jest/globals";
import {
  INITIAL_STORE_REVIEW_STATE,
  markPrompted,
  recordUsage,
  shouldRequestReview,
  type StoreReviewState,
} from "./store-review-rules";

// Used on 5 days over 3 weeks with version 1.2.0, last on 2026-05-21
function activeUser(): StoreReviewState {
  return [
    "2026-05-01",
    "2026-05-03",
    "2026-05-08",
    "2026-05-15",
    "2026-05-21",
  ].reduce(
    (state, day) => recordUsage(state, day, "1.2.0"),
    INITIAL_STORE_REVIEW_STATE,
  );
}

describe("recordUsage", () => {
  test("keeps the first day, counts each day once and only the latest days", () => {
    let state = recordUsage(INITIAL_STORE_REVIEW_STATE, "2026-05-01", "1.0.0");
    state = recordUsage(state, "2026-05-01", "1.0.0");
    expect(state.firstUseDay).toBe("2026-05-01");
    expect(state.usedDays).toEqual(["2026-05-01"]);
    for (const day of [
      "2026-05-02",
      "2026-05-03",
      "2026-05-04",
      "2026-05-05",
      "2026-05-06",
    ]) {
      state = recordUsage(state, day, "1.0.0");
    }
    expect(state.firstUseDay).toBe("2026-05-01");
    expect(state.usedDays).toHaveLength(5);
    expect(state.usedDays[4]).toBe("2026-05-06");
  });

  test("remembers the day a new version was first used", () => {
    let state = recordUsage(INITIAL_STORE_REVIEW_STATE, "2026-05-01", "1.0.0");
    state = recordUsage(state, "2026-05-10", "1.1.0");
    state = recordUsage(state, "2026-05-11", "1.1.0");
    expect(state.versionFirstUsed).toEqual({
      version: "1.1.0",
      day: "2026-05-10",
    });
  });
});

describe("shouldRequestReview", () => {
  test("asks an active user after two weeks", () => {
    expect(shouldRequestReview(activeUser(), "2026-05-21", "1.2.0")).toBe(true);
  });

  test("doesn't ask with too few days of use or too early", () => {
    let fewDays = INITIAL_STORE_REVIEW_STATE;
    for (const day of ["2026-05-01", "2026-05-10", "2026-05-20"]) {
      fewDays = recordUsage(fewDays, day, "1.2.0");
    }
    expect(shouldRequestReview(fewDays, "2026-05-21", "1.2.0")).toBe(false);

    let tooEarly = INITIAL_STORE_REVIEW_STATE;
    for (const day of [
      "2026-05-01",
      "2026-05-02",
      "2026-05-03",
      "2026-05-04",
      "2026-05-05",
    ]) {
      tooEarly = recordUsage(tooEarly, day, "1.2.0");
    }
    expect(shouldRequestReview(tooEarly, "2026-05-10", "1.2.0")).toBe(false);
  });

  test("doesn't ask on the day an update was first used", () => {
    const updatedToday = recordUsage(activeUser(), "2026-05-22", "1.3.0");
    expect(shouldRequestReview(updatedToday, "2026-05-22", "1.3.0")).toBe(
      false,
    );
    const nextDay = recordUsage(updatedToday, "2026-05-23", "1.3.0");
    expect(shouldRequestReview(nextDay, "2026-05-23", "1.3.0")).toBe(true);
  });

  test("asks at most once per version and every 90 days", () => {
    const prompted = markPrompted(activeUser(), "2026-05-21", "1.2.0");
    expect(shouldRequestReview(prompted, "2026-12-01", "1.2.0")).toBe(false);

    // a new version, used since the day before, but within 90 days of the last prompt
    const updated = recordUsage(prompted, "2026-06-01", "1.3.0");
    expect(shouldRequestReview(updated, "2026-06-02", "1.3.0")).toBe(false);
    expect(shouldRequestReview(updated, "2026-08-19", "1.3.0")).toBe(true);
  });

  test("never asks a fresh install", () => {
    expect(
      shouldRequestReview(INITIAL_STORE_REVIEW_STATE, "2026-05-21", "1.2.0"),
    ).toBe(false);
  });
});
