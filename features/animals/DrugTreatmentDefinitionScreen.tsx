import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, Subtitle } from "@/theme/Typography";
import { confirmDelete } from "@/utils/confirmDelete";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { useDrugByIdQuery, useUpdateDrugMutation } from "./drugs.hooks";
import { DrugTreatmentDefinitionScreenProps } from "./navigation/animals-routes";

// One treatment definition of a drug: dose and waiting times for one animal type
export function DrugTreatmentDefinitionScreen({
  route,
  navigation,
}: DrugTreatmentDefinitionScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { drugId, animalType } = route.params;
  const { drug } = useDrugByIdQuery(drugId);

  const updateDrugMutation = useUpdateDrugMutation(() => navigation.goBack());

  const definition = drug?.drugTreatment.find(
    (treatment) => treatment.animalType === animalType,
  );

  function onDelete() {
    if (!drug) return;
    // The API replaces all definitions of the drug, so send the others unchanged
    confirmDelete(() =>
      updateDrugMutation.mutate({
        id: drugId,
        drugTreatment: drug.drugTreatment
          .filter((treatment) => treatment.animalType !== animalType)
          .map((treatment) => ({
            animalType: treatment.animalType,
            doseValue: treatment.doseValue,
            doseUnit: treatment.doseUnit,
            dosePerUnit: treatment.dosePerUnit,
            milkWaitingDays: treatment.milkWaitingDays,
            meatWaitingDays: treatment.meatWaitingDays,
            organsWaitingDays: treatment.organsWaitingDays,
          })),
      }),
    );
  }

  if (!drug || !definition) {
    return null;
  }

  const title = t(`animals.animal_types.${animalType}`);

  return (
    <ContentView
      headerVisible
      footerComponent={
        canWrite("animals") ? (
          <BottomActionContainer>
            <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
              <Button
                style={{ flexGrow: 1 }}
                type="danger"
                title={t("buttons.delete")}
                onPress={onDelete}
                disabled={updateDrugMutation.isPending}
                loading={updateDrugMutation.isPending}
              />
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.edit")}
                onPress={() =>
                  navigation.navigate("DrugTreatmentDefinitionForm", {
                    drugId,
                    animalType,
                  })
                }
              />
            </View>
          </BottomActionContainer>
        ) : undefined
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={title}>
        <H2>{title}</H2>
        <Subtitle style={{ marginTop: theme.spacing.xs }}>{drug.name}</Subtitle>

        <View
          style={{
            marginTop: theme.spacing.m,
            borderRadius: 10,
            overflow: "hidden",
            backgroundColor: theme.colors.white,
          }}
        >
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.dose_value")}</ListItem.Title>
              <ListItem.Body>
                {t("drugs.dose_summary", {
                  value: definition.doseValue,
                  unit: t(`drugs.dose_units.${definition.doseUnit}`),
                  per: t(`drugs.dose_per_units.${definition.dosePerUnit}`),
                })}
              </ListItem.Body>
            </ListItem.Content>
          </ListItem>
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.milk_waiting_days")}</ListItem.Title>
              <ListItem.Body>{definition.milkWaitingDays}</ListItem.Body>
            </ListItem.Content>
          </ListItem>
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.meat_waiting_days")}</ListItem.Title>
              <ListItem.Body>{definition.meatWaitingDays}</ListItem.Body>
            </ListItem.Content>
          </ListItem>
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.organs_waiting_days")}</ListItem.Title>
              <ListItem.Body>{definition.organsWaitingDays}</ListItem.Body>
            </ListItem.Content>
          </ListItem>
        </View>
      </ScrollView>
    </ContentView>
  );
}
