export type HomeTileConfig = {
  id: string;
  visible: boolean;
};

export type HomeTileMeta = {
  translationKey: string;
  route: string;
  image: number;
};

export const HOME_TILES = {
  farm: {
    translationKey: "home.tiles.farm",
    route: "Farm",
    image: require("@/assets/images/ic-farm.png"),
  },
  plots: {
    translationKey: "home.tiles.plots",
    route: "PlotList",
    image: require("@/assets/images/ic-plots.png"),
  },
  animalHusbandry: {
    translationKey: "home.tiles.animal_husbandry",
    route: "AnimalsHub",
    image: require("@/assets/images/ic-animals.png"),
  },
  fieldCalendar: {
    translationKey: "home.tiles.field_calendar",
    route: "FieldCalendar",
    image: require("@/assets/images/ic-field-cal.png"),
  },
  wiki: {
    translationKey: "home.tiles.wiki",
    route: "WikiList",
    image: require("@/assets/images/ic-wiki.png"),
  },
  tasks: {
    translationKey: "home.tiles.tasks",
    route: "TaskList",
    image: require("@/assets/images/ic-tasks.png"),
  },
  journal: {
    translationKey: "home.tiles.journal",
    route: "Journal",
    image: require("@/assets/images/ic-journal.png"),
  },
} as const;

export const DEFAULT_HOME_TILES: HomeTileConfig[] = [
  { id: "farm", visible: true },
  { id: "plots", visible: true },
  { id: "animalHusbandry", visible: true },
  { id: "fieldCalendar", visible: true },
  { id: "wiki", visible: true },
  { id: "tasks", visible: true },
  { id: "journal", visible: true },
];
