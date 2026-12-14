import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { CreateCropProtectionProductScreenProps } from "./navigation/crop-protection-product-routes";
import { H2 } from "@/theme/Typography";
import { useForm } from "react-hook-form";
import {
  CropProtectionProductForm,
  CropProtectionProductFormValues,
} from "./CropProtectionProductForm";
import { useCreateCropProtectionProductMutation } from "./cropProtectionProduct.hooks";
import { useTranslation } from "react-i18next";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

export function CreateCropProtectionProductScreen({
  navigation,
}: CreateCropProtectionProductScreenProps) {
  const { t } = useTranslation();
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CropProtectionProductFormValues>();
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  const previousRoute =
    navigation.getState().routes[navigation.getState().index - 1];

  const createCropProtectionProductMutation =
    useCreateCropProtectionProductMutation((product) => {
      if (
        previousRoute.name === "SelectCropProtectionApplicationProductAndDate"
      ) {
        navigation.popTo("SelectCropProtectionApplicationProductAndDate", {
          productId: product.id,
        });
      } else {
        navigation.goBack();
      }
    });

  function onSubmitCropProtectionProduct(
    data: CropProtectionProductFormValues,
  ) {
    createCropProtectionProductMutation.mutate({
      ...data,
      registrationNumber: data.registrationNumber?.trim() || null,
    });
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmitCropProtectionProduct)}
            disabled={!isDirty || createCropProtectionProductMutation.isPending}
            loading={createCropProtectionProductMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        keyboardAware
        showHeaderOnScroll
        headerTitleOnScroll={t("crop_protection_product.add_product")}
      >
        <H2>{t("crop_protection_product.add_product")}</H2>
        <CropProtectionProductForm control={control} errors={errors} />
      </ScrollView>
    </ContentView>
  );
}
