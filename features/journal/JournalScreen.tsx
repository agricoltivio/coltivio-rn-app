import { IonIconButton } from "@/components/buttons/IconButton";
import { FAB } from "@/components/buttons/FAB";
import { ChartViewSwitcher } from "@/components/charts/ChartViewSwitcher";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions, useUserQuery } from "@/features/user/users.hooks";
import { H2, Headline } from "@/theme/Typography";
import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { JournalEntriesList } from "./components/JournalEntriesList";
import { PrecipitationOverview } from "./components/PrecipitationOverview";
import { JournalScreenProps } from "./navigation/journal-routes";

type JournalTab = "entries" | "precipitation";

/**
 * All journals in one place: the farm, plot and animal entries in one list, and the
 * precipitation with its chart. One FAB adds any of them.
 */
export function JournalScreen({ navigation, route }: JournalScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canRead, canWrite } = usePermissions();
  const { user } = useUserQuery();
  const isOwner = user?.farmRole === "owner";

  // the farm journal is owner-only, plot journals need the field calendar, animal journals the animals
  const canSeeEntries =
    isOwner || canRead("field_calendar") || canRead("animals");
  const canSeePrecipitation = canRead("field_calendar");
  const canAdd = isOwner || canWrite("field_calendar") || canWrite("animals");

  const [selectedTab, setSelectedTab] = useState<JournalTab>(
    route.params?.tab ?? "entries",
  );
  const tab: JournalTab = !canSeeEntries
    ? "precipitation"
    : !canSeePrecipitation
      ? "entries"
      : selectedTab;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: canSeeEntries
        ? () => (
            <IonIconButton
              icon="share-outline"
              type="ghost"
              iconSize={28}
              color={theme.colors.primary}
              onPress={() => navigation.navigate("JournalExport")}
            />
          )
        : undefined,
    });
  }, [navigation, canSeeEntries, theme.colors.primary]);

  const title = t("journal.title");
  // Title and tabs on top of the list, scrolled away with it
  const header = (
    <View style={{ gap: theme.spacing.m }}>
      <H2>{title}</H2>
      {canSeeEntries && canSeePrecipitation && (
        <ChartViewSwitcher<JournalTab>
          value={tab}
          onChange={setSelectedTab}
          options={[
            { key: "entries", label: t("journal.tab_entries") },
            { key: "precipitation", label: t("journal.tab_precipitation") },
          ]}
        />
      )}
    </View>
  );

  return (
    <ContentView headerVisible>
      {!canSeeEntries && !canSeePrecipitation ? (
        <ScrollView showHeaderOnScroll headerTitleOnScroll={title}>
          {header}
          <Headline style={{ marginTop: theme.spacing.l }}>
            {t("journal.no_access")}
          </Headline>
        </ScrollView>
      ) : tab === "entries" ? (
        <JournalEntriesList
          title={title}
          header={header}
          onPressEntry={(entry) => {
            if (entry.type === "farm") {
              navigation.navigate("FarmJournalEntry", { entryId: entry.id });
            } else if (entry.type === "plot" && entry.plotId) {
              navigation.navigate("PlotJournalEntry", {
                entryId: entry.id,
                plotId: entry.plotId,
                fromDiary: true,
              });
            } else if (entry.type === "animal" && entry.animalId) {
              navigation.navigate("AnimalJournalEntry", {
                entryId: entry.id,
                animalId: entry.animalId,
                fromDiary: true,
              });
            }
          }}
        />
      ) : (
        <PrecipitationOverview
          title={title}
          header={header}
          canEdit={canWrite("field_calendar")}
          onPressDay={(date) =>
            navigation.navigate("PrecipitationForm", { date })
          }
          onPressStation={() => navigation.navigate("PrecipitationStation")}
        />
      )}
      {canAdd && (
        <FAB
          icon={{ name: "add", color: "white" }}
          onPress={() => navigation.navigate("NewJournalEntry")}
        />
      )}
    </ContentView>
  );
}
