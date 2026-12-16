import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Sentry from "@sentry/react-native";
import * as StoreReview from "expo-store-review";
import { getAppVersion } from "@/utils/app-info";
import { toLocalDateString } from "@/utils/date";
import {
  INITIAL_STORE_REVIEW_STATE,
  markPrompted,
  recordUsage,
  shouldRequestReview,
  type StoreReviewState,
} from "./store-review-rules";

const STORAGE_KEY = "storeReview";
// After a save the screen usually navigates back to the overview: ask once that's done
const PROMPT_DELAY_MS = 1500;

async function loadState(): Promise<StoreReviewState> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) return INITIAL_STORE_REVIEW_STATE;
    const parsed: Partial<StoreReviewState> = JSON.parse(stored);
    return { ...INITIAL_STORE_REVIEW_STATE, ...parsed };
  } catch {
    return INITIAL_STORE_REVIEW_STATE;
  }
}

async function saveState(state: StoreReviewState) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // only the counters are lost, the app works as before
  }
}

/** Counts today as a day of use. Called on start and when the app comes to the foreground. */
export async function recordAppUsage() {
  const state = await loadState();
  await saveState(
    recordUsage(state, toLocalDateString(new Date()), getAppVersion()),
  );
}

/**
 * After a successful new entry (e.g. mutations with `meta.storeReviewMoment`, or the journal
 * forms after their image uploads): asks for a store
 * rating with the native dialog when the rules allow it. Without the native dialog (e.g. no
 * store on the device) nothing is shown; "Rate the app" in the settings is always there.
 */
// Returns whether the rating was asked for, so the same save doesn't also show other prompts.
export async function maybeRequestStoreReview(): Promise<boolean> {
  const today = toLocalDateString(new Date());
  const version = getAppVersion();
  const state = await loadState();
  if (!shouldRequestReview(state, today, version)) return false;
  try {
    if (!(await StoreReview.isAvailableAsync())) return false;
    // counted as asked before the delay, so two saves in a row don't ask twice
    await saveState(markPrompted(state, today, version));
    await new Promise((resolve) => setTimeout(resolve, PROMPT_DELAY_MS));
    Sentry.addBreadcrumb({
      category: "store-review",
      message: "Store review requested",
      level: "info",
    });
    await StoreReview.requestReview();
    return true;
  } catch (error) {
    Sentry.captureException(error);
    return false;
  }
}
