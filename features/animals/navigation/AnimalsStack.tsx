import { CloseButton } from "@/components/buttons/CloseButton";
import { Stack } from "@/navigation/stack";
import { Alert, View } from "react-native";
import i18n from "@/locales/i18n";
import { AnimalsHubScreen } from "../AnimalsHubScreen";
import { EarTagsScreen } from "../EarTagsScreen";
import { EditEarTagScreen } from "../EditEarTagScreen";
import { CreateEarTagRangeScreen } from "../CreateEarTagRangeScreen";
import { DeleteEarTagRangeScreen } from "../DeleteEarTagRangeScreen";
import { AnimalsScreen } from "../AnimalsScreen";
import { AnimalDetailsScreen } from "../AnimalDetailsScreen";
import { CreateAnimalScreen } from "../CreateAnimalScreen";
import { EditAnimalScreen } from "../EditAnimalScreen";
import { SelectChildrenModal } from "../SelectChildrenModal";
import { SelectAnimalsModal } from "../SelectAnimalsModal";
import { DrugsScreen } from "../DrugsScreen";
import { CreateDrugScreen } from "../CreateDrugScreen";
import { EditDrugScreen } from "../EditDrugScreen";
import { DrugScreen } from "../DrugScreen";
import { DrugTreatmentDefinitionScreen } from "../DrugTreatmentDefinitionScreen";
import { DrugTreatmentDefinitionFormScreen } from "../DrugTreatmentDefinitionFormScreen";
import { TreatmentsScreen } from "../TreatmentsScreen";

import { CreateTreatmentScreen } from "../CreateTreatmentScreen";
import { EditTreatmentScreen } from "../EditTreatmentScreen";
import { AnimalsOnboardingScreen } from "../AnimalsOnboardingScreen";
import { AnimalsSettingsScreen } from "../AnimalsSettingsScreen";
import { TvdImportScreen } from "../TvdImportScreen";
import { TvdImportOnboardingScreen } from "../TvdImportOnboardingScreen";
import { TvdImportPreviewScreen } from "../TvdImportPreviewScreen";
import { TvdImportRowDetailScreen } from "../TvdImportRowDetailScreen";
import { HerdsScreen } from "../HerdsScreen";
import { CreateHerdScreen } from "../CreateHerdScreen";
import { HerdEditScreen } from "../HerdEditScreen";
import { OutdoorJournalScreen } from "../OutdoorJournalScreen";
import { OutdoorJournalExportScreen } from "../OutdoorJournalExportScreen";
import { MeadowDetailsScreen } from "../MeadowDetailsScreen";
import { MeadowOverviewScreen } from "../MeadowOverviewScreen";
import { MeadowSummaryScreen } from "../MeadowSummaryScreen";
import { OutdoorScheduleFormScreen } from "../OutdoorScheduleFormScreen";
import { AnimalHeatsScreen } from "../AnimalHeatsScreen";
import { AnimalOffspringScreen } from "../AnimalOffspringScreen";
import { AnimalTreatmentsScreen } from "../AnimalTreatmentsScreen";
import { OutdoorScheduleOverrideFormScreen } from "../OutdoorScheduleOverrideFormScreen";
import { TreatmentsExportScreen } from "../TreatmentsExportScreen";
import { HerdsOnboardingScreen } from "../HerdsOnboardingScreen";
import { BatchSelectAnimalsScreen } from "../BatchSelectAnimalsScreen";
import { BatchEditActionScreen } from "../BatchEditActionScreen";
import { UncategorizedAnimalsScreen } from "../UncategorizedAnimalsScreen";
import { ManageAnimalCategoriesScreen } from "../ManageAnimalCategoriesScreen";
import { AnimalJournalScreen } from "../AnimalJournalScreen";
import { AnimalJournalEntryScreen } from "../AnimalJournalEntryScreen";
import { AnimalJournalEntryFormScreen } from "../AnimalJournalEntryFormScreen";
import { AnimalChartsScreen } from "../AnimalChartsScreen";
import { FamilyTreeScreen } from "../FamilyTreeScreen";
import { AnimalsExportScreen } from "../AnimalsExportScreen";
import { ParasiteChecksScreen } from "../ParasiteChecksScreen";
import { ParasiteCheckDetailScreen } from "../ParasiteCheckDetailScreen";
import { ParasiteCheckFormScreen } from "../ParasiteCheckFormScreen";
import { ParasiteSamplesScreen } from "../ParasiteSamplesScreen";
import { ParasiteAnimalSampleScreen } from "../ParasiteAnimalSampleScreen";
import { AnimalParasiteHistoryScreen } from "../AnimalParasiteHistoryScreen";
import { AnimalWeightFormScreen } from "../AnimalWeightFormScreen";
import { AnimalHeatFormScreen } from "../AnimalHeatFormScreen";
import { BreedingCalendarScreen } from "../BreedingCalendarScreen";
import { BreedingSettingsScreen } from "../BreedingSettingsScreen";
import {
  IonIconButton,
  MaterialCommunityIconButton,
} from "@/components/buttons/IconButton";
import { DefaultTheme } from "styled-components/native";
import { NavigationProp } from "@react-navigation/native";
import { RootStackParamList } from "@/navigation/rootStackTypes";

export function renderAnimalsStack(
  theme: DefaultTheme,
  navigation: Omit<NavigationProp<RootStackParamList>, "getState">,
) {
  return [
    <Stack.Screen
      key="animals-hub"
      name="AnimalsHub"
      options={{
        title: "",
        headerRight() {
          return (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <IonIconButton
                icon="settings-outline"
                type="ghost"
                iconSize={30}
                color={theme.colors.primary}
                onPress={() => navigation.navigate("AnimalsSettings")}
              />
              <IonIconButton
                icon="share-outline"
                type="ghost"
                iconSize={30}
                color={theme.colors.primary}
                onPress={() => navigation.navigate("AnimalsExport")}
              />
            </View>
          );
        },
      }}
      component={AnimalsHubScreen}
    />,
    <Stack.Screen
      key="ear-tags"
      name="EarTags"
      options={{ title: "" }}
      component={EarTagsScreen}
    />,
    <Stack.Screen
      key="edit-ear-tag"
      name="EditEarTag"
      options={{ title: "" }}
      component={EditEarTagScreen}
    />,
    <Stack.Screen
      key="create-ear-tag-range"
      name="CreateEarTagRange"
      options={{ title: "" }}
      component={CreateEarTagRangeScreen}
    />,
    <Stack.Screen
      key="delete-ear-tag-range"
      name="DeleteEarTagRange"
      options={{ title: "" }}
      component={DeleteEarTagRangeScreen}
    />,
    <Stack.Screen
      key="animals"
      name="Animals"
      options={{
        title: "",
        headerRight() {
          return (
            <View style={{ flexDirection: "row" }}>
              <MaterialCommunityIconButton
                icon="sitemap"
                type="ghost"
                iconSize={24}
                color={theme.colors.primary}
                onPress={() => navigation.navigate("FamilyTree", {})}
              />
              <IonIconButton
                icon="bar-chart-outline"
                type="ghost"
                iconSize={26}
                color={theme.colors.primary}
                onPress={() => navigation.navigate("AnimalCharts")}
              />
            </View>
          );
        },
      }}
      component={AnimalsScreen}
    />,
    <Stack.Screen
      key="animal-details"
      name="AnimalDetails"
      options={{ title: "" }}
      component={AnimalDetailsScreen}
    />,
    <Stack.Screen
      key="create-animal"
      name="CreateAnimal"
      options={{ title: "" }}
      component={CreateAnimalScreen}
    />,
    <Stack.Screen
      key="edit-animal"
      name="EditAnimal"
      options={{ title: "" }}
      component={EditAnimalScreen}
    />,
    <Stack.Screen
      key="select-children"
      name="SelectChildren"
      options={{ title: "", presentation: "modal" }}
      component={SelectChildrenModal}
    />,
    <Stack.Screen
      key="animal-heats"
      name="AnimalHeats"
      options={{ title: "" }}
      component={AnimalHeatsScreen}
    />,
    <Stack.Screen
      key="animal-offspring"
      name="AnimalOffspring"
      options={{ title: "" }}
      component={AnimalOffspringScreen}
    />,
    <Stack.Screen
      key="animal-treatments"
      name="AnimalTreatments"
      options={{ title: "" }}
      component={AnimalTreatmentsScreen}
    />,
    <Stack.Screen
      key="select-animals"
      name="SelectAnimals"
      options={{ title: "", presentation: "modal" }}
      component={SelectAnimalsModal}
    />,
    <Stack.Screen
      key="drugs"
      name="Drugs"
      options={{ title: "" }}
      component={DrugsScreen}
    />,
    <Stack.Screen
      key="create-drug"
      name="CreateDrug"
      options={{ title: "" }}
      component={CreateDrugScreen}
    />,
    <Stack.Screen
      key="edit-drug"
      name="EditDrug"
      options={{ title: "" }}
      component={EditDrugScreen}
    />,
    <Stack.Screen
      key="drug"
      name="Drug"
      options={{ title: "" }}
      component={DrugScreen}
    />,
    <Stack.Screen
      key="drug-treatment-definition"
      name="DrugTreatmentDefinition"
      options={{ title: "" }}
      component={DrugTreatmentDefinitionScreen}
    />,
    <Stack.Screen
      key="drug-treatment-definition-form"
      name="DrugTreatmentDefinitionForm"
      options={{ title: "" }}
      component={DrugTreatmentDefinitionFormScreen}
    />,
    <Stack.Screen
      key="treatments"
      name="Treatments"
      options={{
        title: "",
        headerRight() {
          return (
            <IonIconButton
              icon="share-outline"
              type="ghost"
              iconSize={30}
              color={theme.colors.primary}
              onPress={() => navigation.navigate("TreatmentsExport")}
            />
          );
        },
      }}
      component={TreatmentsScreen}
    />,
    <Stack.Screen
      key="treatments-export"
      name="TreatmentsExport"
      options={{ title: "" }}
      component={TreatmentsExportScreen}
    />,
    <Stack.Screen
      key="create-treatment"
      name="CreateTreatment"
      options={{ title: "" }}
      component={CreateTreatmentScreen}
    />,
    <Stack.Screen
      key="edit-treatment"
      name="EditTreatment"
      options={{ title: "" }}
      component={EditTreatmentScreen}
    />,
    <Stack.Screen
      key="animals-onboarding"
      name="AnimalsOnboarding"
      options={{ headerShown: false }}
      component={AnimalsOnboardingScreen}
    />,
    <Stack.Screen
      key="animals-settings"
      name="AnimalsSettings"
      options={{ title: "" }}
      component={AnimalsSettingsScreen}
    />,
    <Stack.Screen
      key="tvd-import-onboarding"
      name="TvdImportOnboarding"
      options={{ title: "", headerShown: false }}
      component={TvdImportOnboardingScreen}
    />,
    <Stack.Screen
      key="tvd-import"
      name="TvdImport"
      options={{ title: "" }}
      component={TvdImportScreen}
    />,
    <Stack.Screen
      key="tvd-import-preview"
      name="TvdImportPreview"
      options={{ title: "" }}
      component={TvdImportPreviewScreen}
    />,
    <Stack.Screen
      key="tvd-import-row-detail"
      name="TvdImportRowDetail"
      options={{ title: "" }}
      component={TvdImportRowDetailScreen}
    />,
    <Stack.Screen
      key="herds"
      name="Herds"
      options={{ title: "" }}
      component={HerdsScreen}
    />,
    <Stack.Screen
      key="create-herd"
      name="CreateHerd"
      options={{ title: "" }}
      component={CreateHerdScreen}
    />,
    <Stack.Screen
      key="herd-edit"
      name="HerdEdit"
      options={{ title: "" }}
      component={HerdEditScreen}
    />,
    <Stack.Screen
      key="outdoor-journal"
      name="OutdoorJournal"
      options={{
        title: "",
        headerRight() {
          return (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {/* How the journal comes about, instead of a box on the screen */}
              <IonIconButton
                icon="information-circle-outline"
                type="ghost"
                // The circle reads smaller than the share glyph at the same size
                iconSize={34}
                color={theme.colors.primary}
                onPress={() =>
                  Alert.alert(
                    i18n.t("animals.outdoor_journal"),
                    i18n.t("animals.outdoor_journal_info"),
                  )
                }
              />
              <IonIconButton
                icon="share-outline"
                type="ghost"
                iconSize={30}
                color={theme.colors.primary}
                onPress={() => navigation.navigate("OutdoorJournalExport")}
              />
            </View>
          );
        },
      }}
      component={OutdoorJournalScreen}
    />,
    <Stack.Screen
      key="meadow-overview"
      name="MeadowOverview"
      options={{ title: "" }}
      component={MeadowOverviewScreen}
    />,
    <Stack.Screen
      key="meadow-details"
      name="MeadowDetails"
      options={{ title: "" }}
      component={MeadowDetailsScreen}
    />,
    <Stack.Screen
      key="outdoor-schedule-form"
      name="OutdoorScheduleForm"
      options={{ title: "" }}
      component={OutdoorScheduleFormScreen}
    />,
    <Stack.Screen
      key="outdoor-schedule-override-form"
      name="OutdoorScheduleOverrideForm"
      options={{ title: "" }}
      component={OutdoorScheduleOverrideFormScreen}
    />,
    <Stack.Screen
      key="meadow-summary"
      name="MeadowSummary"
      options={{
        title: "",
        presentation: "modal",
        headerShown: true,
        headerRight: () => (
          <CloseButton
            style={{ paddingHorizontal: 4 }}
            onPress={() => navigation.goBack()}
          />
        ),
      }}
      component={MeadowSummaryScreen}
    />,
    <Stack.Screen
      key="outdoor-journal-export"
      name="OutdoorJournalExport"
      options={{ title: "" }}
      component={OutdoorJournalExportScreen}
    />,
    <Stack.Screen
      key="herds-onboarding"
      name="HerdsOnboarding"
      options={{ headerShown: false }}
      component={HerdsOnboardingScreen}
    />,
    <Stack.Screen
      key="batch-select-animals"
      name="BatchSelectAnimals"
      options={{ title: "" }}
      component={BatchSelectAnimalsScreen}
    />,
    <Stack.Screen
      key="batch-edit-action"
      name="BatchEditAction"
      options={{ title: "" }}
      component={BatchEditActionScreen}
    />,
    <Stack.Screen
      key="uncategorized-animals"
      name="UncategorizedAnimals"
      options={{ title: "" }}
      component={UncategorizedAnimalsScreen}
    />,
    <Stack.Screen
      key="manage-animal-categories"
      name="ManageAnimalCategories"
      options={{ title: "" }}
      component={ManageAnimalCategoriesScreen}
    />,
    <Stack.Screen
      key="animal-journal"
      name="AnimalJournal"
      options={{ title: "" }}
      component={AnimalJournalScreen}
    />,
    <Stack.Screen
      key="animal-journal-entry"
      name="AnimalJournalEntry"
      options={{ title: "" }}
      component={AnimalJournalEntryScreen}
    />,
    <Stack.Screen
      key="animal-journal-entry-form"
      name="AnimalJournalEntryForm"
      options={{ title: "" }}
      component={AnimalJournalEntryFormScreen}
    />,
    <Stack.Screen
      key="animal-charts"
      name="AnimalCharts"
      options={{ title: "" }}
      component={AnimalChartsScreen}
    />,
    <Stack.Screen
      key="family-tree"
      name="FamilyTree"
      options={{ title: "" }}
      component={FamilyTreeScreen}
    />,
    <Stack.Screen
      key="animals-export"
      name="AnimalsExport"
      options={{ title: "" }}
      component={AnimalsExportScreen}
    />,
    <Stack.Screen
      key="parasite-checks"
      name="ParasiteChecks"
      options={{ title: "" }}
      component={ParasiteChecksScreen}
    />,
    <Stack.Screen
      key="parasite-check-detail"
      name="ParasiteCheckDetail"
      options={{ title: "" }}
      component={ParasiteCheckDetailScreen}
    />,
    <Stack.Screen
      key="parasite-check-form"
      name="ParasiteCheckForm"
      options={{ title: "" }}
      component={ParasiteCheckFormScreen}
    />,
    <Stack.Screen
      key="parasite-samples"
      name="ParasiteSamples"
      options={{ title: "" }}
      component={ParasiteSamplesScreen}
    />,
    <Stack.Screen
      key="parasite-animal-sample"
      name="ParasiteAnimalSample"
      options={{ title: "" }}
      component={ParasiteAnimalSampleScreen}
    />,
    <Stack.Screen
      key="animal-parasite-history"
      name="AnimalParasiteHistory"
      options={{ title: "" }}
      component={AnimalParasiteHistoryScreen}
    />,
    <Stack.Screen
      key="animal-weight-form"
      name="AnimalWeightForm"
      options={{ title: "" }}
      component={AnimalWeightFormScreen}
    />,
    <Stack.Screen
      key="animal-heat-form"
      name="AnimalHeatForm"
      options={{ title: "" }}
      component={AnimalHeatFormScreen}
    />,
    <Stack.Screen
      key="breeding-calendar"
      name="BreedingCalendar"
      options={{
        title: "",
        headerRight() {
          return (
            <IonIconButton
              icon="settings-outline"
              type="ghost"
              iconSize={26}
              color={theme.colors.primary}
              onPress={() => navigation.navigate("BreedingSettings")}
            />
          );
        },
      }}
      component={BreedingCalendarScreen}
    />,
    <Stack.Screen
      key="breeding-settings"
      name="BreedingSettings"
      options={{ title: "" }}
      component={BreedingSettingsScreen}
    />,
  ];
}
