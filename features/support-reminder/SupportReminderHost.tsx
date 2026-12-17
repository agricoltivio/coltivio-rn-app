import { Button } from "@/components/buttons/Button";
import { FormDrawer } from "@/components/bottom-drawer/FormDrawer";
import { DonationModal } from "@/features/agri-coltivio/DonationModal";
import {
  useFarmQuery,
  useMembership,
  useMembershipStatusQuery,
} from "@/features/farms/farms.hooks";
import { useLocalSettings } from "@/features/user/LocalSettingsContext";
import { RootStackParamList } from "@/navigation/rootStackTypes";
import { Body } from "@/theme/Typography";
import { toLocalDateString } from "@/utils/date";
import { canLinkToMembership, canUndoResignation } from "@/utils/membership";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { useTheme } from "styled-components/native";
import { shouldShowSupportReminder } from "./support-reminder-rules";
import { useSupportReminderStore } from "./support-reminder.store";

// After a save the screen usually navigates back to the overview: show once that's done
const SHOW_DELAY_MS = 1500;

// Mounted once in App. Does nothing (and loads nothing) until an entry was saved.
export function SupportReminderHost() {
  const momentPending = useSupportReminderStore((state) => state.momentPending);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [donationVisible, setDonationVisible] = useState(false);
  // "Donate" closes the sheet first, the donation modal opens once the sheet is fully gone
  const donationRequested = useRef(false);
  return (
    <>
      {momentPending && (
        <SupportReminderCheck
          onShow={() => setTimeout(() => setSheetVisible(true), SHOW_DELAY_MS)}
        />
      )}
      <SupportReminderSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onDismissed={() => {
          if (!donationRequested.current) return;
          donationRequested.current = false;
          setDonationVisible(true);
        }}
        onDonate={() => {
          donationRequested.current = true;
          setSheetVisible(false);
        }}
      />
      <DonationModal
        visible={donationVisible}
        onClose={() => setDonationVisible(false)}
      />
    </>
  );
}

// Decides once per saved entry whether the reminder shows, then drops the moment.
function SupportReminderCheck({ onShow }: { onShow: () => void }) {
  const clearMoment = useSupportReminderStore((state) => state.clearMoment);
  const { localSettings, updateLocalSettings } = useLocalSettings();
  const { farm, isFetched: farmFetched } = useFarmQuery();
  const { membershipStatus, isFetched: statusFetched } =
    useMembershipStatusQuery();
  const { isActive } = useMembership();

  useEffect(() => {
    // the membership must be known, otherwise a member could get the reminder
    if (!farmFetched || !statusFetched) return;
    // isFetched is also true after an error (offline): without the data a paying member would
    // look like a non-member, so this moment is dropped
    if (!farm || !membershipStatus) {
      clearMoment();
      return;
    }
    const today = toLocalDateString(new Date());
    const show = shouldShowSupportReminder({
      today,
      firstLaunchDay: localSettings.firstLaunchDate
        ? toLocalDateString(new Date(localSettings.firstLaunchDate))
        : null,
      lastShownDay: localSettings.supportReminderLastShownDay,
      isMember: isActive,
      canUndoResignation: canUndoResignation(membershipStatus),
      canPromoteMembership: canLinkToMembership,
    });
    clearMoment();
    if (!show) return;
    // counted as shown right away, so two saves in a row don't show it twice
    updateLocalSettings("supportReminderLastShownDay", today);
    onShow();
    // runs once the data is there; the moment is cleared right after
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmFetched, statusFetched]);

  return null;
}

function SupportReminderSheet({
  visible,
  onClose,
  onDismissed,
  onDonate,
}: {
  visible: boolean;
  onClose: () => void;
  onDismissed: () => void;
  onDonate: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <FormDrawer
      visible={visible}
      onClose={onClose}
      onDismissed={onDismissed}
      title={t("support_reminder.title")}
      // over a screen presented as a native modal the app's portal lies underneath (see FormDrawer)
      overNativeModal={Platform.OS === "ios"}
    >
      <Body>{t("support_reminder.text")}</Body>
      <View style={{ gap: theme.spacing.s }}>
        <Button
          title={t("agri_coltivio.become_member")}
          onPress={() => {
            onClose();
            // pushed on top, so back returns to where the entry was saved
            navigation.navigate("UserMembership", {});
          }}
        />
        <Button
          type="accent"
          title={t("support_reminder.donate")}
          onPress={onDonate}
        />
        <Button
          type="secondary"
          title={t("support_reminder.not_now")}
          onPress={onClose}
        />
      </View>
    </FormDrawer>
  );
}
