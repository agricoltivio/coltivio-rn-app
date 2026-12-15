import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, Subtitle } from "@/theme/Typography";
import React from "react";
import { useTranslation } from "react-i18next";
import { IonIconButton } from "@/components/buttons/IconButton";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useUserQuery } from "@/features/user/users.hooks";
import { Ionicons } from "@expo/vector-icons";
import { formatLocalizedDate } from "@/utils/date";
import { Text } from "@/components/text/Text";
import { WikiMarkdown } from "@/features/wiki/components/WikiMarkdown";
import { WikiAttachments } from "@/features/wiki/components/WikiAttachments";
import { WikiAttachmentsEditor } from "@/features/wiki/components/WikiAttachmentsEditor";
import { useActiveFarm } from "@/features/farms/ActiveFarmContext";
import { useTheme } from "styled-components/native";
import { Button } from "@/components/buttons/Button";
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
  const { user } = useUserQuery();
  const { entryId } = route.params;
  const { entry, isLoading } = useWikiDetailQuery(entryId);
  const { activeFarmId } = useActiveFarm();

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

  // Status of the caller's own open proposal for this entry (new entry submission or edit)
  const ownActiveCR =
    activeCR && user && activeCR.submittedBy === user.id ? activeCR : null;
  const ownCRStatusLabel =
    ownActiveCR?.status === "changes_requested"
      ? t("wiki.changes_requested")
      : ownActiveCR?.status === "under_review"
        ? t("wiki.status.under_review")
        : t("wiki.status.draft");
  const ownCRColor =
    ownActiveCR?.status === "changes_requested"
      ? theme.colors.amber
      : theme.colors.blue;
  const ownCRIcon =
    ownActiveCR?.status === "changes_requested"
      ? "alert-circle-outline"
      : ownActiveCR?.status === "under_review"
        ? "hourglass-outline"
        : "create-outline";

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
            <Button
              title={t("wiki.share")}
              onPress={onPublishPress}
              disabled={submitMutation.isPending}
              loading={submitMutation.isPending}
            />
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

          {entry.tags.length > 0 && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: theme.spacing.xs,
                marginTop: theme.spacing.s,
              }}
            >
              {entry.tags.map((entryTag) => (
                <View
                  key={entryTag.id}
                  style={{
                    backgroundColor: "rgba(0, 0, 0, 0.05)",
                    borderRadius: theme.radii.xxl,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ fontSize: 13, color: theme.colors.gray1 }}>
                    #{entryTag.tag.name}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: theme.colors.gray4,
            marginBottom: theme.spacing.m,
          }}
        />

        {ownActiveCR && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() =>
              navigation.navigate("WikiChangeRequestDraft", {
                changeRequestId: ownActiveCR.id,
              })
            }
            style={{
              // 1A = ~10% opacity of the status color
              backgroundColor: `${ownCRColor}1A`,
              borderRadius: theme.radii.m,
              paddingVertical: theme.spacing.s,
              paddingHorizontal: theme.spacing.m,
              marginBottom: theme.spacing.m,
              flexDirection: "row",
              alignItems: "center",
              gap: theme.spacing.s,
            }}
          >
            <Ionicons name={ownCRIcon} size={20} color={ownCRColor} />
            <Text
              style={{
                flex: 1,
                fontSize: 15,
                fontWeight: "500",
                color: theme.colors.gray0,
              }}
            >
              {`${t("wiki.your_change_request")}: ${ownCRStatusLabel}`}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.colors.gray2}
            />
          </TouchableOpacity>
        )}

        <WikiMarkdown>{entryTranslation?.body ?? ""}</WikiMarkdown>

        {/* The owner farm manages the attachments of its public entry here (its text changes go through
            change requests); new ones show up for others once a moderator approved them */}
        {isPublished && entry.farmId === activeFarmId ? (
          <View style={{ marginTop: theme.spacing.l, gap: theme.spacing.s }}>
            <WikiAttachmentsEditor
              entryId={entry.id}
              attachments={entry.attachments}
              // The editor refreshes the entry query after each change
              onChange={() => {}}
            />
            <Text style={{ fontSize: 13, color: theme.colors.gray2 }}>
              {t("wiki.attachments_need_review")}
            </Text>
          </View>
        ) : (
          <WikiAttachments attachments={entry.attachments} />
        )}
      </ScrollView>
    </ContentView>
  );
}
