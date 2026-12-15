import { AppLocale, isAppLocale } from "@/locales/i18n";
import { WikiAttachment, WikiTranslationInput } from "@/api/wiki.api";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { ContentView } from "@/components/containers/ContentView";
import { RHSelect } from "@/components/select/RHSelect";
import { ScrollView } from "@/components/views/ScrollView";
import * as Crypto from "expo-crypto";
import React, { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { H2 } from "@/theme/Typography";
import { useTheme } from "styled-components/native";
import { MarkdownEditor } from "./components/MarkdownEditor";
import { WikiLocaleTabs } from "./components/WikiLocaleTabs";
import { WikiAttachmentsEditor } from "./components/WikiAttachmentsEditor";
import { Button } from "@/components/buttons/Button";
import {
  useCreateWikiEntryMutation,
  useMyWikiEntriesQuery,
  useUpdateWikiEntryMutation,
  useWikiCategoriesQuery,
} from "./wiki.hooks";
import { WikiEntryFormScreenProps } from "./navigation/wiki-routes";
import { TextInput } from "@/components/inputs/TextInput";
import { useDiscardChangesPrompt } from "@/navigation/useDiscardChangesPrompt";

const LOCALES: AppLocale[] = ["de", "en", "it", "fr"];

type FormValues = {
  categoryId: string;
  de_title: string;
  de_body: string;
  en_title: string;
  en_body: string;
  it_title: string;
  it_body: string;
  fr_title: string;
  fr_body: string;
};

export function WikiEntryFormScreen({
  route,
  navigation,
}: WikiEntryFormScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { entryId } = route.params ?? {};
  const isEdit = !!entryId;

  const [activeLocale, setActiveLocale] = useState<AppLocale>(
    isAppLocale(locale) ? locale : "de",
  );

  const { categories } = useWikiCategoriesQuery();
  const { myEntries } = useMyWikiEntriesQuery();

  // Pre-generate a UUID so images can be uploaded before the entry is saved (matches web behaviour).
  // On edit we use the existing entryId instead.
  const imageEntryId = useRef(entryId ?? Crypto.randomUUID()).current;
  // Uploaded right away with the entry id, like the inline images
  const [attachments, setAttachments] = useState<WikiAttachment[]>([]);

  const {
    formState: { isDirty },
    control,
    handleSubmit,
    setValue,
    watch,
  } = useForm<FormValues>({
    defaultValues: {
      categoryId: "",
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
  // Asks before leaving with unsaved changes. On a new entry the uploaded attachments count too: they belong to an
  // entry that isn't created when leaving (on an existing entry they're saved right away).
  useDiscardChangesPrompt(isDirty || (!isEdit && attachments.length > 0));

  // Pre-fill form when editing an existing entry. Only once: every attachment change refetches myEntries, and
  // filling again would replace text that isn't saved yet with the saved values.
  const hasPrefilled = useRef(false);
  useEffect(() => {
    if (!isEdit || !myEntries || hasPrefilled.current) return;
    const entry = myEntries.find((e) => e.id === entryId);
    if (!entry) return;
    hasPrefilled.current = true;

    setValue("categoryId", entry.categoryId);
    setAttachments(entry.attachments);
    for (const loc of LOCALES) {
      const translation = entry.translations.find((tr) => tr.locale === loc);
      if (translation) {
        setValue(`${loc}_title`, translation.title);
        setValue(`${loc}_body`, translation.body);
      }
    }
  }, [isEdit, entryId, myEntries, setValue]);

  const createMutation = useCreateWikiEntryMutation((newEntryId) => {
    navigation.replace("WikiDetail", { entryId: newEntryId });
  });

  const updateMutation = useUpdateWikiEntryMutation(imageEntryId, () => {
    navigation.goBack();
  });

  const categoryOptions = categories.map((cat) => {
    const catTranslation =
      cat.translations.find((tr) => tr.locale === locale) ??
      cat.translations.find((tr) => tr.locale === "de");
    return { label: catTranslation?.name ?? cat.slug, value: cat.id };
  });

  function buildTranslations(values: FormValues): WikiTranslationInput[] {
    const translations: WikiTranslationInput[] = [];
    // DE is always required
    translations.push({
      locale: "de",
      title: values.de_title,
      body: values.de_body,
    });
    // EN/IT/FR only if both title and body are non-empty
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
    if (isEdit) {
      updateMutation.mutate({ categoryId: values.categoryId, translations });
    } else {
      // Pass the pre-generated UUID so any uploaded images are already linked
      createMutation.mutate({
        id: imageEntryId,
        categoryId: values.categoryId,
        translations,
      });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const categoryId = watch("categoryId");
  const titles = watch(["de_title", "en_title", "it_title", "fr_title"]);
  const hasAnyTitle = titles.some((title) => title?.trim().length > 0);
  const isSaveDisabled = isPending || !categoryId || !hasAnyTitle;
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
            title={t("buttons.save")}
            onPress={handleSubmit(onSubmit)}
            disabled={isSaveDisabled}
            loading={isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView keyboardAware>
        <H2>{isEdit ? t("wiki.edit_entry") : t("wiki.new_entry")}</H2>
        <View
          style={{
            gap: theme.spacing.m,
            marginTop: theme.spacing.m,
            paddingBottom: theme.spacing.xxl,
          }}
        >
          <RHSelect
            control={control}
            name="categoryId"
            label={t("wiki.category")}
            data={categoryOptions}
            enableSearch={categoryOptions.length > 6}
            rules={{ required: true }}
          />

          <WikiLocaleTabs
            locales={LOCALES}
            activeLocale={activeLocale}
            onChange={setActiveLocale}
            filledLocales={filledLocales}
          />

          {/* Per-locale title and body fields */}
          {LOCALES.map((loc) => (
            <View
              key={loc}
              style={{
                display: activeLocale === loc ? "flex" : "none",
                gap: theme.spacing.s,
              }}
            >
              <Controller
                control={control}
                name={`${loc}_title`}
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label={t("wiki.title")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                  />
                )}
              />
              <Controller
                control={control}
                name={`${loc}_body`}
                render={({ field: { onChange, value } }) => (
                  <MarkdownEditor
                    label={t("wiki.body")}
                    value={value ?? ""}
                    onChange={onChange}
                    entryId={imageEntryId}
                  />
                )}
              />
            </View>
          ))}

          {/* Shared by all languages */}
          <WikiAttachmentsEditor
            entryId={imageEntryId}
            attachments={attachments}
            onChange={setAttachments}
          />
        </View>
      </ScrollView>
    </ContentView>
  );
}
