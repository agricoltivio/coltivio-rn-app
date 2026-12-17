import { useApi } from "@/api/api";
import {
  MergePlotResult,
  MergePlotsInput,
  Plot,
  PlotCreateInput,
  PlotUpdateInput,
  SplitPlotInput,
  SplitPlotResult,
} from "@/api/plots.api";
import { queryKeys } from "@/cache/query-keys";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// Active plots only, unless includeArchived is set
export function useFarmPlotsQuery(
  includeArchived: boolean = false,
  enabled: boolean = true,
) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: includeArchived
      ? queryKeys.plots.allIncludingArchived.queryKey
      : queryKeys.plots.all.queryKey,
    queryFn: () => api.plots.getPlots(includeArchived),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
  return { plots: data, ...rest };
}

export function usePlotByIdQuery(plotId: string) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: queryKeys.plots.byId(plotId).queryKey,
    queryFn: () => api.plots.getPlotById(plotId),
  });
  return { plot: data, ...rest };
}

// The farm's existing crop for a usage code, to preselect it when a plot is created from a parcel.
// Disabled without a code.
export function useCropForUsageCodeQuery(usage: number | undefined) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: queryKeys.plots.cropForUsageCode(usage ?? -1).queryKey,
    queryFn: () => api.plots.getCropIdForUsageCode(usage!),
    enabled: usage !== undefined,
  });
  return { cropId: data, ...rest };
}

export function useCreatePlotMutation(
  onSuccess?: (plot: Plot) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationKey: ["createPlot"],
    mutationFn: (input: PlotCreateInput) => api.plots.createPlot(input),
    onSuccess: (plot) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      // the API creates (usage code) or copies (split, merge) crop rotations
      queryClient.invalidateQueries({
        queryKey: queryKeys.cropRotations._def,
      });
      onSuccess && onSuccess(plot);
    },
    onError,
  });
}

export function useUpdatePlotMutation(
  onSuccess?: (plot: Plot) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: ({ plotId, data }: { plotId: string; data: PlotUpdateInput }) =>
      api.plots.updatePlot(plotId, data),
    onSuccess: (plot) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      onSuccess && onSuccess(plot);
    },
    onError,
  });
}

export function useDeletePlotMutation(
  onSuccess?: () => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: (plotId: string) => api.plots.deletePlot(plotId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      onSuccess && onSuccess();
    },
    onError,
  });
}

export function useSplitPlotMutation(
  onSuccess?: (plots: SplitPlotResult[]) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: ({ plotId, data }: { plotId: string; data: SplitPlotInput }) =>
      api.plots.splitPlot(plotId, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      // the API creates (usage code) or copies (split, merge) crop rotations
      queryClient.invalidateQueries({
        queryKey: queryKeys.cropRotations._def,
      });
      onSuccess && onSuccess(result);
    },
    onError,
  });
}

export function useMergePlotsMutation(
  onSuccess?: (plot: MergePlotResult) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: (data: MergePlotsInput) => api.plots.mergePlots(data),
    onSuccess: (plot) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      // the API creates (usage code) or copies (split, merge) crop rotations
      queryClient.invalidateQueries({
        queryKey: queryKeys.cropRotations._def,
      });
      onSuccess && onSuccess(plot);
    },
    onError,
  });
}

export function useSyncMissingLocalIdsMutation(
  onSuccess?: () => void,
  onError?: (error: Error) => void,
) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.plots.syncMissingLocalIds(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.plots._def,
      });
      onSuccess && onSuccess();
    },
    onError,
  });
}
// useEffect(() => {
//   if (!preselectedPlotId || preselectedPlotId !== selectedPlotId) {
//     return;
//   }
//   const preselectedPlot = plots?.find(
//     (plot) => plot.id === preselectedPlotId,
//   );
//   if (preselectedPlot) {
//     const centroid = turf.centroid(preselectedPlot.geometry);
//     const [longitude, latitude] = centroid.geometry.coordinates;
//     const region = {
//       latitude,
//       longitude,
//       latitudeDelta: 0.0025,
//       longitudeDelta: 0.0025,
//     };
//     mapRef.current?.animateToRegion(region);
//   }
// }, [preselectedPlotId, plots, selectedPlotId]);
