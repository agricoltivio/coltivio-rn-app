import { FormDrawer } from "@/components/bottom-drawer/FormDrawer";
import { CloseButton } from "@/components/buttons/CloseButton";
import { TextInput } from "@/components/inputs/TextInput";
import { ListItem } from "@/components/list/ListItem";
import { H2 } from "@/theme/Typography";
import { Ionicons } from "@expo/vector-icons";
import Fuse from "fuse.js";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import styled, { useTheme } from "styled-components/native";
import { OptionalLabelSuffix } from "../inputs/OptionalLabelSuffix";

export type SelectItem = { label: string; value: string; description?: string };

// Longer lists open the searchable page sheet instead of the drawer
const MAX_DRAWER_ITEMS = 10;

// The searchable list of a select in a page sheet. Used by Select with enableSearch, and on
// its own where a value is picked without a form field (e.g. quick edits on a details screen).
export function SelectSearchModal({
  visible,
  title,
  data,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title?: string;
  data: SelectItem[];
  value?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState("");

  const fuse = useMemo(
    () =>
      new Fuse(data, {
        minMatchCharLength: 1,
        keys: ["label", "description"],
      }),
    [data],
  );

  const filteredData = useMemo(() => {
    if (searchText.length === 0) return data;
    return fuse.search(searchText).map((result) => result.item);
  }, [searchText, fuse, data]);

  function close() {
    onClose();
    setSearchText("");
  }

  const renderItem = useCallback(
    ({ item }: { item: SelectItem }) => (
      <ListItem
        onPress={() => {
          onSelect(item.value);
          setSearchText("");
        }}
      >
        <ListItem.Content>
          <ListItem.Title
            style={{
              flex: 1,
              fontWeight: item.value === value ? "600" : "400",
            }}
          >
            {item.label}
          </ListItem.Title>
          {item.description && (
            <ListItem.Body>{item.description}</ListItem.Body>
          )}
        </ListItem.Content>
        <ListItem.Chevron />
      </ListItem>
    ),
    [onSelect, value],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + theme.spacing.m,
          paddingHorizontal: theme.spacing.m,
          backgroundColor: theme.colors.background,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <H2
            style={{ flex: 1, marginRight: theme.spacing.s }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {title || t("forms.labels.please_select")}
          </H2>
          <CloseButton onPress={close} />
        </View>
        <View style={{ marginVertical: theme.spacing.m }}>
          <TextInput
            hideLabel
            placeholder={t("forms.placeholders.search")}
            onChangeText={setSearchText}
            value={searchText}
          />
        </View>
        <FlatList
          contentContainerStyle={{
            borderTopRightRadius: 10,
            borderTopLeftRadius: 10,
            overflow: "hidden",
            backgroundColor: theme.colors.white,
          }}
          data={filteredData}
          keyExtractor={(item) => item.value}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </Modal>
  );
}

export type SelectProps = {
  label?: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  // When set, shows a clear button while a value is selected
  onClear?: () => void;
  onBlur?: () => void;
  onFocus?: () => void;
  // description is an optional secondary line, shown and searchable in the search modal
  data: SelectItem[];
  style?: ViewStyle;
  error?: string;
  enableSearch?: boolean;
  // Truncate the selected value to one line instead of wrapping
  singleLine?: boolean;
  // Adds a muted "(optional)" after the label
  optional?: boolean;
};
export function Select({
  label,
  value,
  data,
  onChange,
  onClear,
  onBlur,
  onFocus,
  disabled,
  enableSearch,
  placeholder,
  style,
  error,
  singleLine,
  optional,
}: SelectProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const frame = useSafeAreaFrame();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const selectedLabel = data.find((item) => item.value === value)?.label;
  // Short lists: a bottom drawer with one row per option. Long lists or enableSearch:
  // the page sheet with search.
  const opensSearchModal = enableSearch || data.length > MAX_DRAWER_ITEMS;

  function open() {
    if (disabled) return;
    // Like the date picker: a focused text field's keyboard would cover the drawer
    Keyboard.dismiss();
    onFocus?.();
    if (opensSearchModal) setModalVisible(true);
    else setDrawerVisible(true);
  }

  function close() {
    setModalVisible(false);
    setDrawerVisible(false);
    onBlur?.();
  }

  // The drawer reports its close also after select() closed it (once the animation ended),
  // only a swipe or backdrop tap still needs close()
  function handleDrawerClosed() {
    if (drawerVisible) close();
  }

  function select(itemValue: string) {
    onChange?.(itemValue);
    close();
  }

  const showClearButton = !!onClear && !!selectedLabel && !disabled;

  return (
    <View>
      <Label>
        {label}
        {optional && <OptionalLabelSuffix />}
      </Label>
      <Trigger
        style={style}
        onPress={open}
        error={!!error}
        active={drawerVisible || modalVisible}
      >
        <TriggerText
          numberOfLines={singleLine ? 1 : undefined}
          style={{
            flex: 1,
            color: selectedLabel
              ? disabled
                ? theme.colors.gray2
                : theme.colors.gray0
              : theme.colors.gray1,
            paddingTop: 32,
            // room for the clear button
            marginRight: showClearButton ? 34 : 0,
          }}
        >
          {selectedLabel || placeholder || t("forms.labels.please_select")}
        </TriggerText>
        <Ionicons
          name="chevron-down"
          size={20}
          color={disabled ? theme.colors.gray3 : theme.colors.gray2}
          style={{ marginTop: 32 }}
        />
      </Trigger>
      {showClearButton && (
        <TouchableOpacity
          onPress={onClear}
          style={{ position: "absolute", top: 25, right: 34, zIndex: 10 }}
        >
          <Ionicons
            name="close-circle-outline"
            size={30}
            color={theme.colors.gray2}
          />
        </TouchableOpacity>
      )}
      {error && (
        <View style={{ marginTop: 3, paddingHorizontal: 5 }}>
          <ErrorText>{error}</ErrorText>
        </View>
      )}

      {opensSearchModal ? (
        <SelectSearchModal
          visible={modalVisible}
          title={label}
          data={data}
          value={value}
          onSelect={select}
          onClose={close}
        />
      ) : (
        // iOS: in its own <Modal>, on screens presented as native modals a drawer from the app's
        // portal would open underneath the screen. Android: modal screens share the app's window,
        // the portal works, and a bottom sheet inside a transparent <Modal> never shows there.
        <FormDrawer
          visible={drawerVisible}
          onClose={handleDrawerClosed}
          title={label || t("forms.labels.please_select")}
          overNativeModal={Platform.OS === "ios"}
          // Scrolls instead of cutting off the last rows on small screens or with a
          // large system font
          maxContentHeight={frame.height * 0.75}
        >
          <View
            style={{
              borderRadius: 10,
              overflow: "hidden",
              backgroundColor: theme.colors.white,
            }}
          >
            {data.map((item, index) => (
              <ListItem
                key={item.value}
                hideBottomDivider={index === data.length - 1}
                onPress={() => select(item.value)}
              >
                <ListItem.Content>
                  <ListItem.Title
                    style={{
                      flex: 1,
                      fontWeight: item.value === value ? "600" : "400",
                    }}
                  >
                    {item.label}
                  </ListItem.Title>
                  {item.description && (
                    <ListItem.Body>{item.description}</ListItem.Body>
                  )}
                </ListItem.Content>
                {item.value === value && (
                  <ListItem.RightIcon>
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={theme.colors.primary}
                    />
                  </ListItem.RightIcon>
                )}
              </ListItem>
            ))}
          </View>
        </FormDrawer>
      )}
    </View>
  );
}

const Trigger = styled(Pressable)<{ error?: boolean; active?: boolean }>`
  width: 100%;
  flex-direction: row;
  align-items: flex-start;
  padding: 0px 10px 10px 10px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.white};
  border-width: 1px;
  border-color: ${({ theme, error, active }) =>
    error
      ? theme.colors.danger
      : active
        ? theme.colors.primary
        : theme.colors.gray2};
`;

const TriggerText = styled.Text`
  font-size: 17px;
  font-weight: 400;
`;

const ErrorText = styled.Text`
  color: ${({ theme }) => theme.colors.danger};
  font-size: 14px;
  font-weight: 400;
`;

const Label = styled.Text`
  z-index: 1;
  font-size: 16px;
  position: absolute;
  top: 10px;
  left: 10px;

  /* margin-bottom: 5px; */
  color: ${({ theme }) => theme.colors.gray2};
`;
