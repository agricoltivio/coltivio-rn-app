import { addYears, differenceInCalendarDays } from "date-fns";

// A rotation repeating every `intervalYears` years overlaps its own next occurrence when it
// lasts that long or longer (the API rejects it with crop_rotation_recurrence_overlap).
// Compares calendar days: loaded dates carry a time of day.
export function recurrenceOverlapsItself(
  fromDate: Date,
  toDate: Date,
  intervalYears: number,
): boolean {
  if (!(intervalYears > 0)) return false;
  return (
    differenceInCalendarDays(addYears(fromDate, intervalYears), toDate) <= 0
  );
}
