import { Button } from "@/components/buttons/Button";
import { BottomActionContainer } from "@/components/containers/BottomActionContainer";
import { Card } from "@/components/card/Card";
import { ContentView } from "@/components/containers/ContentView";
import { RHDatePicker } from "@/components/inputs/RHDatePicker";
import { RHSwitch } from "@/components/inputs/RHSwitch";
import { Text } from "@/components/text/Text";
import { ScrollView } from "@/components/views/ScrollView";
import { H2, H3 } from "@/theme/Typography";
import { getYearRange, toLocalDateString } from "@/utils/date";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { usePermissions } from "@/features/user/users.hooks";
import { useDownloadJournalReportMutation } from "./journal.hooks";
import { JournalExportScreenProps } from "./navigation/journal-routes";

const MAX_EXPORT_YEARS = 5;

type FormValues = {
  fromDate: Date;
  toDate: Date;
  includeImages: boolean;
  includePrecipitation: boolean;
};

/** The journal of a period as PDF (all journals the user can read, plus precipitation). */
export function JournalExportScreen({ navigation }: JournalExportScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [error, setError] = useState<string | null>(null);
  // precipitation (chart and table) needs field calendar access
  const canReadPrecipitation = usePermissions().canRead("field_calendar");
  const { from, to } = getYearRange(new Date().getFullYear());

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      fromDate: from,
      toDate: to,
      includeImages: true,
      includePrecipitation: true,
    },
  });

  const downloadMutation = useDownloadJournalReportMutation(
    () => navigation.goBack(),
    () => setError(t("errors.unexpected_retry_later")),
  );

  function onSubmit({
    fromDate,
    toDate,
    includeImages,
    includePrecipitation,
  }: FormValues) {
    setError(null);
    downloadMutation.mutate({
      fromDate: toLocalDateString(fromDate),
      toDate: toLocalDateString(toDate),
      includeImages,
      includePrecipitation: canReadPrecipitation && includePrecipitation,
    });
  }

  const title = t("journal.export_title");
  return (
    <ContentView
      footerComponent={
        <BottomActionContainer>
          <Button
            title={t("buttons.export")}
            onPress={handleSubmit(onSubmit)}
            disabled={downloadMutation.isPending}
            loading={downloadMutation.isPending}
          />
        </BottomActionContainer>
      }
    >
      <ScrollView showHeaderOnScroll headerTitleOnScroll={title}>
        <H2>{title}</H2>
        <View style={{ marginTop: theme.spacing.m, gap: theme.spacing.s }}>
          <RHDatePicker
            control={control}
            name="fromDate"
            mode="date"
            label={t("forms.labels.from")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
            }}
            error={errors.fromDate?.message}
          />
          <RHDatePicker
            control={control}
            name="toDate"
            mode="date"
            label={t("forms.labels.to")}
            rules={{
              required: {
                value: true,
                message: t("forms.validation.required"),
              },
              // the API accepts at most 5 years, in the right order
              validate: (toDate, { fromDate }) => {
                if (toDate < fromDate)
                  return t("journal.export_period_reversed");
                const maxToDate = new Date(fromDate);
                maxToDate.setFullYear(
                  maxToDate.getFullYear() + MAX_EXPORT_YEARS,
                );
                return (
                  toDate < maxToDate ||
                  t("journal.export_period_too_long", {
                    years: MAX_EXPORT_YEARS,
                  })
                );
              },
            }}
            error={errors.toDate?.message}
          />
          <RHSwitch
            control={control}
            name="includeImages"
            label={t("journal.export_include_images")}
            style={{ marginTop: theme.spacing.m }}
          />
          <Text style={{ color: theme.colors.gray1 }}>
            {t("journal.export_include_images_info")}
          </Text>
          {canReadPrecipitation && (
            <RHSwitch
              control={control}
              name="includePrecipitation"
              label={t("journal.export_include_precipitation")}
              style={{ marginTop: theme.spacing.m }}
            />
          )}
        </View>
        {error ? (
          <Card
            style={{
              backgroundColor: theme.colors.danger,
              marginTop: theme.spacing.m,
            }}
          >
            <H3 style={{ color: theme.colors.white }}>{error}</H3>
          </Card>
        ) : null}
      </ScrollView>
    </ContentView>
  );
}
