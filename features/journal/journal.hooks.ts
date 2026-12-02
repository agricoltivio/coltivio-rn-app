import { useApi } from "@/api/api";
import {
  DownloadJournalReportInput,
  JournalListQuery,
} from "@/api/journal.api";
import { queryKeys } from "@/cache/query-keys";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";

const PAGE_SIZE = 50;

export type JournalFilter = Omit<JournalListQuery, "limit" | "offset">;

/** The combined journal, loaded page by page while scrolling. */
export function useJournalEntriesQuery(filter: JournalFilter) {
  const api = useApi();
  const query = useInfiniteQuery({
    queryKey: queryKeys.journal.list(filter).queryKey,
    queryFn: ({ pageParam }) =>
      api.journal.getEntries({
        ...filter,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastOffset) =>
      lastPage.hasMore ? lastOffset + PAGE_SIZE : undefined,
  });
  return {
    entries: query.data?.pages.flatMap((page) => page.entries),
    // the journals the user can read, the same on every page
    readableTypes: query.data?.pages[0]?.readableTypes,
    ...query,
  };
}

/** Creates the journal PDF and opens the share sheet. */
export function useDownloadJournalReportMutation(
  onSuccess?: () => void,
  onError?: (error: Error) => void,
) {
  const api = useApi();
  return useMutation({
    mutationFn: async (input: DownloadJournalReportInput) => {
      const { base64, fileName } = await api.journal.downloadReport(input);
      const file = new File(Paths.cache, fileName);
      file.write(base64, { encoding: "base64" });
      await shareAsync(file.uri, { mimeType: "application/pdf" });
    },
    // the screen shows the error itself
    meta: { handlesError: true },
    onSuccess,
    onError,
  });
}
