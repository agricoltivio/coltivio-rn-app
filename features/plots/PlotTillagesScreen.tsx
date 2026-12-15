import { FAB } from "@/components/buttons/FAB";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, H3, Headline } from "@/theme/Typography";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { TillageOverview } from "../tillages/components/TillageOverview";
import { useTillagesForPlotQuery } from "../tillages/tillages.hooks";
import { PlotTillagesScreenProps } from "./navigation/plots-routes";

export function PlotTillagesScreen({
  navigation,
  route,
}: PlotTillagesScreenProps) {
  const { t } = useTranslation();
  const { canWrite } = usePermissions();
  const { plotId, name } = route.params;
  const title = t("tillages.tillage");
  const { tillages, isError } = useTillagesForPlotQuery(plotId);

  const header = (
    <View>
      <H2>{title}</H2>
      <H3>{t("plots.plot_name", { name })}</H3>
    </View>
  );

  return (
    <ContentView headerVisible>
      {!tillages ? (
        <ScrollView showHeaderOnScroll headerTitleOnScroll={title}>
          {header}
          {isError ? (
            <Headline style={{ marginTop: 40 }}>
              {t("errors.unexpected_retry_later")}
            </Headline>
          ) : (
            <ActivityIndicator style={{ marginTop: 40 }} size="large" />
          )}
        </ScrollView>
      ) : (
        <TillageOverview
          title={title}
          header={header}
          tillages={tillages}
          showPlotName={false}
          onPressTillage={(tillageId) =>
            navigation.navigate("TillageDetails", { tillageId })
          }
        />
      )}
      {canWrite("field_calendar") && (
        <FAB
          icon={{ name: "add", color: "white" }}
          onPress={() =>
            navigation.navigate("SelectTillageDate", {
              plotId,
              name,
              returnTo: "PlotTillages",
            })
          }
        />
      )}
    </ContentView>
  );
}
