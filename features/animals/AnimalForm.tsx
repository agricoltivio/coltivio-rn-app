import { AnimalCreateInput } from "@/api/animals.api";
import { useEffect, useRef } from "react";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHSwitch } from "@/components/inputs/RHSwitch";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHSelect } from "@/components/select/RHSelect";
import { IonIconButton } from "@/components/buttons/IconButton";
import {
  Control,
  FieldErrors,
  UseFormSetValue,
  useFormState,
  useWatch,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { useAnimalsQuery, useExternalAnimalsQuery } from "./animals.hooks";
import { useAvailableEarTagsQuery } from "./earTags.hooks";
import { toLocalDateString } from "@/utils/date";
import { useEarliestHerdChangeDateQuery, useHerdsQuery } from "./herds.hooks";
import { DrawerWeight } from "./AnimalWeightDrawer";
import { AnimalWeightField } from "./AnimalWeightField";

export type AnimalFormValues = Omit<
  AnimalCreateInput,
  "dateOfBirth" | "dateOfDeath" | "herdEffectiveDate"
> & {
  dateOfBirth: Date;
  dateOfDeath?: Date;
  // Since when the animal is in the selected herd (or out of its previous one)
  herdEffectiveDate?: Date;
};

// Animals entered within this many days of birth count as newborns: their herd
// membership defaults to the birth date instead of today
const NEWBORN_MAX_AGE_DAYS = 30;

type AnimalFormProps = {
  control: Control<AnimalFormValues>;
  errors: FieldErrors<AnimalFormValues>;
  setValue: UseFormSetValue<AnimalFormValues>;
  earTagData?: { label: string; value: string }[];
  showDeathFields?: boolean;
  onNavigateToCreateHerd?: () => void;
  // Herd the animal was in when the form opened; undefined when creating an animal
  initialHerdId?: string | null;
  // The edited animal; its herd history limits the herd date. Undefined when creating.
  animalId?: string;
  // Latest weight entry, or the weight entered for a new animal (saved after creating it)
  currentWeight?: DrawerWeight | null;
  onPendingWeightChange?: (weight: DrawerWeight) => void;
  // Adds an animal of another farm as mother (female) or father (male)
  onNavigateToCreateExternalParent?: (sex: "male" | "female") => void;
};

export function AnimalForm({
  control,
  errors,
  setValue,
  earTagData,
  showDeathFields,
  onNavigateToCreateHerd,
  initialHerdId,
  animalId,
  currentWeight,
  onPendingWeightChange,
  onNavigateToCreateExternalParent,
}: AnimalFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { availableEarTags } = useAvailableEarTagsQuery();
  const { herds } = useHerdsQuery();

  // Watch dateOfDeath to conditionally show deathReason
  const dateOfDeath = useWatch({ control, name: "dateOfDeath" });
  const animalType = useWatch({ control, name: "type" });
  const herdId = useWatch({ control, name: "herdId" });
  const dateOfBirth = useWatch({ control, name: "dateOfBirth" });
  const { dirtyFields } = useFormState({ control, name: "herdEffectiveDate" });
  const herdEffectiveDateTouched = dirtyFields.herdEffectiveDate === true;

  // The herd date only matters when the herd membership changes
  const isCreating = initialHerdId === undefined;
  const showHerdEffectiveDate = isCreating
    ? !!herdId
    : (herdId ?? null) !== initialHerdId;

  // A herd change can't take effect before the animal joined its current herd
  const { earliestEffectiveDate } = useEarliestHerdChangeDateQuery(
    animalId ? [animalId] : [],
    showHerdEffectiveDate,
  );

  // Default the herd date until the user picks one: birth date for newborns, else today
  useEffect(() => {
    if (!showHerdEffectiveDate || herdEffectiveDateTouched) return;
    const ageInDays = dateOfBirth
      ? (Date.now() - dateOfBirth.getTime()) / (1000 * 60 * 60 * 24)
      : Infinity;
    const isNewborn =
      isCreating && ageInDays >= 0 && ageInDays <= NEWBORN_MAX_AGE_DAYS;
    setValue("herdEffectiveDate", isNewborn ? dateOfBirth : new Date());
  }, [
    showHerdEffectiveDate,
    herdEffectiveDateTouched,
    dateOfBirth,
    isCreating,
    setValue,
  ]);

  // Only show parents of the same animal type
  const { animals } = useAnimalsQuery(
    true,
    animalType ? [animalType] : undefined,
    !!animalType,
  );
  // Animals of other farms can only be parents
  const { externalAnimals } = useExternalAnimalsQuery(
    animalType ? [animalType] : undefined,
    !!animalType,
  );

  // Clear parent selections when animal type changes (parent may not match new type)
  const prevTypeRef = useRef(animalType);
  useEffect(() => {
    if (prevTypeRef.current && prevTypeRef.current !== animalType) {
      setValue("motherId", undefined);
      setValue("fatherId", undefined);
    }
    prevTypeRef.current = animalType;
  }, [animalType, setValue]);

  const animalTypeData = [
    { label: t("animals.animal_types.goat"), value: "goat" },
    { label: t("animals.animal_types.sheep"), value: "sheep" },
    { label: t("animals.animal_types.cow"), value: "cow" },
    { label: t("animals.animal_types.horse"), value: "horse" },
    { label: t("animals.animal_types.donkey"), value: "donkey" },
    { label: t("animals.animal_types.pig"), value: "pig" },
    { label: t("animals.animal_types.deer"), value: "deer" },
  ];

  const sexData = [
    { label: t("animals.sex.male"), value: "male" },
    { label: t("animals.sex.female"), value: "female" },
  ];

  const deathReasonData = [
    { label: t("animals.death_reasons.died"), value: "died" },
    { label: t("animals.death_reasons.slaughtered"), value: "slaughtered" },
  ];

  const usageData = [
    { label: t("animals.usage_types.milk"), value: "milk" },
    { label: t("animals.usage_types.other"), value: "other" },
  ];

  const herdData =
    herds?.map((herd) => ({
      label: herd.name,
      value: herd.id,
    })) ?? [];

  // Use provided earTagData (for edit screen with current tag) or available ear tags
  const earTagSelectData =
    earTagData ??
    availableEarTags?.map((earTag) => ({
      label: earTag.number,
      value: earTag.id,
    })) ??
    [];

  // Parent options: name as main line, ear tag number as searchable secondary line
  // (for animals of other farms: marked as such, with their registration number).
  // The edited animal can't be its own parent.
  const parentCandidates = [
    ...(animals ?? []),
    ...(externalAnimals ?? []),
  ].filter((animal) => animal.id !== animalId);
  const toParentOption = (animal: (typeof parentCandidates)[number]) => ({
    label: animal.name,
    value: animal.id,
    description: animal.external
      ? [t("animals.external_animal"), animal.registrationNumber]
          .filter(Boolean)
          .join(" · ")
      : animal.earTag?.number,
  });
  const femaleAnimals = parentCandidates
    .filter((animal) => animal.sex === "female")
    .map(toParentOption);
  const maleAnimals = parentCandidates
    .filter((animal) => animal.sex === "male")
    .map(toParentOption);

  const parentFields: {
    name: "motherId" | "fatherId";
    sex: "female" | "male";
    options: typeof femaleAnimals;
  }[] = [
    { name: "motherId", sex: "female", options: femaleAnimals },
    { name: "fatherId", sex: "male", options: maleAnimals },
  ];

  return (
    <View
      style={{ gap: theme.spacing.xs, flex: 1, marginTop: theme.spacing.m }}
    >
      <RHTextInput
        name="name"
        control={control}
        label={t("forms.labels.name")}
        rules={{
          required: { value: true, message: t("forms.validation.required") },
        }}
        error={errors.name?.message}
      />
      <RHSelect
        name="type"
        control={control}
        label={t("forms.labels.type")}
        rules={{
          required: { value: true, message: t("forms.validation.required") },
        }}
        error={errors.type?.message}
        data={animalTypeData}
      />
      <RHSelect
        optional
        name="earTagId"
        control={control}
        // Clearing sends null, which removes it on save
        clearable
        label={t("ear_tags.ear_tag")}
        data={earTagSelectData}
        enableSearch
        error={errors.earTagId?.message}
      />
      <RHSelect
        name="sex"
        control={control}
        label={t("forms.labels.sex")}
        rules={{
          required: { value: true, message: t("forms.validation.required") },
        }}
        error={errors.sex?.message}
        data={sexData}
      />
      <RHDatePicker
        name="dateOfBirth"
        control={control}
        label={t("animals.date_of_birth")}
        mode="date"
        error={errors.dateOfBirth?.message}
      />
      <AnimalWeightField
        animalId={animalId}
        currentWeight={currentWeight ?? null}
        onPendingWeightChange={onPendingWeightChange}
      />
      <RHSwitch
        style={{ marginTop: theme.spacing.m, marginBottom: theme.spacing.m }}
        name="registered"
        control={control}
        label={t("animals.registered")}
      />
      <RHSelect
        name="usage"
        control={control}
        label={t("animals.usage")}
        rules={{
          required: { value: true, message: t("forms.validation.required") },
        }}
        error={errors.usage?.message}
        data={usageData}
      />
      <RHTextInput
        name="color"
        control={control}
        label={t("animals.color")}
        optional
        error={errors.color?.message}
      />
      {/* Herd select with + button */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: theme.spacing.xs,
        }}
      >
        <View style={{ flex: 1 }}>
          <RHSelect
            optional
            name="herdId"
            control={control}
            label={t("animals.herd")}
            data={herdData}
            error={errors.herdId?.message}
          />
        </View>
        {onNavigateToCreateHerd && (
          <IonIconButton
            icon="add"
            color="black"
            iconSize={25}
            type="accent"
            onPress={onNavigateToCreateHerd}
          />
        )}
      </View>
      {showHerdEffectiveDate && (
        <RHDatePicker
          name="herdEffectiveDate"
          control={control}
          mode="date"
          clearable={false}
          label={
            herdId ? t("animals.herd_member_since") : t("animals.herd_left_on")
          }
          minimumDate={earliestEffectiveDate ?? undefined}
          rules={{
            validate: (value) =>
              !(value instanceof Date) ||
              earliestEffectiveDate === null ||
              toLocalDateString(value) >=
                toLocalDateString(earliestEffectiveDate) ||
              t("animals.herd_membership_date_too_early"),
          }}
          error={errors.herdEffectiveDate?.message}
        />
      )}
      {parentFields.map((parent) => (
        <View
          key={parent.name}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.xs,
          }}
        >
          <View style={{ flex: 1 }}>
            <RHSelect
              optional
              name={parent.name}
              control={control}
              // Clearing sends null, which removes it on save
              clearable
              label={t(
                parent.sex === "female" ? "animals.mother" : "animals.father",
              )}
              data={parent.options}
              enableSearch
              error={errors[parent.name]?.message}
            />
          </View>
          {onNavigateToCreateExternalParent && animalType && (
            <IonIconButton
              icon="add"
              color="black"
              iconSize={25}
              type="accent"
              onPress={() => onNavigateToCreateExternalParent(parent.sex)}
            />
          )}
        </View>
      ))}
      {showDeathFields && (
        <>
          <RHDatePicker
            optional
            name="dateOfDeath"
            control={control}
            label={t("animals.date_of_death")}
            mode="date"
            error={errors.dateOfDeath?.message}
          />
          {dateOfDeath && (
            <RHSelect
              optional
              name="deathReason"
              control={control}
              label={t("animals.death_reason")}
              data={deathReasonData}
              error={errors.deathReason?.message}
            />
          )}
        </>
      )}
      <RHTextAreaInput
        name="notes"
        control={control}
        label={t("animals.notes")}
        optional
        error={errors.notes?.message}
      />
    </View>
  );
}
