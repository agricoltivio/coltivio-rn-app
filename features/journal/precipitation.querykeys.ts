import { createQueryKeys } from "@lukemorales/query-key-factory";

export const precipitationQueryKeys = createQueryKeys("precipitation", {
  measurements: (fromDate: string, toDate: string) => [fromDate, toDate],
  station: null,
  nearestStations: null,
});
