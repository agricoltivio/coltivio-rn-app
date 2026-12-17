import DateTimePicker from "@react-native-community/datetimepicker";
import { TextInput } from "../inputs/TextInput";
import React, { useCallback, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "styled-components/native";
import { useTranslation } from "react-i18next";
import { useSafeAreaFrame } from "react-native-safe-area-context";
import { FormDrawer } from "../bottom-drawer/FormDrawer";
import { Button } from "../buttons/Button";

export type DatePickerProps = {
  mode: "date" | "time";
  locale: string;
  label: string;
  error?: string;
  disabled?: boolean;
  onBlur?: () => void;
  date?: Date;
  onConfirm: (date?: Date | null) => void;
  /** Shows a button to clear the date. Defaults to true. */
  clearable?: boolean;
  /** Earliest selectable date */
  minimumDate?: Date;
  /** Latest selectable date */
  maximumDate?: Date;
  /** Adds a muted "(optional)" after the label */
  optional?: boolean;
};

export function DatePicker({
  label,
  error,
  onConfirm,
  date,
  disabled = true,
  onBlur,
  mode,
  locale,
  clearable = true,
  minimumDate,
  maximumDate,
  optional,
}: DatePickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const frame = useSafeAreaFrame();
  // Temporary date while user is selecting in iOS modal before confirming
  const [tempDate, setTempDate] = useState<Date>(date ?? new Date());

  const openPicker = useCallback(() => {
    Keyboard.dismiss();
    // Start the picker on a selectable date
    const initialDate = date ?? new Date();
    setTempDate(
      minimumDate && initialDate < minimumDate
        ? minimumDate
        : maximumDate && initialDate > maximumDate
          ? maximumDate
          : initialDate,
    );
    setOpen(true);
  }, [date, minimumDate, maximumDate]);

  // Not memoized so it always closes over the latest tempDate
  function handleConfirm() {
    onConfirm(tempDate);
    setOpen(false);
  }

  function formatDate(date?: Date) {
    if (!date) {
      return;
    }
    if (mode === "date") {
      return new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(date);
    }
    // } else if (mode === "datetime") {
    //   return new Intl.DateTimeFormat(locale, {
    //     year: "numeric",
    //     month: "long",
    //     day: "numeric",
    //     hour: "numeric",
    //     minute: "numeric",
    //   }).format(date);
    // }
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  }

  return (
    <View>
      <Pressable onPress={openPicker}>
        <View pointerEvents="none">
          <TextInput
            value={formatDate(date)}
            label={label}
            optional={optional}
            error={error}
            disabled={disabled}
            onBlur={onBlur}
          />
        </View>
      </Pressable>

      {/* iOS: DateTimePicker in a drawer with confirm button. Like Select, the drawer opens in its
          own <Modal> (overNativeModal): on screens presented as native modals (e.g. creating or
          editing a plot) a drawer from the app's portal would open underneath the screen. */}
      {Platform.OS === "ios" && (
        <FormDrawer
          visible={open}
          onClose={() => setOpen(false)}
          title={label}
          overNativeModal
          // Scrolls instead of cutting off the confirm button on small screens or with a large
          // system font, like Select
          maxContentHeight={frame.height * 0.75}
        >
          <DateTimePicker
            value={tempDate}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onValueChange={(_event, selectedDate) => {
              setTempDate(selectedDate);
            }}
            display={mode === "date" ? "inline" : "spinner"}
            mode={mode}
            themeVariant="light"
          />
          <Button title={t("buttons.confirm")} onPress={handleConfirm} />
        </FormDrawer>
      )}

      {/* Android: Conditional render shows native dialog */}
      {Platform.OS === "android" && open && (
        <DateTimePicker
          value={tempDate}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, selectedDate) => {
            setOpen(false);
            onConfirm(selectedDate);
          }}
          onDismiss={() => setOpen(false)}
          display={mode === "date" ? "calendar" : "clock"}
          mode={mode}
        />
      )}

      {clearable && date && (
        <TouchableOpacity
          onPress={() => onConfirm(null)}
          style={{ position: "absolute", top: 25, right: 10, zIndex: 10 }}
        >
          <Ionicons
            name="close-circle-outline"
            size={30}
            color={theme.colors.gray2}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}
