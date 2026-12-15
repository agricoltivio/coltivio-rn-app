import { useApi } from "@/api/api";
import { resolveLocalUrl } from "@/utils/local-url";
import { WikiAttachment } from "@/api/wiki.api";
import { queryKeys } from "@/cache/query-keys";
import { Text } from "@/components/text/Text";
import { Subtitle } from "@/theme/Typography";
import { apiErrorMessage } from "@/utils/api-error-message";
import { confirmDelete } from "@/utils/confirmDelete";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Linking,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "styled-components/native";
import { ImageFullscreenModal } from "./ImageFullscreenModal";
import { formatFileSize, isImageAttachment } from "./WikiAttachments";

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 20;
// Photos are downscaled to this longest side before uploading
const MAX_IMAGE_DIMENSION = 2000;

// Adds and removes attachments of a wiki entry in its form. Uploads right away with the entry's id, which the
// form generates for a new entry like it does for inline images (the API accepts attachments before the entry
// exists). On a public entry new attachments wait for a moderator.
export function WikiAttachmentsEditor({
  entryId,
  attachments,
  onChange,
}: {
  entryId: string;
  attachments: WikiAttachment[];
  // Gets an update of the latest list: an upload can finish after a delete that happened meanwhile
  onChange: (update: (current: WikiAttachment[]) => WikiAttachment[]) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const api = useApi();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  async function upload(file: {
    uri: string;
    fileName: string;
    contentType: string;
  }) {
    setIsUploading(true);
    try {
      const blob = await (await fetch(file.uri)).blob();
      if (blob.size > MAX_ATTACHMENT_BYTES) {
        Alert.alert(t("common.error"), t("wiki.attachment_too_large"));
        return;
      }
      const { signedUrl, path } = await api.wiki.getAttachmentSignedUrl(
        entryId,
        file.fileName,
      );
      const uploadResponse = await fetch(resolveLocalUrl(signedUrl), {
        method: "PUT",
        // Expo's fetch doesn't take the content type from the blob
        headers: { "Content-Type": file.contentType },
        body: blob,
      });
      if (!uploadResponse.ok) {
        throw new Error(`Attachment upload failed: ${uploadResponse.status}`);
      }
      const attachment = await api.wiki.registerAttachment(
        entryId,
        path,
        file.fileName,
      );
      onChange((current) => [...current, attachment]);
      // The detail and list screens show the attachments too
      queryClient.invalidateQueries({ queryKey: queryKeys.wiki._def });
    } catch (error) {
      Alert.alert(
        t("common.error"),
        apiErrorMessage(error, t("wiki.attachment_upload_failed"), t),
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleAddPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    const resize: ImageManipulator.Action[] =
      asset.width > MAX_IMAGE_DIMENSION || asset.height > MAX_IMAGE_DIMENSION
        ? [
            asset.width >= asset.height
              ? { resize: { width: MAX_IMAGE_DIMENSION } }
              : { resize: { height: MAX_IMAGE_DIMENSION } },
          ]
        : [];
    // Always JPEG: HEIC photos are converted, and the type matches the content the API detects
    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      resize,
      {
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 0.85,
      },
    );
    const baseName = (asset.fileName ?? `foto_${Date.now()}`).replace(
      /\.[^.]+$/,
      "",
    );
    await upload({
      uri: manipulated.uri,
      fileName: `${baseName}.jpg`,
      contentType: "image/jpeg",
    });
  }

  async function handleAddPdf() {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    if (asset.size !== undefined && asset.size > MAX_ATTACHMENT_BYTES) {
      Alert.alert(t("common.error"), t("wiki.attachment_too_large"));
      return;
    }
    await upload({
      uri: asset.uri,
      fileName: asset.name.toLowerCase().endsWith(".pdf")
        ? asset.name
        : `${asset.name}.pdf`,
      contentType: "application/pdf",
    });
  }

  // Deleted on the server right away, so confirm first
  function handleDelete(attachment: WikiAttachment) {
    confirmDelete(async () => {
      try {
        await api.wiki.deleteAttachment(attachment.id);
        onChange((current) =>
          current.filter((other) => other.id !== attachment.id),
        );
        queryClient.invalidateQueries({ queryKey: queryKeys.wiki._def });
      } catch (error) {
        Alert.alert(
          t("common.error"),
          apiErrorMessage(error, t("errors.unexpected_retry"), t),
        );
      }
    });
  }

  const canAdd = !isUploading && attachments.length < MAX_ATTACHMENTS;

  return (
    <View style={{ gap: theme.spacing.s }}>
      <Subtitle style={{ fontSize: 13, color: theme.colors.gray2 }}>
        {t("wiki.attachments")}
      </Subtitle>

      {attachments.map((attachment) => (
        <View
          key={attachment.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.s,
            padding: theme.spacing.s,
            borderRadius: theme.radii.m,
            backgroundColor: theme.colors.white,
          }}
        >
          <TouchableOpacity
            onPress={() => {
              const uri = resolveLocalUrl(attachment.url);
              if (isImageAttachment(attachment)) setFullscreenImage(uri);
              else Linking.openURL(uri);
            }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: theme.spacing.s,
            }}
          >
            {isImageAttachment(attachment) ? (
              <Image
                source={{ uri: resolveLocalUrl(attachment.url) }}
                style={{ width: 44, height: 44, borderRadius: theme.radii.s }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name="document-text-outline"
                  size={28}
                  color={theme.colors.primary}
                />
              </View>
            )}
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
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDelete(attachment)}
            hitSlop={8}
            accessibilityLabel={t("buttons.delete")}
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={theme.colors.danger}
            />
          </TouchableOpacity>
        </View>
      ))}

      <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
        <AddButton
          icon="image-outline"
          label={t("wiki.add_photo")}
          onPress={handleAddPhoto}
          disabled={!canAdd}
        />
        <AddButton
          icon="document-attach-outline"
          label={t("wiki.add_pdf")}
          onPress={handleAddPdf}
          disabled={!canAdd}
        />
        {isUploading && (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        )}
      </View>
      <Text style={{ fontSize: 13, color: theme.colors.gray2 }}>
        {t("wiki.attachment_hint")}
      </Text>
      <ImageFullscreenModal
        uri={fullscreenImage}
        onClose={() => setFullscreenImage(null)}
      />
    </View>
  );
}

function AddButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: "image-outline" | "document-attach-outline";
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.xs,
        paddingVertical: theme.spacing.s,
        paddingHorizontal: theme.spacing.m,
        borderRadius: theme.radii.m,
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: theme.colors.gray3,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Ionicons name={icon} size={20} color={theme.colors.primary} />
      <Text style={{ fontSize: 15, color: theme.colors.primary }}>{label}</Text>
    </TouchableOpacity>
  );
}
