import { maybeRequestStoreReview } from "@/features/store-review/store-review";
import { useSupportReminderStore } from "./support-reminder.store";

// After a successful new entry: a good moment for the store rating, or else for the rare support
// reminder (SupportReminderHost decides whether it shows). Never both on the same save.
export async function onEntrySaved() {
  const askedForRating = await maybeRequestStoreReview();
  if (!askedForRating) useSupportReminderStore.getState().requestMoment();
}
