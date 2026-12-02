import { Stack } from "@/navigation/stack";
import { JournalScreen } from "../JournalScreen";
import { NewJournalEntryScreen } from "../NewJournalEntryScreen";
import { PrecipitationFormScreen } from "../PrecipitationFormScreen";
import { PrecipitationStationScreen } from "../PrecipitationStationScreen";
import { JournalExportScreen } from "../JournalExportScreen";

export function renderJournalStack() {
  return [
    <Stack.Screen
      key="journal"
      name="Journal"
      component={JournalScreen}
      options={{ title: "" }}
    />,
    <Stack.Screen
      key="new-journal-entry"
      name="NewJournalEntry"
      component={NewJournalEntryScreen}
      options={{ title: "" }}
    />,
    <Stack.Screen
      key="precipitation-form"
      name="PrecipitationForm"
      component={PrecipitationFormScreen}
      options={{ title: "" }}
    />,
    <Stack.Screen
      key="precipitation-station"
      name="PrecipitationStation"
      component={PrecipitationStationScreen}
      options={{ title: "" }}
    />,
    <Stack.Screen
      key="journal-export"
      name="JournalExport"
      component={JournalExportScreen}
      options={{ title: "" }}
    />,
  ];
}
