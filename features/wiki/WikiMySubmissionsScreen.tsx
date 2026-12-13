import { ContentView } from "@/components/containers/ContentView";
import { FilterChips } from "@/components/filters/FilterChips";
import { ListItem } from "@/components/list/ListItem";
import { Text } from "@/components/text/Text";
import { formatLocalizedDate } from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView } from "@/components/views/ScrollView";
import { useLocalSettings } from "@/features/user/LocalSettingsContext";
import { H2 } from "@/theme/Typography";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useMyChangeRequestsQuery } from "./wiki.hooks";
import { WikiMySubmissionsScreenProps } from "./navigation/wiki-routes";
import { WikiStatusBadge } from "./components/WikiStatusBadge";

type StatusFilter = "active" | "resolved" | "all";
const STATUS_FILTERS: StatusFilter[] = ["active", "resolved", "all"];

const ACTIVE_STATUSES = new Set(["draft", "under_review", "changes_requested"]);
const RESOLVED_STATUSES = new Set(["approved", "rejected"]);

function findTranslation<T extends { locale: string }>(
  translations: T[],
  currentLocale: string,
): T | undefined {
  return (
    translations.find((t) => t.locale === currentLocale) ??
    translations.find((t) => t.locale === "de")
  );
}

export function WikiMySubmissionsScreen({
  navigation,
}: WikiMySubmissionsScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { changeRequests, isLoading } = useMyChangeRequestsQuery();
  const { localSettings, updateLocalSettings } = useLocalSettings();
  const [filter, setFilter] = useState<StatusFilter>("active");

  // Mark all current CR statuses as seen when this screen is opened
  useEffect(() => {
    if (changeRequests.length === 0) return;
    const snapshot: Record<string, string> = {};
    for (const cr of changeRequests) {
      snapshot[cr.id] = cr.status;
    }
    updateLocalSettings("wikiSeenCrStatuses", {
      ...localSettings.wikiSeenCrStatuses,
      ...snapshot,
    });
    // Only when the change requests change: listing the settings would rerun it after its own update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changeRequests]);

  const filterLabels: Record<StatusFilter, string> = {
    all: t("wiki.submissions_filter_all"),
    active: t("wiki.submissions_filter_active"),
    resolved: t("wiki.submissions_filter_resolved"),
  };

  const filtered = useMemo(() => {
    if (filter === "active")
      return changeRequests.filter((cr) => ACTIVE_STATUSES.has(cr.status));
    if (filter === "resolved")
      return changeRequests.filter((cr) => RESOLVED_STATUSES.has(cr.status));
    return changeRequests;
  }, [changeRequests, filter]);

  return (
    <ContentView headerVisible>
      <ScrollView>
        <H2>{t("wiki.my_submissions")}</H2>
        <View
          style={{ marginTop: theme.spacing.m, marginBottom: theme.spacing.s }}
        >
          <FilterChips
            items={STATUS_FILTERS.map((f) => filterLabels[f])}
            selectedItems={new Set([filterLabels[filter]])}
            onToggle={(label) => {
              const found = STATUS_FILTERS.find(
                (k) => filterLabels[k] === label,
              );
              if (found) setFilter(found);
            }}
          />
        </View>

        {isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" />
        ) : filtered.length === 0 ? (
          <ListItem.Body style={{ marginTop: theme.spacing.l }}>
            {t("common.no_entries")}
          </ListItem.Body>
        ) : (
          <View style={{ marginTop: theme.spacing.s }}>
            {filtered.map((cr) => {
              const translation = findTranslation(cr.translations, locale);
              const isUnseen =
                cr.status !== localSettings.wikiSeenCrStatuses[cr.id];
              // Resolved ones show when they were decided, open ones when they were started
              const dateValue = cr.resolvedAt ?? cr.createdAt;
              const date =
                typeof dateValue === "string" ? new Date(dateValue) : null;
              const typeLabel =
                cr.type === "new_entry"
                  ? t("wiki.type_new_entry")
                  : t("wiki.type_change_request");
              return (
                <TouchableOpacity
                  key={cr.id}
                  activeOpacity={0.7}
                  onPress={() =>
                    navigation.navigate("WikiChangeRequestDraft", {
                      changeRequestId: cr.id,
                    })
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
                  <View style={{ flex: 1, gap: 6 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: theme.spacing.xs,
                      }}
                    >
                      {isUnseen && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: theme.colors.amber,
                          }}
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
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: theme.spacing.s,
                      }}
                    >
                      <WikiStatusBadge status={cr.status} />
                      <Text style={{ fontSize: 14, color: theme.colors.gray2 }}>
                        {date
                          ? `${typeLabel} · ${formatLocalizedDate(date, locale)}`
                          : typeLabel}
                      </Text>
                    </View>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={theme.colors.gray3}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ContentView>
  );
}
