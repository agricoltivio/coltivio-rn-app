import { CombinedJournalEntry, JournalEntryType } from "@/api/journal.api";
import { CategoryFilter } from "@/components/charts/CategoryFilter";
import { TextInput } from "@/components/inputs/TextInput";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { H3, Headline } from "@/theme/Typography";
import { Text } from "@/components/text/Text";
import { formatLocalizedDate, parseDateOnly } from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  memo,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, SectionList, View } from "react-native";
import { useTheme } from "styled-components/native";
import { groupByMonth } from "../journal-utils";
import { JournalFilter, useJournalEntriesQuery } from "../journal.hooks";

// Waits for a pause in typing before searching
const SEARCH_DELAY_MS = 300;

/** Farm, plot and animal entries in one list, grouped by month, with type chips and search. */
export function JournalEntriesList({
  title,
  header,
  onPressEntry,
}: {
  title: string;
  // Top of the list: title and tabs
  header: ReactNode;
  onPressEntry: (entry: CombinedJournalEntry) => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [selectedTypes, setSelectedTypes] = useState<JournalEntryType[]>([]);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(
      () => setSearch(searchText.trim()),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [searchText]);

  const filter: JournalFilter = useMemo(
    () => ({
      types: selectedTypes.length > 0 ? selectedTypes : undefined,
      search: search || undefined,
    }),
    [selectedTypes, search],
  );
  const {
    entries,
    readableTypes,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useJournalEntriesQuery(filter);

  // Entries are added and changed on the screens of each journal: reload when coming back
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const typeLabels: Record<JournalEntryType, string> = {
    farm: t("journal.types.farm"),
    plot: t("journal.types.plot"),
    animal: t("journal.types.animal"),
  };
  const chipTypes = readableTypes ?? [];

  const sections = useMemo(
    () =>
      groupByMonth(entries ?? [], (entry) => parseDateOnly(entry.date)).map(
        (section) => ({
          ...section,
          title: section.month.toLocaleDateString(i18n.language, {
            month: "long",
            year: "numeric",
          }),
        }),
      ),
    [entries, i18n.language],
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={(entry) => `${entry.type}-${entry.id}`}
      stickySectionHeadersEnabled={false}
      renderScrollComponent={(scrollProps) => (
        <ScrollView
          {...scrollProps}
          showHeaderOnScroll
          headerTitleOnScroll={title}
        />
      )}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      // room for the FAB below the last entry
      contentContainerStyle={{ paddingBottom: 120 }}
      // An element, not a component: the search field keeps its focus while typing
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.m }}>
          {header}
          {chipTypes.length > 1 && (
            <CategoryFilter
              items={chipTypes.map((type) => typeLabels[type])}
              selected={selectedTypes.map((type) => typeLabels[type])}
              onToggle={(label) => {
                const type = chipTypes.find(
                  (chipType) => typeLabels[chipType] === label,
                );
                if (!type) return;
                setSelectedTypes((previous) =>
                  previous.includes(type)
                    ? previous.filter((selected) => selected !== type)
                    : [...previous, type],
                );
              }}
            />
          )}
          <TextInput
            hideLabel
            placeholder={t("forms.placeholders.search")}
            onChangeText={setSearchText}
            value={searchText}
          />
        </View>
      }
      ListEmptyComponent={
        isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" />
        ) : (
          <Headline style={{ marginTop: theme.spacing.m }}>
            {isError
              ? t("errors.unexpected_retry_later")
              : t("journal.no_entries")}
          </Headline>
        )
      }
      ListFooterComponent={
        isFetchingNextPage ? (
          <ActivityIndicator style={{ marginTop: 16 }} />
        ) : undefined
      }
      renderSectionHeader={({ section }) => (
        <H3
          style={{
            paddingHorizontal: theme.spacing.xs,
            marginTop: theme.spacing.m,
            marginBottom: theme.spacing.s,
          }}
        >
          {section.title}
        </H3>
      )}
      renderItem={({ item, index, section }) => (
        <JournalEntryRow
          entry={item}
          dateLabel={formatLocalizedDate(
            parseDateOnly(item.date),
            i18n.language,
          )}
          isFirst={index === 0}
          isLast={index === section.data.length - 1}
          onPress={onPressEntry}
        />
      )}
    />
  );
}

// What an entry belongs to: the farm, a plot, or an animal (its ear tag only without a name)
function entryOrigin(entry: CombinedJournalEntry, farmLabel: string) {
  if (entry.type === "plot") return entry.plotName ?? "";
  if (entry.type === "animal")
    return entry.animalName || entry.earTagNumber || "";
  return farmLabel;
}

const ENTRY_ICONS: Record<JournalEntryType, keyof typeof Ionicons.glyphMap> = {
  farm: "home-outline",
  plot: "leaf-outline",
  animal: "paw-outline",
};

// One white block per month: rounded corners on its first and last entry
const JournalEntryRow = memo(function JournalEntryRow({
  entry,
  dateLabel,
  isFirst,
  isLast,
  onPress,
}: {
  entry: CombinedJournalEntry;
  dateLabel: string;
  isFirst: boolean;
  isLast: boolean;
  onPress: (entry: CombinedJournalEntry) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.colors.white,
        overflow: "hidden",
        borderTopLeftRadius: isFirst ? 10 : 0,
        borderTopRightRadius: isFirst ? 10 : 0,
        borderBottomLeftRadius: isLast ? 10 : 0,
        borderBottomRightRadius: isLast ? 10 : 0,
      }}
    >
      <ListItem onPress={() => onPress(entry)}>
        <View style={{ paddingLeft: theme.spacing.m, paddingTop: 2 }}>
          <Ionicons
            name={ENTRY_ICONS[entry.type]}
            size={20}
            color={theme.colors.primary}
          />
        </View>
        <ListItem.Content>
          <ListItem.Title numberOfLines={1}>{entry.title}</ListItem.Title>
          <ListItem.Body
            numberOfLines={1}
            style={{ color: theme.colors.gray1 }}
          >
            {[dateLabel, entryOrigin(entry, t("journal.origin_farm"))]
              .filter(Boolean)
              .join(" · ")}
          </ListItem.Body>
          {entry.content ? (
            <ListItem.Body numberOfLines={2}>{entry.content}</ListItem.Body>
          ) : null}
        </ListItem.Content>
        {entry.imageCount > 0 && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 3,
              alignSelf: "center",
            }}
            accessibilityLabel={t("journal.image_count", {
              count: entry.imageCount,
            })}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={theme.colors.gray2}
            />
            <Text style={{ color: theme.colors.gray2, fontSize: 14 }}>
              {entry.imageCount}
            </Text>
          </View>
        )}
        <ListItem.Chevron />
      </ListItem>
    </View>
  );
});
