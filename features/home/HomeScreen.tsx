import { CloseButton } from "@/components/buttons/CloseButton";
import { Banner } from "@/components/banners/Banner";
import { Button } from "@/components/buttons/Button";
import { SpeedDial } from "@/components/buttons/SpeedDial";
import { ContentView } from "@/components/containers/ContentView";
import { ListItem } from "@/components/list/ListItem";
import { ScrollView } from "@/components/views/ScrollView";
import { MapTile } from "@/features/map/MapTile";
import { Body, H2, H1 } from "@/theme/Typography";
import { canLinkToMembership, goToMembershipScreen } from "@/utils/membership";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "styled-components/native";
import {
  useFarmQuery,
  useMembership,
  useMembershipStatusQuery,
} from "../farms/farms.hooks";
import { useLocalSettings } from "../user/LocalSettingsContext";
import {
  useUserQuery,
  usePermissions,
  useSendVerificationEmailMutation,
} from "../user/users.hooks";
import { ApiError } from "@/api/api";
import { AgriColtivioPitch } from "../agri-coltivio/AgriColtivioPitch";
import { FarmCreatedModal } from "../farms/FarmCreatedModal";
import { useAppUpdateStatus } from "../app-version/app-version.hooks";
import { useAppUpdatedNotice } from "../app-version/useAppUpdatedNotice";
import { openStoreListing } from "@/utils/app-info";
import { HomeTile } from "./HomeTile";
import { HOME_TILES } from "./home-tiles-settings";
import { UpcomingTasksTile } from "./UpcomingTasksTile";
import { HomeScreenProps } from "./navigation/home-routes";
import { SPEED_DIAL_ACTIONS } from "./speed-dial-settings";

export const HomeScreen = ({ navigation }: HomeScreenProps) => {
  const { t } = useTranslation();
  const { user } = useUserQuery();
  const { getAccess, canWrite } = usePermissions();
  const { farm } = useFarmQuery();
  const { isActive, isInGracePeriod, graceDaysRemaining } = useMembership();
  const { membershipStatus } = useMembershipStatusQuery();
  const { isLoading: isFarmLoading } = useFarmQuery();
  const theme = useTheme();
  const { localSettings, updateLocalSettings } = useLocalSettings();

  const sendVerificationEmail = useSendVerificationEmailMutation(
    () =>
      Alert.alert(
        t("users.verification_mail_sent_title"),
        t("users.verification_mail_sent", { email: user?.email ?? "" }),
      ),
    (error) =>
      Alert.alert(
        t("errors.unexpected"),
        error instanceof ApiError && error.status === 429
          ? t("users.verification_email_cooldown")
          : t("errors.unexpected_retry"),
      ),
  );

  const speedDialItems = useMemo(() => {
    return localSettings.speedDialItems
      .filter((item) => {
        if (!item.active || !(item.id in SPEED_DIAL_ACTIONS)) return false;
        const action =
          SPEED_DIAL_ACTIONS[item.id as keyof typeof SPEED_DIAL_ACTIONS];
        if (!canWrite(action.accessFeature)) return false;
        return true;
      })
      .map((item) => {
        const action =
          SPEED_DIAL_ACTIONS[item.id as keyof typeof SPEED_DIAL_ACTIONS];
        return {
          id: item.id,
          icon: action.icon,
          onPress: () => navigation.navigate(action.route as never),
        };
      });
  }, [localSettings.speedDialItems, canWrite, navigation]);

  const visibleTiles = useMemo(() => {
    return localSettings.homeTiles
      .filter((tile) => tile.visible && tile.id in HOME_TILES)
      .filter((tile) => {
        // Hide tiles when user has no access to the relevant feature
        if (tile.id === "plots" && getAccess("field_calendar") === "none")
          return false;
        if (tile.id === "tasks" && getAccess("tasks") === "none") return false;
        if (tile.id === "animalHusbandry" && getAccess("animals") === "none")
          return false;
        if (
          tile.id === "fieldCalendar" &&
          getAccess("field_calendar") === "none"
        )
          return false;
        // the diary: the farm journal is owner-only, the others need field calendar or animals
        if (
          tile.id === "journal" &&
          user?.farmRole !== "owner" &&
          getAccess("field_calendar") === "none" &&
          getAccess("animals") === "none"
        )
          return false;
        return true;
      })
      .map((tile) => ({
        id: tile.id,
        ...HOME_TILES[tile.id as keyof typeof HOME_TILES],
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSettings.homeTiles, isActive, user]);

  function navigateToTile(tileId: string) {
    navigation.navigate(
      HOME_TILES[tileId as keyof typeof HOME_TILES].route as never,
    );
  }

  const isList = localSettings.homeTilesLayout === "list";

  // Prefer lastPeriodEnd (paid) over trialEnd as the dismissal key — changes when subscription renews
  const relevantExpiryIso =
    typeof membershipStatus?.lastPeriodEnd === "string" &&
    membershipStatus.lastPeriodEnd.length > 0
      ? membershipStatus.lastPeriodEnd
      : typeof membershipStatus?.trialEnd === "string" &&
          membershipStatus.trialEnd.length > 0
        ? membershipStatus.trialEnd
        : null;
  const expiryDate = relevantExpiryIso ? new Date(relevantExpiryIso) : null;
  const daysUntilExpiry = expiryDate
    ? Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  // Set firstLaunchDate once on the very first render after the app is installed
  const didInitLaunchDate = useRef(false);
  useEffect(() => {
    if (!didInitLaunchDate.current && localSettings.firstLaunchDate === null) {
      didInitLaunchDate.current = true;
      updateLocalSettings("firstLaunchDate", new Date().toISOString());
    }
  }, [localSettings.firstLaunchDate, updateLocalSettings]);

  const daysSinceLaunch = localSettings.firstLaunchDate
    ? (Date.now() - new Date(localSettings.firstLaunchDate).getTime()) /
      (1000 * 60 * 60 * 24)
    : 0;
  const periodEndDate =
    typeof membershipStatus?.lastPeriodEnd === "string" &&
    membershipStatus.lastPeriodEnd.length > 0
      ? new Date(membershipStatus.lastPeriodEnd)
      : null;
  // Resigned (Austritt), but the paid-through date hasn't passed yet — they can still undo it,
  // so the "become a member" promo would wrongly send them into a brand new payment flow.
  const canUndoResignation =
    !!membershipStatus?.cancelledByUser &&
    periodEndDate !== null &&
    periodEndDate > new Date();
  // Show the promo modal once after 30 days, only to non-members
  const shouldShowPromo =
    canLinkToMembership &&
    !isActive &&
    !canUndoResignation &&
    !localSettings.agriColtivioPromoShown &&
    daysSinceLaunch >= 30;
  const [promoVisible, setPromoVisible] = useState(shouldShowPromo);

  const updatedNotice = useAppUpdatedNotice();
  const { latestVersion, updateAvailable } = useAppUpdateStatus();
  const showUpdateBanner =
    updateAvailable &&
    localSettings.dismissedUpdateBannerForVersion !== latestVersion;

  function dismissPromo() {
    updateLocalSettings("agriColtivioPromoShown", true);
    setPromoVisible(false);
  }

  function goToMembershipAndDismiss() {
    dismissPromo();
    goToMembershipScreen(navigation, true);
  }

  const isBannerDismissed =
    localSettings.dismissedMembershipBannerForDate === relevantExpiryIso;
  const isTrial =
    typeof membershipStatus?.trialEnd === "string" &&
    membershipStatus.trialEnd.length > 0 &&
    new Date(membershipStatus.trialEnd) > new Date() &&
    !(
      typeof membershipStatus?.lastPeriodEnd === "string" &&
      membershipStatus.lastPeriodEnd.length > 0
    );
  const isCancelled =
    !membershipStatus?.autoRenewing || !!membershipStatus?.cancelAtPeriodEnd;
  // Show expiry-soon banner only to the user who owns the membership.
  // Guard on !isFarmLoading to avoid a flash while farm.membership.status is not yet known.
  const showExpirySoonBanner =
    canLinkToMembership &&
    !isFarmLoading &&
    !!membershipStatus &&
    isCancelled &&
    !isBannerDismissed &&
    isActive &&
    daysUntilExpiry !== null &&
    daysUntilExpiry >= 0 &&
    daysUntilExpiry <= 10;
  // Show expired/grace notice to the user who had the membership.
  // isInGracePeriod means isActive=true, so we check it separately.
  // Guard on !isFarmLoading for the same reason.
  // The date must have actually passed (daysUntilExpiry < 0) — isActive alone isn't enough,
  // since an Austritt makes isActive false immediately even while periodEnd is still in the
  // future, and that's a resignation notice, not an expiry notice.
  const showExpiredBanner =
    canLinkToMembership &&
    !isFarmLoading &&
    !!membershipStatus &&
    isCancelled &&
    !isBannerDismissed &&
    (isInGracePeriod ||
      (!isActive && daysUntilExpiry !== null && daysUntilExpiry < 0));

  function dismissMembershipBanner() {
    if (relevantExpiryIso) {
      updateLocalSettings(
        "dismissedMembershipBannerForDate",
        relevantExpiryIso,
      );
    }
  }

  return (
    <>
      {/* Known and accepted: Android 12+ stretches the content at both
          edges, which smears the tiles and their shadows enough that the
          near-white card fill looks like it shifts colour. overScrollMode
          "never" removes it but the screen then feels dead at the edges. */}
      <ScrollView showHeaderOnScroll headerTitleOnScroll={farm?.name}>
        <ContentView headerVisible={true}>
          <View>
            {user?.fullName ? (
              <H1>{t("home.welcome_text", { displayName: user?.fullName })}</H1>
            ) : null}
            <H2>{farm?.name}</H2>
            {user && !user.emailVerified ? (
              <Banner
                variant="brand"
                title={t("users.email_not_verified_banner")}
                actionLabel={t("users.email_not_verified_banner_action")}
                loading={sendVerificationEmail.isPending}
                onPress={() => sendVerificationEmail.mutate()}
              />
            ) : null}
            {showExpirySoonBanner && daysUntilExpiry !== null ? (
              <Banner
                variant="warning"
                title={
                  isTrial
                    ? t("membership.trial_expiry_banner", {
                        days: daysUntilExpiry,
                      })
                    : t("membership.expiry_banner", { days: daysUntilExpiry })
                }
                onPress={() => navigation.navigate("UserMembership")}
                onDismiss={dismissMembershipBanner}
              />
            ) : null}
            {showExpiredBanner ? (
              <Banner
                variant={isInGracePeriod ? "warning" : "danger"}
                title={
                  isInGracePeriod
                    ? t("membership.expired_grace_banner", {
                        days: graceDaysRemaining,
                      })
                    : t("membership.expired_banner")
                }
                onPress={() => navigation.navigate("UserMembership")}
                onDismiss={dismissMembershipBanner}
              />
            ) : null}
            {updatedNotice.visible ? (
              <Banner
                variant="brand"
                title={t("home.updated_banner", {
                  version: updatedNotice.currentVersion,
                })}
                actionLabel={t("home.updated_banner_action")}
                onPress={updatedNotice.openReleaseNotes}
                onDismiss={updatedNotice.markSeen}
              />
            ) : null}
            {showUpdateBanner && latestVersion ? (
              <Banner
                variant="brand"
                title={t("home.update_banner")}
                actionLabel={t("home.update_banner_action")}
                onPress={openStoreListing}
                onDismiss={() =>
                  updateLocalSettings(
                    "dismissedUpdateBannerForVersion",
                    latestVersion,
                  )
                }
              />
            ) : null}
            {getAccess("field_calendar") !== "none" && (
              <View
                style={{
                  flex: 1,
                  marginTop: theme.spacing.l,
                  backgroundColor: theme.colors.white,
                  height: 250,
                  elevation: 8,
                  shadowColor: theme.colors.gray1,
                  shadowOffset: { width: 3, height: 3 },
                  shadowOpacity: 0.8,
                  shadowRadius: 5,
                  borderRadius: 10,
                }}
              >
                <MapTile />
              </View>
            )}
          </View>

          {localSettings.showUpcomingTasks && getAccess("tasks") !== "none" && (
            <UpcomingTasksTile />
          )}

          {isList ? (
            // List layout: full-width rows with small image icon and chevron
            <View
              style={{
                marginTop: theme.spacing.m,
                backgroundColor: theme.colors.white,
                borderRadius: 10,
                overflow: "hidden",
              }}
            >
              {visibleTiles.map((tile, index) => (
                <ListItem
                  key={tile.id}
                  onPress={() => navigateToTile(tile.id)}
                  hideBottomDivider={index === visibleTiles.length - 1}
                  style={{ alignItems: "center" }}
                >
                  <Image
                    source={tile.image}
                    contentFit="contain"
                    style={{
                      width: 36,
                      height: 36,
                      marginLeft: theme.spacing.m,
                    }}
                  />
                  <ListItem.Content>
                    <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
                      {t(tile.translationKey)}
                    </ListItem.Title>
                  </ListItem.Content>
                  <ListItem.Chevron />
                </ListItem>
              ))}
            </View>
          ) : (
            // Grid layout: natural flexWrap with fixed-size square tiles
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-around",
                marginTop: theme.spacing.m,
                gap: theme.spacing.m,
              }}
            >
              {visibleTiles.map((tile) => (
                <HomeTile
                  key={tile.id}
                  title={t(tile.translationKey)}
                  onPress={() => navigateToTile(tile.id)}
                  style={{ width: "47%" }}
                >
                  <Image
                    source={tile.image}
                    contentFit="contain"
                    style={{ height: 92 }}
                  />
                </HomeTile>
              ))}
            </View>
          )}
        </ContentView>
      </ScrollView>
      {localSettings.speedDialEnabled && speedDialItems.length > 0 ? (
        <SpeedDial items={speedDialItems} />
      ) : null}

      <Modal
        visible={promoVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={dismissPromo}
      >
        <SafeAreaView
          style={{ flex: 1, backgroundColor: theme.colors.background }}
        >
          {/* Header row with close button */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              paddingHorizontal: theme.spacing.m,
              paddingTop: theme.spacing.s,
            }}
          >
            <CloseButton onPress={dismissPromo} />
          </View>

          {/* Scrollable content mirrors AgriColtivioInfoScreen */}
          <ScrollView
            contentContainerStyle={{
              padding: theme.spacing.m,
              paddingBottom: theme.spacing.xxl,
            }}
          >
            <H2>{t("agri_coltivio.promo_intro")}</H2>
            <AgriColtivioPitch />
          </ScrollView>

          {/* CTA pinned to bottom */}
          <View style={{ padding: theme.spacing.m }}>
            <Body style={{ color: theme.colors.gray1, textAlign: "center" }}>
              {t("membership.price_info")}
            </Body>
            <Button
              style={{ marginTop: theme.spacing.s }}
              title={t("agri_coltivio.become_member")}
              onPress={goToMembershipAndDismiss}
            />
          </View>
        </SafeAreaView>
      </Modal>
      <FarmCreatedModal />
    </>
  );
};
