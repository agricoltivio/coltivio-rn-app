import { useState } from "react";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { useTranslation } from "react-i18next";
import { addDays, differenceInCalendarDays } from "date-fns";
import { Button } from "@/components/buttons/Button";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { DatePicker } from "@/components/datepicker/DatePicker";
import { NumberInput } from "@/components/inputs/NumberInput";
import { Switch } from "@/components/inputs/Switch";
import { Select } from "@/components/select/Select";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, H3 } from "@/theme/Typography";
import { useCropsQuery } from "@/features/crops/crops.hooks";
import { useFarmPlotsQuery } from "@/features/plots/plots.hooks";
import { getUsageCodeSelectData } from "@/features/plots/usage-codes";
import { usePermissions } from "@/features/user/users.hooks";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";
import { confirmDelete } from "@/utils/confirmDelete";
import { EditPlanRotationScreenProps } from "../navigation/crop-rotations-routes";
import {
  RecurrenceRule,
  RotationEntry,
  usePlanCropRotationsStore,
} from "./plan-crop-rotations.store";
import { recurrenceOverlapsItself } from "./utils/recurrenceOverlap";

/**
 * Adds or edits one rotation of the plan being edited (planner or draft). Nothing is saved
 * to the API here: the entry goes into the planner's store, "Plan speichern" saves the plan.
 */
export function EditPlanRotationScreen({
  navigation,
  route,
}: EditPlanRotationScreenProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { plotId, entryId } = route.params;

  const { plotPlans, addRotation, updateRotation, removeRotation } =
    usePlanCropRotationsStore();
  const { crops } = useCropsQuery();
  const { plots } = useFarmPlotsQuery();

  // The edited entry as it is in the plan; null for a new one
  const rotation: RotationEntry | null =
    (entryId &&
      plotPlans
        .find((plan) => plan.plotId === plotId)
        ?.rotations.find((entry) => entry.entryId === entryId)) ||
    null;

  const [cropId, setCropId] = useState(rotation?.cropId ?? "");
  // usage code as select value, preselected from the crop's default when picking a crop
  const [usage, setUsage] = useState(rotation?.usage?.toString() ?? "");
  const [fromDate, setFromDate] = useState(rotation?.fromDate ?? new Date());
  const [toDate, setToDate] = useState(rotation?.toDate ?? new Date());
  const [hasRecurrence, setHasRecurrence] = useState(!!rotation?.recurrence);
  const [interval, setInterval] = useState(
    String(rotation?.recurrence?.interval ?? 1),
  );
  const [until, setUntil] = useState<Date | null>(
    rotation?.recurrence?.until ?? null,
  );

  // Set by the user's own changes: leaving asks first
  const [hasUserChanges, setHasUserChanges] = useState(false);
  const { leaveWithoutPrompt } = useDiscardChangesPrompt(hasUserChanges);
  function withChange<TArgs extends unknown[]>(
    handler: (...args: TArgs) => void,
  ) {
    return (...args: TArgs) => {
      setHasUserChanges(true);
      handler(...args);
    };
  }

  const canDelete = rotation !== null && canWrite("field_calendar");

  // All order checks compare calendar days: loaded dates carry a time of day (UTC midnight
  // is 01:00 or 02:00 locally, depending on DST) and the pickers keep the time of their
  // value, so comparing timestamps would treat two dates on the same day as out of order.

  // A start past the end moves the end along, so the entry keeps its length.
  // The recurrence end moves along too when the new end passes it.
  function handleFromDateChange(newFromDate: Date) {
    setFromDate(newFromDate);
    if (differenceInCalendarDays(newFromDate, toDate) <= 0) return;
    // Never negative: picking a start repairs an entry loaded with the end before the start
    const lengthInDays = Math.max(
      0,
      differenceInCalendarDays(toDate, fromDate),
    );
    handleToDateChange(addDays(newFromDate, lengthInDays));
  }

  function handleToDateChange(newToDate: Date) {
    setToDate(newToDate);
    if (!until || differenceInCalendarDays(newToDate, until) <= 0) return;
    setUntil(addDays(until, differenceInCalendarDays(newToDate, toDate)));
  }

  // The pickers keep the order, this guards against dates loaded in the wrong order
  const datesInOrder =
    differenceInCalendarDays(toDate, fromDate) >= 0 &&
    (!hasRecurrence || !until || differenceInCalendarDays(until, toDate) >= 0);
  const intervalValid = !hasRecurrence || Number(interval) > 0;
  // A repeat must start after the previous one ended, as the API checks
  const overlapsOwnRepeat =
    hasRecurrence &&
    intervalValid &&
    recurrenceOverlapsItself(fromDate, toDate, Number(interval));
  const canSave =
    !!cropId && datesInOrder && intervalValid && !overlapsOwnRepeat;

  function handleSave() {
    if (!canSave) return;
    const recurrence: RecurrenceRule | undefined = hasRecurrence
      ? { interval: Number(interval), until: until ?? undefined }
      : undefined;
    const entry: RotationEntry = {
      entryId: rotation?.entryId ?? `new-${Date.now()}`,
      rotationId: rotation?.rotationId,
      cropId,
      usage: usage ? Number(usage) : null,
      sowingDate: rotation?.sowingDate,
      fromDate,
      toDate,
      recurrence,
    };
    if (rotation) updateRotation(plotId, entry.entryId, entry);
    else addRotation(plotId, entry);
    leaveWithoutPrompt();
    navigation.goBack();
  }

  function handleDelete() {
    if (!rotation) return;
    confirmDelete(() => {
      removeRotation(plotId, rotation.entryId);
      leaveWithoutPrompt();
      navigation.goBack();
    });
  }

  const plotName = plots?.find((plot) => plot.id === plotId)?.name;
  const cropOptions = (crops ?? []).map((crop) => ({
    label: crop.name,
    value: crop.id,
  }));

  return (
    <ContentView
      footerComponent={
        <BottomActionContainer
          style={{ flexDirection: "row", gap: theme.spacing.s }}
        >
          {canDelete && (
            <Button
              onPress={handleDelete}
              title={t("buttons.delete")}
              type="danger"
              style={{ flexGrow: 1 }}
            />
          )}
          <Button
            onPress={handleSave}
            title={t("buttons.confirm")}
            disabled={!canSave}
            style={{ flexGrow: 1 }}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={
          rotation
            ? t("crop_rotations.plan.edit_rotation")
            : t("crop_rotations.plan.add_rotation_title")
        }
      >
        <H2>
          {rotation
            ? t("crop_rotations.plan.edit_rotation")
            : t("crop_rotations.plan.add_rotation_title")}
        </H2>
        {plotName && <H3>{plotName}</H3>}
        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.s }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: theme.spacing.xs,
            }}
          >
            <View style={{ flex: 1 }}>
              <Select
                label={t("crops.crop")}
                value={cropId}
                data={cropOptions}
                onChange={withChange((selectedCropId: string) => {
                  setCropId(selectedCropId);
                  const selectedCrop = crops?.find(
                    (crop) => crop.id === selectedCropId,
                  );
                  setUsage(selectedCrop?.usage?.toString() ?? "");
                })}
                enableSearch
              />
            </View>
            <IonIconButton
              icon="add"
              color="black"
              iconSize={25}
              type="accent"
              onPress={() => navigation.navigate("CreateCrop")}
            />
          </View>
          <View>
            <Select
              label={t("forms.labels.usagecode")}
              value={usage}
              data={getUsageCodeSelectData(t)}
              onChange={withChange(setUsage)}
              onClear={usage ? withChange(() => setUsage("")) : undefined}
              enableSearch
              optional
            />
          </View>
          <DatePicker
            mode="date"
            locale={i18n.language}
            label={t("forms.labels.from")}
            date={fromDate}
            onConfirm={(date) => {
              if (date) withChange(handleFromDateChange)(date);
            }}
            clearable={false}
          />
          <DatePicker
            mode="date"
            locale={i18n.language}
            label={t("forms.labels.to")}
            date={toDate}
            minimumDate={fromDate}
            onConfirm={(date) => {
              if (date) withChange(handleToDateChange)(date);
            }}
            clearable={false}
          />
          <Switch
            style={{ marginTop: theme.spacing.m }}
            label={t("crop_rotations.plan.repeat")}
            value={hasRecurrence}
            onChange={(event) =>
              withChange(setHasRecurrence)(event.nativeEvent.value)
            }
          />
          {hasRecurrence && (
            <>
              <NumberInput
                label={t("crop_rotations.plan.repeat_interval_years")}
                value={interval}
                onChangeText={withChange(setInterval)}
                keyboardType="number-pad"
                error={
                  !intervalValid
                    ? t("forms.validation.required")
                    : overlapsOwnRepeat
                      ? t("crop_rotations.plan.repeat_longer_than_interval")
                      : undefined
                }
              />
              <DatePicker
                mode="date"
                locale={i18n.language}
                label={t("crop_rotations.plan.repeat_until")}
                // empty: repeats without an end
                date={until ?? undefined}
                minimumDate={toDate}
                onConfirm={(date) => withChange(setUntil)(date ?? null)}
                clearable={until !== null}
                optional
              />
            </>
          )}
        </View>
      </ScrollView>
    </ContentView>
  );
}
