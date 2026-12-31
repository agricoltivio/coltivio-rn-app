import * as Sentry from "@sentry/react-native";
import { ANIMAL_TYPES, AnimalType } from "@/api/animals.api";
import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHNumberInput } from "@/components/inputs/RHNumberInput";
import { RHSelect } from "@/components/select/RHSelect";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, Subtitle } from "@/theme/Typography";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useDrugByIdQuery, useUpdateDrugMutation } from "./drugs.hooks";
import { DrugTreatmentDefinitionFormScreenProps } from "./navigation/animals-routes";

type DoseUnit =
  | "tablet"
  | "capsule"
  | "patch"
  | "dose"
  | "mg"
  | "mcg"
  | "g"
  | "ml"
  | "drop";
type DosePerUnit =
  | "kg"
  | "ten_kg"
  | "hundred_kg"
  | "animal"
  | "day"
  | "total_amount";

interface DefinitionFormValues {
  animalType: AnimalType;
  doseValue: string;
  doseUnit: DoseUnit;
  dosePerUnit: DosePerUnit;
  milkWaitingDays: string;
  meatWaitingDays: string;
  organsWaitingDays: string;
}

const DOSE_UNITS: DoseUnit[] = [
  "ml",
  "g",
  "mg",
  "mcg",
  "tablet",
  "capsule",
  "patch",
  "dose",
  "drop",
];

const DOSE_PER_UNITS: DosePerUnit[] = [
  "animal",
  "kg",
  "ten_kg",
  "hundred_kg",
  "day",
  "total_amount",
];

// Adds a treatment definition to a drug (no animalType param) or edits the one for animalType.
// The animal type is chosen when adding and fixed afterwards.
export function DrugTreatmentDefinitionFormScreen({
  route,
  navigation,
}: DrugTreatmentDefinitionFormScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { drugId, animalType: editedAnimalType } = route.params;
  const isEdit = editedAnimalType !== undefined;
  const { drug } = useDrugByIdQuery(drugId);

  const editedDefinition = drug?.drugTreatment.find(
    (treatment) => treatment.animalType === editedAnimalType,
  );
  // Animal types that don't have a definition yet
  const freeAnimalTypes = ANIMAL_TYPES.filter(
    (type) =>
      !drug?.drugTreatment.some((treatment) => treatment.animalType === type),
  );

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
    watch,
  } = useForm<DefinitionFormValues>({
    values: drug
      ? editedDefinition
        ? {
            animalType: editedDefinition.animalType,
            doseValue: String(editedDefinition.doseValue),
            doseUnit: editedDefinition.doseUnit,
            dosePerUnit: editedDefinition.dosePerUnit,
            milkWaitingDays: String(editedDefinition.milkWaitingDays),
            meatWaitingDays: String(editedDefinition.meatWaitingDays),
            organsWaitingDays: String(editedDefinition.organsWaitingDays),
          }
        : {
            animalType: freeAnimalTypes[0],
            doseValue: "",
            doseUnit: "ml",
            dosePerUnit: "animal",
            milkWaitingDays: "",
            meatWaitingDays: "",
            organsWaitingDays: "",
          }
      : undefined,
    // Keep what was typed when the drug query refetches
    resetOptions: { keepDirtyValues: true },
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const updateDrugMutation = useUpdateDrugMutation(
    () => navigation.goBack(),
    (error) => {
      // The save failed: tell the user, the form stays filled for another try
      Sentry.captureException(error);
      Alert.alert(t("common.error"), t("errors.unexpected_retry"));
    },
  );

  function onSubmit(data: DefinitionFormValues) {
    if (!drug) return;
    const savedDefinition = {
      animalType: data.animalType,
      doseValue: parseFloat(data.doseValue),
      doseUnit: data.doseUnit,
      dosePerUnit: data.dosePerUnit,
      milkWaitingDays: parseInt(data.milkWaitingDays, 10),
      meatWaitingDays: parseInt(data.meatWaitingDays, 10),
      organsWaitingDays: parseInt(data.organsWaitingDays, 10),
    };
    // The API replaces all definitions of the drug: the others are sent unchanged
    const otherDefinitions = drug.drugTreatment
      .filter((treatment) => treatment.animalType !== data.animalType)
      .map((treatment) => ({
        animalType: treatment.animalType,
        doseValue: treatment.doseValue,
        doseUnit: treatment.doseUnit,
        dosePerUnit: treatment.dosePerUnit,
        milkWaitingDays: treatment.milkWaitingDays,
        meatWaitingDays: treatment.meatWaitingDays,
        organsWaitingDays: treatment.organsWaitingDays,
      }));
    updateDrugMutation.mutate({
      id: drugId,
      drugTreatment: [...otherDefinitions, savedDefinition],
    });
  }

  const watchedValues = watch();
  const isValid =
    !!watchedValues.animalType &&
    !!watchedValues.doseValue &&
    parseFloat(watchedValues.doseValue) > 0 &&
    !!watchedValues.doseUnit &&
    !!watchedValues.dosePerUnit &&
    !!watchedValues.milkWaitingDays &&
    parseInt(watchedValues.milkWaitingDays, 10) >= 0 &&
    !!watchedValues.meatWaitingDays &&
    parseInt(watchedValues.meatWaitingDays, 10) >= 0 &&
    !!watchedValues.organsWaitingDays &&
    parseInt(watchedValues.organsWaitingDays, 10) >= 0;

  if (!drug || (isEdit && !editedDefinition)) {
    return null;
  }

  const title = isEdit
    ? t("drugs.edit_treatment_definition")
    : t("drugs.new_treatment_definition");

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={
              !isValid || (isEdit && !isDirty) || updateDrugMutation.isPending
            }
            loading={updateDrugMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={title} keyboardAware>
        <H2>{title}</H2>
        <Subtitle style={{ marginTop: theme.spacing.xs }}>
          {/* When editing, the animal type is fixed and shown next to the drug name */}
          {isEdit
            ? `${drug.name} · ${t(`animals.animal_types.${editedAnimalType}`)}`
            : drug.name}
        </Subtitle>

        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.xs }}>
          {!isEdit && (
            <RHSelect
              name="animalType"
              control={control}
              label={t("forms.labels.type")}
              data={freeAnimalTypes.map((type) => ({
                label: t(`animals.animal_types.${type}`),
                value: type,
              }))}
              error={errors.animalType?.message}
            />
          )}

          {/* Dose inputs grouped together */}
          <View style={{ flexDirection: "row", gap: theme.spacing.xs }}>
            <View style={{ flex: 1 }}>
              <RHNumberInput
                name="doseValue"
                control={control}
                label={t("drugs.dose_value")}
                placeholder="0.0"
                float
                error={errors.doseValue?.message}
              />
            </View>
            <View style={{ flex: 1 }}>
              <RHSelect
                name="doseUnit"
                control={control}
                label={t("drugs.dose_unit")}
                data={DOSE_UNITS.map((unit) => ({
                  label: t(`drugs.dose_units.${unit}`),
                  value: unit,
                }))}
                error={errors.doseUnit?.message}
              />
            </View>
          </View>
          <RHSelect
            name="dosePerUnit"
            control={control}
            label={t("drugs.dose_per_unit")}
            data={DOSE_PER_UNITS.map((unit) => ({
              label: t(`drugs.dose_per_units.${unit}`),
              value: unit,
            }))}
            error={errors.dosePerUnit?.message}
          />

          <RHNumberInput
            name="milkWaitingDays"
            control={control}
            label={t("drugs.milk_waiting_days")}
            placeholder="0"
            error={errors.milkWaitingDays?.message}
          />
          <RHNumberInput
            name="meatWaitingDays"
            control={control}
            label={t("drugs.meat_waiting_days")}
            placeholder="0"
            error={errors.meatWaitingDays?.message}
          />
          <RHNumberInput
            name="organsWaitingDays"
            control={control}
            label={t("drugs.organs_waiting_days")}
            placeholder="0"
            error={errors.organsWaitingDays?.message}
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
