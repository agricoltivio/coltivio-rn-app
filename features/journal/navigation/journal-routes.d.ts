import { StackScreenProps } from "@/navigation/rootStackTypes";

export type JournalStackParamList = {
  Journal: { tab?: "entries" | "precipitation" } | undefined;
  NewJournalEntry: undefined;
  // date "YYYY-MM-DD" of an existing value, none for a new one
  PrecipitationForm: { date?: string } | undefined;
  PrecipitationStation: undefined;
  JournalExport: undefined;
};

export type JournalScreenProps = StackScreenProps<"Journal">;
export type NewJournalEntryScreenProps = StackScreenProps<"NewJournalEntry">;
export type PrecipitationFormScreenProps =
  StackScreenProps<"PrecipitationForm">;
export type PrecipitationStationScreenProps =
  StackScreenProps<"PrecipitationStation">;
export type JournalExportScreenProps = StackScreenProps<"JournalExport">;
