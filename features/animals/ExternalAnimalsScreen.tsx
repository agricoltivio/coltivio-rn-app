import { ExternalAnimal } from "@/api/animals.api";
import { FAB } from "@/components/buttons/FAB";
import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, Subtitle } from "@/theme/Typography";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useExternalAnimalsQuery } from "./animals.hooks";
import { ExternalAnimalsScreenProps } from "./navigation/animals-routes";

// Animals of other farms (insemination bulls, mothers of bought animals), only referenced as
// mother, father or sire
export function ExternalAnimalsScreen({
  navigation,
}: ExternalAnimalsScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { externalAnimals } = useExternalAnimalsQuery();

  const renderItem = useCallback(
    ({ item: animal }: { item: ExternalAnimal }) => (
      <ListItem
        style={{ paddingVertical: 5 }}
        onPress={() =>
          navigation.navigate("ExternalAnimalForm", { animalId: animal.id })
        }
      >
        <ListItem.Content>
          <ListItem.Title>{animal.name}</ListItem.Title>
          <ListItem.Body>
            {[
              t(`animals.animal_types.${animal.type}`),
              t(`animals.sex.${animal.sex}`),
              animal.registrationNumber,
              animal.originFarm,
            ]
              .filter(Boolean)
              .join(" · ")}
          </ListItem.Body>
        </ListItem.Content>
        <ListItem.Chevron />
      </ListItem>
    ),
    [t, navigation],
  );

  return (
    <ContentView headerVisible>
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={t("animals.external_animals")}
      >
        <H2>{t("animals.external_animals")}</H2>
        <Subtitle style={{ marginTop: theme.spacing.xs }}>
          {t("animals.external_animals_info")}
        </Subtitle>
        <View style={{ marginTop: theme.spacing.m, flex: 1 }}>
          {externalAnimals?.length === 0 && (
            <Subtitle>{t("animals.no_external_animals")}</Subtitle>
          )}
          {!!externalAnimals?.length && (
            <FlatList
              scrollEnabled={false}
              contentContainerStyle={{
                borderRadius: 10,
                overflow: "hidden",
                backgroundColor: theme.colors.white,
              }}
              data={externalAnimals}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
            />
          )}
        </View>
      </ScrollView>
      {canWrite("animals") && (
        <FAB
          icon={{ name: "add", color: "white" }}
          onPress={() => navigation.navigate("ExternalAnimalForm", {})}
        />
      )}
    </ContentView>
  );
}
