import { StackScreenProps } from "@/navigation/rootStackTypes";

export type CropRotationsStackParamList = {
  CropRotations: undefined;
  CropRotationsOfYearList: { year: number };
  EditPlotCropRotation: {
    plotName?: string;
    rotationId: string;
  };

  PlanCropRotations: {
    plotIds?: string[];
    // "PlotDetails", "Sowing": back to where it was opened from after saving
    previousScreen?: "PlotDetails" | "Sowing";
    // opened after a sowing: the plan starts with the sown crop from the sowing date on
    fromSowing?: {
      cropId: string;
      // "YYYY-MM-DD"
      date: string;
      usage: number | null;
    };
  };
  SelectPlotsForPlan: { draftPlanId?: string };

  DraftPlans: undefined;
  DraftPlanDetail: { draftPlanId: string };
  CreateDraftPlan: undefined;
  AddPlotsToDraft: { draftPlanId: string };
  PlanDraftRotations: { draftPlanId: string; plotIds: string[] };
  // entryId: the edited entry of the plot, none for a new one
  EditPlanRotation: { plotId: string; entryId?: string };
};

export type CropRotationsScreenProps = StackScreenProps<"CropRotations">;
export type CropRotationsOfYearListScreenProps =
  StackScreenProps<"CropRotationsOfYearList">;

export type EditCropRotationScreenProps =
  StackScreenProps<"EditPlotCropRotation">;

export type PlanCropRotationsScreenProps =
  StackScreenProps<"PlanCropRotations">;
export type SelectPlotsForPlanScreenProps =
  StackScreenProps<"SelectPlotsForPlan">;

export type DraftPlansScreenProps = StackScreenProps<"DraftPlans">;
export type DraftPlanDetailScreenProps = StackScreenProps<"DraftPlanDetail">;
export type CreateDraftPlanScreenProps = StackScreenProps<"CreateDraftPlan">;
export type AddPlotsToDraftScreenProps = StackScreenProps<"AddPlotsToDraft">;
export type PlanDraftRotationsScreenProps =
  StackScreenProps<"PlanDraftRotations">;
export type EditPlanRotationScreenProps = StackScreenProps<"EditPlanRotation">;
