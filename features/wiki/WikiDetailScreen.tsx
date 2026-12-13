import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, Subtitle } from "@/theme/Typography";
import React from "react";
import { useTranslation } from "react-i18next";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatLocalizedDate } from "@/utils/date";
import { Text } from "@/components/text/Text";
import { WikiMarkdown } from "@/features/wiki/components/WikiMarkdown";
import styled, { useTheme } from "styled-components/native";
import {
  useDeleteWikiEntryMutation,
  useSubmitWikiEntryMutation,
  useWikiDetailQuery,
} from "./wiki.hooks";
import { WikiDetailScreenProps } from "./navigation/wiki-routes";

function findTranslation<T extends { locale: string }>(
  translations: T[],
  currentLocale: string,
): T | undefined {
  return (
    translations.find((t) => t.locale === currentLocale) ??
    translations.find((t) => t.locale === "de")
  );
}

export function WikiDetailScreen({ route, navigation }: WikiDetailScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { entryId } = route.params;
  const { entry, isLoading } = useWikiDetailQuery(entryId);

  const submitMutation = useSubmitWikiEntryMutation();
  const deleteMutation = useDeleteWikiEntryMutation(() => navigation.goBack());

  if (isLoading) {
    return (
      <ContentView headerVisible>
        <ActivityIndicator style={{ marginTop: 40 }} size="large" />
      </ContentView>
    );
  }

  if (!entry) {
    return (
      <ContentView headerVisible>
        <Subtitle>{t("common.no_entries")}</Subtitle>
      </ContentView>
    );
  }

  const entryTranslation = findTranslation(entry.translations, locale);
  const categoryTranslation = findTranslation(
    entry.category.translations,
    locale,
  );
  const isPrivate = entry.visibility === "private";
  const isPublished =
    entry.visibility === "public" && entry.status === "published";
  const activeCR = entry.activeChangeRequest;
  const isEditable = isPrivate && entry.status === "draft";
  // Share button only shown for private drafts with no active CR — once a CR exists, the revision
  // cycle happens entirely in WikiChangeRequestDraftScreen.
  const showShareButton = isEditable && !activeCR;
  // The translation's own timestamp, falling back to the entry's
  const updatedAtValue = entryTranslation?.updatedAt ?? entry.updatedAt;
  const updatedAt =
    typeof updatedAtValue === "string" ? new Date(updatedAtValue) : null;
  const metaTextStyle = { fontSize: 15, color: theme.colors.gray2 };

  function onPublishPress() {
    Alert.alert(t("wiki.share"), t("wiki.share_confirm"), [
      { text: t("buttons.cancel"), style: "cancel" },
      { text: t("wiki.share"), onPress: () => submitMutation.mutate(entryId) },
    ]);
  }

  function onDeletePress() {
    Alert.alert(t("buttons.delete"), t("wiki.delete_confirm"), [
      { text: t("buttons.cancel"), style: "cancel" },
      {
        text: t("buttons.delete"),
        style: "destructive",
        onPress: () => deleteMutation.mutate(entryId),
      },
    ]);
  }

  return (
    <ContentView
      headerVisible
      footerComponent={
        showShareButton ? (
          <BottomActionContainer>
            <FooterButton
              onPress={onPublishPress}
              disabled={submitMutation.isPending}
              style={{ opacity: submitMutation.isPending ? 0.6 : 1 }}
            >
              <ActionLabel>{t("wiki.share")}</ActionLabel>
            </FooterButton>
          </BottomActionContainer>
        ) : undefined
      }
    >
      <ScrollView
        showHeaderOnScroll
        headerTitleOnScroll={entryTranslation?.title ?? ""}
      >
        <View style={{ marginBottom: theme.spacing.m }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <H2 style={{ flex: 1, marginRight: theme.spacing.s }}>
              {entryTranslation?.title ?? ""}
            </H2>
            {isEditable && (
              <View style={{ flexDirection: "row", gap: theme.spacing.xs }}>
                <IonIconButton
                  icon="create-outline"
                  type="accent"
                  iconSize={24}
                  color={theme.colors.primary}
                  onPress={() =>
                    navigation.navigate("WikiEntryForm", { entryId })
                  }
                />
                <IonIconButton
                  icon="trash-outline"
                  type="danger"
                  iconSize={24}
                  onPress={onDeletePress}
                />
              </View>
            )}
            {isPublished && (
              <IonIconButton
                icon="create-outline"
                type="accent"
                iconSize={24}
                color={theme.colors.primary}
                onPress={() => {
                  // Flow B: if there's already a changes_requested CR, edit its proposed translations
                  if (
                    activeCR?.type === "change_request" &&
                    activeCR?.status === "changes_requested"
                  ) {
                    navigation.navigate("WikiChangeRequestDraft", {
                      changeRequestId: activeCR.id,
                    });
                  } else {
                    navigation.navigate("WikiChangeRequest", { entryId });
                  }
                }}
              />
            )}
          </View>

          {/* Category, last update and visibility */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              gap: theme.spacing.xs,
              marginTop: theme.spacing.s,
            }}
          >
            {categoryTranslation && (
              <>
                <Ionicons
                  name="folder-outline"
                  size={15}
                  color={theme.colors.gray2}
                />
                <Text style={metaTextStyle}>{categoryTranslation.name}</Text>
              </>
            )}
            {updatedAt && (
              <>
                {categoryTranslation && <Text style={metaTextStyle}>·</Text>}
                <Ionicons
                  name="time-outline"
                  size={15}
                  color={theme.colors.gray2}
                />
                <Text style={metaTextStyle}>
                  {formatLocalizedDate(updatedAt, locale)}
                </Text>
              </>
            )}
            {isPrivate && (
              <>
                {(categoryTranslation || updatedAt) && (
                  <Text style={metaTextStyle}>·</Text>
                )}
                <Ionicons
                  name="lock-closed-outline"
                  size={15}
                  color={theme.colors.gray2}
                />
                <Text style={metaTextStyle}>{t("wiki.private")}</Text>
              </>
            )}
          </View>
        </View>
        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: theme.colors.gray4,
            marginBottom: theme.spacing.m,
          }}
        />

        <WikiMarkdown>{entryTranslation?.body ?? ""}</WikiMarkdown>
      </ScrollView>
    </ContentView>
  );
}

const FooterButton = styled.TouchableOpacity`
  background-color: ${({ theme }) => theme.colors.buttonPrimary};
  border-radius: ${({ theme }) => theme.radii.m}px;
  padding-vertical: ${({ theme }) => theme.spacing.m}px;
  align-items: center;
`;

const ActionLabel = styled.Text`
  color: ${({ theme }) => theme.colors.white};
  font-size: 16px;
  font-weight: 600;
`;
