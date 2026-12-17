import { Button } from "@/components/buttons/Button";
import { Card } from "@/components/card/Card";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { Switch } from "@/components/inputs/Switch";
import { Caption1, H3 } from "@/theme/Typography";
import { toLocalDateString } from "@/utils/date";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "styled-components/native";
import { SowingSummaryScreenProps } from "../navigation/sowing-routes";
import { CropRotationsStackParamList } from "@/features/crop-rotations/navigation/crop-rotations-routes";
import { useCreateSowingsMutation } from "../sowings.hooks";
import { SowingSummary } from "../SowingSummary";
import { useCreateSowingStore } from "./sowing.store";

export function SowingSummaryScreen({ navigation }: SowingSummaryScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [error, setError] = useState<string | null>(null);
  // after saving, open the crop rotation plan of the sown plots with the sown crop from the sowing date
  const [adjustCropRotation, setAdjustCropRotation] = useState(false);
  const {
    selectedPlotsById,
    selectedCrop,
    selectedSeed,
    sowing,
    preselectedPlotId,
    returnTo,
  } = useCreateSowingStore();
  const sowingAreas = Object.values(selectedPlotsById);

  const createSowingsMutation = useCreateSowingsMutation(
    () => {
      // the crop rotation plan of the sown plots, opened on top of where saving leads to,
      // so saving or leaving the plan returns there
      const planParams:
        | CropRotationsStackParamList["PlanCropRotations"]
        | null =
        adjustCropRotation && sowing?.date && selectedCrop
          ? {
              plotIds: [...new Set(sowingAreas.map((area) => area.plotId))],
              previousScreen: "Sowing",
              fromSowing: {
                cropId: selectedCrop.id,
                date: toLocalDateString(sowing.date),
                usage: selectedCrop.usage ?? null,
              },
            }
          : null;
      if (!preselectedPlotId) {
        // A navigate right after a reset doesn't land on top of the new stack: the plan is part of it
        navigation.reset(
          planParams
            ? {
                index: 3,
                routes: [
                  { name: "Home" },
                  { name: "FieldCalendar" },
                  { name: "Sowings" },
                  { name: "PlanCropRotations", params: planParams },
                ],
              }
            : {
                index: 2,
                routes: [
                  { name: "Home" },
                  { name: "FieldCalendar" },
                  { name: "Sowings" },
                ],
              },
        );
        return;
      }
      if (returnTo === "PlotSowings") {
        navigation.popTo("PlotSowings", {
          plotId: preselectedPlotId,
          name: selectedPlotsById[preselectedPlotId].name,
        });
      } else if (returnTo === "PlotDetails") {
        navigation.popTo("PlotDetails", { plotId: preselectedPlotId });
      } else {
        navigation.popTo("PlotsMap", { selectedPlotId: preselectedPlotId });
      }
      if (planParams) navigation.navigate("PlanCropRotations", planParams);
    },
    () => setError(t("errors.unexpected_retry")),
  );

  if (!sowing?.date || !sowing.unit || !selectedCrop || !sowingAreas.length) {
    return null;
  }
  const { date, unit, additionalNotes } = sowing;

  function onSave() {
    setError(null);
    createSowingsMutation.mutate({
      date: toLocalDateString(date),
      // with a seed the API takes the crop from the seed
      cropId: selectedSeed ? undefined : selectedCrop?.id,
      seedId: selectedSeed?.id,
      unit,
      additionalNotes,
      plots: sowingAreas.map((area) => ({
        plotId: area.plotId,
        geometry: area.geometry,
        size: area.size,
        amount: area.amount,
      })),
    });
  }

  return (
    <ContentView
      footerComponent={
        <BottomActionContainer>
          {error && (
            <Card
              style={{
                backgroundColor: theme.colors.danger,
                marginBottom: theme.spacing.s,
              }}
            >
              <H3 style={{ color: theme.colors.white }}>{error}</H3>
            </Card>
          )}
          {/* switch and hint as one block, with room above and towards the save button */}
          <View
            style={{
              paddingTop: theme.spacing.s,
              paddingBottom: theme.spacing.m,
              gap: theme.spacing.xs,
            }}
          >
            <Switch
              label={t("sowings.adjust_crop_rotation")}
              value={adjustCropRotation}
              onChange={(event) =>
                setAdjustCropRotation(event.nativeEvent.value)
              }
            />
            {adjustCropRotation && (
              <Caption1 style={{ color: theme.colors.gray2 }}>
                {t("sowings.adjust_crop_rotation_hint", {
                  crop: selectedCrop.name,
                })}
              </Caption1>
            )}
          </View>
          <Button
            title={t("buttons.save")}
            onPress={onSave}
            disabled={createSowingsMutation.isPending}
            loading={createSowingsMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <SowingSummary
        sowingAreas={sowingAreas}
        unit={unit}
        date={date}
        cropName={selectedCrop.name}
        seedName={selectedSeed?.name}
        additionalNotes={additionalNotes}
      />
    </ContentView>
  );
}
