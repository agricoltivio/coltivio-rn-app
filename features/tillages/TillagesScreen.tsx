import { FAB } from "@/components/buttons/FAB";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, Headline } from "@/theme/Typography";
import { ALL_ENTRIES_FROM_DATE } from "@/utils/date";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator } from "react-native";
import { TillageOverview } from "./components/TillageOverview";
import { TillagesScreenProps } from "./navigation/tillages-routes";
import { useTillagesQuery } from "./tillages.hooks";

export function TillagesScreen({ navigation }: TillagesScreenProps) {
  const { t } = useTranslation();
  const { canWrite } = usePermissions();
  const title = t("tillages.tillages");

  // Render the charts only after the push transition, so it stays smooth
  const [ready, setReady] = useState(false);
  useEffect(() => {
    return navigation.addListener("transitionEnd", (e) => {
      if (!e.data.closing) setReady(true);
    });
  }, [navigation]);

  // Entries of every year, not only the API's default range
  const { tillages, isError } = useTillagesQuery(ALL_ENTRIES_FROM_DATE);

  const header = <H2>{title}</H2>;

  return (
    <ContentView headerVisible>
      {!ready || !tillages ? (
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
          showPlotName
          onPressTillage={(tillageId) =>
            navigation.navigate("TillageDetails", { tillageId })
          }
        />
      )}
      {canWrite("field_calendar") && (
        <FAB
          icon={{ name: "add", color: "white" }}
          onPress={() => navigation.navigate("SelectTillageDate")}
        />
      )}
    </ContentView>
  );
}
