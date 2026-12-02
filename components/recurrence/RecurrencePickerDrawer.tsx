import { RecurrencePicker, RecurrenceValue } from "./RecurrencePicker";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useTheme } from "styled-components/native";
import { Button } from "@/components/buttons/Button";
import { FormDrawer } from "@/components/bottom-drawer/FormDrawer";

type RecurrencePickerDrawerProps = {
  visible: boolean;
  value: RecurrenceValue | null;
  onConfirm: (value: RecurrenceValue | null) => void;
  onClose: () => void;
};

export function RecurrencePickerDrawer({
  visible,
  value,
  onConfirm,
  onClose,
}: RecurrencePickerDrawerProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  // Draft state — only applied on Confirm
  const [draft, setDraft] = useState<RecurrenceValue | null>(value);
  // The "until" calendar is open: the buttons are hidden meanwhile
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Re-sync draft when the drawer opens; default to weekly/1 if no existing value
  useEffect(() => {
    if (!visible) return;
    setDraft(value ?? { frequency: "weekly", interval: 1, until: null });
    setCalendarOpen(false);
    // value is intentionally excluded: draft should only sync when the drawer opens,
    // not while the user is editing inside it.
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <FormDrawer
      visible={visible}
      onClose={onClose}
      title={t("tasks.recurrence")}
    >
      <RecurrencePicker
        value={draft}
        onChange={setDraft}
        onCalendarOpenChange={setCalendarOpen}
      />
      {!calendarOpen && (
        <View style={{ flexDirection: "row", gap: theme.spacing.s }}>
          <Button
            title={t("buttons.cancel")}
            type="accent"
            style={{ flex: 1 }}
            onPress={onClose}
          />
          <Button
            title={t("buttons.confirm")}
            style={{ flex: 1 }}
            onPress={() => {
              onConfirm(draft);
              onClose();
            }}
          />
        </View>
      )}
    </FormDrawer>
  );
}
