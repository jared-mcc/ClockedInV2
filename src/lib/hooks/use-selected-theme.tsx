import { colorScheme, useColorScheme } from "nativewind";
import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { storage } from "../mmkv-storage";

const SELECTED_THEME = "SELECTED_THEME";
export type ColorSchemeType = "light" | "dark" | "system";
/**
 * this hooks should only be used while selecting the theme
 * This hooks will return the selected theme which is stored in MMKV
 * selectedTheme should be one of the following values 'light', 'dark' or 'system'
 * don't use this hooks if you want to use it to style your component based on the theme use useColorScheme from nativewind instead
 *
 */
export const useSelectedTheme = () => {
  const { colorScheme: _color, setColorScheme } = useColorScheme();
  const [theme, setTheme] = React.useState<ColorSchemeType>("system");
  
  React.useEffect(() => {
    // Load theme from storage when component mounts
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(SELECTED_THEME);
        if (storedTheme) {
          setTheme(storedTheme as ColorSchemeType);
          colorScheme.set(storedTheme as ColorSchemeType);
        }
      } catch (error) {
        // Storage error, use default
      }
    };
    loadTheme();
  }, []);

  const setSelectedTheme = async (newTheme: ColorSchemeType) => {
    try {
      await AsyncStorage.setItem(SELECTED_THEME, newTheme);
      setTheme(newTheme);
      colorScheme.set(newTheme);
    } catch (error) {
      // Handle storage error
    }
  };

  return {
    selectedTheme: theme,
    setSelectedTheme,
  };
};
// to be used in the root file to load the selected theme from MMKV
export const loadSelectedTheme = () => {
  try {
    const theme = storage.getString(SELECTED_THEME);
    if (theme !== undefined && theme !== null) {
      console.log("theme", theme);
      colorScheme.set(theme as ColorSchemeType);
    }
  } catch (error) {
    // Storage not ready yet, ignore
    console.log("Theme storage not ready yet");
  }
};
