import { agriColtivioQueryKeys } from "@/features/agri-coltivio/agri-coltivio.querykeys";
import { animalsQueryKeys } from "@/features/animals/animals.querykeys";
import { earTagsQueryKeys } from "@/features/animals/earTags.querykeys";
import { drugsQueryKeys } from "@/features/animals/drugs.querykeys";
import { treatmentsQueryKeys } from "@/features/animals/treatments.querykeys";
import { parasiteChecksQueryKeys } from "@/features/animals/parasite-checks.querykeys";
import { farmParcelsQueryKeys } from "@/features/farm-parcels/farmParcels.querykeys";
import { farmsQueryKeys } from "@/features/farms/farms.querykeys";
import { federalParcelsQueryKeys } from "@/features/federal-plots/federalPlots.querykeys";
import { geoAdminQueryKeys } from "@/features/geoadmin/geoadmin.querykeys";
import { parcelLayerQueryKeys } from "@/features/map/map.query-keys";
import { userQueryKeys } from "@/features/user/users.querykeys";
import { mergeQueryKeys } from "@lukemorales/query-key-factory";
import { harvestsQueryKeys } from "@/features/harvests/harvests.querykeys";
import { fertilizerApplicationsQueryKeys } from "@/features/fertilizer-application/fertilizerApplications.querykeys";
import { fertilizerApplicationPresetsQueryKeys } from "@/features/fertilizer-application/fertilizerApplicationPresets.querykeys";
import { fertilizersQueryKeys } from "@/features/fertilizers/fertilizers.querykeys";
import { cropsQueryKeys } from "@/features/crops/crops.querykeys";
import { cropFamiliesQueryKeys } from "@/features/crop-families/cropFamilies.querykeys";
import { plotsQueryKeys } from "@/features/plots/plots.querykeys";
import { harvestPresetsQueryKeys } from "@/features/harvests/harvestPresets.querykeys";
import { seedsQueryKeys } from "@/features/seeds/seeds.querykeys";
import { sowingsQueryKeys } from "@/features/sowings/sowings.querykeys";
import { cropRotationsQueryKeys } from "@/features/crop-rotations/crop-rotations.querykeys";
import { tillagesQueryKeys } from "@/features/tillages/tillages.querykeys";
import { tillagePresetsQueryKeys } from "@/features/tillages/tillagePresets.querykeys";
import { cropProtectionProductsQueryKeys } from "@/features/crop-protection-products/cropProtectionProduct.querykeys";
import { cropProtectionApplicationsQueryKeys } from "@/features/crop-protection-applications/cropProtectionApplications.querykeys";
import { cropProtectionApplicationPresetsQueryKeys } from "@/features/crop-protection-applications/cropProtectionApplicationPresets.querykeys";
import { herdsQueryKeys } from "@/features/animals/herds.querykeys";
import { outdoorJournalQueryKeys } from "@/features/animals/outdoor-journal.querykeys";
import { meadowsQueryKeys } from "@/features/animals/meadows.querykeys";
import { fieldEventsQueryKeys } from "@/features/field-calendar/fieldEvents.querykeys";
import { wikiQueryKeys } from "@/features/wiki/wiki.querykeys";
import { tasksQueryKeys } from "@/features/tasks/tasks.querykeys";
import { animalJournalQueryKeys } from "@/features/animals/animal-journal.querykeys";
import { breedingQueryKeys } from "@/features/animals/breeding.querykeys";
import { plotJournalQueryKeys } from "@/features/plots/plot-journal.querykeys";
import { farmJournalQueryKeys } from "@/features/farms/farm-journal.querykeys";
import { journalQueryKeys } from "@/features/journal/journal.querykeys";
import { precipitationQueryKeys } from "@/features/journal/precipitation.querykeys";
import { appVersionQueryKeys } from "@/features/app-version/app-version.querykeys";

export const queryKeys = mergeQueryKeys(
  agriColtivioQueryKeys,
  appVersionQueryKeys,
  animalsQueryKeys,
  earTagsQueryKeys,
  drugsQueryKeys,
  treatmentsQueryKeys,
  parasiteChecksQueryKeys,
  parcelLayerQueryKeys,
  federalParcelsQueryKeys,
  farmsQueryKeys,
  userQueryKeys,
  plotsQueryKeys,
  farmParcelsQueryKeys,
  geoAdminQueryKeys,
  cropsQueryKeys,
  cropFamiliesQueryKeys,
  harvestPresetsQueryKeys,
  harvestsQueryKeys,
  fertilizerApplicationsQueryKeys,
  fertilizerApplicationPresetsQueryKeys,
  fertilizersQueryKeys,
  seedsQueryKeys,
  sowingsQueryKeys,
  cropRotationsQueryKeys,
  tillagesQueryKeys,
  tillagePresetsQueryKeys,
  cropProtectionProductsQueryKeys,
  cropProtectionApplicationsQueryKeys,
  cropProtectionApplicationPresetsQueryKeys,
  herdsQueryKeys,
  outdoorJournalQueryKeys,
  meadowsQueryKeys,
  fieldEventsQueryKeys,
  wikiQueryKeys,
  tasksQueryKeys,
  animalJournalQueryKeys,
  breedingQueryKeys,
  plotJournalQueryKeys,
  farmJournalQueryKeys,
  journalQueryKeys,
  precipitationQueryKeys,
);
