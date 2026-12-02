import { createQueryKeys } from "@lukemorales/query-key-factory";

export const animalsQueryKeys = createQueryKeys("animals", {
  all: null,
  filtered: (
    onlyLiving: boolean,
    animalTypes?: string[],
    includeExternal: boolean = false,
  ) => [{ onlyLiving, animalTypes: animalTypes ?? null, includeExternal }],
  living: null,
  byId: (animalId: string) => [animalId],
  children: (animalId: string) => [animalId],
  familyTree: (type: string) => [type],
});
