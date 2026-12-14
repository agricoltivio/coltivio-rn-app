import { WikiAttachment } from "@/api/wiki.api";
import { Text } from "@/components/text/Text";
import { Subtitle } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, TouchableOpacity, View } from "react-native";
import { useTheme } from "styled-components/native";
import { ImageFullscreenModal } from "./ImageFullscreenModal";

// The local API returns localhost URLs, a device reaches them through the dev machine's LAN IP
function resolveLocalUrl(url: string): string {
  const lanIp = Constants.expoConfig?.hostUri?.split(":").shift();
  if (!lanIp) return url;
  return url.replace(/localhost|127\.0\.0\.1/g, lanIp);
}

export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024 * 1024)
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageAttachment(attachment: WikiAttachment): boolean {
  return attachment.contentType.startsWith("image/");
}

// Attachments below a wiki entry's text: images as thumbnails (full screen on tap), PDFs as a list opened in
// the system viewer. Pending ones (added to a public entry, only the owner sees them) are marked.
export function WikiAttachments({
  attachments,
}: {
  attachments: WikiAttachment[];
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  // Width of the thumbnail row as laid out: computing it from the screen width missed the
  // real padding on Android, so the third thumbnail wrapped into the next row
  const [rowWidth, setRowWidth] = useState(0);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  if (attachments.length === 0) return null;
  const images = attachments.filter(isImageAttachment);
  const documents = attachments.filter(
    (attachment) => !isImageAttachment(attachment),
  );
  // Three per row; floored, so rounding can't push the third one into the next row
  const thumbSize = Math.floor((rowWidth - theme.spacing.s * 2) / 3);

  return (
    <View style={{ marginTop: theme.spacing.l, gap: theme.spacing.s }}>
      <Subtitle style={{ fontSize: 13, color: theme.colors.gray2 }}>
        {t("wiki.attachments")}
      </Subtitle>

      {images.length > 0 && (
        <View
          onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: theme.spacing.s,
          }}
        >
          {rowWidth > 0 &&
            images.map((attachment) => {
              const uri = resolveLocalUrl(attachment.url);
              return (
                <TouchableOpacity
                  key={attachment.id}
                  onPress={() => setFullscreenImage(uri)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={{ uri }}
                    style={{
                      width: thumbSize,
                      height: thumbSize,
                      borderRadius: theme.radii.m,
                      opacity: attachment.status === "pending" ? 0.6 : 1,
                    }}
                    contentFit="cover"
                    transition={150}
                    cachePolicy="memory-disk"
                  />
                  {attachment.status === "pending" && <PendingBadge />}
                </TouchableOpacity>
              );
            })}
        </View>
      )}

      {documents.map((attachment) => (
        <TouchableOpacity
          key={attachment.id}
          onPress={() => Linking.openURL(resolveLocalUrl(attachment.url))}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.s,
            padding: theme.spacing.s,
            borderRadius: theme.radii.m,
            backgroundColor: theme.colors.white,
          }}
        >
          <Ionicons
            name="document-text-outline"
            size={26}
            color={theme.colors.primary}
          />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 15 }}>
              {attachment.fileName}
            </Text>
            <Text style={{ fontSize: 13, color: theme.colors.gray2 }}>
              {formatFileSize(attachment.sizeBytes)}
              {attachment.status === "pending" &&
                ` · ${t("wiki.attachment_pending")}`}
            </Text>
          </View>
          <Ionicons name="open-outline" size={18} color={theme.colors.gray2} />
        </TouchableOpacity>
      ))}

      <ImageFullscreenModal
        uri={fullscreenImage}
        onClose={() => setFullscreenImage(null)}
      />
    </View>
  );
}

// "Wartet auf Freigabe" on an image thumbnail
function PendingBadge() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View
      style={{
        position: "absolute",
        left: 4,
        right: 4,
        bottom: 4,
        borderRadius: theme.radii.s,
        backgroundColor: "rgba(0,0,0,0.6)",
        paddingVertical: 2,
        paddingHorizontal: 4,
      }}
    >
      <Text numberOfLines={1} style={{ fontSize: 11, color: "white" }}>
        {t("wiki.attachment_pending")}
      </Text>
    </View>
  );
}
