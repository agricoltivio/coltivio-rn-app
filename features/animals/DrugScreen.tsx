import * as Sentry from "@sentry/react-native";
import { ANIMAL_TYPES } from "@/api/animals.api";
import { Button } from "@/components/buttons/Button";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { usePermissions } from "@/features/user/users.hooks";
import { H2, H3, Subtitle } from "@/theme/Typography";
import { confirmDelete } from "@/utils/confirmDelete";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { useTheme } from "styled-components/native";
import {
  useCheckDrugInUseMutation,
  useDeleteDrugMutation,
  useDrugByIdQuery,
} from "./drugs.hooks";
import { DrugScreenProps } from "./navigation/animals-routes";

// Drug details: basic data, and the list of treatment definitions (dose and waiting times per
// animal type), each opening its own screen
export function DrugScreen({ route, navigation }: DrugScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { drugId, askToAddDefinitions } = route.params;
  const { drug } = useDrugByIdQuery(drugId);

  const deleteDrugMutation = useDeleteDrugMutation(() => navigation.goBack());
  const checkDrugInUseMutation = useCheckDrugInUseMutation();

  // Right after creating a drug: offer to add its first definition, so it isn't missed
  useEffect(() => {
    if (!askToAddDefinitions) return;
    navigation.setParams({ askToAddDefinitions: false });
    Alert.alert(
      t("drugs.add_definitions_prompt_title"),
      t("drugs.add_definitions_prompt_message"),
      [
        { text: t("buttons.later"), style: "cancel" },
        {
          text: t("buttons.add"),
          onPress: () =>
            navigation.navigate("DrugTreatmentDefinitionForm", { drugId }),
        },
      ],
    );
  }, [askToAddDefinitions, drugId, navigation, t]);

  async function onDelete() {
    try {
      const result = await checkDrugInUseMutation.mutateAsync(drugId);
      if (result.inUse) {
        Alert.alert(t("drugs.drug_in_use"), t("drugs.drug_in_use_warning"), [
          { text: t("buttons.ok") },
        ]);
      } else {
        confirmDelete(() => deleteDrugMutation.mutate(drugId));
      }
    } catch (error) {
      Sentry.captureException(error);
      Alert.alert(t("common.error"), t("errors.unexpected_retry"));
    }
  }

  if (!drug) {
    return null;
  }

  // One definition per animal type
  const canAddDefinition =
    canWrite("animals") && drug.drugTreatment.length < ANIMAL_TYPES.length;
  // Definitions in the order of the animal types
  const definitions = [...drug.drugTreatment].sort(
    (a, b) =>
      ANIMAL_TYPES.indexOf(a.animalType) - ANIMAL_TYPES.indexOf(b.animalType),
  );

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
                disabled={
                  deleteDrugMutation.isPending ||
                  checkDrugInUseMutation.isPending
                }
                loading={
                  deleteDrugMutation.isPending ||
                  checkDrugInUseMutation.isPending
                }
              />
              <Button
                style={{ flexGrow: 1 }}
                title={t("buttons.edit")}
                onPress={() => navigation.navigate("EditDrug", { drugId })}
              />
            </View>
          </BottomActionContainer>
        ) : undefined
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={drug.name}>
        <H2>{drug.name}</H2>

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
              <ListItem.Title>{t("drugs.received_from")}</ListItem.Title>
              <ListItem.Body>{drug.receivedFrom || "-"}</ListItem.Body>
            </ListItem.Content>
          </ListItem>
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.is_antibiotic")}</ListItem.Title>
              <ListItem.Body>
                {drug.isAntibiotic ? t("common.yes") : t("common.no")}
              </ListItem.Body>
            </ListItem.Content>
          </ListItem>
          <ListItem style={{ paddingVertical: 5 }}>
            <ListItem.Content>
              <ListItem.Title>{t("drugs.critical_antibiotic")}</ListItem.Title>
              <ListItem.Body>
                {drug.criticalAntibiotic ? t("common.yes") : t("common.no")}
              </ListItem.Body>
            </ListItem.Content>
          </ListItem>
          {drug.notes ? (
            <ListItem style={{ paddingVertical: 5 }}>
              <ListItem.Content>
                <ListItem.Title>{t("common.notes")}</ListItem.Title>
                <ListItem.Body>{drug.notes}</ListItem.Body>
              </ListItem.Content>
            </ListItem>
          ) : null}
        </View>

        <View style={{ marginTop: theme.spacing.l }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: theme.spacing.s,
            }}
          >
            <H3 style={{ flex: 1 }}>{t("drugs.treatment_definitions")}</H3>
            {canAddDefinition && (
              <IonIconButton
                icon="add"
                color="black"
                iconSize={25}
                type="accent"
                onPress={() =>
                  navigation.navigate("DrugTreatmentDefinitionForm", {
                    drugId,
                  })
                }
              />
            )}
          </View>

          {definitions.length === 0 && (
            <Subtitle>{t("drugs.no_treatment_definitions")}</Subtitle>
          )}

          {definitions.length > 0 && (
            <View
              style={{
                borderRadius: 10,
                overflow: "hidden",
                backgroundColor: theme.colors.white,
              }}
            >
              {definitions.map((definition) => (
                <ListItem
                  key={definition.animalType}
                  style={{ paddingVertical: 5 }}
                  onPress={() =>
                    navigation.navigate("DrugTreatmentDefinition", {
                      drugId,
                      animalType: definition.animalType,
                    })
                  }
                >
                  <ListItem.Content>
                    <ListItem.Title>
                      {t(`animals.animal_types.${definition.animalType}`)}
                    </ListItem.Title>
                    <ListItem.Body>
                      {t("drugs.dose_summary", {
                        value: definition.doseValue,
                        unit: t(`drugs.dose_units.${definition.doseUnit}`),
                        per: t(
                          `drugs.dose_per_units.${definition.dosePerUnit}`,
                        ),
                      })}
                    </ListItem.Body>
                    <ListItem.Body>
                      {t("drugs.waiting_days_summary", {
                        milk: definition.milkWaitingDays,
                        meat: definition.meatWaitingDays,
                        organs: definition.organsWaitingDays,
                      })}
                    </ListItem.Body>
                  </ListItem.Content>
                  <ListItem.Chevron />
                </ListItem>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ContentView>
  );
}
