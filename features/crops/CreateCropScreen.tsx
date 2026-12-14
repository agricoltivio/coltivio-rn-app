import { ContentView } from "@/components/containers/ContentView";
import { CreateCropScreenProps as CreateCropScreenProps } from "./navigation/crops-routes";
import { H2 } from "@/theme/Typography";
import { useCreateCropMutation } from "./crops.hooks";
import { CropForm, CropFormValues } from "./CropsForm";
import { ScrollView } from "@/components/views/ScrollView";
import { useForm } from "react-hook-form";
import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { useTranslation } from "react-i18next";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

export function CreateCropScreen({ navigation }: CreateCropScreenProps) {
  const { t } = useTranslation();
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CropFormValues>();
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const previousScreen =
    navigation.getState().routes[navigation.getState().index - 1];

  const createForageMutation = useCreateCropMutation((crop) => {
    if (previousScreen.name === "AddPlotSummary") {
      navigation.popTo("AddPlotSummary", { cropId: crop.id });
    } else if (previousScreen.name === "SelectHarvestCropAndDate") {
      navigation.popTo("SelectHarvestCropAndDate", { cropId: crop.id });
    } else if (previousScreen.name === "CreateSeed") {
      // Back to the new seed with the crop preselected
      navigation.popTo("CreateSeed", { cropId: crop.id });
    } else {
      navigation.goBack();
    }
  });

  function onCreateCrop({
    waitingTimeInYears,
    usage,
    ...data
  }: CropFormValues) {
    createForageMutation.mutate({
      ...data,
      usage: usage ? Number(usage) : undefined,
      waitingTimeInYears: waitingTimeInYears
        ? Number(waitingTimeInYears)
        : undefined,
    });
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onCreateCrop)}
            disabled={!isDirty || createForageMutation.isPending}
            loading={createForageMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={t("crops.new_crop")}
      >
        <H2>{t("crops.new_crop")}</H2>
        <CropForm control={control} errors={errors} />
      </ScrollView>
    </ContentView>
  );
}
