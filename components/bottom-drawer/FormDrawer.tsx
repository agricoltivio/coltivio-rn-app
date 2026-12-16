import {
  BottomSheetModal,
  BottomSheetModalProvider,
} from "@gorhom/bottom-sheet";
import { Portal } from "@gorhom/portal";
import { useEffect, useId, useRef, useState } from "react";
import { Modal, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useTheme } from "styled-components/native";
import { H3 } from "@/theme/Typography";
import { BottomDrawerModal } from "./BottomDrawerModal";

/**
 * A bottom drawer with a title, opened and closed through `visible` like a <Modal>. Date
 * fields inside use InlineDatePicker (a second drawer can't open on top of this one).
 * `overNativeModal`: on a screen presented as a native modal the app's portal lies underneath
 * it, so the drawer opens in its own transparent <Modal> instead, which also dims the
 * modal's header.
 */
export function FormDrawer({
  visible,
  onClose,
  onDismissed,
  title,
  overNativeModal = false,
  maxContentHeight,
  children,
}: {
  visible: boolean;
  // the drawer was closed (swiped down, backdrop tapped, or visible set to false)
  onClose: () => void;
  // the drawer (and its <Modal> with overNativeModal) is fully gone: only then can another
  // <Modal> be presented on iOS, presenting one while this one is dismissing freezes the app
  onDismissed?: () => void;
  title: string;
  overNativeModal?: boolean;
  // Scrolls once the content is taller than this (px), e.g. long lists or a large system font
  maxContentHeight?: number;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const sheetRef = useRef<BottomSheetModal>(null);
  // PortalHost renders portals as an unkeyed list, a unique key keeps this sheet's state apart
  const portalKey = useId();
  // overNativeModal: the <Modal> stays shown until the drawer finished closing
  const [modalShown, setModalShown] = useState(visible);

  useEffect(() => {
    if (visible) setModalShown(true);
  }, [visible]);

  useEffect(() => {
    // in a <Modal>, present once its content (and so the sheet) is mounted
    if (visible && (!overNativeModal || modalShown)) {
      sheetRef.current?.present();
    } else if (!visible) {
      sheetRef.current?.dismiss();
    }
  }, [visible, overNativeModal, modalShown]);

  const drawer = (
    <BottomSheetModalProvider key={portalKey}>
      <BottomDrawerModal
        ref={sheetRef}
        maxContentHeight={maxContentHeight}
        onClose={() => {
          setModalShown(false);
          onClose();
          if (!overNativeModal || Platform.OS !== "ios") onDismissed?.();
        }}
      >
        <View style={{ gap: theme.spacing.m }}>
          <H3>{title}</H3>
          {children}
        </View>
      </BottomDrawerModal>
    </BottomSheetModalProvider>
  );

  if (overNativeModal) {
    return (
      <Modal
        visible={modalShown}
        transparent
        animationType="none"
        onRequestClose={onClose}
        onDismiss={Platform.OS === "ios" ? onDismissed : undefined}
      >
        {/* A <Modal> is its own root: gestures (swiping the drawer) need their own root view */}
        <GestureHandlerRootView style={{ flex: 1 }}>
          {drawer}
        </GestureHandlerRootView>
      </Modal>
    );
  }
  return <Portal>{drawer}</Portal>;
}
