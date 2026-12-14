import { Text } from "@/components/text/Text";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";

type WikiStatusBadgeProps = {
  status: string;
};

export function WikiStatusBadge({ status }: WikiStatusBadgeProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  const statusColor =
    status === "submitted" || status === "under_review"
      ? theme.colors.blue
      : status === "draft" || status === "changes_requested"
        ? theme.colors.amber
        : status === "approved"
          ? theme.colors.success
          : status === "rejected"
            ? theme.colors.danger
            : theme.colors.gray2;

  const statusLabels: Record<string, string> = {
    draft: t("wiki.status.draft"),
    changes_requested: t("wiki.changes_requested"),
    submitted: t("wiki.status.submitted"),
    under_review: t("wiki.status.under_review"),
    published: t("wiki.status.published"),
    approved: t("wiki.status.approved"),
    rejected: t("wiki.status.rejected"),
  };
  const label = statusLabels[status] ?? status;

  return (
    // Soft pill: status color at ~12% opacity, label in the full color
    <View
      style={{
        backgroundColor: `${statusColor}1F`,
        borderRadius: theme.radii.xxl,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Text style={{ color: statusColor, fontSize: 12, fontWeight: "600" }}>
        {label}
      </Text>
    </View>
  );
}
