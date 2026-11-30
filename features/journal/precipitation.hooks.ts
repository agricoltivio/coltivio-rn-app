import { useApi } from "@/api/api";
import { components } from "@/api/v1";
import { queryKeys } from "@/cache/query-keys";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/** Daily values and monthly totals of a period ("YYYY-MM-DD"). */
export function usePrecipitationQuery(
  fromDate: string,
  toDate: string,
  enabled: boolean = true,
) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: queryKeys.precipitation.measurements(fromDate, toDate).queryKey,
    queryFn: () => api.precipitation.getMeasurements(fromDate, toDate),
    enabled,
  });
  return {
    measurements: data?.measurements,
    monthlyTotals: data?.monthlyTotals,
    ...rest,
  };
}

export function useSetPrecipitationMutation(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: ({
      date,
      body,
    }: {
      date: string;
      body: components["schemas"]["PutV1PrecipitationByDateDateRequestBody"];
    }) => api.precipitation.setValue(date, body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.precipitation._def,
      });
      onSuccess?.();
    },
  });
}

export function useDeletePrecipitationMutation(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: (date: string) => api.precipitation.deleteValue(date),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.precipitation._def,
      });
      onSuccess?.();
    },
  });
}

/** The MeteoSwiss station values are imported from, null without import. */
export function useWeatherStationQuery(enabled: boolean = true) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: queryKeys.precipitation.station.queryKey,
    queryFn: () => api.precipitation.getStation(),
    enabled,
  });
  return { station: data, ...rest };
}

/** The stations nearest to the farm; fails with farm_location_missing without a farm location. */
export function useNearestWeatherStationsQuery(enabled: boolean = true) {
  const api = useApi();
  const { data, ...rest } = useQuery({
    queryKey: queryKeys.precipitation.nearestStations.queryKey,
    queryFn: () => api.precipitation.getNearestStations(),
    enabled,
    // a missing location doesn't change by retrying
    retry: false,
  });
  return { stations: data, ...rest };
}

export function useSetWeatherStationMutation() {
  const queryClient = useQueryClient();
  const api = useApi();
  return useMutation({
    mutationFn: (stationAbbr: string | null) =>
      api.precipitation.setStation(stationAbbr),
    onSuccess: () => {
      // choosing a station imports values right away
      queryClient.invalidateQueries({
        queryKey: queryKeys.precipitation._def,
      });
    },
  });
}
