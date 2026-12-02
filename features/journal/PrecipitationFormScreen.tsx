import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHNumberInput } from "@/components/inputs/RHNumberInput";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { Text } from "@/components/text/Text";
import { ScrollView } from "@/components/views/ScrollView";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";
import { H2, H3 } from "@/theme/Typography";
import { confirmDelete } from "@/utils/confirmDelete";
import {
  formatLocalizedDate,
  parseDateOnly,
  toLocalDateString,
} from "@/utils/date";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "styled-components/native";
import { PrecipitationFormScreenProps } from "./navigation/journal-routes";
import {
  useDeletePrecipitationMutation,
  usePrecipitationQuery,
  useSetPrecipitationMutation,
  useWeatherStationQuery,
} from "./precipitation.hooks";

// the API's limit for one day
const MAX_AMOUNT_MM = 1000;

type FormValues = {
  date: Date;
  // mm, as typed
  amount: string;
  note: string;
};

/** Enter the precipitation of a day, or change / delete it. One value per day. */
export function PrecipitationFormScreen({
  navigation,
  route,
}: PrecipitationFormScreenProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  // "YYYY-MM-DD" of the day being changed; none for a new value
  const editedDate = route.params?.date;
  const { measurements, isLoading } = usePrecipitationQuery(
    editedDate ?? "",
    editedDate ?? "",
    editedDate !== undefined,
  );
  const existing = measurements?.[0];

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, errors },
  } = useForm<FormValues>({
    defaultValues: { date: new Date(), amount: "", note: "" },
  });
  // Fill the form once the day's value is loaded
  useEffect(() => {
    if (existing) {
      reset({
        date: parseDateOnly(existing.date),
        amount: String(existing.amountMm),
        note: existing.note ?? "",
      });
    }
  }, [existing, reset]);

  // A new value replaces what the picked day already has (also one entered by hand): say so
  const pickedDate = useWatch({ control, name: "date" });
  const pickedDay = pickedDate ? toLocalDateString(pickedDate) : "";
  const { measurements: pickedDayMeasurements } = usePrecipitationQuery(
    pickedDay,
    pickedDay,
    editedDate === undefined && pickedDay !== "",
  );
  const replacedValue = editedDate ? undefined : pickedDayMeasurements?.[0];

  const { leaveWithoutPrompt } = useDiscardChangesPrompt(isDirty);
  const leave = () => {
    leaveWithoutPrompt();
    navigation.goBack();
  };
  const setMutation = useSetPrecipitationMutation(leave);
  const deleteMutation = useDeletePrecipitationMutation(leave);
  // A value entered by hand can always be deleted. An imported one only when it isn't from the current
  // import station (import off or another station): the next import would bring it back.
  const { station } = useWeatherStationQuery(editedDate !== undefined);
  const canDelete =
    existing?.source === "manual" ||
    (existing?.source === "meteoswiss" &&
      station !== undefined &&
      existing.stationAbbr !== (station?.abbr ?? null));
  const isSaving = setMutation.isPending || deleteMutation.isPending;

  function onSubmit({ date, amount, note }: FormValues) {
    setMutation.mutate({
      date: editedDate ?? toLocalDateString(date),
      body: { amountMm: Number(amount), note: note.trim() || null },
    });
  }

  const title = t("journal.precipitation.title");
  if (editedDate && isLoading) {
    return (
      <ContentView headerVisible>
        <ActivityIndicator style={{ marginTop: 40 }} size="large" />
      </ContentView>
    );
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer
          style={{ flexDirection: "row", gap: theme.spacing.s }}
        >
          {/* values of the current station aren't deleted (the import would bring them back); entering a value
              replaces them */}
          {editedDate && canDelete && (
            <Button
              title={t("buttons.delete")}
              type="danger"
              style={{ flexGrow: 1 }}
              disabled={isSaving}
              onPress={() =>
                confirmDelete(() => deleteMutation.mutate(editedDate))
              }
            />
          )}
          <Button
            title={t("buttons.save")}
            style={{ flexGrow: 1 }}
            disabled={isSaving}
            loading={setMutation.isPending}
            onPress={handleSubmit(onSubmit)}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView keyboardAware showHeaderOnScroll headerTitleOnScroll={title}>
        <H2>{title}</H2>
        {editedDate && (
          <H3>
            {formatLocalizedDate(
              parseDateOnly(editedDate),
              i18n.language,
              "long",
            )}
          </H3>
        )}
        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.s }}>
          {/* The day of an existing value is fixed: another day is a new value */}
          {!editedDate && (
            <RHDatePicker
              control={control}
              name="date"
              mode="date"
              label={t("journal.precipitation.date")}
              maximumDate={new Date()}
              rules={{
                required: {
                  value: true,
                  message: t("forms.validation.required"),
                },
              }}
              error={errors.date?.message}
            />
          )}
          {replacedValue && (
            <Text style={{ color: theme.colors.gray1 }}>
              {t("journal.precipitation.replaces_value", {
                amount: replacedValue.amountMm,
              })}
            </Text>
          )}
          <RHNumberInput
            control={control}
            name="amount"
            float
            keyboardType="decimal-pad"
            label={t("journal.precipitation.amount")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
              validate: (value) =>
                (Number.isFinite(Number(value)) &&
                  Number(value) >= 0 &&
                  Number(value) <= MAX_AMOUNT_MM) ||
                t("journal.precipitation.amount_invalid", {
                  max: MAX_AMOUNT_MM,
                }),
            }}
            error={errors.amount?.message}
          />
          <RHTextInput
            control={control}
            name="note"
            label={t("journal.precipitation.note")}
            optional
          />
          {existing?.source === "meteoswiss" && (
            <Text style={{ color: theme.colors.gray1 }}>
              {t("journal.precipitation.station_source")}
            </Text>
          )}
        </View>
      </ScrollView>
    </ContentView>
  );
}
