import { Plot } from "@/api/plots.api";
import { Banner } from "@/components/banners/Banner";
import { Button } from "@/components/buttons/Button";
import { Card } from "@/components/card/Card";
import { ListItem } from "@/components/list/ListItem";
import { usePermissions } from "@/features/user/users.hooks";
import { Body, Caption1, H3, Label } from "@/theme/Typography";
import { formatLocalizedDate } from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";
import { NavigationProp } from "@react-navigation/native";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, Pressable, TouchableOpacity, View } from "react-native";
import { useTheme } from "styled-components/native";
import { useUpdatePlotMutation } from "./plots.hooks";
import { isUsageCode } from "./usage-codes";

type PlotDetailsContentProps = {
  plot: Plot;
  navigation: NavigationProp<ReactNavigation.RootParamList>;
  // Screen the new-entry flows navigate back to after saving
  returnTo: "PlotsMap" | "PlotDetails";
  // The details screen shows the edit button in its footer instead
  hideEditButton?: boolean;
};

// Plot summary, links to its records and actions. Shared by the map drawer and the details screen.
export function PlotDetailsContent({
  plot,
  navigation,
  returnTo,
  hideEditButton = false,
}: PlotDetailsContentProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const theme = useTheme();
  const { canWrite } = usePermissions();
  const [newEntryMenuVisible, setNewEntryMenuVisible] = useState(false);
  const [usageInfoVisible, setUsageInfoVisible] = useState(false);
  // Usage names are often very long, so only the code is shown inline
  const usageName =
    plot.usage && isUsageCode(plot.usage)
      ? t(`plots.usage_codes.${plot.usage}`)
      : null;

  const restorePlotMutation = useUpdatePlotMutation(undefined, () =>
    Alert.alert(t("common.error"), t("common.unknown_error")),
  );
  const canEdit = canWrite("field_calendar");

  return (
    <>
      {plot.archivedAt ? (
        <Banner
          style={{ marginTop: theme.spacing.m }}
          variant="warning"
          title={t("archive.archived_since", {
            date: formatLocalizedDate(new Date(plot.archivedAt), locale),
          })}
          actionLabel={canEdit ? t("archive.restore") : undefined}
          loading={restorePlotMutation.isPending}
          onPress={
            canEdit
              ? () =>
                  // Plots added since archiving may overlap, so restoring asks first
                  Alert.alert(
                    t("archive.plot_restore_title", { name: plot.name }),
                    t("archive.plot_restore_warning"),
                    [
                      { text: t("buttons.cancel"), style: "cancel" },
                      {
                        text: t("archive.restore"),
                        onPress: () =>
                          restorePlotMutation.mutate({
                            plotId: plot.id,
                            data: { archived: false },
                          }),
                      },
                    ],
                  )
              : undefined
          }
        />
      ) : null}
      <Card style={{ marginTop: theme.spacing.m }}>
        <SummaryItem
          label={t("forms.labels.area")}
          value={`${(plot.size ?? 0) / 100}a`}
        />
        {plot.currentCropRotation ? (
          <SummaryItem
            label={t("crops.crop")}
            value={plot.currentCropRotation.crop.name}
          />
        ) : null}
        <SummaryItem
          label={t("forms.labels.local_id")}
          value={plot.localId ?? t("common.unknown")}
        />
        {/* Always shown: without a code the info explains where it comes from */}
        <SummaryItem
          label={t("forms.labels.usagecode")}
          value={plot.usage ?? "–"}
          onInfoPress={() => setUsageInfoVisible(true)}
        />
        {plot.cuttingDate ? (
          <SummaryItem
            label={t("forms.labels.cutting_date")}
            value={formatLocalizedDate(
              new Date(plot.cuttingDate),
              locale,
              "long",
              false,
            )}
          />
        ) : null}
        {plot.additionalNotes ? (
          <>
            <Label style={{ marginTop: theme.spacing.m }}>
              {t("forms.labels.additional_notes")}
            </Label>
            <Body>{plot.additionalNotes}</Body>
          </>
        ) : null}
      </Card>

      <View
        style={{
          marginTop: theme.spacing.m,
          borderRadius: 10,
          overflow: "hidden",
          backgroundColor: theme.colors.white,
        }}
      >
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlanCropRotations", {
              plotIds: [plot.id],
              previousScreen: "PlotDetails",
            })
          }
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("crop_rotations.crop_rotation")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlotSowings", {
              plotId: plot.id,
              name: plot.name,
            })
          }
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("sowings.sowing")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlotHarvests", {
              plotId: plot.id,
              name: plot.name,
            })
          }
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("harvests.harvest")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlotFertilizerApplications", {
              plotId: plot.id,
              name: plot.name,
            })
          }
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("fertilizer_application.fertilizer_application")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlotTillages", {
              plotId: plot.id,
              name: plot.name,
            })
          }
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("tillages.tillage")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
        <ListItem
          style={{ backgroundColor: theme.colors.white }}
          onPress={() =>
            navigation.navigate("PlotCropProtectionApplications", {
              plotId: plot.id,
              name: plot.name,
            })
          }
          hideBottomDivider
        >
          <ListItem.Content>
            <ListItem.Title style={{ paddingLeft: theme.spacing.m }}>
              {t("crop_protection_applications.crop_protection")}
            </ListItem.Title>
          </ListItem.Content>
          <ListItem.Chevron />
        </ListItem>
      </View>

      {/* No new entries for an archived plot; restore it first */}
      {canEdit && !plot.archivedAt && (
        <Button
          style={{ marginTop: theme.spacing.m }}
          title={t("plots.new_entry")}
          onPress={() => setNewEntryMenuVisible(true)}
        />
      )}

      <TouchableOpacity
        onPress={() => navigation.navigate("PlotJournal", { plotId: plot.id })}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: theme.spacing.xs,
          marginTop: theme.spacing.m,
          padding: 12,
          borderRadius: theme.radii.m,
          borderWidth: 1.5,
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors.white,
        }}
      >
        <Ionicons name="book-outline" size={18} color={theme.colors.primary} />
        <Body
          style={{
            color: theme.colors.primary,
            fontWeight: "600",
            fontSize: 16,
          }}
        >
          {t("animals.journal")}
        </Body>
      </TouchableOpacity>

      {canWrite("field_calendar") && !hideEditButton && (
        <Button
          style={{ marginTop: theme.spacing.m }}
          type="accent"
          title={t("buttons.edit")}
          onPress={() =>
            navigation.navigate("EditPlotModal", { plotId: plot.id })
          }
        />
      )}

      <Modal
        visible={usageInfoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUsageInfoVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            padding: theme.spacing.l,
          }}
          onPress={() => setUsageInfoVisible(false)}
        >
          <Pressable
            style={{
              backgroundColor: theme.colors.white,
              borderRadius: 16,
              padding: theme.spacing.l,
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <H3>
              {t("forms.labels.usagecode")} {plot.usage ?? ""}
            </H3>
            {usageName && (
              <Body style={{ marginTop: theme.spacing.s }}>{usageName}</Body>
            )}
            <Caption1
              style={{ marginTop: theme.spacing.s, color: theme.colors.gray2 }}
            >
              {plot.usage
                ? t("plots.usage_from_crop_rotation")
                : t("plots.usage_none")}
            </Caption1>
            <Button
              style={{ marginTop: theme.spacing.l }}
              title={t("buttons.close")}
              onPress={() => setUsageInfoVisible(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={newEntryMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNewEntryMenuVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
          onPress={() => setNewEntryMenuVisible(false)}
        >
          <Pressable
            style={{
              backgroundColor: theme.colors.white,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              paddingHorizontal: theme.spacing.l,
              paddingBottom: theme.spacing.xl,
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <H3
              style={{
                marginTop: theme.spacing.l,
                marginBottom: theme.spacing.s,
              }}
            >
              {t("plots.new_entry_menu.heading")}
            </H3>
            {(
              [
                {
                  label: t("sowings.sowing"),
                  route: "SelectSowingSeedAndDate",
                },
                {
                  label: t("harvests.harvest"),
                  route: "SelectHarvestCropAndDate",
                },
                {
                  label: t("fertilizer_application.fertilizer_application"),
                  route: "SelectFertilizerAndDate",
                },
                {
                  label: t("crop_protection_applications.crop_protection"),
                  route: "SelectCropProtectionApplicationProductAndDate",
                },
                {
                  label: t("tillages.tillage"),
                  route: "SelectTillageDate",
                },
              ] as const
            ).map(({ label, route }, index, actions) => (
              <ListItem
                key={route}
                onPress={() => {
                  setNewEntryMenuVisible(false);
                  navigation.navigate(route, {
                    plotId: plot.id,
                    name: plot.name,
                    returnTo,
                  });
                }}
                hideBottomDivider={index === actions.length - 1}
              >
                <ListItem.Content>
                  <ListItem.Title>{label}</ListItem.Title>
                </ListItem.Content>
                <ListItem.Chevron />
              </ListItem>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function SummaryItem({
  label,
  value,
  onInfoPress,
}: {
  label: string;
  value: string | number;
  // Shows an info icon after the value
  onInfoPress?: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        marginBottom: theme.spacing.s,
        gap: theme.spacing.m,
        alignItems: "flex-start",
      }}
    >
      <Label numberOfLines={1} style={{ flexShrink: 0 }}>
        {label}
      </Label>
      {/* Value and info icon sit together on the right */}
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: theme.spacing.xxs,
        }}
      >
        <Label style={{ flexShrink: 1, fontSize: 18, textAlign: "right" }}>
          {value}
        </Label>
        {onInfoPress ? (
          <Pressable onPress={onInfoPress} hitSlop={8}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={theme.colors.primary}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
