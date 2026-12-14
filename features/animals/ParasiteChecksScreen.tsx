import { AnimalType } from "@/api/animals.api";
import {
  ParasiteCheck,
  ParasiteCheckMethod,
  ParasiteType,
} from "@/api/parasite-checks.api";
import { FAB } from "@/components/buttons/FAB";
import { CategoryFilter } from "@/components/charts/CategoryFilter";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { ChartPager } from "@/components/charts/ChartPager";
import { ContentView } from "@/components/containers/ContentView";
import { TextInput } from "@/components/inputs/TextInput";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, H3, Subtitle } from "@/theme/Typography";
import { formatLocalizedDate, parseDateOnly } from "@/utils/date";
import Fuse from "fuse.js";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView as RNScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "styled-components/native";
import { ParasiteChecksScreenProps } from "./navigation/animals-routes";
import {
  FAMACHA_COLORS,
  FamachaDistributionRows,
  PARASITE_TYPES,
  parasiteCountUnitKey,
  TimelineChart,
} from "./ParasiteCharts";
import { useParasiteChecksQuery } from "./parasite-checks.hooks";

// Number of animals a check's value for this parasite is based on
function fecCoverage(check: ParasiteCheck, parasiteType: ParasiteType) {
  return check.fecSamples
    .filter((sample) =>
      sample.results.some((result) => result.parasiteType === parasiteType),
    )
    .reduce((sum, sample) => sum + sample.animalIds.length, 0);
}

export function ParasiteChecksScreen({
  navigation,
}: ParasiteChecksScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { checks: allChecks, isLoading } = useParasiteChecksQuery();

  // A check only contains one animal type; offer the types that have checks,
  // sorted alphabetically so the tabs don't move when checks are added
  const animalTypes = useMemo(() => {
    const types = new Set<AnimalType>();
    for (const check of allChecks) {
      if (check.animalType) types.add(check.animalType);
    }
    return [...types].sort((a, b) =>
      t(`animals.animal_types.${a}`).localeCompare(
        t(`animals.animal_types.${b}`),
      ),
    );
  }, [allChecks, t]);
  const [selectedAnimalType, setSelectedAnimalType] = useState<
    AnimalType | undefined
  >();
  // Without a selection, the first tab is shown
  const animalType =
    selectedAnimalType && animalTypes.includes(selectedAnimalType)
      ? selectedAnimalType
      : animalTypes[0];

  // Checks whose animals were all deleted have no type; they stay listed so they
  // can still be opened and deleted
  const allTypeChecks = allChecks.filter(
    (check) => check.animalType === animalType || check.animalType === null,
  );

  // Method chips (FAMACHA / fecal egg count) of the selected animal type filter the
  // charts and the list, none selected means all. Labels are the chip keys, mapped
  // back to the method.
  const methodByLabel: Record<string, ParasiteCheckMethod> = {};
  for (const check of allTypeChecks) {
    methodByLabel[t(`parasite_checks.methods.${check.method}`)] = check.method;
  }
  const methodLabels = Object.keys(methodByLabel).sort();
  const [selectedMethodLabels, setSelectedMethodLabels] = useState<string[]>(
    [],
  );
  const toggleMethod = (methodLabel: string) =>
    setSelectedMethodLabels((prev) =>
      prev.includes(methodLabel)
        ? prev.filter((label) => label !== methodLabel)
        : [...prev, methodLabel],
    );
  const visibleMethods = selectedMethodLabels
    .map((label) => methodByLabel[label])
    .filter((method) => method !== undefined);
  const [searchText, setSearchText] = useState("");

  // Charts include re-checks; every value shows how many animals it is based on
  const typeChecks = allTypeChecks.filter(
    (check) =>
      visibleMethods.length === 0 || visibleMethods.includes(check.method),
  );
  const typeCheckIds = new Set(typeChecks.map((check) => check.id));
  // From all checks of the type: a deworming after a FAMACHA check still matters for the
  // egg count charts when only fecal egg counts are selected
  const treatmentDates = allTypeChecks.flatMap((check) =>
    check.treatment ? [parseDateOnly(check.treatment.startDate)] : [],
  );
  // Counts and grades can't share an axis: a parasite with any counts gets the
  // average count chart, one with only grades the average grade per check
  const fecChartPages = PARASITE_TYPES.flatMap((parasiteType) => {
    const countPoints = typeChecks.flatMap((check) => {
      const entry = check.summary.fecByParasite.find(
        (fecEntry) => fecEntry.parasiteType === parasiteType,
      );
      return entry
        ? [
            {
              date: parseDateOnly(check.date),
              value: entry.avgCountPerGram,
              coverage: fecCoverage(check, parasiteType),
            },
          ]
        : [];
    });
    if (countPoints.length > 0)
      return [{ parasiteType, points: countPoints, graded: false }];
    const gradePoints = typeChecks.flatMap((check) => {
      const entry = check.summary.gradesByParasite.find(
        (gradeEntry) => gradeEntry.parasiteType === parasiteType,
      );
      return entry
        ? [
            {
              date: parseDateOnly(check.date),
              value: entry.averageGrade,
              coverage: fecCoverage(check, parasiteType),
            },
          ]
        : [];
    });
    return gradePoints.length > 0
      ? [{ parasiteType, points: gradePoints, graded: true }]
      : [];
  });
  const famachaChartChecks = typeChecks
    .filter((check) => check.method === "famacha")
    .map((check) => ({
      id: check.id,
      date: check.date,
      famachaAverage: check.summary.famachaAverage,
      animals: check.animals,
    }))
    .filter((chartCheck) => chartCheck.famachaAverage !== null);

  // Re-checks are listed inside their base check, or on their own when the method
  // filter hides the base check. The search only filters the list.
  const baseCheckItems = typeChecks
    .filter(
      (check) =>
        check.previousCheckId === null ||
        !typeCheckIds.has(check.previousCheckId),
    )
    .map((check) => ({
      check,
      title: check.name || t(`parasite_checks.methods.${check.method}`),
      methodLabel: t(`parasite_checks.methods.${check.method}`),
      date: formatLocalizedDate(parseDateOnly(check.date), locale),
      // Re-checks are shown inside their base check, the search finds them through it
      recheckTexts: check.rechecks.map((recheck) =>
        [recheck.name, formatLocalizedDate(parseDateOnly(recheck.date), locale)]
          .filter(Boolean)
          .join(" "),
      ),
    }));
  const baseChecks = searchText
    ? new Fuse(baseCheckItems, {
        minMatchCharLength: 1,
        keys: ["title", "methodLabel", "date", "recheckTexts"],
      })
        .search(searchText)
        .map((result) => result.item)
    : baseCheckItems;

  const title = t("parasite_checks.parasite_control");

  return (
    <ContentView headerVisible>
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={title}
        // Room for the FAB below the last check
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <H2>{title}</H2>

        {!isLoading && allChecks.length === 0 && (
          <Subtitle style={{ marginTop: theme.spacing.m }}>
            {t("parasite_checks.no_checks")}
          </Subtitle>
        )}

        {/* Charts and list are always for one animal type */}
        {/* Hidden when there is nothing to choose */}
        {animalTypes.length > 1 && (
          <RNScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: theme.spacing.m, flexGrow: 0 }}
            contentContainerStyle={{
              gap: theme.spacing.xs,
              paddingVertical: theme.spacing.xs,
            }}
          >
            {animalTypes.map((typeOption) => (
              <FilterChip
                key={typeOption}
                label={t(`animals.animal_types.${typeOption}`)}
                active={typeOption === animalType}
                onPress={() => setSelectedAnimalType(typeOption)}
              />
            ))}
          </RNScrollView>
        )}

        {methodLabels.length > 1 && (
          <View style={{ marginTop: theme.spacing.s }}>
            <CategoryFilter
              items={methodLabels}
              selected={selectedMethodLabels}
              onToggle={toggleMethod}
            />
          </View>
        )}

        {(fecChartPages.length > 0 || famachaChartChecks.length > 0) && (
          <>
            <ChartPager
              pages={[
                // FAMACHA first, then one page per parasite
                ...(famachaChartChecks.length > 0
                  ? [
                      {
                        key: "famacha",
                        content: (
                          <View>
                            <Subtitle
                              style={{
                                fontWeight: "600",
                                marginBottom: theme.spacing.s,
                              }}
                            >
                              {t("parasite_checks.famacha_distribution")}
                            </Subtitle>
                            <FamachaDistributionRows
                              checks={famachaChartChecks}
                            />
                            <ChartLegend
                              items={[1, 2, 3, 4, 5].map((score) => ({
                                color: FAMACHA_COLORS[score],
                                label: String(score),
                              }))}
                            />
                          </View>
                        ),
                      },
                    ]
                  : []),
                ...fecChartPages.map(({ parasiteType, points, graded }) => ({
                  key: parasiteType,
                  content: (
                    <View>
                      <Subtitle
                        style={{
                          fontWeight: "600",
                          marginBottom: theme.spacing.s,
                        }}
                      >
                        {t(`parasite_checks.parasite_types.${parasiteType}`)}
                        {graded
                          ? ` (${t("parasite_checks.grade")})`
                          : ` Ø (${t(parasiteCountUnitKey(parasiteType))})`}
                      </Subtitle>
                      <TimelineChart
                        points={points}
                        markers={treatmentDates}
                        minValue={0}
                        gradeScale={graded}
                        averageValues
                        unitLabel={
                          graded
                            ? undefined
                            : t(parasiteCountUnitKey(parasiteType))
                        }
                        color={theme.colors.primary}
                      />
                      <ChartLegend
                        items={[
                          {
                            color: theme.colors.primary,
                            label: graded
                              ? t("parasite_checks.average_grade_per_check")
                              : t("parasite_checks.average_per_check"),
                          },
                          {
                            color: theme.colors.warning,
                            label: t("parasite_checks.treatment"),
                          },
                        ]}
                      />
                    </View>
                  ),
                })),
              ]}
            />
            <Subtitle
              style={{
                fontSize: 12,
                color: theme.colors.gray2,
                marginTop: theme.spacing.xs,
              }}
            >
              {t("parasite_checks.chart_counts_info")}
            </Subtitle>
          </>
        )}

        {allChecks.length > 0 && (
          <View style={{ marginTop: theme.spacing.l }}>
            <H3>{t("parasite_checks.checks")}</H3>
            <View style={{ marginTop: theme.spacing.s }}>
              <TextInput
                hideLabel
                placeholder={t("forms.placeholders.search")}
                onChangeText={setSearchText}
                value={searchText}
              />
            </View>
            {baseChecks.length === 0 && (
              <Subtitle style={{ marginTop: theme.spacing.s }}>
                {t("common.no_entries")}
              </Subtitle>
            )}
            <View
              style={{
                marginTop: theme.spacing.s,
                borderRadius: 10,
                overflow: "hidden",
                backgroundColor: theme.colors.white,
              }}
            >
              {[...baseChecks]
                .sort(
                  (a, b) =>
                    parseDateOnly(b.check.date).getTime() -
                    parseDateOnly(a.check.date).getTime(),
                )
                .map(({ check, title: checkTitle, date }) => (
                  <ListItem
                    key={check.id}
                    style={{ paddingVertical: 5 }}
                    onPress={() =>
                      navigation.navigate("ParasiteCheckDetail", {
                        checkId: check.id,
                      })
                    }
                  >
                    <ListItem.Content>
                      <ListItem.Title>{checkTitle}</ListItem.Title>
                      <ListItem.Body>
                        {[
                          date,
                          t("parasite_checks.n_animals", {
                            count: check.animals.length,
                          }),
                          check.rechecks.length > 0
                            ? t("parasite_checks.n_rechecks", {
                                count: check.rechecks.length,
                              })
                            : undefined,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </ListItem.Body>
                    </ListItem.Content>
                    <ListItem.Chevron />
                  </ListItem>
                ))}
            </View>
          </View>
        )}
        <View style={{ height: theme.spacing.l }} />
      </ScrollView>

      {canWrite("animals") && (
        <FAB
          icon={{ name: "add", color: "white" }}
          onPress={() => navigation.navigate("ParasiteCheckForm", {})}
        />
      )}
    </ContentView>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: active ? theme.colors.primary : theme.colors.white,
        borderWidth: 1,
        borderColor: active ? theme.colors.primary : theme.colors.gray3,
      }}
    >
      <Subtitle
        style={{
          color: active ? theme.colors.white : theme.colors.gray1,
          fontSize: 14,
        }}
      >
        {label}
      </Subtitle>
    </TouchableOpacity>
  );
}
