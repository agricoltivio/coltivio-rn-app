import { PlotTillage, Tillage } from "@/api/tillages.api";
import { CategoryFilter } from "@/components/charts/CategoryFilter";
import { ChartPager } from "@/components/charts/ChartPager";
import { dismissChartTooltips } from "@/components/charts/chartTooltipDismiss";
import {
  ChartMode,
  ChartViewSwitcher,
} from "@/components/charts/ChartViewSwitcher";
import {
  MAX_CHART_YEARS,
  MonthCartesianChart,
} from "@/components/charts/MonthCartesianChart";
import { StatsTable, StatsTableRow } from "@/components/charts/StatsTable";
import { formatNumber, scaleUnit } from "@/components/charts/unitScaling";
import { YearMultiSelect } from "@/components/charts/YearMultiSelect";
import { TextInput } from "@/components/inputs/TextInput";
import { ListItem } from "@/components/list/ListItem";
import { Text } from "@/components/text/Text";
import { ScrollView } from "@/components/views/ScrollView";
import { H3, Headline, Subtitle } from "@/theme/Typography";
import { formatLocalizedDate } from "@/utils/date";
import Fuse from "fuse.js";
import {
  memo,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  SectionList,
  SectionListRenderItemInfo,
  View,
} from "react-native";
import { useTheme } from "styled-components/native";

// Years selected when the screen opens, older ones can be added with the chips
const INITIAL_YEAR_COUNT = 3;

// One entry of the list below the charts
type TillageListItem = {
  id: string;
  rawDate: string;
  date: string;
  plotName: string | undefined;
  actionLabel: string;
};

type TillageOverviewProps = {
  tillages: (Tillage | PlotTillage)[];
  // The per-plot screen shows the plot in its title, the rows don't repeat it
  showPlotName: boolean;
  // Screen title, shown in the navigation header once the list is scrolled
  title: string;
  // Top of the list, e.g. the title and the plot name
  header: ReactNode;
  onPressTillage: (tillageId: string) => void;
};

// Action chips on top filter both the chart carousel (worked area per month, one page
// per action) and the searchable list below
export function TillageOverview({
  tillages,
  showPlotName,
  title,
  header,
  onPressTillage,
}: TillageOverviewProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");

  const actionLabelOf = useCallback(
    (tillage: Tillage | PlotTillage) =>
      tillage.action === "custom"
        ? (tillage.customAction ?? t("tillages.actions.custom"))
        : t(`tillages.actions.${tillage.action}`),
    [t],
  );

  const allActions = useMemo(
    () => [...new Set(tillages.map(actionLabelOf))].sort(),
    [tillages, actionLabelOf],
  );
  const visibleActions =
    selectedActions.length === 0 ? allActions : selectedActions;

  const toggleAction = useCallback((actionLabel: string) => {
    setSelectedActions((prev) =>
      prev.includes(actionLabel)
        ? prev.filter((label) => label !== actionLabel)
        : [...prev, actionLabel],
    );
  }, []);

  const availableYears = useMemo(
    () =>
      [
        ...new Set(
          tillages.map((tillage) => new Date(tillage.date).getFullYear()),
        ),
      ].sort((a, b) => b - a),
    [tillages],
  );

  // One year selection for the charts and the list. Starts with the latest years and
  // stores the deselected ones, so a year with a new entry shows up right away.
  const [hiddenYears, setHiddenYears] = useState<number[]>(() =>
    availableYears.slice(INITIAL_YEAR_COUNT),
  );
  const [chartMode, setChartMode] = useState<ChartMode>("cumulative");
  const [pageView, setPageView] = useState<"chart" | "stats">("chart");
  const [showAllRows, setShowAllRows] = useState(false);
  const pageViewOptions = useMemo(
    () => [
      { key: "chart" as const, label: t("common.view_chart") },
      { key: "stats" as const, label: t("common.view_stats") },
    ],
    [t],
  );
  const selectedYears = useMemo(
    () =>
      availableYears
        .filter((year) => !hiddenYears.includes(year))
        .sort((a, b) => a - b)
        .slice(-MAX_CHART_YEARS),
    [availableYears, hiddenYears],
  );
  const toggleYear = useCallback(
    (year: number) => {
      if (!selectedYears.includes(year)) {
        if (selectedYears.length >= MAX_CHART_YEARS) {
          Alert.alert(
            t("common.max_years_selected", { count: MAX_CHART_YEARS }),
          );
          return;
        }
        setHiddenYears((prev) => prev.filter((hidden) => hidden !== year));
        return;
      }
      if (selectedYears.length === 1) return;
      setHiddenYears((prev) => [...prev, year]);
    },
    [selectedYears, t],
  );

  // action label -> year -> 12 monthly worked areas in hectares
  const monthlyAreaByAction = useMemo(() => {
    const byAction: Record<string, Record<number, number[]>> = {};
    for (const tillage of tillages) {
      const date = new Date(tillage.date);
      const year = date.getFullYear();
      const byYear = (byAction[actionLabelOf(tillage)] ??= {});
      const months = (byYear[year] ??= new Array<number>(12).fill(0));
      months[date.getMonth()] += tillage.size / 10000;
    }
    return byAction;
  }, [tillages, actionLabelOf]);
  // action label -> year -> number of tillages (one per plot and date)
  const passCountByAction = useMemo(() => {
    const byAction: Record<string, Record<number, number>> = {};
    for (const tillage of tillages) {
      const year = new Date(tillage.date).getFullYear();
      const byYear = (byAction[actionLabelOf(tillage)] ??= {});
      byYear[year] = (byYear[year] ?? 0) + 1;
    }
    return byAction;
  }, [tillages, actionLabelOf]);

  // Actions without data in the selected years get no chart page
  const chartActions = Object.keys(monthlyAreaByAction)
    .filter((actionLabel) => visibleActions.includes(actionLabel))
    .filter((actionLabel) =>
      selectedYears.some((year) => monthlyAreaByAction[actionLabel][year]),
    )
    .sort();

  const listSections = useMemo(() => {
    const items = tillages
      .filter((tillage) => visibleActions.includes(actionLabelOf(tillage)))
      .map(
        (tillage): TillageListItem => ({
          id: tillage.id,
          rawDate: tillage.date,
          date: formatLocalizedDate(
            new Date(tillage.date),
            i18n.language,
            "long",
            false,
          ),
          plotName: showPlotName ? tillage.plot.name : undefined,
          actionLabel: actionLabelOf(tillage),
        }),
      );

    let filtered = items;
    if (searchText) {
      const fuse = new Fuse(items, {
        minMatchCharLength: 1,
        keys: ["date", "plotName", "actionLabel"],
      });
      filtered = fuse.search(searchText).map((result) => result.item);
    }

    // grouped by year, newest first
    const byYear: Record<number, typeof filtered> = {};
    for (const item of filtered) {
      const year = new Date(item.rawDate).getFullYear();
      if (!selectedYears.includes(year)) continue;
      if (!byYear[year]) byYear[year] = [];
      byYear[year].push(item);
    }
    return Object.keys(byYear)
      .map(Number)
      .sort((a, b) => b - a)
      .map((year) => ({
        year,
        data: byYear[year].sort(
          (a, b) =>
            new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime(),
        ),
      }));
  }, [
    tillages,
    visibleActions,
    actionLabelOf,
    showPlotName,
    searchText,
    i18n.language,
    selectedYears,
  ]);

  // Mount the list one frame after the header, so the charts and the first rows
  // don't all render in the same frame
  const [listReady, setListReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setListReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Stable press handler, so the memoized rows don't re-render
  const onPressRef = useRef(onPressTillage);
  useEffect(() => {
    onPressRef.current = onPressTillage;
  });
  const handlePress = useCallback((id: string) => onPressRef.current(id), []);
  const renderItem = useCallback(
    ({
      item,
      index,
      section,
    }: SectionListRenderItemInfo<
      TillageListItem,
      { year: number; data: TillageListItem[] }
    >) => (
      <TillageRow
        item={item}
        isFirst={index === 0}
        isLast={index === section.data.length - 1}
        onPress={handlePress}
      />
    ),
    [handlePress],
  );

  return (
    <SectionList
      sections={listReady ? listSections : []}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      renderScrollComponent={(scrollProps) => (
        <ScrollView
          keyboardAware
          {...scrollProps}
          showHeaderOnScroll
          headerTitleOnScroll={title}
        />
      )}
      initialNumToRender={20}
      maxToRenderPerBatch={20}
      onTouchStart={dismissChartTooltips}
      // room for the FAB below the last entry
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.m }}>
          {header}
          {allActions.length > 1 && (
            <CategoryFilter
              items={allActions}
              selected={selectedActions}
              onToggle={toggleAction}
            />
          )}

          {availableYears.length > 0 && (
            <YearMultiSelect
              years={availableYears}
              selectedYears={selectedYears}
              onToggle={toggleYear}
            />
          )}

          {chartActions.length > 0 && (
            <View>
              <View
                style={{ flexDirection: "row", justifyContent: "flex-end" }}
              >
                <ChartViewSwitcher
                  value={pageView}
                  onChange={setPageView}
                  options={pageViewOptions}
                />
              </View>
              <ChartPager
                mountAllPages={pageView === "stats"}
                onPageChange={() => setShowAllRows(false)}
                style={{ marginTop: theme.spacing.xs }}
                pages={chartActions.map((actionLabel) => ({
                  key: actionLabel,
                  content: (
                    <TillageChartPage
                      actionLabel={actionLabel}
                      monthly={monthlyAreaByAction[actionLabel]}
                      passCountByYear={passCountByAction[actionLabel] ?? {}}
                      selectedYears={selectedYears}
                      availableYears={availableYears}
                      chartMode={chartMode}
                      setChartMode={setChartMode}
                      pageView={pageView}
                      showAllRows={showAllRows}
                      onToggleShowAllRows={() =>
                        setShowAllRows((showAll) => !showAll)
                      }
                    />
                  ),
                }))}
              />
            </View>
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
        listReady ? (
          <Headline style={{ marginTop: theme.spacing.m }}>
            {t("common.no_entries")}
          </Headline>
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
          {section.year}
        </H3>
      )}
      renderItem={renderItem}
    />
  );
}

// One list entry, one white block per year: rounded corners on its first and last entry
const TillageRow = memo(function TillageRow({
  item,
  isFirst,
  isLast,
  onPress,
}: {
  item: TillageListItem;
  isFirst: boolean;
  isLast: boolean;
  onPress: (id: string) => void;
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
      <ListItem onPress={() => onPress(item.id)}>
        <ListItem.Content>
          <ListItem.Title style={{ flex: 1 }}>
            {item.plotName
              ? t("plots.plot_name_date", {
                  name: item.plotName,
                  date: item.date,
                })
              : item.date}
          </ListItem.Title>
          <ListItem.Body>{item.actionLabel}</ListItem.Body>
        </ListItem.Content>
        <ListItem.Chevron />
      </ListItem>
    </View>
  );
});

// One carousel page: worked area of one action per month, or the numbers per year
function TillageChartPage({
  actionLabel,
  monthly,
  passCountByYear,
  selectedYears,
  availableYears,
  chartMode,
  setChartMode,
  pageView,
  showAllRows,
  onToggleShowAllRows,
}: {
  actionLabel: string;
  // year -> 12 monthly areas in hectares
  monthly: Record<number, number[]>;
  passCountByYear: Record<number, number>;
  selectedYears: number[];
  availableYears: number[];
  chartMode: ChartMode;
  setChartMode: (mode: ChartMode) => void;
  pageView: "chart" | "stats";
  showAllRows: boolean;
  onToggleShowAllRows: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const hectareSymbol = t("units.short.ha");
  const unit = scaleUnit(hectareSymbol, 0);

  const chartViewOptions = useMemo(
    () => [
      { key: "cumulative" as const, label: t("harvests.chart_total") },
      { key: "monthly" as const, label: t("harvests.chart_per_month") },
    ],
    [t],
  );

  // Average yearly area over all years with data, independent of the year selection
  const yearlyTotals = Object.values(monthly)
    .map((values) => values.reduce((sum, value) => sum + value, 0))
    .filter((yearTotal) => yearTotal > 0);
  const yearlyAverage =
    yearlyTotals.length > 0
      ? yearlyTotals.reduce((sum, value) => sum + value, 0) /
        yearlyTotals.length
      : 0;

  const tableRows = useMemo((): StatsTableRow[] => {
    const valuesPerYear = (valueOf: (year: number) => string | undefined) =>
      Object.fromEntries(
        selectedYears.map((year) => [year, valueOf(year) ?? "-"]),
      );
    return [
      {
        key: "area",
        label: t("forms.labels.area"),
        values: valuesPerYear((year) => {
          const area = (monthly[year] ?? []).reduce(
            (sum, value) => sum + value,
            0,
          );
          return area ? `${formatNumber(area)} ${hectareSymbol}` : undefined;
        }),
      },
      {
        key: "count",
        label: t("tillages.number_of_tillages"),
        values: valuesPerYear((year) =>
          passCountByYear[year] ? String(passCountByYear[year]) : undefined,
        ),
      },
    ];
  }, [monthly, passCountByYear, selectedYears, hectareSymbol, t]);

  return (
    <View style={{ gap: theme.spacing.s }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Subtitle style={{ flex: 1, fontWeight: "600" }}>
          {actionLabel}
        </Subtitle>
        {pageView === "chart" && (
          <ChartViewSwitcher
            value={chartMode}
            onChange={setChartMode}
            options={chartViewOptions}
          />
        )}
      </View>
      {yearlyAverage > 0 && (
        <Text style={{ color: theme.colors.gray1 }}>
          {t("common.yearly_average", {
            value: `${formatNumber(yearlyAverage)} ${hectareSymbol}`,
          })}
        </Text>
      )}
      {pageView === "chart" ? (
        <MonthCartesianChart
          mode={chartMode}
          monthlyData={monthly}
          selectedYears={selectedYears}
          availableYears={availableYears}
          unit={unit}
        />
      ) : (
        <StatsTable
          years={selectedYears}
          availableYears={availableYears}
          rows={tableRows}
          showAllRows={showAllRows}
          onToggleShowAllRows={onToggleShowAllRows}
        />
      )}
    </View>
  );
}
