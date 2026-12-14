import { WikiEntry, WikiMyEntry } from "@/api/wiki.api";
import { FAB } from "@/components/buttons/FAB";
import { ContentView } from "@/components/containers/ContentView";
import { FilterChips } from "@/components/filters/FilterChips";
import { TextInput } from "@/components/inputs/TextInput";
import { ListItem } from "@/components/list/ListItem";
import { Text } from "@/components/text/Text";
import { Ionicons } from "@expo/vector-icons";
import { H2 } from "@/theme/Typography";
import { useLocalSettings } from "@/features/user/LocalSettingsContext";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  SectionList,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "styled-components/native";
import {
  useMyChangeRequestsQuery,
  useMyWikiEntriesQuery,
  usePublicWikiQuery,
} from "./wiki.hooks";
import { WikiListScreenProps } from "./navigation/wiki-routes";

// Find the translation for the current locale, falling back to "de"
function findTranslation<T extends { locale: string }>(
  translations: T[],
  currentLocale: string,
): T | undefined {
  return (
    translations.find((t) => t.locale === currentLocale) ??
    translations.find((t) => t.locale === "de")
  );
}

// Plain-text preview of a markdown body for the list excerpt
function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links keep their text
    .replace(/^\s{0,3}#{1,6}\s.*$/gm, "") // headings, they often repeat the title
    .replace(/^\s*\|.*$/gm, "") // table rows
    .replace(/^\s{0,3}(>|[-*+]|\d+\.)\s+/gm, "") // quotes, list markers
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

type MergedEntry = (WikiEntry | WikiMyEntry) & { isPrivate: boolean };

type Section = {
  title: string;
  data: MergedEntry[];
};

// Priority order for banner: changes_requested > rejected > approved
type BannerActivity = "changes_requested" | "rejected" | "approved" | null;

export function WikiListScreen({ navigation }: WikiListScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    new Set(),
  );
  const { localSettings } = useLocalSettings();
  const onlyPrivate = localSettings.wikiOnlyPrivate;

  useEffect(() => {
    if (!localSettings.wikiOnboardingCompleted) {
      navigation.navigate("WikiOnboarding");
    }
    // Only on mount: finishing the onboarding sets the flag, which must not redirect again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { entries: publicEntries, isLoading: publicLoading } =
    usePublicWikiQuery();
  const { myEntries, isLoading: myLoading } = useMyWikiEntriesQuery();
  const { changeRequests } = useMyChangeRequestsQuery();

  // Determine if there's unseen activity to show a banner
  const bannerActivity = useMemo((): BannerActivity => {
    const unseen = changeRequests.filter(
      (cr) => cr.status !== localSettings.wikiSeenCrStatuses[cr.id],
    );
    if (unseen.some((cr) => cr.status === "changes_requested"))
      return "changes_requested";
    if (unseen.some((cr) => cr.status === "rejected")) return "rejected";
    if (unseen.some((cr) => cr.status === "approved")) return "approved";
    return null;
  }, [changeRequests, localSettings.wikiSeenCrStatuses]);

  const sections = useMemo((): Section[] => {
    if (!publicEntries && !myEntries) return [];

    // Merge public + my entries, deduplicating by id
    const seenIds = new Set<string>();
    const merged: MergedEntry[] = [];

    for (const entry of publicEntries ?? []) {
      seenIds.add(entry.id);
      // The public list also contains the farm's own private entries
      merged.push({ ...entry, isPrivate: entry.visibility === "private" });
    }
    for (const entry of myEntries ?? []) {
      if (!seenIds.has(entry.id)) {
        merged.push({ ...entry, isPrivate: entry.visibility === "private" });
      }
    }

    // When toggle is on, show only private entries
    const visibilityFiltered = onlyPrivate
      ? merged.filter((e) => e.isPrivate)
      : merged;

    // Client-side search filter by title and tag names
    const lowerSearchText = searchText.toLowerCase();
    const searchFiltered = searchText
      ? visibilityFiltered.filter((entry) => {
          const translation = findTranslation(entry.translations, locale);
          const titleMatches = translation?.title
            .toLowerCase()
            .includes(lowerSearchText);
          const tagMatches = entry.tags.some((entryTag) =>
            entryTag.tag.name.toLowerCase().includes(lowerSearchText),
          );
          return titleMatches || tagMatches;
        })
      : visibilityFiltered;

    // Category chip filter
    const filtered =
      selectedCategories.size > 0
        ? searchFiltered.filter((entry) => {
            const categoryTranslation = findTranslation(
              entry.category.translations,
              locale,
            );
            const categoryName =
              categoryTranslation?.name ?? entry.category.slug;
            return selectedCategories.has(categoryName);
          })
        : searchFiltered;

    // Group by category name in current locale
    const grouped: Record<string, MergedEntry[]> = {};
    for (const entry of filtered) {
      const categoryTranslation = findTranslation(
        entry.category.translations,
        locale,
      );
      const categoryName = categoryTranslation?.name ?? entry.category.slug;
      if (!grouped[categoryName]) grouped[categoryName] = [];
      grouped[categoryName].push(entry);
    }

    return Object.keys(grouped)
      .sort((a, b) => a.localeCompare(b))
      .map((title) => ({ title, data: grouped[title] }));
  }, [
    publicEntries,
    myEntries,
    searchText,
    onlyPrivate,
    selectedCategories,
    locale,
  ]);

  const isLoading = publicLoading || myLoading;

  // Collect all unique category names from the merged entry set for the chips
  const allCategories = useMemo(() => {
    const allEntries = [...(publicEntries ?? []), ...(myEntries ?? [])];
    const seen = new Set<string>();
    const names: string[] = [];
    for (const entry of allEntries) {
      const name =
        findTranslation(entry.category.translations, locale)?.name ??
        entry.category.slug;
      if (!seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }
    return names.sort((a, b) => a.localeCompare(b));
  }, [publicEntries, myEntries, locale]);

  const bannerLabel =
    bannerActivity === "changes_requested"
      ? t("wiki.activity_changes_requested")
      : bannerActivity === "rejected"
        ? t("wiki.activity_rejected")
        : bannerActivity === "approved"
          ? t("wiki.activity_approved")
          : null;

  const bannerIcon =
    bannerActivity === "changes_requested"
      ? "alert-circle-outline"
      : bannerActivity === "rejected"
        ? "close-circle-outline"
        : "checkmark-circle-outline";

  const bannerColor =
    bannerActivity === "changes_requested"
      ? theme.colors.amber
      : bannerActivity === "rejected"
        ? theme.colors.danger
        : theme.colors.blue;

  return (
    <ContentView headerVisible>
      <H2>{t("wiki.wiki")}</H2>

      {bannerLabel && (
        <TouchableOpacity
          onPress={() => navigation.navigate("WikiMySubmissions")}
          style={{
            // 1A = ~10% opacity of the status color
            backgroundColor: `${bannerColor}1A`,
            borderRadius: theme.radii.m,
            paddingVertical: theme.spacing.s,
            paddingHorizontal: theme.spacing.m,
            marginTop: theme.spacing.s,
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.s,
          }}
        >
          <Ionicons name={bannerIcon} size={20} color={bannerColor} />
          <Text
            style={{
              flex: 1,
              fontSize: 15,
              fontWeight: "500",
              color: theme.colors.gray0,
            }}
          >
            {bannerLabel}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={theme.colors.gray2}
          />
        </TouchableOpacity>
      )}

      <View
        style={{ marginTop: theme.spacing.m, marginBottom: theme.spacing.s }}
      >
        <TextInput
          hideLabel
          placeholder={t("forms.placeholders.search")}
          onChangeText={setSearchText}
          value={searchText}
        />
        <View style={{ marginTop: theme.spacing.s }}>
          <FilterChips
            items={allCategories}
            selectedItems={selectedCategories}
            onToggle={(name) =>
              setSelectedCategories((prev) => {
                const next = new Set(prev);
                if (next.has(name)) next.delete(name);
                else next.add(name);
                return next;
              })
            }
          />
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" />
      ) : (
        <View style={{ flex: 1 }}>
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            // Room for the last card above the FAB
            contentContainerStyle={{ paddingBottom: 96 }}
            renderSectionHeader={({ section: { title } }) => (
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: theme.colors.gray2,
                  marginTop: theme.spacing.l,
                  marginBottom: theme.spacing.s,
                  paddingHorizontal: theme.spacing.xs,
                }}
              >
                {title}
              </Text>
            )}
            renderItem={({ item }) => {
              const translation = findTranslation(item.translations, locale);
              const excerpt = stripMarkdown(translation?.body ?? "");
              // The lock is redundant when only private entries are shown
              const showLock = item.isPrivate && !onlyPrivate;
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() =>
                    navigation.navigate("WikiDetail", { entryId: item.id })
                  }
                  style={{
                    backgroundColor: theme.colors.white,
                    borderRadius: theme.radii.m,
                    padding: theme.spacing.m,
                    marginBottom: theme.spacing.s,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: theme.spacing.s,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: theme.spacing.xs,
                      }}
                    >
                      {showLock && (
                        <Ionicons
                          name="lock-closed-outline"
                          size={15}
                          color={theme.colors.gray2}
                        />
                      )}
                      <Text
                        numberOfLines={2}
                        style={{
                          flex: 1,
                          fontSize: 17,
                          fontWeight: "600",
                          color: theme.colors.gray0,
                        }}
                      >
                        {translation?.title ?? ""}
                      </Text>
                    </View>
                    {excerpt ? (
                      <Text
                        numberOfLines={2}
                        style={{
                          fontSize: 15,
                          lineHeight: 21,
                          color: theme.colors.gray2,
                          marginTop: 4,
                        }}
                      >
                        {excerpt}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={theme.colors.gray3}
                  />
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <ListItem.Body style={{ marginTop: theme.spacing.l }}>
                {t("common.no_entries")}
              </ListItem.Body>
            }
          />
        </View>
      )}

      <FAB
        icon={{ name: "add", color: "white" }}
        onPress={() => navigation.navigate("WikiEntryForm", {})}
      />
    </ContentView>
  );
}
