// Import  global CSS file
import "../../global.css";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { ThemeProvider } from "@react-navigation/native";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React from "react";
import { StyleSheet } from "react-native";
import FlashMessage from "react-native-flash-message";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { APIProvider } from "@/api";
import { hydrateAuth, loadSelectedTheme } from "@/lib";
import { useThemeConfig } from "@/lib/use-theme-config";
// Initialize i18n - temporarily disabled to isolate other issues
// import "@/lib/i18n";

export { ErrorBoundary } from "expo-router";

// Initialize Convex client
const convex = new ConvexReactClient(
  process.env.EXPO_PUBLIC_CONVEX_URL ||
    "https://animated-caribou-93.convex.cloud",
);

export const unstable_settings = {
  initialRouteName: "(app)",
};

// Don't hydrate auth at module level - it causes storage issues
// hydrateAuth();
// loadSelectedTheme();
// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();
// Set the animation options. This is optional.
SplashScreen.setOptions({
  duration: 500,
  fade: true,
});

export default function RootLayout() {
  // Hydrate auth and load theme after components are rendered
  React.useEffect(() => {
    const initAuth = async () => {
      await hydrateAuth();
    };
    setTimeout(() => {
      initAuth();
      loadSelectedTheme();
    }, 100);
    
    // Fallback: hide splash screen after 3 seconds regardless
    const fallbackTimer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {
        // Already hidden or error
      });
    }, 3000);
    
    return () => clearTimeout(fallbackTimer);
  }, []);

  return (
    <Providers>
      <Stack>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack>
    </Providers>
  );
}

function Providers({ children }: { children: React.ReactNode }) {
  const theme = useThemeConfig();
  return (
    <ConvexProvider client={convex}>
      <GestureHandlerRootView
        style={styles.container}
        className={theme.dark ? `dark` : undefined}
      >
        <KeyboardProvider>
          <ThemeProvider value={theme}>
            <APIProvider>
              <BottomSheetModalProvider>
                {children}
                <FlashMessage position="top" />
              </BottomSheetModalProvider>
            </APIProvider>
          </ThemeProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </ConvexProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
