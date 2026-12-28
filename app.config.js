import { existsSync } from "fs";

// Each variant installs side by side with its own id, name and icon background:
// preview is the standalone release build, dev is the debug build that loads from Metro.
const VARIANTS = {
  production: {
    id: "ch.agricoltivio.coltivio",
    name: "coltivio",
    iconBackground: "#ffffff",
  },
  preview: {
    id: "ch.agricoltivio.coltiviopreview",
    name: "Coltivio - Preview",
    iconBackground: "#f4c95d",
  },
  dev: {
    id: "ch.agricoltivio.coltiviodev",
    name: "Coltivio - Dev",
    iconBackground: "#9fd3e6",
  },
};

// Firebase config for Android push (FCM), without it no push token can be registered.
// One file covers all variants as long as the Firebase project has an Android app for each
// package id above. On EAS the GOOGLE_SERVICES_JSON file variable provides the path, locally
// the gitignored file sits in the repo root. Prebuild fails if the path doesn't exist, which
// is what we want on EAS; local builds without the file skip it with a warning instead.
function resolveGoogleServicesFile() {
  const path = process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json";
  if (process.env.EAS_BUILD || existsSync(path)) {
    return path;
  }
  console.warn(
    `${path} not found: building Android without Firebase, push notifications won't work`,
  );
  return undefined;
}

export default ({ config }) => {
  // Fail loudly on an unknown variant instead of silently building the production app
  const variantKey = process.env.APP_VARIANT || "production";
  const variant = VARIANTS[variantKey];
  if (!variant) {
    throw new Error(
      `Unknown APP_VARIANT "${variantKey}", expected one of: ${Object.keys(VARIANTS).join(", ")}`,
    );
  }
  return {
    ...config,
    name: variant.name,
    slug: "coltivio",
    owner: "agricoltivio",
    version: "1.0.16",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    // Distinct per variant so the dev/test build never collides with production's URL scheme
    // (a shared scheme across installed variants breaks ASWebAuthenticationSession redirects,
    // e.g. Stripe checkout — iOS can't unambiguously route the callback).
    scheme: variant.id,
    // The app only has a light theme; "automatic" let native UI (status bar, headers, pickers, alerts)
    // follow system dark mode, e.g. white status bar icons on the light background
    userInterfaceStyle: "light",
    ios: {
      ...config.ios,
      supportsTablet: false,
      // iOS 18 picks the variant that matches the home screen appearance.
      // Light is the mark on white, dark is the reversed mark on the brand
      // gradient. No tinted variant, iOS derives one from the light icon.
      icon: {
        light: "./assets/images/icon.png",
        dark: "./assets/images/icon-dark.png",
      },
      bundleIdentifier: variant.id,
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
      usesAppleSignIn: true,
      privacyManifest: "./privacy-manifest.json",
    },
    android: {
      ...config.android,
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        // Tinted per variant so every build is recognisable on the home screen,
        // none of them the demo build's #e8f0d8
        backgroundColor: variant.iconBackground,
      },
      package: variant.id,
      googleServicesFile: resolveGoogleServicesFile(),
      permissions: [
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
      ],
    },
    plugins: [
      // The native splash can only centre one image on a solid colour, so it
      // just holds the brand ground and the mark. SplashView takes over from
      // there and draws the full composition (gradient, wordmark, line art).
      // imageWidth is sized to match the mark SplashView draws (20% of the
      // screen width, so roughly 85dp on a typical phone). The mark still
      // moves up on handover, but it does not also change size.
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          backgroundColor: "#2a5159",
          imageWidth: 85,
        },
      ],
      "expo-localization",
      "expo-secure-store",
      // Android draws the small icon from its alpha channel only, so it needs its own white
      // mark on transparent: the launcher icon would turn into a white blob. defaultChannel is
      // where Firebase puts pushes without a channelId, created in push-notifications.ts.
      [
        "expo-notifications",
        {
          icon: "./assets/images/notification-icon.png",
          color: "#2a5159",
          defaultChannel: "reminders",
        },
      ],
      "expo-font",
      "expo-location",
      "expo-apple-authentication",
      "expo-image",
      "expo-sharing",
      "expo-status-bar",
      "@react-native-community/datetimepicker",
      [
        "@stripe/stripe-react-native",
        {
          merchantIdentifier: "merchant.ch.agricoltivio.coltivio",
          enableGooglePay: true,
        },
      ],
      [
        "@sentry/react-native/expo",
        {
          url: "https://sentry.io/",
          project: "react-native",
          organization: "agricoltivio",
          // uploads the R8 mapping so native Android stack traces stay readable
          experimental_android: { enableAndroidGradlePlugin: true },
        },
      ],
      [
        "expo-build-properties",
        {
          android: {
            compileSdkVersion: 37,
            targetSdkVersion: 36,
            buildToolsVersion: "37.0.0",
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
          ios: {
            // stripe-react-native pulls the Stripe iOS SDK in via Swift Package Manager, which needs dynamic
            // frameworks (pod install fails with static linkage)
            useFrameworks: "dynamic",
          },
        },
      ],
      [
        "@maplibre/maplibre-react-native",
        {
          // MapLibre Android 13.7.1+ closes the renderer's mailbox when the map view is detached
          // (maplibre-native #4686). With 13.6.1 (the default of maplibre-react-native 11.5),
          // a feature state change while another screen covers the map got lost and the next
          // tap on the map froze the app (rn-app #239). Remove once maplibre-react-native
          // ships 13.7.1 or newer by default.
          android: { nativeVersion: "13.8.1" },
        },
      ],
      "./plugins/withOptionalPortraitFeature",
    ],
    extra: {
      eas: {
        projectId: "da7e669a-079a-440b-bb10-c7f02365614a",
      },
    },
  };
};
