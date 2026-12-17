import { toLocalDateString } from "@/utils/date";
import { Button } from "@/components/buttons/Button";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { Card } from "@/components/card/Card";
import { DatePicker } from "@/components/datepicker/DatePicker";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHNumberInput } from "@/components/inputs/RHNumberInput";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { Switch } from "@/components/inputs/Switch";
import { Select } from "@/components/select/Select";
import { ScrollView } from "@/components/views/ScrollView";
import { useCropsQuery } from "@/features/crops/crops.hooks";
import { Caption1, H2, H3 } from "@/theme/Typography";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useAddPlotStore } from "./add-plots.store";
import { AddPlotSummaryScreenProps } from "./navigation/plots-routes";
import { plotSaveErrorMessage } from "./plot-geometry";
import { useCreatePlotMutation, useCropForUsageCodeQuery } from "./plots.hooks";
import { getUsageCodeSelectData } from "./usage-codes";
import { recurrenceOverlapsItself } from "@/features/crop-rotations/plan/utils/recurrenceOverlap";
import type { Plot } from "@/api/plots.api";

type AddPlotFormValues = {
  name: string;
  additionalNotes?: string;
  localId?: string;
  cuttingDate?: Date;
  size: string;
};

export function AddPlotSummaryScreen({
  navigation,
}: AddPlotSummaryScreenProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  const addPlotStore = useAddPlotStore();
  // `usage`: the parcel's code from the cantonal data, if the plot was picked from there
  const {
    geometry,
    size,
    localId,
    cuttingDate,
    usage: parcelUsage,
  } = addPlotStore.data!;
  const { crops } = useCropsQuery();
  // the farm's existing crop for the parcel's code (by default code, rotations or name), see the API
  const { cropId: parcelCropId, isFetched: parcelCropFetched } =
    useCropForUsageCodeQuery(parcelUsage);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AddPlotFormValues>({
    defaultValues: {
      size: size.toString(),
      localId,
      cuttingDate: cuttingDate ? new Date(cuttingDate) : undefined,
    },
  });

  // Crop rotation created together with the plot. Defaults: this year, repeating every year.
  const currentYear = new Date().getFullYear();
  const [cropId, setCropId] = useState("");
  const [suggestedCropId, setSuggestedCropId] = useState<string | null>(null);
  const [createRotation, setCreateRotation] = useState(false);
  const [fromDate, setFromDate] = useState(new Date(currentYear, 0, 1));
  const [toDate, setToDate] = useState(new Date(currentYear, 11, 31));
  const [repeatYearly, setRepeatYearly] = useState(true);
  // select value, "" = no usage code
  const [rotationUsage, setRotationUsage] = useState("");
  const [showCropError, setShowCropError] = useState(false);

  function selectCrop(selectedCropId: string) {
    setCropId(selectedCropId);
    setShowCropError(false);
    setCreateRotation(true);
    // the crop suggested for the parcel takes the parcel's code (the crop may have none or another
    // default, e.g. Naturwiese for all meadow codes), any other crop its own default. A crop without
    // a default (e.g. one just created) falls back to the parcel's code, so it isn't lost
    const selectedCrop = crops?.find((crop) => crop.id === selectedCropId);
    const usage =
      selectedCropId === parcelCropId && parcelUsage !== undefined
        ? parcelUsage
        : (selectedCrop?.usage ?? parcelUsage);
    setRotationUsage(usage?.toString() ?? "");
  }

  // Once the crops (and the crop for the parcel's code) are loaded: suggest that crop. Without one
  // nothing is preselected, the user picks or creates one.
  // Afterwards: a crop created through the plus button (it appears in the list) gets selected.
  const knownCropIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!crops) return;
    if (knownCropIdsRef.current === null) {
      if (parcelUsage !== undefined && !parcelCropFetched) return;
      knownCropIdsRef.current = new Set(crops.map((crop) => crop.id));
      if (parcelCropId) {
        setSuggestedCropId(parcelCropId);
        selectCrop(parcelCropId);
      }
      return;
    }
    const knownCropIds = knownCropIdsRef.current;
    const newCrop = crops.find((crop) => !knownCropIds.has(crop.id));
    knownCropIdsRef.current = new Set(crops.map((crop) => crop.id));
    if (newCrop) selectCrop(newCrop.id);
    // selectCrop only reads crops, which is a dependency
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crops, parcelUsage, parcelCropId, parcelCropFetched]);

  const createPlotMutation = useCreatePlotMutation(
    (plot: Plot) => {
      addPlotStore.reset();
      navigation.popTo("PlotsMap", { selectedPlotId: plot.id });
    },
    (error) => Alert.alert(t("common.error"), plotSaveErrorMessage(error, t)),
  );

  // a yearly repeat must end before its next repeat starts (the API rejects it otherwise)
  const overlapsOwnRepeat =
    createRotation &&
    repeatYearly &&
    recurrenceOverlapsItself(fromDate, toDate, 1);

  function onSubmit({ size, cuttingDate, ...rest }: AddPlotFormValues) {
    if (createRotation && !cropId) {
      setShowCropError(true);
      return;
    }
    if (overlapsOwnRepeat) return;
    createPlotMutation.mutate({
      ...rest,
      geometry,
      size: Number(size),
      cuttingDate: cuttingDate ? toLocalDateString(cuttingDate) : undefined,
      cropRotation: createRotation
        ? {
            cropId,
            fromDate: toLocalDateString(fromDate),
            toDate: toLocalDateString(toDate),
            // sent explicitly, also "none": the select starts with the crop's default
            usage: rotationUsage ? Number(rotationUsage) : null,
            recurrence: repeatYearly ? { interval: 1 } : undefined,
          }
        : undefined,
    });
  }

  return (
    <ContentView
      footerComponent={
        <BottomActionContainer>
          <Button
            type="primary"
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={createPlotMutation.isPending}
            loading={createPlotMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("plots.add.summary.heading")}
        keyboardAware
      >
        <H2>{t("plots.add.summary.heading")}</H2>
        <View
          style={{ gap: theme.spacing.xs, flex: 1, marginTop: theme.spacing.m }}
        >
          <RHTextInput
            name="name"
            control={control}
            label={t("forms.labels.name")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.name?.message}
          />
          <RHTextInput
            name="localId"
            control={control}
            label={t("forms.labels.local_id")}
            optional
          />
          <RHDatePicker
            name="cuttingDate"
            control={control}
            mode="date"
            label={t("forms.labels.cutting_date")}
            optional
          />
          <RHNumberInput
            name="size"
            control={control}
            label={t("forms.labels.size_m2")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.size?.message}
          />
          <RHTextAreaInput
            name="additionalNotes"
            control={control}
            label={t("forms.labels.additional_notes")}
            optional
          />
        </View>

        {/* Crop rotation in its own card: separate from the plot's own fields */}
        <Card style={{ marginTop: theme.spacing.l, gap: theme.spacing.s }}>
          <H3>{t("plots.add.rotation.title")}</H3>
          <Caption1 style={{ color: theme.colors.gray2 }}>
            {t("plots.add.rotation.hint")}
          </Caption1>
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
                data={
                  crops?.map((crop) => ({
                    label: crop.name,
                    value: crop.id,
                  })) ?? []
                }
                onChange={selectCrop}
                enableSearch
                error={
                  showCropError ? t("forms.validation.required") : undefined
                }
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
          {suggestedCropId !== null && cropId === suggestedCropId && (
            <Caption1 style={{ color: theme.colors.gray2 }}>
              {t("plots.add.rotation.suggested", { code: parcelUsage })}
            </Caption1>
          )}
          <Switch
            label={t("plots.add.rotation.create")}
            value={createRotation}
            onChange={(event) => setCreateRotation(event.nativeEvent.value)}
          />
          {createRotation && (
            <>
              <DatePicker
                mode="date"
                locale={i18n.language}
                label={t("forms.labels.from")}
                date={fromDate}
                onConfirm={(date) => {
                  if (!date) return;
                  setFromDate(date);
                  if (date > toDate) setToDate(date);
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
                  if (date) setToDate(date);
                }}
                clearable={false}
                error={
                  overlapsOwnRepeat
                    ? t("crop_rotations.plan.repeat_overlaps")
                    : undefined
                }
              />
              <Select
                label={t("forms.labels.usagecode")}
                value={rotationUsage}
                data={getUsageCodeSelectData(t)}
                onChange={setRotationUsage}
                onClear={rotationUsage ? () => setRotationUsage("") : undefined}
                enableSearch
                optional
              />
              <Switch
                label={t("plots.add.rotation.repeat_yearly")}
                value={repeatYearly}
                onChange={(event) => setRepeatYearly(event.nativeEvent.value)}
              />
            </>
          )}
        </Card>
      </ScrollView>
    </ContentView>
  );
}
