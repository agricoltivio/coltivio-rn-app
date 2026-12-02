import { FetchClient } from "./api";
import { components } from "./v1";

export type PrecipitationList =
  components["schemas"]["GetV1PrecipitationPositiveResponse"]["data"];
export type PrecipitationMeasurement =
  PrecipitationList["measurements"][number];
export type PrecipitationMonthlyTotal =
  PrecipitationList["monthlyTotals"][number];
export type WeatherStation =
  components["schemas"]["GetV1PrecipitationStationsPositiveResponse"]["data"]["stations"][number];

export function precipitationApi(client: FetchClient) {
  return {
    /** Daily values of the period and their monthly totals. Dates as "YYYY-MM-DD". */
    async getMeasurements(
      fromDate: string,
      toDate: string,
    ): Promise<PrecipitationList> {
      const { data } = await client.GET("/v1/precipitation", {
        params: { query: { fromDate, toDate } },
      });
      return data!.data;
    },

    /** Enters the value of a day by hand (replaces an imported value). */
    async setValue(
      date: string,
      body: components["schemas"]["PutV1PrecipitationByDateDateRequestBody"],
    ): Promise<PrecipitationMeasurement> {
      const { data } = await client.PUT("/v1/precipitation/byDate/{date}", {
        params: { path: { date } },
        body,
      });
      return data!.data;
    },

    async deleteValue(date: string): Promise<void> {
      await client.DELETE("/v1/precipitation/byDate/{date}", {
        params: { path: { date } },
      });
    },

    /** The MeteoSwiss stations nearest to the farm. */
    async getNearestStations(): Promise<WeatherStation[]> {
      const { data } = await client.GET("/v1/precipitation/stations");
      return data!.data.stations;
    },

    /** The station values are imported from, null without import. */
    async getStation(): Promise<WeatherStation | null> {
      const { data } = await client.GET("/v1/precipitation/station");
      return data!.data.station;
    },

    async setStation(
      stationAbbr: string | null,
    ): Promise<WeatherStation | null> {
      const { data } = await client.PUT("/v1/precipitation/station", {
        body: { stationAbbr },
      });
      return data!.data.station;
    },
  };
}
