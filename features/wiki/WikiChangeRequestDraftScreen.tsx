import { AppLocale, isAppLocale } from "@/locales/i18n";
import { WikiTranslationInput } from "@/api/wiki.api";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { H2 } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import * as Crypto from "expo-crypto";
import React, { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, View } from "react-native";
import { useTheme } from "styled-components/native";
import { TextInput } from "@/components/inputs/TextInput";
import { MarkdownEditor } from "./components/MarkdownEditor";
import { WikiLocaleTabs } from "./components/WikiLocaleTabs";
import { Button } from "@/components/buttons/Button";
import { Text } from "@/components/text/Text";
import { CommentsSection } from "./components/CommentsSection";
import {
  useMyChangeRequestsQuery,
  useSubmitChangeRequestDraftMutation,
  useUpdateChangeRequestDraftMutation,
} from "./wiki.hooks";
import { WikiChangeRequestDraftScreenProps } from "./navigation/wiki-routes";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

const LOCALES: AppLocale[] = ["de", "en", "it", "fr"];

type FormValues = {
  de_title: string;
  de_body: string;
  en_title: string;
  en_body: string;
  it_title: string;
  it_body: string;
  fr_title: string;
  fr_body: string;
};

export function WikiChangeRequestDraftScreen({
  route,
  navigation,
}: WikiChangeRequestDraftScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { changeRequestId } = route.params;
  // Stable UUID for image uploads in case changeRequest.entryId is unavailable
  const imageEntryId = useRef(Crypto.randomUUID()).current;

  const [activeLocale, setActiveLocale] = useState<AppLocale>(
    isAppLocale(locale) ? locale : "de",
  );

  const { changeRequests } = useMyChangeRequestsQuery();
  const changeRequest = changeRequests.find((cr) => cr.id === changeRequestId);
  // Only draft CRs can be edited — under_review means it's been submitted and awaits review
  const isEditable =
    changeRequest?.status === "draft" ||
    changeRequest?.status === "changes_requested";

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      de_title: "",
      de_body: "",
      en_title: "",
      en_body: "",
      it_title: "",
      it_body: "",
      fr_title: "",
      fr_body: "",
    },
  });
  // Asks before leaving with unsaved changes
  useDiscardChangesPrompt(isDirty);

  // Pre-fill translations from the draft change request
  useEffect(() => {
    if (!changeRequest) return;
    for (const loc of LOCALES) {
      const translation = changeRequest.translations.find(
        (tr) => tr.locale === loc,
      );
      if (translation) {
        setValue(`${loc}_title`, translation.title);
        setValue(`${loc}_body`, translation.body);
      }
    }
  }, [changeRequest, setValue]);

  const updateMutation = useUpdateChangeRequestDraftMutation(changeRequestId);
  const submitMutation = useSubmitChangeRequestDraftMutation(() => {
    navigation.goBack();
  });

  function buildTranslations(values: FormValues): WikiTranslationInput[] {
    const translations: WikiTranslationInput[] = [];
    translations.push({
      locale: "de",
      title: values.de_title,
      body: values.de_body,
    });
    for (const loc of ["en", "it", "fr"] as const) {
      const title = values[`${loc}_title`];
      const body = values[`${loc}_body`];
      if (title.trim() && body.trim()) {
        translations.push({ locale: loc, title, body });
      }
    }
    return translations;
  }

  function onSave(values: FormValues) {
    updateMutation.mutate(
      { translations: buildTranslations(values) },
      { onSuccess: () => navigation.goBack() },
    );
  }

  function onSubmitPress() {
    Alert.alert(t("wiki.submit"), t("wiki.submit_confirm"), [
      { text: t("buttons.cancel"), style: "cancel" },
      {
        text: t("wiki.submit"),
        onPress: () => {
          if (isDirty) {
            // Implicitly save dirty changes before submitting
            updateMutation.mutate(
              { translations: buildTranslations(getValues()) },
              { onSuccess: () => submitMutation.mutate(changeRequestId) },
            );
          } else {
            submitMutation.mutate(changeRequestId);
          }
        },
      },
    ]);
  }

  const isPending = updateMutation.isPending || submitMutation.isPending;
  // Locales with a title or body, marked in the tabs
  const formValues = watch();
  const filledLocales = LOCALES.filter(
    (loc) =>
      formValues[`${loc}_title`]?.trim() || formValues[`${loc}_body`]?.trim(),
  );

  return (
    <ContentView
      headerVisible
      footerComponent={
        isEditable ? (
          <BottomActionContainer>
            <Button
              title={t("wiki.submit")}
              onPress={onSubmitPress}
              disabled={isPending}
              loading={submitMutation.isPending}
            />
          </BottomActionContainer>
        ) : undefined
      }
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView keyboardAware>
          <H2>{t("wiki.your_change_request")}</H2>
          <View
            style={{
              gap: theme.spacing.m,
              marginTop: theme.spacing.m,
              paddingBottom: theme.spacing.xxl,
            }}
          >
            {/* "Changes requested" notice — shown when reviewer sent the CR back */}
            {changeRequest?.status === "changes_requested" && (
              <View
                style={{
                  // 1A = ~10% opacity of the status color
                  backgroundColor: `${theme.colors.amber}1A`,
                  borderRadius: theme.radii.m,
                  paddingVertical: theme.spacing.s,
                  paddingHorizontal: theme.spacing.m,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: theme.spacing.s,
                }}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={theme.colors.amber}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15,
                    fontWeight: "500",
                    color: theme.colors.gray0,
                  }}
                >
                  {t("wiki.changes_requested")}
                </Text>
              </View>
            )}

            <WikiLocaleTabs
              locales={LOCALES}
              activeLocale={activeLocale}
              onChange={setActiveLocale}
              filledLocales={filledLocales}
            />

            {LOCALES.map((loc) => (
              <View
                key={loc}
                style={{
                  display: activeLocale === loc ? "flex" : "none",
                  gap: theme.spacing.s,
                }}
              >
                {loc === "de" && (
                  <Text style={{ fontSize: 13, color: theme.colors.gray2 }}>
                    {t("wiki.required_locale_hint")}
                  </Text>
                )}
                <Controller
                  control={control}
                  name={`${loc}_title`}
                  rules={
                    loc === "de" && isEditable ? { required: true } : undefined
                  }
                  render={({
                    field: { onChange, onBlur, value },
                    fieldState,
                  }) => (
                    <TextInput
                      label={t("wiki.title")}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      disabled={!isEditable}
                      error={
                        fieldState.error
                          ? t("forms.validation.required")
                          : undefined
                      }
                    />
                  )}
                />
                <Controller
                  control={control}
                  name={`${loc}_body`}
                  rules={loc === "de" ? { required: true } : undefined}
                  render={({ field: { onChange, value } }) => (
                    <MarkdownEditor
                      label={t("wiki.body")}
                      value={value ?? ""}
                      onChange={onChange}
                      entryId={changeRequest?.entryId ?? imageEntryId}
                      readOnly={!isEditable}
                    />
                  )}
                />
              </View>
            ))}

            {/* Save button — only shown when CR is in draft (editable) state */}
            {isEditable && (
              <Button
                type="secondary"
                title={t("buttons.save")}
                onPress={handleSubmit(onSave)}
                disabled={isPending}
                loading={updateMutation.isPending}
              />
            )}

            <CommentsSection
              changeRequestId={changeRequestId}
              readOnly={
                changeRequest?.status === "approved" ||
                changeRequest?.status === "rejected"
              }
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ContentView>
  );
}
