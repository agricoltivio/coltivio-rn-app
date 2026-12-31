import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHSwitch } from "@/components/inputs/RHSwitch";
import { ScrollView } from "@/components/views/ScrollView";
import { H2 } from "@/theme/Typography";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { useDrugByIdQuery, useUpdateDrugMutation } from "./drugs.hooks";
import { EditDrugScreenProps } from "./navigation/animals-routes";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

interface DrugFormValues {
  name: string;
  notes?: string;
  isAntibiotic: boolean;
  criticalAntibiotic: boolean;
  receivedFrom: string;
}

// Edits the drug's basic data. Treatment definitions have their own screens (see DrugScreen),
// deleting the drug happens on the detail screen.
export function EditDrugScreen({ route, navigation }: EditDrugScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const drugId = route.params.drugId!;
  const { drug } = useDrugByIdQuery(drugId);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
    watch,
  } = useForm<DrugFormValues>({
    values: drug
      ? {
          name: drug.name,
          notes: drug.notes || undefined,
          isAntibiotic: drug.isAntibiotic,
          criticalAntibiotic: drug.criticalAntibiotic,
          receivedFrom: drug.receivedFrom,
        }
      : undefined,
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const updateDrugMutation = useUpdateDrugMutation(() => navigation.goBack());

  function onSubmit(data: DrugFormValues) {
    // Without drugTreatment the API keeps the existing definitions
    updateDrugMutation.mutate({
      id: drugId,
      name: data.name,
      receivedFrom: data.receivedFrom,
      notes: data.notes,
      isAntibiotic: data.isAntibiotic,
      criticalAntibiotic: data.criticalAntibiotic,
    });
  }

  const nameValue = watch("name");

  if (!drug) {
    return null;
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={!isDirty || !nameValue || updateDrugMutation.isPending}
            loading={updateDrugMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("drugs.edit_drug")}
        keyboardAware
      >
        <H2>{t("drugs.edit_drug")}</H2>

        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.xs }}>
          <RHTextInput
            label={t("drugs.drug_name")}
            control={control}
            name="name"
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.name?.message}
          />

          <RHTextInput
            label={t("drugs.received_from")}
            control={control}
            name="receivedFrom"
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.receivedFrom?.message}
          />

          <RHSwitch
            label={t("drugs.is_antibiotic")}
            control={control}
            name="isAntibiotic"
          />

          <RHSwitch
            label={t("drugs.critical_antibiotic")}
            control={control}
            name="criticalAntibiotic"
          />

          <RHTextAreaInput
            optional
            label={t("common.notes")}
            control={control}
            name="notes"
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
