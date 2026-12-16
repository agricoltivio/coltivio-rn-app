import { Card } from "@/components/card/Card";
import { Body, Caption1, Label } from "@/theme/Typography";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { isUsageCode } from "./usage-codes";

// Usage code in plot forms, shown in a card and not as an input (which invites tapping): it comes from the crop of the
// active crop rotation, so it can't be picked here. `hint` says where it comes from or how to set it.
export function PlotUsageField({
  usage,
  hint,
}: {
  usage: number | null | undefined;
  hint: string;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const value =
    usage == null
      ? "–"
      : isUsageCode(usage)
        ? `${usage} – ${t(`plots.usage_codes.${usage}`)}`
        : String(usage);
  return (
    <Card style={{ gap: theme.spacing.xs }}>
      {/* Label left, value right, like the plot details */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: theme.spacing.m,
        }}
      >
        <Label>{t("forms.labels.usagecode")}</Label>
        <Body style={{ flexShrink: 1, textAlign: "right" }}>{value}</Body>
      </View>
      <Caption1 style={{ color: theme.colors.gray2 }}>{hint}</Caption1>
    </Card>
  );
}
