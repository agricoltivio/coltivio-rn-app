import { Text } from "@/components/text/Text";
import { AppLocale } from "@/locales/i18n";
import { TouchableOpacity, View } from "react-native";
import { useTheme } from "styled-components/native";

type WikiLocaleTabsProps = {
  locales: AppLocale[];
  activeLocale: AppLocale;
  onChange: (locale: AppLocale) => void;
  // Locales that already have a title or body get a dot
  filledLocales: AppLocale[];
};

// Segmented control for switching the translation being edited in the wiki forms
export function WikiLocaleTabs({
  locales,
  activeLocale,
  onChange,
  filledLocales,
}: WikiLocaleTabsProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: theme.colors.gray4,
        borderRadius: theme.radii.m,
        padding: 3,
      }}
    >
      {locales.map((locale) => {
        const isActive = locale === activeLocale;
        return (
          <TouchableOpacity
            key={locale}
            onPress={() => onChange(locale)}
            style={{
              flex: 1,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: 5,
              paddingVertical: 7,
              borderRadius: theme.radii.m - 2,
              backgroundColor: isActive ? theme.colors.white : "transparent",
              shadowColor: "#000",
              shadowOpacity: isActive ? 0.08 : 0,
              shadowRadius: 3,
              shadowOffset: { width: 0, height: 1 },
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: isActive ? theme.colors.gray0 : theme.colors.gray1,
              }}
            >
              {locale.toUpperCase()}
            </Text>
            {filledLocales.includes(locale) && (
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: theme.colors.amber,
                }}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
