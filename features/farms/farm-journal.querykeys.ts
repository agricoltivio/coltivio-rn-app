import { createQueryKeys } from "@lukemorales/query-key-factory";

export const farmJournalQueryKeys = createQueryKeys("farmJournal", {
  byEntryId: (entryId: string) => [entryId],
});
