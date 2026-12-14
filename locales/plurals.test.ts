import { createInstance as createI18nextInstance } from "i18next";
import PolyfillPluralRules from "intl-pluralrules/plural-rules";
import deTranslations from "./de.json";
import enTranslations from "./en.json";
import frTranslations from "./fr.json";
import itTranslations from "./it.json";

// Plurals use the i18next v4 format: "key" is the singular (one), "key_other" the plural
// ("key_many" too in French). Checks the lookup with the same options as locales/i18n.ts.
async function createInstance(lng: string) {
  const instance = createI18nextInstance();
  await instance.init({
    lng,
    resources: {
      de: { translation: deTranslations },
      en: { translation: enTranslations },
      fr: { translation: frTranslations },
      it: { translation: itTranslations },
    },
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
  return instance;
}

describe("plural translations", () => {
  it.each([
    ["de", "1 Tier", "3 Tiere", "0 Tiere"],
    ["en", "1 animal", "3 animals", "0 animals"],
    ["it", "1 animale", "3 animali", "0 animali"],
    // French: 0 is singular, 1'000'000 uses "many"
    ["fr", "1 animal", "3 animaux", "0 animal"],
  ])("%s: singular and plural", async (lng, one, three, zero) => {
    const instance = await createInstance(lng);
    expect(instance.t("animals.herd_animal_count", { count: 1 })).toBe(one);
    expect(instance.t("animals.herd_animal_count", { count: 3 })).toBe(three);
    expect(instance.t("animals.herd_animal_count", { count: 0 })).toBe(zero);
  });

  // Hermes lacks Intl.PluralRules: with the intl-pluralrules polyfill (imported in i18n.ts) the lookup stays the same.
  // Node has the native one, so the test swaps in the polyfill's class.
  it("works without a native Intl.PluralRules (Hermes) through the polyfill", async () => {
    // Intl.PluralRules is read-only in the types: replace and restore it through its property descriptor
    const nativeDescriptor = Object.getOwnPropertyDescriptor(
      Intl,
      "PluralRules",
    );
    try {
      // What the polyfill installs on Hermes
      Object.defineProperty(Intl, "PluralRules", {
        value: PolyfillPluralRules,
        writable: true,
        configurable: true,
      });
      for (const [lng, zero, one, three] of [
        ["fr", "0 animal", "1 animal", "3 animaux"],
        ["de", "0 Tiere", "1 Tier", "3 Tiere"],
        ["it", "0 animali", "1 animale", "3 animali"],
      ]) {
        const instance = await createInstance(lng);
        expect(instance.t("animals.herd_animal_count", { count: 0 })).toBe(
          zero,
        );
        expect(instance.t("animals.herd_animal_count", { count: 1 })).toBe(one);
        expect(instance.t("animals.herd_animal_count", { count: 3 })).toBe(
          three,
        );
      }
    } finally {
      if (nativeDescriptor) {
        Object.defineProperty(Intl, "PluralRules", nativeDescriptor);
      }
    }
  });

  it("it: many uses the plural text", async () => {
    const instance = await createInstance("it");
    expect(instance.t("animals.herd_animal_count", { count: 1000000 })).toBe(
      "1000000 animali",
    );
  });

  it("fr: many uses the plural text", async () => {
    const instance = await createInstance("fr");
    expect(instance.t("animals.herd_animal_count", { count: 1000000 })).toBe(
      "1000000 animaux",
    );
  });

  it("keeps plain keys ending in _plural as normal keys", async () => {
    const instance = await createInstance("de");
    expect(instance.t("tasks.link_types.plot_plural")).not.toBe(
      "tasks.link_types.plot_plural",
    );
  });

  it("has no v3 plural keys left", () => {
    for (const locale of [
      deTranslations,
      enTranslations,
      frTranslations,
      itTranslations,
    ]) {
      const json = JSON.stringify(locale);
      const v3PluralKeys = [...json.matchAll(/"([a-z0-9_]+)_plural":"/g)]
        .map((match) => match[1])
        .filter((key) => !["animal", "plot", "herd"].includes(key));
      expect(v3PluralKeys).toEqual([]);
    }
  });
});
