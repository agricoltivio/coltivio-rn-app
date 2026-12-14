import { Button } from "@/components/buttons/Button";
import { Card } from "@/components/card/Card";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { EditCropProtectionProductScreenProps } from "./navigation/crop-protection-product-routes";
import { H2, H3 } from "@/theme/Typography";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/features/user/users.hooks";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import {
  CropProtectionProductForm,
  CropProtectionProductFormValues,
} from "./CropProtectionProductForm";
import {
  useCropProtectionProductByIdQuery,
  useDeleteCropProtectionProductMutation,
  useIsCropProtectionProductInUseQuery,
  useUpdateCropProtectionProductMutation,
} from "./cropProtectionProduct.hooks";
import { confirmDelete } from "@/utils/confirmDelete";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

export function EditCropProtectionProductScreen({
  route,
  navigation,
}: EditCropProtectionProductScreenProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { canWrite } = usePermissions();
  const cropProtectionProductId = route.params.cropProtectionProductId;
  const { cropProtectionProduct } = useCropProtectionProductByIdQuery(
    cropProtectionProductId,
  );
  const { inUse, isFetching: isFetchingInUse } =
    useIsCropProtectionProductInUseQuery(cropProtectionProductId);
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CropProtectionProductFormValues>({
    values: cropProtectionProduct
      ? {
          ...cropProtectionProduct,
          description: cropProtectionProduct?.description ?? undefined,
          registrationNumber:
            cropProtectionProduct?.registrationNumber ?? undefined,
        }
      : undefined,
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const updateCropProtectionProductMutation =
    useUpdateCropProtectionProductMutation(() => navigation.goBack());
  const deleteCropProtectionProductMutation =
    useDeleteCropProtectionProductMutation(() => navigation.goBack());

  function onSubmit(data: CropProtectionProductFormValues) {
    updateCropProtectionProductMutation.mutate({
      id: cropProtectionProductId,
      ...data,
      // An emptied field clears the number
      registrationNumber: data.registrationNumber?.trim() || null,
    });
  }

  function onDelete() {
    confirmDelete(() =>
      deleteCropProtectionProductMutation.mutate(cropProtectionProductId),
    );
  }

  if (!cropProtectionProduct || isFetchingInUse) {
    return null;
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
            {canWrite("field_calendar") && (
              <Button
                style={{ flexGrow: 1 }}
                type="danger"
                title={t("buttons.delete")}
                onPress={handleSubmit(onDelete)}
                disabled={
                  deleteCropProtectionProductMutation.isPending ||
                  updateCropProtectionProductMutation.isPending ||
                  inUse
                }
                loading={deleteCropProtectionProductMutation.isPending}
              />
            )}
            {canWrite("field_calendar") && (
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.save")}
                onPress={handleSubmit(onSubmit)}
                disabled={
                  !isDirty ||
                  updateCropProtectionProductMutation.isPending ||
                  deleteCropProtectionProductMutation.isPending
                }
                loading={updateCropProtectionProductMutation.isPending}
              />
            )}
          </View>
        </BottomActionContainer>
      }
    >
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={cropProtectionProduct.name}
      >
        <H2>{cropProtectionProduct.name}</H2>
        {inUse ? (
          <Card
            style={{
              backgroundColor: theme.colors.danger,
              marginTop: theme.spacing.m,
            }}
          >
            <H3 style={{ color: theme.colors.white }}>
              {t("crop_protection_product.product_in_use_warning")}
            </H3>
          </Card>
        ) : null}
        <CropProtectionProductForm
          restrictedMode={inUse}
          control={control}
          errors={errors}
        />
      </ScrollView>
    </ContentView>
  );
}
