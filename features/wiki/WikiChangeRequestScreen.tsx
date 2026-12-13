import { AppLocale, isAppLocale } from "@/locales/i18n";
import { WikiTranslationInput } from "@/api/wiki.api";
import { ContentView } from "@/components/containers/ContentView";
import { ScrollView } from "@/components/views/ScrollView";
import { H2 } from "@/theme/Typography";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { TextInput } from "@/components/inputs/TextInput";
import { MarkdownEditor } from "./components/MarkdownEditor";
import { WikiLocaleTabs } from "./components/WikiLocaleTabs";
import { Button } from "@/components/buttons/Button";
import { Text } from "@/components/text/Text";
import {
  useCreateChangeRequestMutation,
  useWikiDetailQuery,
} from "./wiki.hooks";
import { WikiChangeRequestScreenProps } from "./navigation/wiki-routes";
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

export function WikiChangeRequestScreen({
  route,
  navigation,
}: WikiChangeRequestScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { entryId } = route.params;

  const [activeLocale, setActiveLocale] = useState<AppLocale>(
    isAppLocale(locale) ? locale : "de",
  );

  const { entry } = useWikiDetailQuery(entryId);

  const {
    formState: { isDirty },
    control,
    handleSubmit,
    setValue,
    watch,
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

  // Pre-fill translations from the published entry
  useEffect(() => {
    if (!entry) return;
    for (const loc of LOCALES) {
      const translation = entry.translations.find((tr) => tr.locale === loc);
      if (translation) {
        setValue(`${loc}_title`, translation.title);
        setValue(`${loc}_body`, translation.body);
      }
    }
  }, [entry, setValue]);

  const createChangeRequestMutation = useCreateChangeRequestMutation(() => {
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

  function onSubmit(values: FormValues) {
    const translations = buildTranslations(values);
    createChangeRequestMutation.mutate({ entryId, translations });
  }

  const isPending = createChangeRequestMutation.isPending;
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
        <BottomActionContainer>
          <Button
            title={t("wiki.propose_changes")}
            onPress={handleSubmit(onSubmit)}
            disabled={isPending}
            loading={isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView keyboardAware>
        <H2>{t("wiki.propose_changes")}</H2>
        <View
          style={{
            gap: theme.spacing.m,
            marginTop: theme.spacing.m,
            paddingBottom: theme.spacing.xxl,
          }}
        >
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
                rules={loc === "de" ? { required: true } : undefined}
                render={({
                  field: { onChange, onBlur, value },
                  fieldState,
                }) => (
                  <TextInput
                    label={t("wiki.title")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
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
                    entryId={entryId}
                  />
                )}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </ContentView>
  );
}
