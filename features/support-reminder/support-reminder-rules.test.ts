import {
  shouldShowSupportReminder,
  type SupportReminderInput,
} from "./support-reminder-rules";

const nonMember: SupportReminderInput = {
  today: "2026-12-16",
  firstLaunchDay: "2026-06-01",
  lastShownDay: null,
  isMember: false,
  canUndoResignation: false,
  canPromoteMembership: true,
};

describe("shouldShowSupportReminder", () => {
  test("shows for a non-member after 60 days of use who was never reminded", () => {
    expect(shouldShowSupportReminder(nonMember)).toBe(true);
  });

  test("not in the first 60 days", () => {
    expect(
      shouldShowSupportReminder({ ...nonMember, firstLaunchDay: "2026-10-18" }),
    ).toBe(false);
    expect(
      shouldShowSupportReminder({ ...nonMember, firstLaunchDay: "2026-10-17" }),
    ).toBe(true);
  });

  test("at most every 180 days", () => {
    expect(
      shouldShowSupportReminder({ ...nonMember, lastShownDay: "2026-06-20" }),
    ).toBe(false);
    expect(
      shouldShowSupportReminder({ ...nonMember, lastShownDay: "2026-06-19" }),
    ).toBe(true);
  });

  test("never for members, during a resignation that can be undone, or without promotion", () => {
    expect(shouldShowSupportReminder({ ...nonMember, isMember: true })).toBe(
      false,
    );
    expect(
      shouldShowSupportReminder({ ...nonMember, canUndoResignation: true }),
    ).toBe(false);
    expect(
      shouldShowSupportReminder({ ...nonMember, canPromoteMembership: false }),
    ).toBe(false);
  });

  test("not without a known first launch", () => {
    expect(
      shouldShowSupportReminder({ ...nonMember, firstLaunchDay: null }),
    ).toBe(false);
  });
});
