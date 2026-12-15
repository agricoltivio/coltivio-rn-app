import { CloseButton } from "@/components/buttons/CloseButton";
import { Image } from "expo-image";
import { Modal, StatusBar, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "styled-components/native";

// An image over the whole screen (wiki attachments and images in the entry text), like the journal images
export function ImageFullscreenModal({
  uri,
  onClose,
}: {
  uri: string | null;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  return (
    <Modal
      visible={uri !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.95)",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CloseButton
          onPress={onClose}
          color="white"
          style={{
            position: "absolute",
            top: (StatusBar.currentHeight ?? 0) + insets.top + theme.spacing.s,
            right: theme.spacing.m,
            zIndex: 10,
            padding: theme.spacing.xs,
          }}
        />
        {uri && (
          <Image
            source={{ uri }}
            style={{ width: screenWidth, height: screenHeight }}
            contentFit="contain"
          />
        )}
      </View>
    </Modal>
  );
}
