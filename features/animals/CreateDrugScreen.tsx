import * as Sentry from "@sentry/react-native";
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
import { View, Alert } from "react-native";
import { useTheme } from "styled-components/native";
import { useCreateDrugMutation } from "./drugs.hooks";
import { CreateDrugScreenProps } from "./navigation/animals-routes";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

interface DrugFormValues {
  name: string;
  notes?: string;
  isAntibiotic: boolean;
  criticalAntibiotic: boolean;
  receivedFrom: string;
}

// Creates the drug with its basic data. Treatment definitions (dose and waiting times per animal type)
// are added afterwards on the drug's detail screen, each on its own screen.
export function CreateDrugScreen({ route, navigation }: CreateDrugScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  const previousScreen = route.params?.previousScreen;

  const {
    control,
    handleSubmit,
    formState: { isDirty, errors },
    watch,
  } = useForm<DrugFormValues>({
    defaultValues: {
      name: "",
      notes: "",
      isAntibiotic: false,
      criticalAntibiotic: false,
      receivedFrom: "",
    },
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const createDrugMutation = useCreateDrugMutation(
    (drug) => {
      if (previousScreen) {
        // Back to the treatment form with the new drug selected; it shows a hint if no definition matches
        navigation.popTo(
          previousScreen,
          {
            drugId: drug.id,
          },
          { merge: true },
        );
      } else {
        navigation.replace("Drug", {
          drugId: drug.id,
          askToAddDefinitions: true,
        });
      }
    },
    (error) => {
      // The save failed: tell the user, the form stays filled for another try
      Sentry.captureException(error);
      Alert.alert(t("common.error"), t("errors.unexpected_retry"));
    },
  );

  function onSubmit(data: DrugFormValues) {
    createDrugMutation.mutate({
      name: data.name,
      notes: data.notes,
      isAntibiotic: data.isAntibiotic,
      criticalAntibiotic: data.criticalAntibiotic,
      receivedFrom: data.receivedFrom,
      drugTreatment: [],
    });
  }

  const nameValue = watch("name");
  const receivedFromValue = watch("receivedFrom");
  const isValid = nameValue?.length > 0 && receivedFromValue?.length > 0;

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={!isValid || createDrugMutation.isPending}
            loading={createDrugMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("drugs.new_drug")}
        keyboardAware
      >
        <H2>{t("drugs.new_drug")}</H2>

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
