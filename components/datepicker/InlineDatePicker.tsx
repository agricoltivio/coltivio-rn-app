import DateTimePicker from "@react-native-community/datetimepicker";
import { formatLocalizedDate } from "@/utils/date";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Platform, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "styled-components/native";
import { Text } from "@/components/text/Text";
import { TextInput } from "../inputs/TextInput";
import { isCalendarDayPick } from "./calendarDayPick";

// Date field for use inside a bottom drawer. The regular DatePicker opens its own drawer,
// which can't stack on top of another one. This shows the calendar inline below the field
// on iOS; Android uses its native date dialog, which is no drawer.
export function InlineDatePicker({
  label,
  date,
  onChange,
  minimumDate,
  maximumDate,
  error,
  onOpenChange,
  optional,
  onClear,
}: {
  label: string;
  // null: no date yet (an optional field), the field stays empty
  date: Date | null;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  // The calendar was opened or closed, e.g. to hide other fields while it's open
  onOpenChange?: (open: boolean) => void;
  // Adds a muted "(optional)" after the label
  optional?: boolean;
  // Shows a clear button while there is a date
  onClear?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    onOpenChange?.(nextOpen);
  }
  // A year or month was picked in the iOS calendar's wheel and no day since, so the wheel is
  // probably still showing. "Fertig" then goes back to the days (by remounting the calendar)
  // instead of closing.
  const [pickedYearOrMonth, setPickedYearOrMonth] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0);
  // Without a date the calendar starts on today, kept within the allowed range. Taken when
  // opening, so a re-render while browsing the months doesn't hand the picker a new value.
  function todayWithinRange() {
    const today = new Date();
    return minimumDate && today < minimumDate
      ? minimumDate
      : maximumDate && today > maximumDate
        ? maximumDate
        : today;
  }
  const [emptyStartDate, setEmptyStartDate] = useState(todayWithinRange);
  const calendarDate = date ?? emptyStartDate;

  return (
    <View>
      {/* Hidden while the iOS calendar is open: it shows the date itself, and "Fertig" or a
          day closes it */}
      {!(open && Platform.OS === "ios") && (
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            setPickedYearOrMonth(false);
            if (!open) setEmptyStartDate(todayWithinRange());
            changeOpen(!open);
          }}
        >
          <View pointerEvents="none">
            <TextInput
              label={label}
              value={
                date ? formatLocalizedDate(date, i18n.language, "long") : ""
              }
              error={error}
              optional={optional}
            />
          </View>
        </Pressable>
      )}
      {onClear && date && !(open && Platform.OS === "ios") && (
        <Pressable
          onPress={() => {
            changeOpen(false);
            onClear();
          }}
          hitSlop={8}
          style={{ position: "absolute", top: 25, right: 10, zIndex: 10 }}
        >
          <Ionicons
            name="close-circle-outline"
            size={30}
            color={theme.colors.gray2}
          />
        </Pressable>
      )}
      {open && Platform.OS === "ios" && (
        <View>
          <DateTimePicker
            key={calendarKey}
            value={calendarDate}
            mode="date"
            display="inline"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            locale={i18n.language}
            themeVariant="light"
            onValueChange={(_event, selectedDate) => {
              onChange(selectedDate);
              // A year or month picked in the wheel keeps the calendar open, so the day
              // can still be chosen; a tapped day closes it
              const pickedDay = isCalendarDayPick({
                previousDate: calendarDate,
                selectedDate,
                minimumDate,
                maximumDate,
              });
              if (pickedDay) {
                setPickedYearOrMonth(false);
                changeOpen(false);
              } else {
                setPickedYearOrMonth(true);
              }
            }}
          />
          {/* The field (with its error) is hidden meanwhile, so show the error here */}
          {error && (
            <Text
              style={{
                color: theme.colors.danger,
                marginTop: theme.spacing.xs,
              }}
            >
              {error}
            </Text>
          )}
          {/* Tapping the already selected day sends no change, so it can't close the
              calendar: this closes it with the current date. An empty field takes the shown
              date (today), which otherwise couldn't be picked. After picking a year or month
              it first goes back to the days. */}
          <Pressable
            onPress={() => {
              if (pickedYearOrMonth) {
                setPickedYearOrMonth(false);
                setCalendarKey((key) => key + 1);
              } else {
                if (!date) onChange(calendarDate);
                changeOpen(false);
              }
            }}
            hitSlop={8}
            style={{ alignSelf: "flex-end", paddingVertical: theme.spacing.xs }}
          >
            <Text style={{ color: theme.colors.primary, fontWeight: "600" }}>
              {t("buttons.done")}
            </Text>
          </Pressable>
        </View>
      )}
      {open && Platform.OS === "android" && (
        <DateTimePicker
          value={calendarDate}
          mode="date"
          display="calendar"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, selectedDate) => {
            changeOpen(false);
            onChange(selectedDate);
          }}
          onDismiss={() => changeOpen(false)}
        />
      )}
    </View>
  );
}
