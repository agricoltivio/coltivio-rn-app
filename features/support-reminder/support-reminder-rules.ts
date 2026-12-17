import { differenceInCalendarDays, parseISO } from "date-fns";

// When to remind non-members that they can support Coltivio (membership or donation). Rare on
// purpose: at most about twice a year, never in the first weeks (the one-time info page after 30
// days is the first contact), and only after the user just saved something.
export const MIN_DAYS_SINCE_FIRST_LAUNCH = 60;
export const MIN_DAYS_BETWEEN_REMINDERS = 180;

export type SupportReminderInput = {
  // local "YYYY-MM-DD" days
  today: string;
  firstLaunchDay: string | null;
  lastShownDay: string | null;
  // the farm has an active membership, trial or grace period
  isMember: boolean;
  // resigned, but the paid period still runs: they can undo it, a "become a member" would be wrong
  canUndoResignation: boolean;
  // the app may show membership promotion at all (see canLinkToMembership)
  canPromoteMembership: boolean;
};

function daysBetween(fromDay: string, toDay: string): number {
  return differenceInCalendarDays(parseISO(toDay), parseISO(fromDay));
}

export function shouldShowSupportReminder(
  input: SupportReminderInput,
): boolean {
  if (
    !input.canPromoteMembership ||
    input.isMember ||
    input.canUndoResignation
  ) {
    return false;
  }
  if (input.firstLaunchDay === null) return false;
  if (
    daysBetween(input.firstLaunchDay, input.today) < MIN_DAYS_SINCE_FIRST_LAUNCH
  ) {
    return false;
  }
  return (
    input.lastShownDay === null ||
    daysBetween(input.lastShownDay, input.today) >= MIN_DAYS_BETWEEN_REMINDERS
  );
}
