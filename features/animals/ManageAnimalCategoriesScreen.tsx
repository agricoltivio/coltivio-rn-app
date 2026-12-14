import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { InlineDatePicker } from "@/components/datepicker/InlineDatePicker";
import { FormDrawer } from "@/components/bottom-drawer/FormDrawer";
import { Chip } from "@/components/chips/Chip";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, Subtitle } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/features/user/users.hooks";
import { Pressable, View } from "react-native";
import { Text } from "@/components/text/Text";
import { useTheme } from "styled-components/native";
import { formatLocalizedDate, toLocalDateString } from "@/utils/date";
import {
  useAnimalByIdQuery,
  useSetCustomOutdoorJournalCategoriesMutation,
} from "./animals.hooks";
import { ManageAnimalCategoriesScreenProps } from "./navigation/animals-routes";

const CATEGORY_OPTIONS = [
  "A1",
  "A2",
  "A3",
  "A4",
  "A5",
  "A6",
  "A7",
  "A8",
  "A9",
  "B1",
  "B2",
  "B3",
  "C1",
  "C2",
  "D1",
  "D2",
  "D3",
  "E1",
  "E2",
  "E3",
  "E4",
  "F1",
  "F2",
].map((val) => ({ label: val, value: val }));

type CategoryEntry = {
  startDate: string;
  endDate: string | null;
  category: string;
};

export function ManageAnimalCategoriesScreen({
  route,
  navigation,
}: ManageAnimalCategoriesScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { animalId } = route.params;
  const { animal } = useAnimalByIdQuery(animalId);

  const [entries, setEntries] = useState<CategoryEntry[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Modal form state
  const [modalCategory, setModalCategory] = useState("A1");
  const [modalStartDate, setModalStartDate] = useState(new Date());
  // null: the category applies without an end
  const [modalEndDate, setModalEndDate] = useState<Date | null>(null);
  // While a calendar is open the other fields and the buttons are hidden
  const [openCalendar, setOpenCalendar] = useState<"start" | "end" | null>(
    null,
  );

  // Initialize entries from animal data
  useEffect(() => {
    if (animal) {
      setEntries(
        animal.customOutdoorJournalCategories.map((e) => ({
          startDate: e.startDate,
          endDate: e.endDate,
          category: e.category,
        })),
      );
    }
  }, [animal]);

  // Detect overlapping entries (simple date range overlap, no recurrence)
  const overlappingIndices = useMemo(() => {
    const result = new Set<number>();
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i];
        const b = entries[j];
        const aStart = new Date(a.startDate).getTime();
        const aEnd = a.endDate ? new Date(a.endDate).getTime() : Infinity;
        const bStart = new Date(b.startDate).getTime();
        const bEnd = b.endDate ? new Date(b.endDate).getTime() : Infinity;
        if (aStart <= bEnd && aEnd >= bStart) {
          result.add(i);
          result.add(j);
        }
      }
    }
    return result;
  }, [entries]);

  const hasOverlaps = overlappingIndices.size > 0;

  const saveMutation = useSetCustomOutdoorJournalCategoriesMutation(() =>
    navigation.goBack(),
  );

  function openAddModal() {
    setEditingIndex(null);
    setModalCategory("A1");
    setModalStartDate(new Date());
    setModalEndDate(null);
    setOpenCalendar(null);
    setModalVisible(true);
  }

  function openEditModal(index: number) {
    const entry = entries[index];
    setEditingIndex(index);
    setModalCategory(entry.category);
    setModalStartDate(new Date(entry.startDate));
    setModalEndDate(entry.endDate ? new Date(entry.endDate) : null);
    setOpenCalendar(null);
    setModalVisible(true);
  }

  function handleModalConfirm() {
    const newEntry: CategoryEntry = {
      startDate: toLocalDateString(modalStartDate),
      endDate: modalEndDate ? toLocalDateString(modalEndDate) : null,
      category: modalCategory,
    };
    if (editingIndex !== null) {
      setEntries((prev) =>
        prev.map((e, i) => (i === editingIndex ? newEntry : e)),
      );
    } else {
      setEntries((prev) => [...prev, newEntry]);
    }
    setModalVisible(false);
  }

  function handleDelete(index: number) {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSave() {
    saveMutation.mutate({
      animalId,
      input: {
        entries: entries.map((e) => ({
          startDate: e.startDate,
          endDate: e.endDate,
          category: e.category as "A1",
        })),
      },
    });
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSave}
            loading={saveMutation.isPending}
            disabled={saveMutation.isPending || hasOverlaps}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("animals.manage_categories")}
      >
        <H2>{t("animals.manage_categories")}</H2>

        {/* Overlap warning */}
        {hasOverlaps && (
          <View
            style={{
              marginTop: theme.spacing.m,
              backgroundColor: theme.colors.white,
              borderRadius: 10,
              padding: theme.spacing.m,
              borderLeftWidth: 4,
              borderLeftColor: theme.colors.warning,
              flexDirection: "row",
              alignItems: "center",
              gap: theme.spacing.xs,
            }}
          >
            <Ionicons
              name="alert-circle"
              size={20}
              color={theme.colors.warning}
            />
            <Subtitle style={{ flex: 1 }}>
              {t("animals.category_overlap_warning")}
            </Subtitle>
          </View>
        )}

        {/* List of entries */}
        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.s }}>
          {entries.length === 0 && (
            <Subtitle>{t("common.no_entries")}</Subtitle>
          )}
          {entries.map((entry, index) => (
            <View
              key={index}
              style={{
                backgroundColor: theme.colors.white,
                borderRadius: 10,
                padding: theme.spacing.m,
                flexDirection: "row",
                alignItems: "center",
                gap: theme.spacing.s,
                ...(overlappingIndices.has(index) && {
                  borderWidth: 1,
                  borderColor: theme.colors.warning,
                }),
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: theme.colors.text,
                  }}
                >
                  {entry.category}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.colors.gray1,
                    marginTop: 2,
                  }}
                >
                  {formatLocalizedDate(new Date(entry.startDate), locale)}
                  {" – "}
                  {entry.endDate
                    ? formatLocalizedDate(new Date(entry.endDate), locale)
                    : t("animals.open_ended")}
                </Text>
              </View>
              {canWrite("animals") && (
                <Pressable
                  onPress={() => openEditModal(index)}
                  style={{ padding: theme.spacing.xs }}
                >
                  <Ionicons
                    name="pencil"
                    size={20}
                    color={theme.colors.primary}
                  />
                </Pressable>
              )}
              {canWrite("animals") && (
                <Pressable
                  onPress={() => handleDelete(index)}
                  style={{ padding: theme.spacing.xs }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={theme.colors.danger}
                  />
                </Pressable>
              )}
            </View>
          ))}
        </View>

        {/* Add button */}
        {canWrite("animals") && (
          <Button
            type="accent"
            title={t("animals.add_category_entry")}
            onPress={openAddModal}
            style={{ marginTop: theme.spacing.m }}
          />
        )}
      </ScrollView>

      {/* Add / edit an entry */}
      <FormDrawer
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={
          editingIndex !== null
            ? t("animals.custom_animal_category")
            : t("animals.add_category_entry")
        }
      >
        {openCalendar === null && (
          // Chips instead of a select: a select's list would open on top of this drawer
          <View style={{ gap: theme.spacing.xs }}>
            <Subtitle style={{ color: theme.colors.gray1 }}>
              {t("animals.category")}
            </Subtitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {CATEGORY_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  width={52}
                  active={option.value === modalCategory}
                  onPress={() => setModalCategory(option.value)}
                />
              ))}
            </View>
          </View>
        )}
        {openCalendar !== "end" && (
          <InlineDatePicker
            label={t("animals.start_date")}
            date={modalStartDate}
            onChange={setModalStartDate}
            onOpenChange={(open) => setOpenCalendar(open ? "start" : null)}
          />
        )}
        {openCalendar !== "start" && (
          <InlineDatePicker
            label={t("animals.end_date")}
            date={modalEndDate}
            onChange={setModalEndDate}
            onClear={() => setModalEndDate(null)}
            minimumDate={modalStartDate}
            optional
            onOpenChange={(open) => setOpenCalendar(open ? "end" : null)}
          />
        )}
        {openCalendar === null && (
          <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
            <Button
              title={t("buttons.cancel")}
              type="accent"
              style={{ flex: 1 }}
              onPress={() => setModalVisible(false)}
            />
            <Button
              title={t("buttons.confirm")}
              style={{ flex: 1 }}
              onPress={handleModalConfirm}
            />
          </View>
        )}
      </FormDrawer>
    </ContentView>
  );
}
