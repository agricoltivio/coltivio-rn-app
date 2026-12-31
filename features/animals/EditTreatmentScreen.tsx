import { apiErrorMessage } from "@/utils/api-error-message";
import { parseDateOnly, toLocalDateString } from "@/utils/date";
import { Button } from "@/components/buttons/Button";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHNumberInput } from "@/components/inputs/RHNumberInput";
import { RHSwitch } from "@/components/inputs/RHSwitch";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { RHSelect } from "@/components/select/RHSelect";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, Subtitle } from "@/theme/Typography";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/features/user/users.hooks";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useAnimalsQuery } from "./animals.hooks";
import { useAnimalWeightsOnDay } from "./breeding.hooks";
import { useDrugsQuery } from "./drugs.hooks";
import {
  computeEffectiveDoseValue,
  TreatmentAnimalDoses,
  TreatmentDoseAnimal,
  TreatmentEffectiveDoseInputs,
  treatmentAnimalDosePayload,
  isWeightDosePerUnit,
} from "./TreatmentAnimalDoses";
import { DrugProposalInputs, proposeDrugValues } from "./treatmentDrugProposal";
import { EditTreatmentScreenProps } from "./navigation/animals-routes";
import {
  useDeleteTreatmentMutation,
  useTreatmentByIdQuery,
  useUpdateTreatmentMutation,
} from "./treatments.hooks";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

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

interface TreatmentFormValues {
  withDrug: boolean;
  drugId?: string;
  startDate: Date;
  endDate: Date;
  name: string;
  notes?: string;
  milkUsableDate?: Date;
  meatUsableDate?: Date;
  organsUsableDate?: Date;
  drugDoseValue?: string;
  drugDoseUnit?: DoseUnit;
  drugDosePerUnit?: DosePerUnit;
  drugReceivedFrom?: string;
  isAntibiotic: boolean;
  criticalAntibiotic: boolean;
  antibiogramAvailable: boolean;
}

export function EditTreatmentScreen({
  route,
  navigation,
}: EditTreatmentScreenProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const treatmentId = route.params.treatmentId!;
  const preselectedDrugId = route.params?.drugId;
  const { treatment } = useTreatmentByIdQuery(treatmentId);
  const { animals } = useAnimalsQuery();
  const { drugs } = useDrugsQuery();

  // Memoized: a new array on every render would re-run the drug-sync effect below on every render
  // and overwrite dose and dates while the user types them
  const routeAnimalIds = route.params?.animalIds;
  const selectedAnimalIds = useMemo(
    () => routeAnimalIds ?? treatment?.animals.map((animal) => animal.id) ?? [],
    [routeAnimalIds, treatment],
  );

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty, dirtyFields },
    setValue,
    getValues,
  } = useForm<TreatmentFormValues>({
    values: treatment
      ? {
          // Off for treatments saved without any drug data (e.g. hoof trimming)
          withDrug:
            !!treatment.drugId ||
            !!treatment.milkUsableDate ||
            !!treatment.meatUsableDate ||
            !!treatment.organsUsableDate ||
            treatment.isAntibiotic ||
            treatment.criticalAntibiotic ||
            treatment.antibiogramAvailable ||
            treatment.drugDoseValue != null ||
            !!treatment.drugDoseUnit ||
            !!treatment.drugDosePerUnit ||
            !!treatment.drugReceivedFrom,
          drugId: treatment.drugId || undefined,
          startDate: new Date(treatment.startDate),
          endDate: new Date(treatment.endDate),
          name: treatment.name,
          notes: treatment.notes || undefined,
          milkUsableDate: treatment.milkUsableDate
            ? new Date(treatment.milkUsableDate)
            : undefined,
          meatUsableDate: treatment.meatUsableDate
            ? new Date(treatment.meatUsableDate)
            : undefined,
          organsUsableDate: treatment.organsUsableDate
            ? new Date(treatment.organsUsableDate)
            : undefined,
          drugDoseValue:
            treatment.drugDoseValue != null
              ? String(treatment.drugDoseValue)
              : undefined,
          drugDoseUnit: treatment.drugDoseUnit ?? undefined,
          drugDosePerUnit: treatment.drugDosePerUnit ?? undefined,
          drugReceivedFrom: treatment.drugReceivedFrom ?? undefined,
          isAntibiotic: treatment.isAntibiotic,
          criticalAntibiotic: treatment.criticalAntibiotic,
          antibiogramAvailable: treatment.antibiogramAvailable,
        }
      : undefined,
  });

  // Apply preselected drug (e.g. after creating a new drug via the + button).
  // shouldDirty: true ensures drug-sync effect fires when returning from CreateDrug.
  useEffect(() => {
    if (preselectedDrugId) {
      setValue("drugId", preselectedDrugId, { shouldDirty: true });
    }
  }, [preselectedDrugId, setValue]);

  const withDrug = useWatch({ control, name: "withDrug" });
  const selectedDrugId = useWatch({ control, name: "drugId" });
  const endDate = useWatch({ control, name: "endDate" });
  const drugDoseValue = useWatch({ control, name: "drugDoseValue" });
  const drugDoseUnit = useWatch({ control, name: "drugDoseUnit" });
  const drugDosePerUnit = useWatch({ control, name: "drugDosePerUnit" });
  const startDate = useWatch({ control, name: "startDate" });
  const [effectiveDoseInputs, setEffectiveDoseInputs] =
    useState<TreatmentEffectiveDoseInputs>({});
  // Typed amounts belong to the drug and per-kg dose they were entered for. Without this they'd come back
  // and be sent after switching to "per animal" and back, or to another drug
  useEffect(() => {
    setEffectiveDoseInputs({});
  }, [drugDosePerUnit, selectedDrugId]);

  // Animals of the treatment are known before the animal list loads, so every selected animal is covered.
  // Weights and amounts are sent for exactly these animals, a missing one would be stored without
  const selectedAnimals = useMemo(
    () =>
      selectedAnimalIds.flatMap((animalId) => {
        const animal =
          animals?.find((candidate) => candidate.id === animalId) ??
          treatment?.animals.find((candidate) => candidate.id === animalId);
        return animal ? [animal] : [];
      }),
    [animals, treatment, selectedAnimalIds],
  );

  const selectedDrug = useMemo(() => {
    return drugs?.find((d) => d.id === selectedDrugId);
  }, [drugs, selectedDrugId]);

  // One treatment covers one animal type (older ones may mix types, then the first animal's type counts)
  const animalType = selectedAnimals[0]?.type;
  const drugTreatmentForType =
    selectedDrug && animalType
      ? selectedDrug.drugTreatment.find((dt) => dt.animalType === animalType)
      : undefined;
  // The drug has no dose and waiting times for the animal type, the user enters them by hand
  const drugNotDefinedForType =
    selectedDrug && animalType && !drugTreatmentForType
      ? animalType
      : undefined;

  // Proposes the drug's values when the drug or the animal type changes and moves the proposed dates
  // along with the end date; the rules are in proposeDrugValues
  const endDay = endDate ? toLocalDateString(endDate) : undefined;
  const previousProposalInputs = useRef<DrugProposalInputs | null>(null);
  useEffect(() => {
    // Wait until the form shows the saved treatment (filled in from `values` a render after loading),
    // otherwise its saved drug would count as a change and overwrite the saved values
    if (!treatment || !startDate) return;
    const drugId = selectedDrugId || undefined;
    // Drug list still loading (e.g. right after creating a drug), propose once it's there
    if (drugId && !selectedDrug) return;
    const current = { drugId, animalType, endDay };
    const previous = previousProposalInputs.current;
    previousProposalInputs.current = current;
    const toDay = (date: Date | undefined) =>
      date ? toLocalDateString(date) : undefined;
    const proposal = proposeDrugValues({
      previous,
      current,
      drug: selectedDrug,
      drugTreatment: drugTreatmentForType,
      drugPickedByUser: !!dirtyFields.drugId,
      savedAnimalTypes: treatment.animals.map((animal) => animal.type),
      usableDays: {
        milk: toDay(getValues("milkUsableDate")),
        meat: toDay(getValues("meatUsableDate")),
        organs: toDay(getValues("organsUsableDate")),
      },
    });
    if (proposal.flags) {
      setValue("isAntibiotic", proposal.flags.isAntibiotic, {
        shouldDirty: true,
      });
      setValue("criticalAntibiotic", proposal.flags.criticalAntibiotic, {
        shouldDirty: true,
      });
      setValue("drugReceivedFrom", proposal.flags.receivedFrom, {
        shouldDirty: true,
      });
    }
    // null clears the dose
    if (proposal.dose !== undefined) {
      setValue("drugDoseValue", proposal.dose?.value, { shouldDirty: true });
      setValue("drugDoseUnit", proposal.dose?.unit, { shouldDirty: true });
      setValue("drugDosePerUnit", proposal.dose?.perUnit, {
        shouldDirty: true,
      });
    }
    // Per date: absent keeps it, null clears it
    const usableDays = proposal.usableDays;
    if (usableDays) {
      const toDate = (day: string | null) =>
        day ? parseDateOnly(day) : undefined;
      if (usableDays.milk !== undefined)
        setValue("milkUsableDate", toDate(usableDays.milk), {
          shouldDirty: true,
        });
      if (usableDays.meat !== undefined)
        setValue("meatUsableDate", toDate(usableDays.meat), {
          shouldDirty: true,
        });
      if (usableDays.organs !== undefined)
        setValue("organsUsableDate", toDate(usableDays.organs), {
          shouldDirty: true,
        });
    }
  }, [
    treatment,
    startDate,
    selectedDrugId,
    selectedDrug,
    drugTreatmentForType,
    animalType,
    endDay,
    dirtyFields.drugId,
    getValues,
    setValue,
  ]);

  // Save errors from the API, e.g. a lost connection
  function showError(error: Error) {
    Alert.alert(
      t("common.error"),
      // The app's own message: error.message is technical (URL, status, a gateway's HTML)
      apiErrorMessage(error, t("common.unknown_error"), t),
    );
  }
  const updateTreatmentMutation = useUpdateTreatmentMutation(
    () => navigation.goBack(),
    showError,
  );
  const deleteTreatmentMutation = useDeleteTreatmentMutation(
    () => navigation.goBack(),
    showError,
  );

  const drugSelectData = useMemo(() => {
    const options =
      drugs?.map((drug) => ({
        label: drug.name,
        value: drug.id,
      })) ?? [];
    return [{ label: t("forms.labels.none"), value: "" }, ...options];
  }, [drugs, t]);

  // Weights the server would look up for animals without a stored weight (or all, if the start date changes)
  const startDay = startDate ? toLocalDateString(startDate) : "";
  const {
    weightOnDayByAnimalId,
    isError: weightsFailed,
    retry: retryWeights,
  } = useAnimalWeightsOnDay(
    selectedAnimalIds,
    startDay,
    isWeightDosePerUnit(drugDosePerUnit),
  );

  // Asks before leaving with unsaved changes (also changed animals and doses)
  const initialTreatmentAnimalIds = treatment?.animals?.map((a) => a.id) ?? [];
  useDiscardChangesPrompt(
    isDirty ||
      (!!treatment &&
        (selectedAnimalIds.length !== initialTreatmentAnimalIds.length ||
          selectedAnimalIds.some(
            (id: string) => !initialTreatmentAnimalIds.includes(id),
          ))) ||
      Object.keys(effectiveDoseInputs).length > 0,
  );

  if (!treatment) {
    return null;
  }

  // Same rule as the server: the weight stored at treatment time as long as the start date is unchanged,
  // else the latest weight entry on or before the start date. An amount that differs from stored
  // dose × weight was entered by hand and stays until it is changed.
  const startDateChanged = startDay !== treatment.startDate.slice(0, 10);
  // Amounts entered by hand belong to the saved drug and per-kg dose, after a change they no longer apply
  const savedDoseUnchanged =
    (selectedDrugId || null) === (treatment.drugId || null) &&
    drugDosePerUnit === treatment.drugDosePerUnit;
  const doseAnimals: TreatmentDoseAnimal[] = selectedAnimals.map((animal) => {
    const storedDose = treatment?.animalDoses?.find(
      (animalDose) => animalDose.animalId === animal.id,
    );
    const storedWeightKg = startDateChanged
      ? null
      : (storedDose?.animalWeightKg ?? null);
    const weightOnDay = weightOnDayByAnimalId.get(animal.id) ?? null;
    const weightKg = storedWeightKg ?? weightOnDay?.weightKg ?? null;
    const weightDate =
      storedWeightKg != null ? null : (weightOnDay?.date ?? null);
    // A stored weight needs no lookup
    const weightStatus: TreatmentDoseAnimal["weightStatus"] =
      storedWeightKg != null || weightOnDayByAnimalId.has(animal.id)
        ? "ready"
        : weightsFailed
          ? "error"
          : "loading";
    const storedEffectiveDoseValue = storedDose?.effectiveDoseValue ?? null;
    const isManual =
      storedEffectiveDoseValue != null &&
      storedEffectiveDoseValue !==
        (isWeightDosePerUnit(treatment?.drugDosePerUnit)
          ? computeEffectiveDoseValue(
              storedDose?.animalWeightKg ?? null,
              treatment?.drugDoseValue,
              treatment.drugDosePerUnit,
            )
          : null);
    return {
      id: animal.id,
      name: animal.name,
      earTagNumber: animal.earTag?.number ?? null,
      weightKg,
      weightDate,
      weightStatus,
      manualEffectiveDoseValue:
        isManual && savedDoseUnchanged ? storedEffectiveDoseValue : null,
    };
  });

  function onSubmit(data: TreatmentFormValues) {
    updateTreatmentMutation.mutate({
      id: treatmentId,
      animalIds: selectedAnimalIds,
      drugId: data.withDrug ? data.drugId || null : null,
      startDate: toLocalDateString(data.startDate),
      endDate: toLocalDateString(data.endDate),
      name: data.name,
      notes: data.notes,
      // Without a drug there is no withdrawal period and no dose
      milkUsableDate:
        data.withDrug && data.milkUsableDate
          ? toLocalDateString(data.milkUsableDate)
          : null,
      meatUsableDate:
        data.withDrug && data.meatUsableDate
          ? toLocalDateString(data.meatUsableDate)
          : null,
      organsUsableDate:
        data.withDrug && data.organsUsableDate
          ? toLocalDateString(data.organsUsableDate)
          : null,
      drugDoseValue:
        data.withDrug && data.drugDoseValue
          ? parseFloat(data.drugDoseValue)
          : null,
      drugDoseUnit: data.withDrug ? (data.drugDoseUnit ?? null) : null,
      drugDosePerUnit: data.withDrug ? (data.drugDosePerUnit ?? null) : null,
      drugReceivedFrom: data.withDrug ? data.drugReceivedFrom || null : null,
      isAntibiotic: data.withDrug && data.isAntibiotic,
      criticalAntibiotic: data.withDrug && data.criticalAntibiotic,
      antibiogramAvailable: data.withDrug && data.antibiogramAvailable,
      // Weight and amount per animal only for doses per kg or 100 kg, the API stores them as sent
      ...(data.withDrug && isWeightDosePerUnit(data.drugDosePerUnit)
        ? treatmentAnimalDosePayload(
            doseAnimals,
            effectiveDoseInputs,
            data.drugDoseValue,
            data.drugDosePerUnit,
          )
        : { animalWeights: [], effectiveDoseOverrides: [] }),
    });
  }

  // A deleted treatment is gone from the treatment journal, so ask first
  function onDelete() {
    Alert.alert(
      t("treatments.delete_confirm_title"),
      t("treatments.delete_confirm_message"),
      [
        { text: t("buttons.cancel"), style: "cancel" },
        {
          text: t("buttons.delete"),
          style: "destructive",
          onPress: () => deleteTreatmentMutation.mutate(treatmentId),
        },
      ],
    );
  }

  function openSelectAnimalsModal() {
    navigation.navigate("SelectAnimals", {
      initialSelectedIds: selectedAnimalIds,
      previousScreen: "EditTreatment",
      // One treatment covers one animal type, so the drug's dose and waiting times apply to all of them
      singleAnimalType: true,
    });
  }

  // Display text for selected animals
  const selectedAnimalsText = (() => {
    if (selectedAnimals.length === 0) {
      return t("treatments.no_animals_selected");
    }
    if (selectedAnimals.length === 1) {
      const animal = selectedAnimals[0];
      const earTag = animal.earTag?.number ? `${animal.earTag.number} - ` : "";
      return `${earTag}${animal.name}`;
    }
    return t("treatments.n_animals_selected", {
      count: selectedAnimals.length,
    });
  })();

  // Check if animals changed from initial
  const initialAnimalIds = treatment.animals?.map((a) => a.id) ?? [];
  const animalsChanged =
    selectedAnimalIds.length !== initialAnimalIds.length ||
    selectedAnimalIds.some((id: string) => !initialAnimalIds.includes(id));

  // Weights still loading or failed to load would be stored as missing, the API no longer looks them up.
  // The same goes for selected animals not known yet (newly added ones before the animal list loaded).
  const weightsMissing =
    withDrug &&
    isWeightDosePerUnit(drugDosePerUnit) &&
    (doseAnimals.length !== selectedAnimalIds.length ||
      doseAnimals.some((animal) => animal.weightStatus !== "ready"));
  // One treatment covers one animal type. Older treatments with mixed types stay editable as long as
  // their animals are unchanged, so the journal entry isn't altered
  const mixedAnimalTypes =
    animalsChanged &&
    new Set(selectedAnimals.map((animal) => animal.type)).size > 1;
  const canSave =
    selectedAnimalIds.length > 0 &&
    !mixedAnimalTypes &&
    !weightsMissing &&
    (isDirty || animalsChanged || Object.keys(effectiveDoseInputs).length > 0);

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <View
            style={{
              flexDirection: "row",
              gap: theme.spacing.s,
            }}
          >
            {canWrite("animals") && (
              <Button
                style={{ flexGrow: 1 }}
                type="danger"
                title={t("buttons.delete")}
                onPress={onDelete}
                disabled={
                  updateTreatmentMutation.isPending ||
                  deleteTreatmentMutation.isPending
                }
                loading={deleteTreatmentMutation.isPending}
              />
            )}
            {canWrite("animals") && (
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.save")}
                onPress={handleSubmit(onSubmit)}
                disabled={
                  !canSave ||
                  updateTreatmentMutation.isPending ||
                  deleteTreatmentMutation.isPending
                }
                loading={updateTreatmentMutation.isPending}
              />
            )}
          </View>
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={treatment.name}
        keyboardAware
      >
        <H2>{treatment.name}</H2>

        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.xs }}>
          {/* Animal selection card */}
          <View
            style={{
              backgroundColor: theme.colors.white,
              borderRadius: 10,
              padding: theme.spacing.m,
              borderLeftWidth: 4,
              borderLeftColor: theme.colors.primary,
            }}
          >
            <Subtitle style={{ marginBottom: theme.spacing.xs }}>
              {t("treatments.select_animal")}
            </Subtitle>
            <ListItem
              style={{
                backgroundColor: theme.colors.gray4,
                borderRadius: 8,
                paddingVertical: 12,
              }}
              onPress={openSelectAnimalsModal}
            >
              <ListItem.Content>
                <ListItem.Title
                  style={{
                    color:
                      selectedAnimals.length === 0
                        ? theme.colors.gray2
                        : undefined,
                  }}
                >
                  {selectedAnimalsText}
                </ListItem.Title>
              </ListItem.Content>
              <ListItem.Chevron />
            </ListItem>
            {mixedAnimalTypes && (
              <Subtitle
                style={{
                  color: theme.colors.danger,
                  marginTop: theme.spacing.xs,
                }}
              >
                {t("treatments.mixed_animal_types")}
              </Subtitle>
            )}
          </View>

          <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.xs }}>
            <RHTextInput
              name="name"
              control={control}
              label={t("treatments.treatment_name")}
              rules={{
                required: {
                  value: true,
                  message: t("forms.validation.required"),
                },
              }}
              error={errors.name?.message}
            />
            <RHDatePicker
              name="startDate"
              control={control}
              label={t("treatments.treatment_date")}
              mode="date"
              rules={{
                required: {
                  value: true,
                  message: t("forms.validation.required"),
                },
              }}
              error={errors.startDate?.message}
            />
            <RHDatePicker
              name="endDate"
              control={control}
              label={t("treatments.treatment_end_date")}
              mode="date"
              rules={{
                required: {
                  value: true,
                  message: t("forms.validation.required"),
                },
              }}
              error={errors.endDate?.message}
            />
          </View>

          {/* Everything that belongs to the drug, grouped like the animal card above */}
          <View
            style={{
              backgroundColor: theme.colors.white,
              borderRadius: 10,
              padding: theme.spacing.m,
              marginTop: theme.spacing.s,
              borderLeftWidth: 4,
              borderLeftColor: theme.colors.primary,
            }}
          >
            <RHSwitch
              label={t("drugs.drug")}
              control={control}
              name="withDrug"
            />

            {withDrug && (
              <View
                style={{ marginTop: theme.spacing.s, gap: theme.spacing.xs }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: theme.spacing.xs,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <RHSelect
                      name="drugId"
                      control={control}
                      label={t("treatments.select_drug")}
                      data={drugSelectData}
                      enableSearch
                      error={errors.drugId?.message}
                    />
                  </View>
                  {canWrite("animals") && (
                    <IonIconButton
                      icon="add"
                      iconSize={24}
                      color="black"
                      type="accent"
                      onPress={() =>
                        navigation.navigate("CreateDrug", {
                          previousScreen: "EditTreatment",
                        })
                      }
                    />
                  )}
                </View>

                {drugNotDefinedForType && (
                  <View
                    style={{
                      paddingLeft: theme.spacing.s,
                      borderLeftWidth: 4,
                      borderLeftColor: theme.colors.warning,
                    }}
                  >
                    <Subtitle style={{ color: theme.colors.gray1 }}>
                      {t("treatments.drug_not_defined_for_type", {
                        // Plural names are capitalized labels; only German keeps that mid-sentence
                        type: i18n.language.startsWith("de")
                          ? t(
                              `animals.animal_types_plural.${drugNotDefinedForType}`,
                            )
                          : t(
                              `animals.animal_types_plural.${drugNotDefinedForType}`,
                            ).toLocaleLowerCase(i18n.language),
                      })}
                    </Subtitle>
                  </View>
                )}

                {/* Dose settings, shown once a drug is selected */}
                {selectedDrug && (
                  <View
                    style={{
                      marginVertical: theme.spacing.s,
                    }}
                  >
                    <Subtitle style={{ marginBottom: theme.spacing.s }}>
                      {t("treatments.drug_configuration")}
                    </Subtitle>
                    <View style={{ gap: theme.spacing.xs }}>
                      <RHTextInput
                        optional
                        name="drugReceivedFrom"
                        control={control}
                        label={t("drugs.received_from")}
                      />
                      <View
                        style={{
                          flexDirection: "row",
                          gap: theme.spacing.xs,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <RHNumberInput
                            optional
                            name="drugDoseValue"
                            control={control}
                            label={t("drugs.dose_value")}
                            placeholder="0.0"
                            float
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <RHSelect
                            optional
                            name="drugDoseUnit"
                            control={control}
                            label={t("drugs.dose_unit")}
                            data={DOSE_UNITS.map((u) => ({
                              label: t(`drugs.dose_units.${u}`),
                              value: u,
                            }))}
                          />
                        </View>
                      </View>
                      <RHSelect
                        optional
                        name="drugDosePerUnit"
                        control={control}
                        label={t("drugs.dose_per_unit")}
                        data={DOSE_PER_UNITS.map((u) => ({
                          label: t(`drugs.dose_per_units.${u}`),
                          value: u,
                        }))}
                      />
                    </View>
                  </View>
                )}

                {selectedDrug && isWeightDosePerUnit(drugDosePerUnit) && (
                  <TreatmentAnimalDoses
                    animals={doseAnimals}
                    doseValue={drugDoseValue}
                    dosePerUnit={drugDosePerUnit}
                    doseUnitLabel={
                      drugDoseUnit ? t(`drugs.dose_units.${drugDoseUnit}`) : ""
                    }
                    effectiveDoseInputs={effectiveDoseInputs}
                    onEffectiveDoseInputsChange={setEffectiveDoseInputs}
                    onRetryWeights={retryWeights}
                  />
                )}

                <RHDatePicker
                  optional
                  name="milkUsableDate"
                  control={control}
                  label={t("treatments.milk_usable_date")}
                  mode="date"
                  error={errors.milkUsableDate?.message}
                />

                <RHDatePicker
                  optional
                  name="meatUsableDate"
                  control={control}
                  label={t("treatments.meat_usable_date")}
                  mode="date"
                  error={errors.meatUsableDate?.message}
                />

                <RHDatePicker
                  optional
                  name="organsUsableDate"
                  control={control}
                  label={t("treatments.organs_usable_date")}
                  mode="date"
                  error={errors.organsUsableDate?.message}
                />

                <RHSwitch
                  style={{ marginVertical: theme.spacing.s }}
                  label={t("drugs.is_antibiotic")}
                  control={control}
                  name="isAntibiotic"
                />

                <RHSwitch
                  style={{ marginVertical: theme.spacing.s }}
                  label={t("drugs.critical_antibiotic")}
                  control={control}
                  name="criticalAntibiotic"
                />

                <RHSwitch
                  style={{ marginVertical: theme.spacing.s }}
                  label={t("treatments.antibiogram_available")}
                  control={control}
                  name="antibiogramAvailable"
                />
              </View>
            )}
          </View>

          <RHTextAreaInput
            optional
            name="notes"
            control={control}
            label={t("common.notes")}
            error={errors.notes?.message}
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
