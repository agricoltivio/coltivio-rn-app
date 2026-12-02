import { differenceInCalendarDays, parseISO } from "date-fns";

// When to ask for a store rating (#208). The OS decides whether the dialog actually shows
// (iOS: at most 3 times a year) and the app never learns whether the user rated, so we only
// pick a good moment and ask rarely.
export const MIN_USED_DAYS = 5;
export const MIN_DAYS_SINCE_FIRST_USE = 14;
export const MIN_DAYS_BETWEEN_PROMPTS = 90;

/** Per device, stored in AsyncStorage. Days are local "YYYY-MM-DD" strings. */
export type StoreReviewState = {
  firstUseDay: string | null;
  // Distinct days the app was used, the latest last; only MIN_USED_DAYS are kept
  usedDays: string[];
  // The installed version and the day it was first used, so the first session after an
  // update doesn't ask
  versionFirstUsed: { version: string; day: string } | null;
  lastPromptDay: string | null;
  lastPromptVersion: string | null;
};

export const INITIAL_STORE_REVIEW_STATE: StoreReviewState = {
  firstUseDay: null,
  usedDays: [],
  versionFirstUsed: null,
  lastPromptDay: null,
  lastPromptVersion: null,
};

function daysBetween(fromDay: string, toDay: string): number {
  return differenceInCalendarDays(parseISO(toDay), parseISO(fromDay));
}

/** Records that the app is used today (on start and when it comes to the foreground). */
export function recordUsage(
  state: StoreReviewState,
  today: string,
  version: string,
): StoreReviewState {
  const usedDays = state.usedDays.includes(today)
    ? state.usedDays
    : [...state.usedDays, today].slice(-MIN_USED_DAYS);
  const versionFirstUsed =
    state.versionFirstUsed?.version === version
      ? state.versionFirstUsed
      : { version, day: today };
  return {
    ...state,
    firstUseDay: state.firstUseDay ?? today,
    usedDays,
    versionFirstUsed,
  };
}

/** Whether to ask now, right after a successful new entry. */
export function shouldRequestReview(
  state: StoreReviewState,
  today: string,
  version: string,
): boolean {
  if (state.firstUseDay === null) return false;
  if (state.usedDays.length < MIN_USED_DAYS) return false;
  if (daysBetween(state.firstUseDay, today) < MIN_DAYS_SINCE_FIRST_USE) {
    return false;
  }
  // not on the day the installed version was first used (the first session after an update)
  if (
    state.versionFirstUsed === null ||
    state.versionFirstUsed.version !== version ||
    state.versionFirstUsed.day >= today
  ) {
    return false;
  }
  // at most once per app version, and not more often than every MIN_DAYS_BETWEEN_PROMPTS
  if (state.lastPromptVersion === version) return false;
  if (
    state.lastPromptDay !== null &&
    daysBetween(state.lastPromptDay, today) < MIN_DAYS_BETWEEN_PROMPTS
  ) {
    return false;
  }
  return true;
}

export function markPrompted(
  state: StoreReviewState,
  today: string,
  version: string,
): StoreReviewState {
  return { ...state, lastPromptDay: today, lastPromptVersion: version };
}
