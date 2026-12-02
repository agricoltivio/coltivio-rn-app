import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { Body, H2 } from "@/theme/Typography";
import { formatAppVersion, openStoreListing } from "@/utils/app-info";
import { releasesUrl } from "@/utils/links";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { useTheme } from "styled-components/native";
import { AppSettingsScreenProps } from "./navigation/user-routes";

export function AppSettingsScreen({ navigation }: AppSettingsScreenProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  return (
    <ScrollView
      headerTitleOnScroll={t("settings.app_settings")}
      showHeaderOnScroll
    >
      <ContentView>
        <H2>{t("settings.app_settings")}</H2>

        <View
          style={{
            marginTop: theme.spacing.l,
            borderRadius: 10,
            overflow: "hidden",
            backgroundColor: theme.colors.white,
          }}
        >
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("OnboardingSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.onboardings")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("SpeedDialSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.speed_dial_settings")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("HomeTilesSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.home_tiles_settings")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("MapSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.map.title")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("NotificationSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.notifications.title")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => navigation.navigate("LanguageSettings")}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.language.title")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={() => Linking.openURL(releasesUrl(i18n.language))}
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.whats_new")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
          <ListItem
            style={{ backgroundColor: theme.colors.white }}
            onPress={openStoreListing}
            hideBottomDivider
          >
            <ListItem.Content>
              <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                {t("settings.rate_app")}
              </ListItem.Title>
            </ListItem.Content>
            <ListItem.Chevron />
          </ListItem>
        </View>
        <Body
          style={{
            marginTop: theme.spacing.l,
            textAlign: "center",
            color: theme.colors.gray1,
          }}
        >
          {t("settings.version", { version: formatAppVersion() })}
        </Body>
      </ContentView>
    </ScrollView>
  );
}
