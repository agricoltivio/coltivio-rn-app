import { ANIMAL_TYPES, AnimalType } from "@/api/animals.api";
import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { RHSelect } from "@/components/select/RHSelect";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";
import { H2, Subtitle } from "@/theme/Typography";
import { confirmDelete } from "@/utils/confirmDelete";
import { toLocalDateString } from "@/utils/date";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import {
  useAnimalByIdQuery,
  useCreateAnimalMutation,
  useDeleteAnimalMutation,
  useUpdateAnimalMutation,
} from "./animals.hooks";
import { ExternalAnimalFormScreenProps } from "./navigation/animals-routes";

type ExternalAnimalFormValues = {
  name: string;
  type: AnimalType;
  sex: "male" | "female";
  // Required without a default: an unknown date must not silently become today
  dateOfBirth?: Date;
  registrationNumber?: string;
  originFarm?: string;
  notes?: string;
};

// Creates or edits an animal of another farm, e.g. an insemination bull or the mother of a
// bought animal. It's only referenced as mother, father or sire, not part of the herd.
export function ExternalAnimalFormScreen({
  route,
  navigation,
}: ExternalAnimalFormScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { animalId, previousScreen, animalType, sex } = route.params;
  const isEditing = !!animalId;
  // Opened from a mother / father selection: type and sex are given by it, another type
  // wouldn't fit the child and the sex decides mother or father
  const fromParentSelection = !!previousScreen;
  const { animal } = useAnimalByIdQuery(animalId ?? "", isEditing);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ExternalAnimalFormValues>({
    defaultValues: {
      type: animalType,
      sex,
    },
    values: animal
      ? {
          name: animal.name,
          type: animal.type,
          sex: animal.sex,
          dateOfBirth: new Date(animal.dateOfBirth),
          registrationNumber: animal.registrationNumber ?? undefined,
          originFarm: animal.originFarm ?? undefined,
          notes: animal.notes ?? undefined,
        }
      : undefined,
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const onError = () =>
    Alert.alert(t("common.error"), t("common.unknown_error"));
  const createMutation = useCreateAnimalMutation((created) => {
    // Opened from a parent selection: that form gets the new animal as mother or father
    if (previousScreen) {
      navigation.popTo(
        previousScreen,
        { createdExternalParent: { id: created.id, sex: created.sex } },
        { merge: true },
      );
    } else {
      navigation.goBack();
    }
  }, onError);
  const updateMutation = useUpdateAnimalMutation(
    () => navigation.goBack(),
    onError,
  );
  const deleteMutation = useDeleteAnimalMutation(
    () => navigation.goBack(),
    onError,
  );
  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  function onSubmit(values: ExternalAnimalFormValues) {
    // Guaranteed by the required rule
    if (!values.dateOfBirth) return;
    const fields = {
      name: values.name.trim(),
      type: values.type,
      sex: values.sex,
      dateOfBirth: toLocalDateString(values.dateOfBirth),
      registrationNumber: values.registrationNumber?.trim() || null,
      originFarm: values.originFarm?.trim() || null,
      notes: values.notes?.trim() || null,
    };
    if (animalId) {
      updateMutation.mutate({ id: animalId, ...fields });
    } else {
      // Usage and registration don't matter for an animal of another farm
      createMutation.mutate({
        ...fields,
        usage: "other",
        registered: false,
        external: true,
      });
    }
  }

  const title = isEditing
    ? (animal?.name ?? "")
    : t("animals.new_external_animal");

  return (
    <ContentView
      headerVisible
      footerComponent={
        canWrite("animals") && (
          <BottomActionContainer>
            <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
              {animalId && (
                <Button
                  style={{ flexGrow: 1 }}
                  type="danger"
                  title={t("buttons.delete")}
                  onPress={() =>
                    confirmDelete(
                      () => deleteMutation.mutate(animalId),
                      t("animals.delete_external_animal_message"),
                    )
                  }
                  disabled={isPending}
                  loading={deleteMutation.isPending}
                />
              )}
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.save")}
                onPress={handleSubmit(onSubmit)}
                disabled={!isDirty || isPending}
                loading={createMutation.isPending || updateMutation.isPending}
              />
            </View>
          </BottomActionContainer>
        )
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={title} keyboardAware>
        <H2>{title}</H2>
        <Subtitle style={{ marginTop: theme.spacing.xs }}>
          {t("animals.external_animals_info")}
        </Subtitle>
        <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.m }}>
          <RHTextInput
            name="name"
            control={control}
            label={t("forms.labels.name")}
            rules={{
              validate: (value) =>
                (typeof value === "string" && value.trim().length > 0) ||
                t("forms.validation.required"),
            }}
            error={errors.name?.message}
          />
          <RHSelect
            name="type"
            control={control}
            disabled={fromParentSelection}
            label={t("forms.labels.type")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.type?.message}
            data={ANIMAL_TYPES.map((type) => ({
              label: t(`animals.animal_types.${type}`),
              value: type,
            }))}
          />
          <RHSelect
            name="sex"
            control={control}
            disabled={fromParentSelection}
            label={t("forms.labels.sex")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.sex?.message}
            data={[
              { label: t("animals.sex.male"), value: "male" },
              { label: t("animals.sex.female"), value: "female" },
            ]}
          />
          <RHDatePicker
            name="dateOfBirth"
            control={control}
            label={t("animals.date_of_birth")}
            mode="date"
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.dateOfBirth?.message}
          />
          <RHTextInput
            optional
            name="registrationNumber"
            control={control}
            label={t("animals.registration_number")}
            error={errors.registrationNumber?.message}
          />
          <RHTextInput
            optional
            name="originFarm"
            control={control}
            label={t("animals.origin_farm")}
            error={errors.originFarm?.message}
          />
          <RHTextAreaInput
            optional
            name="notes"
            control={control}
            label={t("animals.notes")}
            error={errors.notes?.message}
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
