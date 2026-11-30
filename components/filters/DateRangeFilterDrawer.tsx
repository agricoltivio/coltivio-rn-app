import { Button } from "@/components/buttons/Button";
import { FormDrawer } from "@/components/bottom-drawer/FormDrawer";
import { InlineDatePicker } from "@/components/datepicker/InlineDatePicker";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";

type DateRangeFilterDrawerProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (from: Date | null, to: Date | null) => void;
  initialFrom: Date | null;
  initialTo: Date | null;
  // e.g. the filter chip's label ("Datum", "Geburtsdatum")
  title: string;
  // on a screen presented as a native modal, see FormDrawer
  overNativeModal?: boolean;
};

/** Filter by a date range: "from" and "to" are both optional. */
export function DateRangeFilterDrawer({
  visible,
  onClose,
  onApply,
  initialFrom,
  initialTo,
  title,
  overNativeModal,
}: DateRangeFilterDrawerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [fromDate, setFromDate] = useState<Date | null>(initialFrom);
  const [toDate, setToDate] = useState<Date | null>(initialTo);
  // While a calendar is open the other field and the buttons are hidden, so the drawer
  // stays small enough
  const [openCalendar, setOpenCalendar] = useState<"from" | "to" | null>(null);

  // Starts from the applied filter each time the drawer opens
  useEffect(() => {
    if (!visible) return;
    setFromDate(initialFrom);
    setToDate(initialTo);
    setOpenCalendar(null);
    // only when opening, not while the user edits
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <FormDrawer
      visible={visible}
      onClose={onClose}
      title={title}
      overNativeModal={overNativeModal}
    >
      {openCalendar !== "to" && (
        <InlineDatePicker
          label={t("forms.labels.from")}
          date={fromDate}
          onChange={setFromDate}
          onClear={() => setFromDate(null)}
          maximumDate={toDate ?? undefined}
          optional
          onOpenChange={(open) => setOpenCalendar(open ? "from" : null)}
        />
      )}
      {openCalendar !== "from" && (
        <InlineDatePicker
          label={t("forms.labels.to")}
          date={toDate}
          onChange={setToDate}
          onClear={() => setToDate(null)}
          minimumDate={fromDate ?? undefined}
          optional
          onOpenChange={(open) => setOpenCalendar(open ? "to" : null)}
        />
      )}
      {openCalendar === null && (
        <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
          <Button
            title={t("buttons.clear")}
            type="danger"
            style={{ flex: 1 }}
            onPress={() => onApply(null, null)}
          />
          <Button
            title={t("buttons.apply")}
            style={{ flex: 1 }}
            onPress={() => onApply(fromDate, toDate)}
          />
        </View>
      )}
    </FormDrawer>
  );
}
