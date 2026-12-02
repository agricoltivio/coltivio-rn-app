import { getDaysInMonth, isSameDay, startOfDay } from "date-fns";

/**
 * Whether a change of the iOS inline calendar (`display="inline"`) was a tapped day, or a
 * year or month picked in the calendar's wheel. The wheel also changes the value but keeps
 * the day of month, and the calendar should then stay open so the day can still be chosen.
 *
 * A tapped day is a different day of month (also after browsing with the month arrows, which
 * don't change the value), or any day in the same month and year.
 */
export function isCalendarDayPick({
  previousDate,
  selectedDate,
  minimumDate,
  maximumDate,
}: {
  previousDate: Date;
  selectedDate: Date;
  minimumDate?: Date;
  maximumDate?: Date;
}): boolean {
  const monthOrYearChanged =
    selectedDate.getFullYear() !== previousDate.getFullYear() ||
    selectedDate.getMonth() !== previousDate.getMonth();
  if (!monthOrYearChanged) return true;
  // The wheel can't keep a day the new month doesn't have (31 Mar → Feb) or that lies
  // outside the allowed range: iOS moves it to the month's last day or to the limit. Such a
  // change is still the wheel, not a tapped day.
  // The day the wheel would keep (the month may be shorter); it only clamps to a limit when
  // that day lies beyond it, so a tapped day equal to the limit after browsing with the
  // arrows still counts as a tap
  const keptDay = startOfDay(
    new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      Math.min(previousDate.getDate(), getDaysInMonth(selectedDate)),
    ),
  );
  const clampedByWheel =
    (selectedDate.getDate() < previousDate.getDate() &&
      selectedDate.getDate() === getDaysInMonth(selectedDate)) ||
    (maximumDate !== undefined &&
      isSameDay(selectedDate, maximumDate) &&
      keptDay > startOfDay(maximumDate)) ||
    (minimumDate !== undefined &&
      isSameDay(selectedDate, minimumDate) &&
      keptDay < startOfDay(minimumDate));
  return selectedDate.getDate() !== previousDate.getDate() && !clampedByWheel;
}
