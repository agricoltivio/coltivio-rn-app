import { createQueryKeys } from "@lukemorales/query-key-factory";
import type { JournalListQuery } from "@/api/journal.api";

export const journalQueryKeys = createQueryKeys("journal", {
  // one key per filter, its pages are in the infinite query's data
  list: (filter: Omit<JournalListQuery, "limit" | "offset">) => [filter],
});
