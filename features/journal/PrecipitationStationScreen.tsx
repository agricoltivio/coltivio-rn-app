import { ApiError } from "@/api/api";
import { Button } from "@/components/buttons/Button";
import { ContentView } from "@/components/containers/ContentView";
import { formatNumber } from "@/components/charts/unitScaling";
import { Switch } from "@/components/inputs/Switch";
import { ListItem } from "@/components/list/ListItem";
import { Text } from "@/components/text/Text";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, H3 } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useUserQuery } from "@/features/user/users.hooks";
import { PrecipitationStationScreenProps } from "./navigation/journal-routes";
import {
  useNearestWeatherStationsQuery,
  useSetWeatherStationMutation,
  useWeatherStationQuery,
} from "./precipitation.hooks";

/** Turn the MeteoSwiss import on or off and choose the station, the nearest one first. */
export function PrecipitationStationScreen({
  navigation,
}: PrecipitationStationScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { station, isLoading: stationLoading } = useWeatherStationQuery();
  const {
    stations,
    isLoading: stationsLoading,
    error: stationsError,
  } = useNearestWeatherStationsQuery();
  const setStationMutation = useSetWeatherStationMutation();
  const isOwner = useUserQuery().user?.farmRole === "owner";
  const locationMissing =
    stationsError instanceof ApiError &&
    stationsError.code === "farm_location_missing";

  const title = t("journal.precipitation.station_title");
  const importOn = station !== null && station !== undefined;
  const nearest = stations?.[0];

  return (
    <ContentView headerVisible>
      <ScrollView showHeaderOnScroll headerTitleOnScroll={title}>
        <H2>{title}</H2>
        <Text style={{ color: theme.colors.gray1, marginTop: theme.spacing.s }}>
          {t("journal.precipitation.station_info")}
        </Text>

        {stationLoading || stationsLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" />
        ) : locationMissing ? (
          <View style={{ marginTop: theme.spacing.l, gap: theme.spacing.m }}>
            <Text>{t("journal.precipitation.station_location_missing")}</Text>
            {/* the farm can only be changed by its owners */}
            {isOwner && (
              <Button
                title={t("journal.precipitation.station_set_location")}
                onPress={() => navigation.navigate("EditFarm")}
              />
            )}
          </View>
        ) : stationsError && !importOn ? (
          // e.g. offline: without the stations nothing can be chosen. With the import on, the switch stays
          // below so it can still be turned off
          <Text style={{ marginTop: theme.spacing.l }}>
            {t("errors.unexpected_retry")}
          </Text>
        ) : (
          <View style={{ marginTop: theme.spacing.l, gap: theme.spacing.m }}>
            <Switch
              label={t("journal.precipitation.station_import")}
              value={importOn}
              disabled={setStationMutation.isPending || (!importOn && !nearest)}
              onChange={(event) =>
                setStationMutation.mutate(
                  event.nativeEvent.value ? (nearest?.abbr ?? null) : null,
                )
              }
            />
            {setStationMutation.isPending && <ActivityIndicator />}

            {importOn && stationsError && (
              <Text>{t("errors.unexpected_retry")}</Text>
            )}
            {importOn && !stationsError && (
              <>
                <H3>{t("journal.precipitation.station_nearest")}</H3>
                <View style={{ borderRadius: 10, overflow: "hidden" }}>
                  {(stations ?? []).map((candidate, index) => (
                    <ListItem
                      key={candidate.abbr}
                      disabled={setStationMutation.isPending}
                      onPress={() => setStationMutation.mutate(candidate.abbr)}
                      hideBottomDivider={index === (stations ?? []).length - 1}
                    >
                      <ListItem.Content>
                        <ListItem.Title>{candidate.name}</ListItem.Title>
                        <ListItem.Body>
                          {t("journal.precipitation.station_details", {
                            distance:
                              candidate.distanceKm === null
                                ? "–"
                                : formatNumber(candidate.distanceKm),
                            altitude: candidate.altitudeM ?? "–",
                            canton: candidate.canton,
                          })}
                        </ListItem.Body>
                      </ListItem.Content>
                      {candidate.abbr === station?.abbr && (
                        <View
                          style={{
                            justifyContent: "center",
                            paddingRight: theme.spacing.m,
                          }}
                        >
                          <Ionicons
                            name="checkmark"
                            size={24}
                            color={theme.colors.primary}
                          />
                        </View>
                      )}
                    </ListItem>
                  ))}
                </View>
              </>
            )}
            <Text style={{ color: theme.colors.gray2, fontSize: 13 }}>
              {t("journal.precipitation.station_source")}
            </Text>
          </View>
        )}
      </ScrollView>
    </ContentView>
  );
}
