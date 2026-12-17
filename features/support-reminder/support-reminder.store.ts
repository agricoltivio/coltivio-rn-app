import { create } from "zustand";

// Set after a successful new entry (see onEntrySaved); SupportReminderHost then checks the rules
// and shows the reminder or drops the moment.
type SupportReminderStore = {
  momentPending: boolean;
  requestMoment: () => void;
  clearMoment: () => void;
};

export const useSupportReminderStore = create<SupportReminderStore>((set) => ({
  momentPending: false,
  requestMoment: () => set({ momentPending: true }),
  clearMoment: () => set({ momentPending: false }),
}));
