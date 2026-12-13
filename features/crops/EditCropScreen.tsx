import { ContentView } from "@/components/containers/ContentView";
import { H2, H3 } from "@/theme/Typography";
import {
  useCropByIdQuery,
  useDeleteCropMutation,
  useIsCropInUseQuery,
  useUpdateCropMutation,
} from "./crops.hooks";
import { CropFormValues, CropForm } from "./CropsForm";
import { EditCropScreenProps } from "./navigation/crops-routes";
import { useForm } from "react-hook-form";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { View } from "react-native";
import { ScrollView } from "@/components/views/ScrollView";
import { Button } from "@/components/buttons/Button";
import { useTheme } from "styled-components/native";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/features/user/users.hooks";
import { Card } from "@/components/card/Card";
import { confirmDelete } from "@/utils/confirmDelete";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

export function EditCropScreen({ route, navigation }: EditCropScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const cropId = route.params.cropId;
  const { crop } = useCropByIdQuery(cropId);
  const { inUse } = useIsCropInUseQuery(cropId);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CropFormValues>({
    values: crop
      ? {
          ...crop,
          variety: crop.variety ?? undefined,
          additionalNotes: crop.additionalNotes ?? undefined,
          familyId: crop.familyId ?? undefined,
          waitingTimeInYears: crop.waitingTimeInYears?.toString() ?? undefined,
          usage: crop.usage?.toString(),
        }
      : undefined,
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const updateCropMutation = useUpdateCropMutation(() => navigation.goBack());
  const deleteCropMutation = useDeleteCropMutation(() => navigation.goBack());

  function onSubmit({ waitingTimeInYears, usage, ...data }: CropFormValues) {
    updateCropMutation.mutate({
      id: cropId,
      ...data,
      usage: usage ? Number(usage) : null,
      waitingTimeInYears: waitingTimeInYears
        ? Number(waitingTimeInYears)
        : null,
    });
  }

  function onDelete() {
    confirmDelete(() => deleteCropMutation.mutate(cropId));
  }

  if (!crop) {
    return null;
  }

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
            {canWrite("field_calendar") && (
              <Button
                style={{ flexGrow: 1 }}
                type="danger"
                title={t("buttons.delete")}
                onPress={onDelete}
                disabled={
                  inUse ||
                  updateCropMutation.isPending ||
                  deleteCropMutation.isPending
                }
                loading={deleteCropMutation.isPending}
              />
            )}

            {canWrite("field_calendar") && (
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.save")}
                onPress={handleSubmit(onSubmit)}
                disabled={
                  !isDirty ||
                  updateCropMutation.isPending ||
                  deleteCropMutation.isPending
                }
                loading={
                  updateCropMutation.isPending || deleteCropMutation.isPending
                }
              />
            )}
          </View>
        </BottomActionContainer>
      }
    >
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={crop.name}
      >
        <H2>{crop.name}</H2>
        {inUse ? (
          <Card
            style={{
              backgroundColor: theme.colors.danger,
              marginTop: theme.spacing.m,
            }}
          >
            <H3 style={{ color: theme.colors.white }}>
              {t("crops.crop_in_use_warning")}
            </H3>
          </Card>
        ) : null}
        <CropForm control={control} errors={errors} />
      </ScrollView>
    </ContentView>
  );
}
