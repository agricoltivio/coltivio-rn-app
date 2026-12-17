import { createQueryKeys } from "@lukemorales/query-key-factory";

export const plotsQueryKeys = createQueryKeys("plots", {
  all: null,
  // Active and archived plots, for the list screen
  allIncludingArchived: null,
  byId: (plotId: string) => [plotId],
  // the farm's existing crop for a usage code, see useCropForUsageCodeQuery
  cropForUsageCode: (usage: number) => [usage],
  cropRotationById: (plotId: string, rotationId: string) => [
    plotId,
    rotationId,
  ],
});
