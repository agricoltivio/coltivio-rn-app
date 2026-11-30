import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { SelectSearchModal } from "@/components/select/Select";
import { ScrollView } from "@/components/views/ScrollView";
import { useAnimalsQuery } from "@/features/animals/animals.hooks";
import { useFarmPlotsQuery } from "@/features/plots/plots.hooks";
import { usePermissions, useUserQuery } from "@/features/user/users.hooks";
import { H2 } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { NewJournalEntryScreenProps } from "./navigation/journal-routes";

type EntryOption = {
  key: "farm" | "plot" | "animal" | "precipitation";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

/** What to add to the journal: a farm, plot or animal entry, or precipitation. */
export function NewJournalEntryScreen({
  navigation,
}: NewJournalEntryScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { user } = useUserQuery();
  const isOwner = user?.farmRole === "owner";
  const [picking, setPicking] = useState<"plot" | "animal" | null>(null);

  const canWriteFieldCalendar = canWrite("field_calendar");
  const canWriteAnimals = canWrite("animals");
  const { plots } = useFarmPlotsQuery();
  const { animals } = useAnimalsQuery(true, undefined, canWriteAnimals);

  const options: EntryOption[] = [
    ...(isOwner
      ? [
          {
            key: "farm" as const,
            label: t("journal.new_entry_farm"),
            icon: "home-outline" as const,
          },
        ]
      : []),
    ...(canWriteFieldCalendar
      ? [
          {
            key: "plot" as const,
            label: t("journal.new_entry_plot"),
            icon: "leaf-outline" as const,
          },
        ]
      : []),
    ...(canWriteAnimals
      ? [
          {
            key: "animal" as const,
            label: t("journal.new_entry_animal"),
            icon: "paw-outline" as const,
          },
        ]
      : []),
    ...(canWriteFieldCalendar
      ? [
          {
            key: "precipitation" as const,
            label: t("journal.new_entry_precipitation"),
            icon: "rainy-outline" as const,
          },
        ]
      : []),
  ];

  // The form replaces this screen, so going back returns to the journal
  function choose(option: EntryOption["key"]) {
    if (option === "farm") navigation.replace("FarmJournalEntryForm", {});
    else if (option === "precipitation")
      navigation.replace("PrecipitationForm");
    else setPicking(option);
  }

  return (
    <ContentView headerVisible>
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("journal.new_entry")}
      >
        <H2>{t("journal.new_entry")}</H2>
        <View
          style={{
            marginTop: theme.spacing.m,
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          {options.map((option, index) => (
            <ListItem
              key={option.key}
              onPress={() => choose(option.key)}
              hideBottomDivider={index === options.length - 1}
            >
              <View
                style={{
                  paddingLeft: theme.spacing.m,
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name={option.icon}
                  size={22}
                  color={theme.colors.primary}
                />
              </View>
              <ListItem.Content style={{ justifyContent: "center" }}>
                <ListItem.Title>{option.label}</ListItem.Title>
              </ListItem.Content>
              <ListItem.Chevron />
            </ListItem>
          ))}
        </View>
      </ScrollView>

      <SelectSearchModal
        visible={picking === "plot"}
        title={t("journal.choose_plot")}
        data={(plots ?? []).map((plot) => ({
          label: plot.name,
          value: plot.id,
          description: plot.localId ?? undefined,
        }))}
        onSelect={(plotId) => {
          setPicking(null);
          navigation.replace("PlotJournalEntryForm", { plotId });
        }}
        onClose={() => setPicking(null)}
      />
      <SelectSearchModal
        visible={picking === "animal"}
        title={t("journal.choose_animal")}
        data={(animals ?? []).map((animal) => ({
          label: animal.name,
          value: animal.id,
          description: animal.earTag?.number ?? undefined,
        }))}
        onSelect={(animalId) => {
          setPicking(null);
          navigation.replace("AnimalJournalEntryForm", { animalId });
        }}
        onClose={() => setPicking(null)}
      />
    </ContentView>
  );
}
