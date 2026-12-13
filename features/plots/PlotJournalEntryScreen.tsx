import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { CloseButton } from "@/components/buttons/CloseButton";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { Body, H2, Subtitle } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import { usePlotByIdQuery } from "./plots.hooks";
import { formatLocalizedDate } from "@/utils/date";
import Constants from "expo-constants";
import {
  Alert,
  Dimensions,
  Modal,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "styled-components/native";
import {
  usePlotJournalEntryQuery,
  useDeletePlotJournalEntryMutation,
} from "./plot-journal.hooks";
import { PlotJournalEntryScreenProps } from "./navigation/plots-routes";
import { PlotJournalImage } from "@/api/plot-journal.api";
import { IonIconButton } from "@/components/buttons/IconButton";
import { Image } from "expo-image";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/features/user/users.hooks";

function resolveLocalUrl(url: string): string {
  const lanIp = Constants.expoConfig?.hostUri?.split(":").shift();
  if (!lanIp) return url;
  return url.replace(/localhost|127\.0\.0\.1/g, lanIp);
}

export function PlotJournalEntryScreen({
  route,
  navigation,
}: PlotJournalEntryScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const { entryId, plotId, fromDiary } = route.params;
  // shown under the title
  const { plot } = usePlotByIdQuery(plotId);
  const { entry } = usePlotJournalEntryQuery(entryId);
  const deleteMutation = useDeletePlotJournalEntryMutation();
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const metaTextStyle = { fontSize: 15, color: theme.colors.gray2 };

  const { width: screenWidth, height: screenHeight } = Dimensions.get("window");
  const horizontalPadding = theme.spacing.m * 2;
  const gap = theme.spacing.s;
  const thumbSize = (screenWidth - horizontalPadding - gap) / 2;

  function handleDelete() {
    Alert.alert(t("animals.delete_journal_entry"), undefined, [
      { text: t("buttons.cancel"), style: "cancel" },
      {
        text: t("buttons.delete"),
        style: "destructive",
        onPress: async () => {
          await deleteMutation.mutateAsync({ entryId, plotId });
          navigation.goBack();
        },
      },
    ]);
  }

  if (!entry) {
    return null;
  }

  return (
    <ContentView
      headerVisible
      // From the diary there is no way back to the plot otherwise
      footerComponent={
        fromDiary ? (
          <BottomActionContainer>
            <Button
              type="accent"
              title={t("journal.go_to_plot")}
              onPress={() => navigation.navigate("PlotDetails", { plotId })}
            />
          </BottomActionContainer>
        ) : undefined
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={entry.title}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <H2 style={{ flex: 1 }}>{entry.title}</H2>
          {canWrite("field_calendar") && (
            <View style={{ flexDirection: "row", gap: theme.spacing.xs }}>
              <IonIconButton
                icon="trash-outline"
                type="accent"
                iconSize={22}
                color={theme.colors.danger}
                onPress={handleDelete}
                disabled={deleteMutation.isPending}
              />
              <IonIconButton
                icon="create-outline"
                type="accent"
                iconSize={22}
                color={theme.colors.primary}
                onPress={() =>
                  navigation.navigate("PlotJournalEntryForm", {
                    plotId,
                    entryId,
                  })
                }
              />
            </View>
          )}
        </View>

        {/* Date and the plot the entry belongs to */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: theme.spacing.xs,
            marginTop: theme.spacing.s,
          }}
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={theme.colors.gray2}
          />
          <Body style={metaTextStyle}>
            {formatLocalizedDate(new Date(entry.date), locale)}
          </Body>
          {plot && (
            <>
              <Body style={metaTextStyle}>·</Body>
              <Ionicons
                name="map-outline"
                size={15}
                color={theme.colors.gray2}
              />
              <Body style={metaTextStyle}>{plot.name}</Body>
            </>
          )}
        </View>
        {(entry.content || entry.images.length > 0) && (
          <View
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: theme.colors.gray4,
              marginVertical: theme.spacing.m,
            }}
          />
        )}

        {entry.content ? (
          <Body
            selectable
            style={{ color: theme.colors.gray0, lineHeight: 26 }}
          >
            {entry.content}
          </Body>
        ) : null}

        {entry.images.length > 0 && (
          <>
            <Subtitle
              style={{
                fontSize: 13,
                color: theme.colors.gray2,
                marginTop: entry.content ? theme.spacing.l : 0,
              }}
            >
              {t("journal.photos")}
            </Subtitle>
            <View
              style={{
                marginTop: theme.spacing.s,
                flexDirection: "row",
                flexWrap: "wrap",
                gap,
              }}
            >
              {entry.images.map((item: PlotJournalImage) => {
                const resolvedUri = resolveLocalUrl(item.signedUrl);
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setFullscreenImage(resolvedUri)}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={{ uri: resolvedUri }}
                      style={{
                        width: thumbSize,
                        height: thumbSize,
                        borderRadius: theme.radii.m,
                      }}
                      contentFit="cover"
                      contentPosition="center"
                      transition={150}
                      cachePolicy="memory-disk"
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        visible={fullscreenImage !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFullscreenImage(null)}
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
            onPress={() => setFullscreenImage(null)}
            color="white"
            style={{
              position: "absolute",
              top:
                (StatusBar.currentHeight ?? 0) + insets.top + theme.spacing.s,
              right: theme.spacing.m,
              zIndex: 10,
              padding: theme.spacing.xs,
            }}
          />

          {fullscreenImage && (
            <Image
              source={{ uri: fullscreenImage }}
              style={{ width: screenWidth, height: screenHeight }}
              contentFit="contain"
            />
          )}
        </View>
      </Modal>
    </ContentView>
  );
}
