import { FetchClient } from "./api";
import { components, operations } from "./v1";

export type JournalListResponse =
  components["schemas"]["GetV1JournalPositiveResponse"]["data"];
export type CombinedJournalEntry = JournalListResponse["entries"][number];
export type JournalEntryType = CombinedJournalEntry["type"];
export type JournalListQuery = NonNullable<
  operations["GetV1Journal"]["parameters"]["query"]
>;

export type DownloadJournalReportInput =
  components["schemas"]["PostV1ReportsJournalDownloadRequestBody"];

export function journalApi(client: FetchClient) {
  return {
    /** Farm, plot and animal journal entries in one list, newest first, one page. */
    async getEntries(query: JournalListQuery): Promise<JournalListResponse> {
      const { data } = await client.GET("/v1/journal", { params: { query } });
      return data!.data;
    },

    async downloadReport(input: DownloadJournalReportInput) {
      const { data } = await client.POST("/v1/reports/journal/download", {
        body: input,
      });
      return data!.data;
    },
  };
}
