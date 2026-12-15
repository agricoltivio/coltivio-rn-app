import { parseDateOnly, toLocalDateString } from "@/utils/date";
import { InlineDatePicker } from "@/components/datepicker/InlineDatePicker";
import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { Chip } from "@/components/chips/Chip";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Text } from "@/components/text/Text";
import { useTheme } from "styled-components/native";

export type RecurrenceFrequency = "weekly" | "monthly" | "yearly";

export type RecurrenceValue = {
  frequency: RecurrenceFrequency;
  interval: number;
  until?: string | null;
};

type RecurrencePickerProps = {
  value: RecurrenceValue | null;
  onChange: (value: RecurrenceValue | null) => void;
  /** Subset of frequencies to offer — defaults to all three */
  frequencyOptions?: { label: string; value: RecurrenceFrequency }[];
  // The "until" calendar was opened or closed, e.g. to hide the drawer's buttons meanwhile
  onCalendarOpenChange?: (open: boolean) => void;
};

export function RecurrencePicker({
  value,
  onChange,
  frequencyOptions,
  onCalendarOpenChange,
}: RecurrencePickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  // Keep interval as a string so the TextInput can be partially edited
  const [intervalText, setIntervalText] = useState(
    String(value?.interval ?? 1),
  );

  // Sync local state when value is set from outside (edit pre-population)
  useEffect(() => {
    if (value) {
      setIntervalText(String(value.interval));
    }
  }, [value]);

  const allFrequencies: { label: string; value: RecurrenceFrequency }[] = [
    { label: t("animals.frequency_types.weekly"), value: "weekly" },
    { label: t("animals.frequency_types.monthly"), value: "monthly" },
    { label: t("animals.frequency_types.yearly"), value: "yearly" },
  ];

  const resolvedFrequencyOptions = frequencyOptions ?? allFrequencies;

  function getIntervalLabel(
    frequency: RecurrenceFrequency,
    interval: number,
  ): string {
    switch (frequency) {
      case "weekly":
        return interval === 1 ? t("animals.week") : t("animals.weeks");
      case "monthly":
        return interval === 1 ? t("animals.month") : t("animals.months");
      case "yearly":
        return interval === 1 ? t("animals.year") : t("animals.years");
    }
  }

  function handleEnable() {
    onChange({ frequency: "weekly", interval: 1, until: null });
  }

  function handleDisable() {
    onChange(null);
  }

  function handleFrequencyChange(freq: RecurrenceFrequency) {
    if (!value) return;
    onChange({ ...value, frequency: freq });
  }

  function handleIntervalChange(text: string) {
    setIntervalText(text);
    const num = parseInt(text, 10);
    if (!isNaN(num) && num > 0 && value) {
      onChange({ ...value, interval: num });
    }
  }

  function handleUntilChange(date: Date) {
    if (value) onChange({ ...value, until: toLocalDateString(date) });
  }

  function handleClearUntil() {
    if (value) onChange({ ...value, until: null });
  }

  if (!value) {
    return (
      <Pressable
        onPress={handleEnable}
        style={{
          alignSelf: "flex-start",
          backgroundColor: theme.colors.gray5,
          paddingHorizontal: theme.spacing.s,
          paddingVertical: theme.spacing.xs,
          borderRadius: 8,
        }}
      >
        <Text style={{ fontSize: 15, color: theme.colors.text }}>
          {t("animals.recurrence")}
        </Text>
      </Pressable>
    );
  }

  const currentInterval = parseInt(intervalText, 10) || 1;

  return (
    <View style={{ gap: theme.spacing.s }}>
      {/* Frequency chips + clear. Chips instead of a select: the picker sits in a drawer,
          a select's list would open on top of it. */}
      <Text style={{ fontSize: 14, color: theme.colors.gray1 }}>
        {t("animals.frequency")}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: theme.spacing.xs,
        }}
      >
        <View
          style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 }}
        >
          {resolvedFrequencyOptions.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              active={option.value === value.frequency}
              onPress={() => handleFrequencyChange(option.value)}
            />
          ))}
        </View>
        <Pressable onPress={handleDisable}>
          <Ionicons name="close-circle" size={24} color={theme.colors.gray2} />
        </Pressable>
      </View>

      {/* Interval row: "Every N weeks/months/years" */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: theme.spacing.s,
        }}
      >
        <Text style={{ fontSize: 14, color: theme.colors.text }}>
          {t("animals.every")}
        </Text>
        {/* BottomSheetTextInput: the picker sits in a drawer, which then moves up with the keyboard */}
        <BottomSheetTextInput
          value={intervalText}
          onChangeText={handleIntervalChange}
          keyboardType="numbers-and-punctuation"
          returnKeyType="done"
          blurOnSubmit
          style={{
            width: 50,
            borderWidth: 1,
            borderColor: theme.colors.gray3,
            borderRadius: 8,
            paddingHorizontal: 8,
            paddingVertical: 6,
            fontSize: 14,
            textAlign: "center",
          }}
        />
        <Text style={{ fontSize: 14, color: theme.colors.text }}>
          {getIntervalLabel(value.frequency, currentInterval)}
        </Text>
      </View>

      {/* Until date */}
      <InlineDatePicker
        label={t("animals.schedule_repeat.until")}
        // empty: repeats without an end
        date={value.until ? parseDateOnly(value.until) : null}
        onChange={handleUntilChange}
        onClear={handleClearUntil}
        optional
        onOpenChange={onCalendarOpenChange}
      />
    </View>
  );
}
