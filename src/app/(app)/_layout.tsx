import { Redirect, SplashScreen, Tabs } from "expo-router";
import React, { useCallback, useEffect } from "react";

import {
  Camera as CameraIcon,
  Feed as FeedIcon,
  Settings as SettingsIcon,
  Style as StyleIcon,
} from "@/components/ui/icons";
import { useAuth, useIsFirstTime } from "@/lib";

export default function TabLayout() {
  const status = useAuth.use.status();
  const [isFirstTime] = useIsFirstTime();
  const hideSplash = useCallback(async () => {
    await SplashScreen.hideAsync();
  }, []);
  useEffect(() => {
    // Hide splash screen after a reasonable delay, regardless of auth status
    const timer = setTimeout(() => {
      hideSplash();
    }, 2000); // Increased timeout for real devices
    
    return () => clearTimeout(timer);
  }, [hideSplash]);

  if (isFirstTime) {
    return <Redirect href="/onboarding" />;
  }
  if (status === "signOut") {
    return <Redirect href="/login" />;
  }
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <FeedIcon color={color} />,
          tabBarButtonTestID: "home-tab",
        }}
      />

      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          headerShown: false,
          tabBarIcon: ({ color }) => <StyleIcon color={color} />,
          tabBarButtonTestID: "dashboard-tab",
        }}
      />

      <Tabs.Screen
        name="photobooth"
        options={{
          title: "Photobooth",
          headerShown: false,
          tabBarIcon: ({ color }) => <CameraIcon color={color} />,
          tabBarButtonTestID: "photobooth-tab",
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          headerShown: false,
          tabBarIcon: ({ color }) => <SettingsIcon color={color} />,
          tabBarButtonTestID: "settings-tab",
        }}
      />
    </Tabs>
  );
}
