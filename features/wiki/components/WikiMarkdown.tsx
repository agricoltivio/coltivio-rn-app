import Constants from "expo-constants";
import React, { useEffect, useState } from "react";
import {
  Image,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { Text } from "@/components/text/Text";
import Markdown, { type MarkdownProps } from "react-native-markdown-display";
import type { PropsWithChildren } from "react";
import { useTheme } from "styled-components/native";
import { ImageFullscreenModal } from "./ImageFullscreenModal";

// Replace localhost/127.0.0.1 with the LAN IP so images load on a physical device
function resolveLocalUrl(url: string): string {
  const lanIp = Constants.expoConfig?.hostUri?.split(":").shift();
  if (!lanIp) return url;
  return url.replace(/localhost|127\.0\.0\.1/g, lanIp);
}

function MarkdownImage({
  nodeKey,
  src,
  alt,
}: {
  nodeKey: string;
  src: string;
  alt?: string;
}) {
  const resolvedSrc = resolveLocalUrl(src);
  const { width: screenWidth } = useWindowDimensions();
  // Tap opens the image over the whole screen, like the attachments
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    Image.getSize(resolvedSrc, (w, h) => {
      if (w > 0 && h > 0) setNaturalSize({ width: w, height: h });
    });
  }, [resolvedSrc]);

  const pixelRatio = PixelRatio.get();
  const maxWidth = screenWidth - 32;

  // While getSize is pending, render a placeholder at full width with 16:9 ratio
  // so the layout doesn't jump when the real dimensions arrive.
  const fullscreen = (
    <ImageFullscreenModal
      uri={isFullscreen ? resolvedSrc : null}
      onClose={() => setIsFullscreen(false)}
    />
  );

  if (!naturalSize) {
    return (
      <Pressable key={nodeKey} onPress={() => setIsFullscreen(true)}>
        <Image
          source={{ uri: resolvedSrc }}
          style={{
            width: maxWidth,
            height: maxWidth * (9 / 16),
            alignSelf: "flex-start",
            borderRadius: 8,
            marginVertical: 8,
          }}
          resizeMode="contain"
        />
        {fullscreen}
      </Pressable>
    );
  }

  // Image.getSize returns physical pixels; convert to logical points for RN layout.
  const naturalWidthPt = naturalSize.width / pixelRatio;
  const naturalHeightPt = naturalSize.height / pixelRatio;
  const scale = Math.min(1, maxWidth / naturalWidthPt);
  const displayWidth = naturalWidthPt * scale;
  const displayHeight = naturalHeightPt * scale;

  return (
    <Pressable key={nodeKey} onPress={() => setIsFullscreen(true)}>
      <Image
        source={{ uri: resolvedSrc }}
        style={{
          width: displayWidth,
          height: displayHeight,
          alignSelf: "flex-start",
          borderRadius: 8,
          marginVertical: 8,
        }}
        resizeMode="contain"
        accessible={!!alt}
        accessibilityLabel={alt}
      />
      {fullscreen}
    </Pressable>
  );
}

// Wrap tables in a horizontal ScrollView so many-column tables don't get squeezed.
// Bold th text via a Text wrapper (fontWeight is stripped from _VIEW_SAFE_th so
// it can't be applied on the View directly).
const tableRule: MarkdownProps["rules"] = {
  table: (node, children, _parent, styles) => (
    <ScrollView key={node.key} horizontal showsHorizontalScrollIndicator>
      <View style={styles._VIEW_SAFE_table}>{children}</View>
    </ScrollView>
  ),
  th: (node, children, _parent, styles) => (
    <View key={node.key} style={styles._VIEW_SAFE_th}>
      <Text style={{ fontWeight: "600" }}>{children}</Text>
    </View>
  ),
};

// react-native-markdown-display spreads a props object containing `key` into
// FitImage, which React 18 rejects. Override the image rule to pass key directly.
const imageRule: MarkdownProps["rules"] = {
  image: (node) => {
    const src = node.attributes?.src as string | undefined;
    const alt = node.attributes?.alt as string | undefined;
    if (!src) return null;
    return (
      <MarkdownImage key={node.key} nodeKey={node.key} src={src} alt={alt} />
    );
  },
};

export function WikiMarkdown({
  rules,
  style,
  ...props
}: PropsWithChildren<MarkdownProps>) {
  const theme = useTheme();
  // Translucent tint so blocks stand out both on the page background and in the white editor preview
  const blockTint = "rgba(0, 0, 0, 0.05)";
  // Reading styles shared by the detail screen and the editor preview
  const defaultReadingStyle: MarkdownProps["style"] = {
    body: { color: theme.colors.gray0, fontSize: 17, lineHeight: 26 },
    heading1: {
      color: theme.colors.gray0,
      fontSize: 26,
      lineHeight: 32,
      fontWeight: "700",
      marginTop: 20,
      marginBottom: 8,
    },
    heading2: {
      color: theme.colors.gray0,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: "700",
      marginTop: 20,
      marginBottom: 8,
    },
    heading3: {
      color: theme.colors.gray0,
      fontSize: 19,
      lineHeight: 25,
      fontWeight: "600",
      marginTop: 20,
      marginBottom: 8,
    },
    paragraph: { marginTop: 0, marginBottom: 12 },
    bullet_list: { marginBottom: 12 },
    ordered_list: { marginBottom: 12 },
    list_item: { marginBottom: 4 },
    blockquote: {
      // 14 = ~8% opacity of the wiki accent
      backgroundColor: `${theme.colors.amber}14`,
      borderLeftWidth: 3,
      borderLeftColor: theme.colors.amber,
      borderTopRightRadius: 6,
      borderBottomRightRadius: 6,
      paddingHorizontal: 12,
      // The quoted paragraph brings its own 12 bottom margin
      paddingTop: 12,
      paddingBottom: 0,
      marginVertical: 8,
    },
    code_inline: {
      backgroundColor: blockTint,
      borderRadius: 4,
      borderWidth: 0,
    },
    code_block: {
      backgroundColor: blockTint,
      borderRadius: 8,
      borderWidth: 0,
      padding: 12,
    },
    fence: {
      backgroundColor: blockTint,
      borderRadius: 8,
      borderWidth: 0,
      padding: 12,
    },
    hr: {
      backgroundColor: theme.colors.gray4,
      height: StyleSheet.hairlineWidth,
      marginVertical: 16,
    },
    link: { color: theme.colors.amber },
  };
  // Light grid: hairline dividers, tinted header row. Fixed column width so the
  // rows line up inside the horizontal ScrollView.
  const defaultTableStyle: MarkdownProps["style"] = {
    table: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.gray4,
      borderRadius: 8,
      overflow: "hidden",
      marginVertical: 8,
      backgroundColor: theme.colors.white,
    },
    thead: { backgroundColor: blockTint },
    tr: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.gray4,
      flexDirection: "row",
    },
    th: {
      width: 140,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.gray4,
    },
    td: {
      width: 140,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.gray4,
    },
  };
  const mergedStyle = {
    ...defaultReadingStyle,
    ...defaultTableStyle,
    ...style,
  };
  return (
    <Markdown
      rules={{ ...imageRule, ...tableRule, ...rules }}
      style={mergedStyle}
      {...props}
    />
  );
}
