import type { ConfigContext, ExpoConfig } from "@expo/config";
import type { AppIconBadgeConfig } from "app-icon-badge/types";

import { ClientEnv, Env } from "./env";

const appIconBadgeConfig: AppIconBadgeConfig = {
  enabled: Env.APP_ENV !== "production",
  badges: [
    {
      text: Env.APP_ENV,
      type: "banner",
      color: "white",
    },
    {
      text: Env.VERSION.toString(),
      type: "ribbon",
      color: "white",
    },
  ],
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: Env.NAME,
  description: "Explore the zoo with an interactive scavenger hunt! Scan NFC tags at animal locations and track your steps.",
  owner: Env.EXPO_ACCOUNT_OWNER,
  scheme: Env.SCHEME,
  slug: "obytesapp",
  version: Env.VERSION.toString(),
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  newArchEnabled: false, // Disable bridgeless architecture to fix expo-sensors crashes
  updates: {
    fallbackToCacheTimeout: 0,
  },
  assetBundlePatterns: ["**/*"],
  ios: {
    supportsTablet: true,
    bundleIdentifier: Env.BUNDLE_ID,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NFCReaderUsageDescription: "This app uses NFC to scan location tags at the zoo for the scavenger hunt experience.",
      NSMotionUsageDescription: "This app uses motion data to track your steps and distance walked during your zoo visit for progress tracking.",
      NSCameraUsageDescription:
        "This app uses the camera to take fun photos with jungle frames for your zoo memories.",
      NSMicrophoneUsageDescription:
        "This app may access the microphone when taking photos to provide the best camera experience.",
      NSPhotoLibraryUsageDescription:
        "This app saves your jungle-themed photos to your photo library so you can keep your zoo memories.",
    },
    entitlements: {
      "com.apple.developer.nfc.readersession.formats": ["NDEF", "TAG"],
    },
  },
  experiments: {
    typedRoutes: true,
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#2E3C4B",
    },
    package: Env.PACKAGE,
    permissions: [
      "android.permission.NFC",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.ACTIVITY_RECOGNITION",
      "android.permission.CAMERA",
      "android.permission.READ_MEDIA_IMAGES",
    ],
  },
  web: {
    favicon: "./assets/favicon.png",
    bundler: "metro",
  },
  plugins: [
    [
      "expo-splash-screen",
      {
        backgroundColor: "#2E3C4B",
        image: "./assets/splash-icon.png",
        imageWidth: 150,
      },
    ],
    [
      "expo-font",
      {
        fonts: ["./assets/fonts/Inter.ttf"],
      },
    ],
    [
      "expo-sensors",
      {
        motionPermission:
          "This app tracks your steps during zoo visits to enhance your exploration experience and provide activity insights.",
      },
    ],
    [
      "expo-camera",
      {
        cameraPermission: "Allow this app to access your camera to take jungle-themed photos.",
        microphonePermission: "This app may access the microphone when taking photos to provide the best camera experience.",
      },
    ],
    [
      "expo-media-library",
      {
        photosPermission: "Allow this app to access your photos to save your jungle adventure pictures.",
        savePhotosPermission: "Allow this app to save jungle-framed photos to your gallery.",
      },
    ],
    "expo-localization",
    "expo-router",
    ["app-icon-badge", appIconBadgeConfig],
    ["react-native-edge-to-edge"],
  ],
  extra: {
    ...ClientEnv,
    eas: {
      projectId: Env.EAS_PROJECT_ID,
    },
  },
});
