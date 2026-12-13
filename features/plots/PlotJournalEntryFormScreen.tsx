import { toLocalDateString } from "@/utils/date";
import { maybeRequestStoreReview } from "@/features/store-review/store-review";
import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHTextInput } from "@/components/inputs/RHTextnput";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, H3 } from "@/theme/Typography";
import { usePlotByIdQuery } from "./plots.hooks";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useForm } from "react-hook-form";
import {
  useCreatePlotJournalEntryMutation,
  useUpdatePlotJournalEntryMutation,
  usePlotJournalEntryQuery,
} from "./plot-journal.hooks";
import { PlotJournalEntryFormScreenProps } from "./navigation/plots-routes";
import { PlotJournalImage } from "@/api/plot-journal.api";
import { useApi } from "@/api/api";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import Constants from "expo-constants";
import { confirmDelete } from "@/utils/confirmDelete";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

function resolveLocalUrl(url: string): string {
  const lanIp = Constants.expoConfig?.hostUri?.split(":").shift();
  if (!lanIp) return url;
  return url.replace(/localhost|127\.0\.0\.1/g, lanIp);
}

type FormValues = {
  title: string;
  date: Date;
  content: string;
};

type PendingImage = {
  localUri: string;
  filename: string;
  blob: Blob;
};

export function PlotJournalEntryFormScreen({
  route,
  navigation,
}: PlotJournalEntryFormScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const api = useApi();
  const { plotId, entryId } = route.params;
  // shown under the title, the form is also opened from the diary
  const { plot } = usePlotByIdQuery(plotId);
  const isEditMode = entryId !== undefined;

  const { entry } = usePlotJournalEntryQuery(entryId ?? "");

  const [uploadedImages, setUploadedImages] = useState<PlotJournalImage[]>([]);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (entry && isEditMode) {
      setUploadedImages(entry.images);
    }
  }, [entry, isEditMode]);

  const createMutation = useCreatePlotJournalEntryMutation();
  const updateMutation = useUpdatePlotJournalEntryMutation();

  const {
    control,
    handleSubmit,
    formState: { isDirty, errors },
  } = useForm<FormValues>({
    defaultValues: { title: "", date: new Date(), content: "" },
    values: entry
      ? {
          title: entry.title,
          date: new Date(entry.date),
          content: entry.content ?? "",
        }
      : undefined,
  });
  // Asks before leaving with unsaved changes (also images picked but not uploaded yet)
  useDiscardChangesPrompt(isDirty || pendingImages.length > 0, isSubmitting);

  async function pickAndProcessImage(): Promise<PendingImage | null> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return null;

    const asset = result.assets[0];
    const MAX_DIM = 1200;
    const { width, height } = asset;
    const resizeAction: ImageManipulator.Action | undefined =
      width > MAX_DIM || height > MAX_DIM
        ? width >= height
          ? { resize: { width: MAX_DIM } }
          : { resize: { height: MAX_DIM } }
        : undefined;

    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      resizeAction ? [resizeAction] : [],
      { format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 },
    );

    const fileResponse = await fetch(manipulated.uri);
    const blob = await fileResponse.blob();

    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    if (blob.size > MAX_FILE_SIZE) {
      Alert.alert(t("common.error"), t("wiki.image_too_large"));
      return null;
    }

    const rawFilename = asset.fileName ?? `image_${Date.now()}`;
    const filename = rawFilename.replace(/\.[^.]+$/, ".jpg");

    return { localUri: manipulated.uri, filename, blob };
  }

  async function uploadImageForEntry(
    journalEntryId: string,
    pending: PendingImage,
  ): Promise<PlotJournalImage> {
    const { signedUrl, path } = await api.plotJournal.getImageSignedUrl(
      journalEntryId,
      pending.filename,
    );
    const uploadResponse = await fetch(resolveLocalUrl(signedUrl), {
      method: "PUT",
      // Expo's fetch doesn't take the content type from the blob; images are always saved as JPEG above
      headers: { "Content-Type": "image/jpeg" },
      body: pending.blob,
    });
    if (!uploadResponse.ok) {
      throw new Error(`Image upload failed: ${uploadResponse.status}`);
    }
    return api.plotJournal.registerImage(journalEntryId, path);
  }

  async function handlePickImage() {
    const pending = await pickAndProcessImage();
    if (!pending) return;

    if (isEditMode && entryId) {
      setIsUploadingImage(true);
      try {
        const uploaded = await uploadImageForEntry(entryId, pending);
        setUploadedImages((prev) => [...prev, uploaded]);
      } catch {
        Alert.alert(t("common.error"), t("wiki.image_upload_failed"));
      } finally {
        setIsUploadingImage(false);
      }
    } else {
      setPendingImages((prev) => [...prev, pending]);
    }
  }

  // Deleted on the server right away, so confirm first
  function handleDeleteUploadedImage(imageId: string) {
    confirmDelete(async () => {
      try {
        await api.plotJournal.deleteImage(imageId);
        setUploadedImages((prev) => prev.filter((img) => img.id !== imageId));
      } catch {
        Alert.alert(t("common.error"), t("common.error"));
      }
    });
  }

  function handleDeletePendingImage(localUri: string) {
    setPendingImages((prev) => prev.filter((img) => img.localUri !== localUri));
  }

  async function onSubmit(values: FormValues) {
    const body = {
      title: values.title,
      date: toLocalDateString(values.date),
      content: values.content || undefined,
    };

    setIsSubmitting(true);
    try {
      if (isEditMode && entryId) {
        await updateMutation.mutateAsync({ entryId, plotId, body });
      } else {
        const created = await createMutation.mutateAsync({ plotId, body });
        let hasFailedUploads = false;
        for (const pending of pendingImages) {
          try {
            await uploadImageForEntry(created.id, pending);
          } catch {
            hasFailedUploads = true;
          }
        }
        if (hasFailedUploads) {
          Alert.alert(
            t("common.error"),
            t("animals.journal_images_upload_failed"),
          );
        } else {
          // Only after the whole save, not on top of the busy form or the upload alert
          void maybeRequestStoreReview();
        }
      }
      navigation.goBack();
    } catch {
      // Create / update failures get the global mutation alert; stay on the form to retry
    } finally {
      setIsSubmitting(false);
    }
  }

  const isBusy =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  const allImages: { id: string; uri: string; isPending: boolean }[] = [
    ...uploadedImages.map((img) => ({
      id: img.id,
      uri: resolveLocalUrl(img.signedUrl),
      isPending: false,
    })),
    ...pendingImages.map((img) => ({
      id: img.localUri,
      uri: img.localUri,
      isPending: true,
    })),
  ];

  const thumbSize = 80;

  return (
    <ContentView
      headerVisible
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={isBusy}
            loading={isBusy}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView keyboardAware>
        <H2>
          {isEditMode
            ? t("animals.edit_journal_entry")
            : t("animals.add_journal_entry")}
        </H2>
        {plot?.name ? <H3>{plot.name}</H3> : null}

        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.m }}>
          <RHTextInput
            control={control}
            name="title"
            label={t("forms.labels.name")}
            rules={{ required: true }}
            error={errors.title ? t("forms.validation.required") : undefined}
          />

          <RHDatePicker
            control={control}
            name="date"
            label={t("forms.labels.date")}
            rules={{ required: true }}
            mode="date"
          />

          <RHTextInput
            control={control}
            name="content"
            label={t("animals.journal_entry_content")}
            multiline
            numberOfLines={5}
            style={{ minHeight: 100, textAlignVertical: "top" }}
          />
        </View>

        <View style={{ marginTop: theme.spacing.l }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: theme.spacing.s,
              alignItems: "center",
            }}
          >
            {allImages.map((img) => (
              <View key={img.id} style={{ position: "relative" }}>
                <Image
                  source={{ uri: img.uri }}
                  style={{
                    width: thumbSize,
                    height: thumbSize,
                    borderRadius: theme.radii.s,
                  }}
                  contentFit="cover"
                />
                <TouchableOpacity
                  onPress={() =>
                    img.isPending
                      ? handleDeletePendingImage(img.id)
                      : handleDeleteUploadedImage(img.id)
                  }
                  style={{
                    position: "absolute",
                    top: -6,
                    right: -6,
                    backgroundColor: theme.colors.danger,
                    borderRadius: 10,
                    width: 20,
                    height: 20,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="close" size={12} color="white" />
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity
              onPress={handlePickImage}
              disabled={isUploadingImage}
              style={{
                width: thumbSize,
                height: thumbSize,
                borderRadius: theme.radii.s,
                borderWidth: 1,
                borderColor: theme.colors.gray3,
                borderStyle: "dashed",
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: theme.colors.background,
              }}
            >
              {isUploadingImage ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Ionicons
                  name="camera-outline"
                  size={24}
                  color={theme.colors.gray1}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ContentView>
  );
}
