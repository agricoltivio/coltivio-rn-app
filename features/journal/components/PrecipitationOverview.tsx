import { PrecipitationMeasurement } from "@/api/precipitation.api";
import { dismissChartTooltips } from "@/components/charts/chartTooltipDismiss";
import {
  ChartMode,
  ChartViewSwitcher,
} from "@/components/charts/ChartViewSwitcher";
import { MonthCartesianChart } from "@/components/charts/MonthCartesianChart";
import { formatNumber } from "@/components/charts/unitScaling";
import { StatsTable, StatsTableRow } from "@/components/charts/StatsTable";
import { YearMultiSelect } from "@/components/charts/YearMultiSelect";
import { ListItem } from "@/components/list/ListItem";
import { Text } from "@/components/text/Text";
import { ScrollView } from "@/components/views/ScrollView";
import { H3, Headline, Subtitle } from "@/theme/Typography";
import {
  formatLocalizedDate,
  parseDateOnly,
  toLocalDateString,
} from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";
import { memo, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, SectionList, View } from "react-native";
import { useTheme } from "styled-components/native";
import {
  groupByMonth,
  monthlyPrecipitationData,
  precipitationYearStats,
} from "../journal-utils";
import {
  usePrecipitationQuery,
  useWeatherStationQuery,
} from "../precipitation.hooks";

// Years loaded for the chart and the list; the latest ones start selected
const LOADED_YEAR_COUNT = 5;
const INITIAL_YEAR_COUNT = 2;

/** Precipitation per month (years compared), the import station, and the daily values. */
export function PrecipitationOverview({
  title,
  header,
  canEdit,
  onPressDay,
  onPressStation,
}: {
  title: string;
  header: ReactNode;
  canEdit: boolean;
  // date "YYYY-MM-DD"
  onPressDay: (date: string) => void;
  onPressStation: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const currentYear = new Date().getFullYear();
  const { measurements, monthlyTotals, isLoading, isError } =
    usePrecipitationQuery(
      toLocalDateString(new Date(currentYear - LOADED_YEAR_COUNT + 1, 0, 1)),
      toLocalDateString(new Date(currentYear, 11, 31)),
    );
  const { station } = useWeatherStationQuery();

  const availableYears = useMemo(
    () =>
      [...new Set((monthlyTotals ?? []).map((total) => total.year))].sort(
        (first, second) => first - second,
      ),
    [monthlyTotals],
  );
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  // Once the data is there, start with the latest years (only once: all years may be deselected)
  const hasInitialYears = useRef(false);
  useEffect(() => {
    if (!hasInitialYears.current && availableYears.length > 0) {
      hasInitialYears.current = true;
      setSelectedYears(availableYears.slice(-INITIAL_YEAR_COUNT));
    }
  }, [availableYears]);

  const [pageView, setPageView] = useState<"chart" | "stats">("chart");
  const [chartMode, setChartMode] = useState<ChartMode>("monthly");
  const monthlyData = useMemo(
    () => monthlyPrecipitationData(monthlyTotals ?? []),
    [monthlyTotals],
  );
  const yearStats = useMemo(
    () => precipitationYearStats(measurements ?? []),
    [measurements],
  );

  const statsRows: StatsTableRow[] = useMemo(() => {
    const valuesPerYear = (valueOf: (year: number) => string | undefined) =>
      Object.fromEntries(
        selectedYears.map((year) => [year, valueOf(year) ?? "–"]),
      );
    return [
      {
        key: "total",
        label: t("journal.precipitation.total"),
        values: valuesPerYear((year) =>
          yearStats[year]
            ? `${formatNumber(yearStats[year].totalMm)} mm`
            : undefined,
        ),
      },
      {
        key: "rain-days",
        label: t("journal.precipitation.rain_days"),
        values: valuesPerYear((year) =>
          yearStats[year] ? String(yearStats[year].rainDays) : undefined,
        ),
      },
      {
        key: "max-day",
        label: t("journal.precipitation.max_day"),
        values: valuesPerYear((year) => {
          const maxDay = yearStats[year]?.maxDay;
          return maxDay
            ? `${formatNumber(maxDay.amountMm)} mm (${formatLocalizedDate(maxDay.date, i18n.language, "numeric", false)})`
            : undefined;
        }),
      },
    ];
  }, [selectedYears, yearStats, t, i18n.language]);

  // Daily values of the selected years, newest first, by month
  const sections = useMemo(() => {
    const visible = (measurements ?? [])
      .filter((measurement) =>
        selectedYears.includes(parseDateOnly(measurement.date).getFullYear()),
      )
      .reverse();
    return groupByMonth(visible, (measurement) =>
      parseDateOnly(measurement.date),
    ).map((section) => ({
      ...section,
      title: section.month.toLocaleDateString(i18n.language, {
        month: "long",
        year: "numeric",
      }),
      totalMm: section.data.reduce(
        (sum, measurement) => sum + measurement.amountMm,
        0,
      ),
    }));
  }, [measurements, selectedYears, i18n.language]);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(measurement) => measurement.id}
      stickySectionHeadersEnabled={false}
      renderScrollComponent={(scrollProps) => (
        <ScrollView
          {...scrollProps}
          showHeaderOnScroll
          headerTitleOnScroll={title}
        />
      )}
      onTouchStart={dismissChartTooltips}
      initialNumToRender={20}
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.m }}>
          {header}
          <StationCard
            stationName={station?.name}
            distanceKm={station?.distanceKm ?? null}
            canEdit={canEdit}
            onPress={onPressStation}
          />
          {availableYears.length > 0 && (
            <YearMultiSelect
              years={availableYears}
              selectedYears={selectedYears}
              onToggle={(year) =>
                setSelectedYears((previous) =>
                  previous.includes(year)
                    ? previous.filter((selected) => selected !== year)
                    : [...previous, year].sort(
                        (first, second) => first - second,
                      ),
                )
              }
            />
          )}
          {availableYears.length > 0 && (
            <View
              style={{
                backgroundColor: theme.colors.white,
                borderRadius: 10,
                padding: theme.spacing.m,
                gap: theme.spacing.s,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: theme.spacing.s,
                }}
              >
                <Subtitle style={{ flex: 1, fontWeight: "600" }}>
                  {t("journal.precipitation.chart_title")}
                </Subtitle>
                <ChartViewSwitcher
                  value={pageView}
                  onChange={setPageView}
                  options={[
                    { key: "chart", label: t("common.view_chart") },
                    { key: "stats", label: t("common.view_stats") },
                  ]}
                />
              </View>
              {pageView === "chart" ? (
                <>
                  <View style={{ alignItems: "flex-end" }}>
                    <ChartViewSwitcher
                      value={chartMode}
                      onChange={setChartMode}
                      options={[
                        {
                          key: "monthly",
                          label: t("harvests.chart_per_month"),
                        },
                        { key: "cumulative", label: t("harvests.chart_total") },
                      ]}
                    />
                  </View>
                  <MonthCartesianChart
                    mode={chartMode}
                    monthlyData={monthlyData}
                    selectedYears={selectedYears}
                    availableYears={availableYears}
                    unit={{ label: "mm", divisor: 1 }}
                  />
                </>
              ) : (
                <StatsTable
                  years={selectedYears}
                  availableYears={availableYears}
                  rows={statsRows}
                />
              )}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" />
        ) : (
          <Headline style={{ marginTop: theme.spacing.m }}>
            {isError
              ? t("errors.unexpected_retry_later")
              : t("journal.precipitation.no_values")}
          </Headline>
        )
      }
      renderSectionHeader={({ section }) => (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "baseline",
            paddingHorizontal: theme.spacing.xs,
            marginTop: theme.spacing.m,
            marginBottom: theme.spacing.s,
          }}
        >
          <H3>{section.title}</H3>
          <Text style={{ color: theme.colors.gray1 }}>
            {`${formatNumber(Math.round(section.totalMm * 10) / 10)} mm`}
          </Text>
        </View>
      )}
      renderItem={({ item, index, section }) => (
        <PrecipitationRow
          measurement={item}
          dateLabel={formatLocalizedDate(
            parseDateOnly(item.date),
            i18n.language,
          )}
          isFirst={index === 0}
          isLast={index === section.data.length - 1}
          onPress={canEdit ? onPressDay : undefined}
        />
      )}
    />
  );
}

// Where the values come from: the MeteoSwiss station, or an invitation to choose one
function StationCard({
  stationName,
  distanceKm,
  canEdit,
  onPress,
}: {
  stationName: string | undefined;
  distanceKm: number | null;
  canEdit: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!stationName && !canEdit) return null;
  return (
    <Pressable
      onPress={canEdit ? onPress : undefined}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.s,
        backgroundColor: theme.colors.white,
        borderRadius: 10,
        padding: theme.spacing.m,
      }}
    >
      <Ionicons name="rainy-outline" size={24} color={theme.colors.primary} />
      <Text style={{ flex: 1 }}>
        {stationName
          ? t("journal.precipitation.station_card", {
              name: stationName,
              distance: distanceKm === null ? "–" : formatNumber(distanceKm),
            })
          : t("journal.precipitation.station_card_none")}
      </Text>
      {canEdit && (
        <Ionicons name="chevron-forward" size={20} color={theme.colors.gray2} />
      )}
    </Pressable>
  );
}

const PrecipitationRow = memo(function PrecipitationRow({
  measurement,
  dateLabel,
  isFirst,
  isLast,
  onPress,
}: {
  measurement: PrecipitationMeasurement;
  dateLabel: string;
  isFirst: boolean;
  isLast: boolean;
  onPress?: (date: string) => void;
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
      <ListItem
        onPress={
          onPress
            ? () => onPress(toLocalDateString(parseDateOnly(measurement.date)))
            : undefined
        }
      >
        <ListItem.Content>
          <ListItem.Title>{dateLabel}</ListItem.Title>
          <ListItem.Body
            numberOfLines={1}
            style={{ color: theme.colors.gray1 }}
          >
            {[
              measurement.source === "meteoswiss"
                ? t("journal.precipitation.source_meteoswiss")
                : t("journal.precipitation.source_manual"),
              measurement.note,
            ]
              .filter(Boolean)
              .join(" · ")}
          </ListItem.Body>
        </ListItem.Content>
        <Text
          style={{
            fontWeight: "600",
            alignSelf: "center",
            marginRight: onPress ? 0 : theme.spacing.m,
          }}
        >{`${formatNumber(measurement.amountMm)} mm`}</Text>
        {onPress && <ListItem.Chevron />}
      </ListItem>
    </View>
  );
});
