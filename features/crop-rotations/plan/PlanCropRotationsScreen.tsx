import {
  apiErrorMessage,
  reportUnexpectedError,
} from "@/utils/api-error-message";
import { toLocalDateString } from "@/utils/date";
import { useEffect, useMemo, useState, useRef } from "react";
import { Alert, View, ActivityIndicator } from "react-native";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { usePlanCropRotationsStore } from "./plan-crop-rotations.store";
import { useCropsQuery } from "@/features/crops/crops.hooks";
import { useFarmPlotsQuery } from "@/features/plots/plots.hooks";
import {
  useCropRotationsByPlotIdsQuery,
  usePlanCropRotationsMutation,
} from "../crop-rotations.hooks";
import { PlanCropRotationsScreenProps } from "../navigation/crop-rotations-routes.d";
import { addYears, subYears } from "date-fns";
import { PlotRotationsEditor } from "./components/PlotRotationsEditor";
import { applySowingToRotations } from "./utils/applySowing";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

export function PlanCropRotationsScreen({
  route,
}: PlanCropRotationsScreenProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const plotIdsFromParams = route.params.plotIds!;
  const previousScreen = route.params.previousScreen;
  const fromSowing = route.params.fromSowing;

  const {
    plotPlans,
    setPlotIds,
    initializeFromExisting,
    setPlotRotations,
    reset,
  } = usePlanCropRotationsStore();
  const { crops, isLoading: cropsLoading } = useCropsQuery();
  const { plots, isLoading: plotsLoading } = useFarmPlotsQuery();
  const [saving, setSaving] = useState(false);
  const initializedRef = useRef(false);

  // Asks before leaving with unsaved plan changes: compared with the plan as it was loaded
  const initialPlotPlansRef = useRef<string | null>(null);
  useEffect(() => {
    if (initialPlotPlansRef.current === null && plotPlans.length > 0) {
      initialPlotPlansRef.current = JSON.stringify(plotPlans);
    }
  }, [plotPlans]);
  useDiscardChangesPrompt(
    initialPlotPlansRef.current !== null &&
      JSON.stringify(plotPlans) !== initialPlotPlansRef.current,
    saving,
  );

  const selectedPlotIds = plotIdsFromParams;
  const queryFromDate = subYears(new Date(), 10);
  const queryToDate = addYears(new Date(), 25);

  const { plotCropRotations, isLoading: rotationsLoading } =
    useCropRotationsByPlotIdsQuery(
      selectedPlotIds,
      queryFromDate,
      queryToDate,
      { onlyCurrent: false, expand: false, includeRecurrence: true },
      selectedPlotIds.length > 0,
    );

  useEffect(() => {
    if (!initializedRef.current && plotCropRotations) {
      if (plotCropRotations.length > 0) {
        initializeFromExisting(plotIdsFromParams, plotCropRotations);
      } else {
        setPlotIds(plotIdsFromParams);
      }
      // After a sowing: the stored plan is what leaving compares against, the adjustments for the
      // sowing are unsaved changes on top of it
      if (fromSowing) {
        const loadedPlotPlans = usePlanCropRotationsStore.getState().plotPlans;
        initialPlotPlansRef.current = JSON.stringify(loadedPlotPlans);
        const sowingDate = new Date(fromSowing.date);
        let newEntryCount = 0;
        for (const plan of loadedPlotPlans) {
          const adjusted = applySowingToRotations(
            plan.rotations,
            {
              cropId: fromSowing.cropId,
              date: sowingDate,
              usage: fromSowing.usage,
              sowingDate,
            },
            () => `sowing-${plan.plotId}-${++newEntryCount}`,
          );
          if (adjusted) setPlotRotations(plan.plotId, adjusted);
        }
      }
      initializedRef.current = true;
    }
  }, [
    plotCropRotations,
    plotIdsFromParams,
    initializeFromExisting,
    setPlotIds,
    setPlotRotations,
    fromSowing,
  ]);

  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  const planMutation = usePlanCropRotationsMutation(
    () => {
      setSaving(false);
      reset();
      if (previousScreen === "PlotDetails" || previousScreen === "Sowing") {
        navigation.goBack();
      } else {
        navigation.dispatch(
          CommonActions.reset({
            index: 2,
            routes: [
              { name: "Home" },
              { name: "FieldCalendar" },
              { name: "CropRotations" },
            ],
          }),
        );
      }
    },
    (error) => {
      setSaving(false);
      reportUnexpectedError(error);
      Alert.alert(
        t("common.error"),
        apiErrorMessage(error, t("errors.unexpected_retry"), t),
      );
    },
  );

  const selectedPlots = useMemo(() => {
    if (!plots) return [];
    return plots.filter((p) => selectedPlotIds.includes(p.id));
  }, [plots, selectedPlotIds]);

  function handleSave() {
    setSaving(true);
    planMutation.mutate({
      plots: plotPlans.map((plan) => ({
        plotId: plan.plotId,
        rotations: plan.rotations.map((rotation) => ({
          id: rotation.rotationId,
          cropId: rotation.cropId,
          usage: rotation.usage,
          sowingDate: rotation.sowingDate
            ? toLocalDateString(rotation.sowingDate)
            : undefined,
          fromDate: toLocalDateString(rotation.fromDate),
          toDate: toLocalDateString(rotation.toDate),
          recurrence: rotation.recurrence
            ? {
                interval: rotation.recurrence.interval,
                until: rotation.recurrence.until
                  ? toLocalDateString(rotation.recurrence.until)
                  : undefined,
              }
            : undefined,
        })),
      })),
    });
  }

  if (cropsLoading || plotsLoading || rotationsLoading || !crops || !plots) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <PlotRotationsEditor
      crops={crops}
      selectedPlots={selectedPlots}
      saving={saving}
      // After a sowing, shortening the current (past) rotation is the point: no warning about it
      plotCropRotations={fromSowing ? undefined : plotCropRotations}
      onSave={handleSave}
    />
  );
}
