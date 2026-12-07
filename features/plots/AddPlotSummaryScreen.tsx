import { toLocalDateString } from "@/utils/date";
import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHNumberInput } from "@/components/inputs/RHNumberInput";
import { RHTextAreaInput } from "@/components/inputs/RHTextAreaInput";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { RHSelect } from "@/components/select/RHSelect";
import { ScrollView } from "@/components/views/ScrollView";
import { Caption1, H2 } from "@/theme/Typography";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useAddPlotStore } from "./add-plots.store";
import { AddPlotSummaryScreenProps } from "./navigation/plots-routes";
import { plotSaveErrorMessage } from "./plot-geometry";
import { useCreatePlotMutation } from "./plots.hooks";
import { getUsageCodeSelectData } from "./usage-codes";
import type { Plot } from "@/api/plots.api";

type AddPlotFormValues = {
  name: string;
  additionalNotes?: string;
  localId?: string;
  usage?: string;
  cuttingDate?: Date;
  size: string;
  cropId: string;
};

export function AddPlotSummaryScreen({
  navigation,
}: AddPlotSummaryScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  const addPlotStore = useAddPlotStore();
  const { geometry, size, localId, cuttingDate, usage } = addPlotStore.data!;

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AddPlotFormValues>({
    defaultValues: {
      size: size.toString(),
      localId,
      usage: usage?.toString(),
      cuttingDate: cuttingDate ? new Date(cuttingDate) : undefined,
    },
  });

  const createPlotMutation = useCreatePlotMutation(
    (plot: Plot) => {
      addPlotStore.reset();
      navigation.popTo("PlotsMap", { selectedPlotId: plot.id });
    },
    (error) => Alert.alert(t("common.error"), plotSaveErrorMessage(error, t)),
  );

  function onSubmit({ size, usage, cuttingDate, ...rest }: AddPlotFormValues) {
    createPlotMutation.mutate({
      ...rest,
      geometry,
      usage: usage ? Number(usage) : undefined,
      size: Number(size),
      cuttingDate: cuttingDate ? toLocalDateString(cuttingDate) : undefined,
    });
  }

  return (
    <ContentView
      footerComponent={
        <BottomActionContainer>
          <Button
            type="primary"
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={createPlotMutation.isPending}
            loading={createPlotMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("plots.add.summary.heading")}
        keyboardAware
      >
        <H2>{t("plots.add.summary.heading")}</H2>
        <View
          style={{ gap: theme.spacing.xs, flex: 1, marginTop: theme.spacing.m }}
        >
          <RHTextInput
            name="name"
            control={control}
            label={t("forms.labels.name")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.name?.message}
          />
          <RHTextInput
            name="localId"
            control={control}
            label={t("forms.labels.local_id")}
            optional
          />
          <View>
            <RHSelect
              name="usage"
              data={getUsageCodeSelectData(t)}
              enableSearch
              clearable
              control={control}
              label={t("forms.labels.usage")}
              optional
            />
            {/* the API gives the new plot a current-year crop rotation with the crop for this code */}
            {watch("usage") && (
              <Caption1 style={{ color: theme.colors.gray2 }}>
                {t("plots.usage_creates_rotation")}
              </Caption1>
            )}
          </View>
          <RHDatePicker
            name="cuttingDate"
            control={control}
            mode="date"
            label={t("forms.labels.cutting_date")}
            optional
          />
          <Button
            title={t("crops.new_crop")}
            onPress={() => navigation.navigate("CreateCrop")}
            type="accent"
            style={{ marginBottom: theme.spacing.m }}
          />
          <RHNumberInput
            name="size"
            control={control}
            label={t("forms.labels.size_m2")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.size?.message}
          />
          <RHTextAreaInput
            name="additionalNotes"
            control={control}
            label={t("forms.labels.additional_notes")}
            optional
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
