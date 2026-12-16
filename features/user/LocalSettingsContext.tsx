import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AnimalsGroupConfig,
  DEFAULT_ANIMALS_GROUPS,
} from "../animals/animals-settings";
import {
  DEFAULT_FIELD_CALENDAR_GROUPS,
  FieldCalendarGroupConfig,
} from "../field-calendar/field-calendar-settings";
import {
  DEFAULT_HOME_TILES,
  HomeTileConfig,
} from "../home/home-tiles-settings";
import {
  DEFAULT_SPEED_DIAL_ITEMS,
  SpeedDialActionConfig,
} from "../home/speed-dial-settings";
import { AppLocale, applyAppLocale } from "@/locales/i18n";
import { getAppVersion } from "@/utils/app-info";
type LocalSettingsData = {
  editPlotOnboardingCompleted: boolean;
  fieldCalendarGroups: FieldCalendarGroupConfig[];
  // One-time move of Aussaat/Saatgut to their default spots, see placeSowingItems
  sowingHubPlacementMigrated: boolean;
  fieldCalendarOnboardingCompleted: boolean;
  animalsGroups: AnimalsGroupConfig[];
  animalsOnboardingCompleted: boolean;
  mapDrawOnboardingCompleted: boolean;
  addPlotDrawOnboardingCompleted: boolean;
  addPlotParcelOnboardingCompleted: boolean;
  // Creating a meadow by drawing it, or from existing plots
  addMeadowDrawOnboardingCompleted: boolean;
  addMeadowPlotsOnboardingCompleted: boolean;
  selectPlotsForPlanOnboardingCompleted: boolean;
  plotsMapOnboardingCompleted: boolean;
  splitPlotOnboardingCompleted: boolean;
  mergePlotsOnboardingCompleted: boolean;
  herdsOnboardingCompleted: boolean;
  tvdImportOnboardingCompleted: boolean;
  onboardingsDisabled: boolean;
  speedDialEnabled: boolean;
  speedDialOnboardingCompleted: boolean;
  speedDialItems: SpeedDialActionConfig[];
  homeTiles: HomeTileConfig[];
  homeTilesLayout: "grid" | "list";
  showUpcomingTasks: boolean;
  // Home screen upcoming tasks tile: number of rows and which assignees to include
  upcomingTasksCount: number;
  upcomingTasksShowMine: boolean;
  upcomingTasksShowUnassigned: boolean;
  upcomingTasksShowOthers: boolean;
  wikiOnlyPrivate: boolean;
  wikiOnboardingCompleted: boolean;
  // Maps CR id → last seen status, used to detect unseen activity on submissions
  wikiSeenCrStatuses: Record<string, string>;
  tasksOnboardingCompleted: boolean;
  // The push notification opt-in is not a tutorial, so onboardingsDisabled doesn't skip it
  taskPushNotificationsPromptCompleted: boolean;
  // Stores the ISO date string of the expiry date the membership banner was dismissed for.
  // When a new subscription period starts (new date), the banner reappears automatically.
  dismissedMembershipBannerForDate: string | null;
  // Latest store version the update banner was dismissed for, so the banner
  // comes back with the next release.
  dismissedUpdateBannerForVersion: string | null;
  // Installed version the "app updated" notice was last shown for. Seeded with
  // the installed version on a fresh install so only real updates show it.
  lastSeenAppVersion: string | null;
  // ISO date string of the very first time the app was opened (set once, never updated).
  firstLaunchDate: string | null;
  // Whether the AgriColtivio membership promo modal has been shown and dismissed.
  agriColtivioPromoShown: boolean;
  // Local "YYYY-MM-DD" day the support reminder (membership or donation) was last shown
  supportReminderLastShownDay: string | null;
  // Ids of newly created farms whose "farm set up" modal hasn't been dismissed yet.
  // A pending list (not a "seen" list) so existing farms never get the modal.
  farmCreatedModalPendingFarmIds: string[];
  defaultMapLayer: "satellite" | "map";
  // Last used settings of the plots map, kept across visits and restarts. Base layer
  // and color mode fall back to the defaults above until changed on the map; other
  // maps (home preview, field calendar entries) always use the defaults.
  // archived and parcels are missing in settings stored before they existed, read as off
  mapVisibleLayers: {
    plots: boolean;
    meadows: boolean;
    archived?: boolean;
    parcels?: boolean;
  };
  mapBaseLayer?: "satellite" | "map";
  mapPlotColorMode?: "plot" | "crop" | "usage" | "cutting";
  defaultPlotColorMode: "plot" | "crop" | "usage" | "cutting";
  // Manually chosen app language. null = never chosen, so the app follows the
  // device language (only the initial state, never shown as a UI option).
  preferredLocale: AppLocale | null;
};

type LocalSettingActions = {
  updateLocalSettings: <K extends keyof LocalSettingsData>(
    setting: K,
    value: LocalSettingsData[K],
  ) => void;
};

type LocalSettings = {
  localSettings: LocalSettingsData;
} & LocalSettingActions;

export const defaultLocalSettings: LocalSettingsData = {
  editPlotOnboardingCompleted: false,
  fieldCalendarGroups: DEFAULT_FIELD_CALENDAR_GROUPS,
  // Fresh installs start with the defaults, which already have the right order
  sowingHubPlacementMigrated: true,
  fieldCalendarOnboardingCompleted: false,
  animalsGroups: DEFAULT_ANIMALS_GROUPS,
  animalsOnboardingCompleted: false,
  mapDrawOnboardingCompleted: false,
  addPlotDrawOnboardingCompleted: false,
  addPlotParcelOnboardingCompleted: false,
  addMeadowDrawOnboardingCompleted: false,
  addMeadowPlotsOnboardingCompleted: false,
  selectPlotsForPlanOnboardingCompleted: false,
  plotsMapOnboardingCompleted: false,
  splitPlotOnboardingCompleted: false,
  mergePlotsOnboardingCompleted: false,
  herdsOnboardingCompleted: false,
  tvdImportOnboardingCompleted: false,
  onboardingsDisabled: false,
  speedDialEnabled: true,
  speedDialOnboardingCompleted: false,
  speedDialItems: DEFAULT_SPEED_DIAL_ITEMS,
  homeTiles: DEFAULT_HOME_TILES,
  homeTilesLayout: "list",
  showUpcomingTasks: true,
  upcomingTasksCount: 3,
  upcomingTasksShowMine: true,
  upcomingTasksShowUnassigned: true,
  upcomingTasksShowOthers: true,
  wikiOnlyPrivate: false,
  wikiOnboardingCompleted: false,
  wikiSeenCrStatuses: {},
  tasksOnboardingCompleted: false,
  taskPushNotificationsPromptCompleted: false,
  dismissedMembershipBannerForDate: null,
  dismissedUpdateBannerForVersion: null,
  lastSeenAppVersion: null,
  firstLaunchDate: null,
  agriColtivioPromoShown: false,
  supportReminderLastShownDay: null,
  farmCreatedModalPendingFarmIds: [],
  defaultMapLayer: "satellite",
  mapVisibleLayers: { plots: true, meadows: false },
  defaultPlotColorMode: "crop",
  preferredLocale: null,
};

export const LocalSettingsContext = createContext<LocalSettings>({
  localSettings: defaultLocalSettings,
  updateLocalSettings: () => {},
});

const localSettingsStorageKey = "localSettings";

// Preserves stored order, appends new tile configs not yet in storage
function mergeHomeTiles(
  stored: HomeTileConfig[],
  defaults: HomeTileConfig[],
): HomeTileConfig[] {
  const storedIds = new Set(stored.map((i) => i.id));
  const newItems = defaults.filter((i) => !storedIds.has(i.id));
  return [...stored, ...newItems];
}

// Preserves stored order, appends new items not yet in storage
function mergeSpeedDialItems(
  stored: SpeedDialActionConfig[],
  defaults: SpeedDialActionConfig[],
): SpeedDialActionConfig[] {
  const storedIds = new Set(stored.map((i) => i.id));
  const newItems = defaults.filter((i) => !storedIds.has(i.id));
  return [...stored, ...newItems];
}

// One-time migration: the field calendar used to split Bodenbearbeitung/Düngung/
// Pflanzenschutz/Ernte into four separate groups ("soil", "fertilization",
// "protection", "harvest"). They were consolidated into a single "measures" group
// (plus a new "resources" group for the product items that used to live alongside
// them). This carries over each item's stored visibility into the new groups so
// existing installs don't lose their customization when the old groupIds vanish
// from FIELD_CALENDAR_GROUPS.
function migrateFieldCalendarGroups(
  stored: FieldCalendarGroupConfig[],
): FieldCalendarGroupConfig[] {
  const oldGroupIds = ["soil", "fertilization", "protection", "harvest"];
  const oldGroupIndex = stored.findIndex((g) =>
    oldGroupIds.includes(g.groupId),
  );
  if (oldGroupIndex === -1) {
    return stored;
  }

  const itemVisibility = new Map<string, boolean>();
  for (const group of stored) {
    if (oldGroupIds.includes(group.groupId)) {
      for (const item of group.items) {
        itemVisibility.set(item.itemId, item.visible);
      }
    }
  }

  function buildGroup(
    groupId: string,
    itemIds: string[],
  ): FieldCalendarGroupConfig {
    return {
      groupId,
      visible: true,
      items: itemIds
        .filter((itemId) => itemVisibility.has(itemId))
        .map((itemId) => ({ itemId, visible: itemVisibility.get(itemId)! })),
    };
  }
  const measures = buildGroup("measures", [
    "tillages",
    "fertilizerApplications",
    "cropProtectionApplications",
    "harvests",
  ]);
  const resources = buildGroup("resources", [
    "fertilizers",
    "cropProtectionProducts",
  ]);

  const rest = stored.filter((g) => !oldGroupIds.includes(g.groupId));
  // Re-insert the consolidated groups at the position the old groups used to occupy,
  // so their placement relative to "crops"/"tools" stays where the user left it.
  const restIndex = stored
    .slice(0, oldGroupIndex)
    .filter((g) => !oldGroupIds.includes(g.groupId)).length;
  return [
    ...rest.slice(0, restIndex),
    measures,
    resources,
    ...rest.slice(restIndex),
  ];
}

// Preserves stored order and visibility, appends new defaults not yet in storage
function mergeGroups(
  stored: AnimalsGroupConfig[] | FieldCalendarGroupConfig[],
  defaults: AnimalsGroupConfig[] | FieldCalendarGroupConfig[],
) {
  const defaultMap = new Map(defaults.map((g) => [g.groupId, g]));
  // Start from stored order, injecting any new default items into each group
  const merged = stored.map((saved) => {
    const def = defaultMap.get(saved.groupId);
    if (!def) return saved;
    const savedItemIds = new Set(saved.items.map((i) => i.itemId));
    // New items go in after the item that precedes them in the defaults, so they show up
    // where they belong instead of at the end; the user's order of saved items is kept
    const items = [...saved.items];
    def.items.forEach((defaultItem, defaultIndex) => {
      if (savedItemIds.has(defaultItem.itemId)) return;
      const precedingItemIds = def.items
        .slice(0, defaultIndex)
        .map((item) => item.itemId);
      const insertAfterIndex = items.findLastIndex((item) =>
        precedingItemIds.includes(item.itemId),
      );
      items.splice(insertAfterIndex + 1, 0, defaultItem);
    });
    return { ...saved, items };
  });
  // Append any entirely new groups not yet in storage
  const storedIds = new Set(stored.map((g) => g.groupId));
  const newGroups = defaults.filter((g) => !storedIds.has(g.groupId));
  return [...merged, ...newGroups];
}

// One-time fix for test installs: builds before new hub items were inserted at their
// default position appended Aussaat and Saatgut at the end and saved that. Puts Aussaat
// after Bodenbearbeitung and Saatgut first in Betriebsmittel once; later reorders stay.
function placeSowingItems(
  groups: FieldCalendarGroupConfig[],
): FieldCalendarGroupConfig[] {
  return groups.map((group) => {
    if (group.groupId === "measures") {
      const sowings = group.items.find((item) => item.itemId === "sowings");
      const tillagesIndex = group.items.findIndex(
        (item) => item.itemId === "tillages",
      );
      if (!sowings || tillagesIndex === -1) return group;
      const otherItems = group.items.filter(
        (item) => item.itemId !== "sowings",
      );
      const insertIndex =
        otherItems.findIndex((item) => item.itemId === "tillages") + 1;
      return {
        ...group,
        items: [
          ...otherItems.slice(0, insertIndex),
          sowings,
          ...otherItems.slice(insertIndex),
        ],
      };
    }
    if (group.groupId === "resources") {
      const seeds = group.items.find((item) => item.itemId === "seeds");
      if (!seeds) return group;
      return {
        ...group,
        items: [
          seeds,
          ...group.items.filter((item) => item.itemId !== "seeds"),
        ],
      };
    }
    return group;
  });
}

export function LocalSettingsProvider({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const [localSettings, setLocalSettings] =
    useState<LocalSettingsData>(defaultLocalSettings);

  useEffect(() => {
    let isMounted = true;

    AsyncStorage.getItem(localSettingsStorageKey).then((value) => {
      if (isMounted) {
        setLoading(false);
        if (value) {
          const stored = JSON.parse(value);
          const mergedFieldCalendarGroups = mergeGroups(
            migrateFieldCalendarGroups(stored.fieldCalendarGroups ?? []),
            DEFAULT_FIELD_CALENDAR_GROUPS,
          );
          const needsSowingPlacement =
            stored.sowingHubPlacementMigrated !== true;
          const loadedSettings: LocalSettingsData = {
            ...defaultLocalSettings,
            ...stored,
            // The tasks onboarding used to include the push notification opt-in, so users
            // who completed it have already answered the prompt
            taskPushNotificationsPromptCompleted:
              stored.taskPushNotificationsPromptCompleted ??
              stored.tasksOnboardingCompleted === true,
            animalsGroups: mergeGroups(
              stored.animalsGroups ?? [],
              DEFAULT_ANIMALS_GROUPS,
            ),
            fieldCalendarGroups: needsSowingPlacement
              ? placeSowingItems(mergedFieldCalendarGroups)
              : mergedFieldCalendarGroups,
            sowingHubPlacementMigrated: true,
            speedDialItems: mergeSpeedDialItems(
              stored.speedDialItems ?? [],
              DEFAULT_SPEED_DIAL_ITEMS,
            ),
            homeTiles: mergeHomeTiles(
              stored.homeTiles ?? [],
              DEFAULT_HOME_TILES,
            ),
          };
          setLocalSettings(loadedSettings);
          // Persist right away, so the one-time placement doesn't run again
          if (needsSowingPlacement) {
            AsyncStorage.setItem(
              localSettingsStorageKey,
              JSON.stringify(loadedSettings),
            );
          }
          applyAppLocale(stored.preferredLocale);
        } else {
          const seeded = {
            ...defaultLocalSettings,
            lastSeenAppVersion: getAppVersion(),
          };
          setLocalSettings(seeded);
          AsyncStorage.setItem(localSettingsStorageKey, JSON.stringify(seeded));
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  function updateLocalSettings<K extends keyof LocalSettingsData>(
    setting: K,
    value: LocalSettingsData[K],
  ) {
    setLocalSettings((prev) => {
      const next = { ...prev, [setting]: value };
      AsyncStorage.setItem(localSettingsStorageKey, JSON.stringify(next));
      return next;
    });
  }

  return (
    <LocalSettingsContext.Provider
      value={{ localSettings: localSettings, updateLocalSettings }}
    >
      {!loading ? children : null}
    </LocalSettingsContext.Provider>
  );
}

export function useLocalSettings() {
  const { localSettings, updateLocalSettings } =
    useContext(LocalSettingsContext);

  // When onboardingsDisabled is true, all onboarding flags appear as completed
  // without overwriting the real stored values
  const effectiveSettings = useMemo(() => {
    if (!localSettings.onboardingsDisabled) return localSettings;
    return {
      ...localSettings,
      editPlotOnboardingCompleted: true,
      fieldCalendarOnboardingCompleted: true,
      animalsOnboardingCompleted: true,
      mapDrawOnboardingCompleted: true,
      addPlotDrawOnboardingCompleted: true,
      addPlotParcelOnboardingCompleted: true,
      addMeadowDrawOnboardingCompleted: true,
      addMeadowPlotsOnboardingCompleted: true,
      selectPlotsForPlanOnboardingCompleted: true,
      plotsMapOnboardingCompleted: true,
      splitPlotOnboardingCompleted: true,
      mergePlotsOnboardingCompleted: true,
      herdsOnboardingCompleted: true,
      tvdImportOnboardingCompleted: true,
      speedDialOnboardingCompleted: true,
      wikiOnboardingCompleted: true,
      tasksOnboardingCompleted: true,
    };
  }, [localSettings]);

  return { localSettings: effectiveSettings, updateLocalSettings };
}
