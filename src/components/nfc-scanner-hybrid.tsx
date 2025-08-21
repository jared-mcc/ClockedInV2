/* eslint-disable max-lines-per-function, max-params */
import Constants from "expo-constants";
import React from "react";
import { Alert, Platform } from "react-native";
import NfcManager, { Ndef, NfcTech } from "react-native-nfc-manager";

import { Button, Text, View } from "@/components/ui";

// Simple logging for development
const logError = (context: string, error: any) => {
  if (__DEV__) {
    console.error(`NFC ${context}:`, error?.message || error);
  }
};

const logInfo = (context: string, data: any) => {
  if (__DEV__) {
    console.log(`NFC ${context}:`, data);
  }
};

// Location mapping for NFC tags
const LOCATION_TAGS = {
  alligatoralley: "🐊 Alligator Alley",
  auditorium: "🎭 Auditorium",
  blackrhinoceros: "🦏 Black Rhinoceros",
  camel: "🐪 Camel",
  cheetah: "🐆 Cheetah",
  chimpanzee: "🐵 Chimpanzee",
  dwarfcrocodile: "🐊 Dwarf Crocodile",
  elephant: "🐘 Elephant",
  helzbergpenguinplaza: "🐧 Helzberg Penguin Plaza",
  hippopotamus: "🦛 Hippopotamus",
  lion: "🦁 Lion",
  lorikeetencounters: "🦜 Lorikeet Encounters",
  lowlandgorilla: "🦍 Lowland Gorilla",
  painteddog: "🐕 Painted Dog",
  polarbearpassage: "🐻‍❄️ Polar Bear Passage",
  snakes: "🐍 Snakes",
  sobelaaquarium: "🐠 Sobela Aquarium",
  sumatrantiger: "🐅 Sumatran Tiger",
  treekangaroo: "🦘 Tree Kangaroo",
  tropics: "🌴 Tropics",
} as const;

interface NFCScannerProps {
  onLocationCheckIn: (location: string, tagId: string) => void;
  onClearLocations?: () => void;
  isScanning: boolean;
  onScanStart: () => void;
  onScanEnd: () => void;
}

// Helper function to parse location from NFC tag
const parseLocationFromTag = (tag: any) => {
  let locationKey = null;
  let locationName = null;

  // Parse NDEF message if available
  if (tag?.ndefMessage) {
    for (const record of tag.ndefMessage) {
      if (record.type && record.payload) {
        const payload = Ndef.text.decodePayload(record.payload);
        console.log("NDEF payload:", payload);

        if (payload in LOCATION_TAGS) {
          locationKey = payload;
          locationName = LOCATION_TAGS[payload as keyof typeof LOCATION_TAGS];
          break;
        }
      }
    }
  }

  // Fallback: map tag ID to locations for demo
  if (!locationName && tag?.id) {
    const tagId = tag.id;
    if (tagId.includes("AA") || tagId.includes("11")) {
      locationName = "🐧 Helzberg Penguin Plaza";
      locationKey = "helzbergpenguinplaza";
    } else if (tagId.includes("BB") || tagId.includes("22")) {
      locationName = "🐘 Elephant";
      locationKey = "elephant";
    }
  }

  return { locationName, locationKey };
};

// Helper function to handle scan results
const handleScanResult = (
  locationName: string | null,
  locationKey: string | null,
  onLocationCheckIn: (location: string, tagId: string) => void,
) => {
  if (locationName && locationKey) {
    onLocationCheckIn(locationKey, locationKey);
    // Don't show blocking alert - let the UI update instantly!
    // The check-in will appear immediately in the recent discoveries list
  } else {
    Alert.alert(
      "Unknown Location",
      "This NFC tag is not recognized. Please try a different location.",
      [{ text: "OK" }],
    );
  }
};

// Helper function to handle NFC errors
const handleNfcError = (
  ex: any,
  setShowDeveloperMode: (show: boolean) => void,
  readNfc: () => void,
) => {
  const errorMessage = ex.message || ex.toString() || "Unknown error";
  const errorName = ex.name || "";

  // Clean error handling
  if (
    errorMessage.includes("cancelled") ||
    errorMessage.includes("Cancel") ||
    errorName.includes("Cancel")
  ) {
    // Silent - user cancelled scan
    return;
  } else if (
    errorMessage.includes("timeout") ||
    errorMessage.includes("Timeout")
  ) {
    Alert.alert("No Tag Found", "No NFC tag detected. Please try again.", [
      { text: "OK" },
    ]);
  } else if (
    errorMessage.includes("not support") ||
    errorMessage.includes("Not support") ||
    errorMessage.includes("not available")
  ) {
    // Check if this is a development environment issue
    const isDevEnvironment =
      Constants.appOwnership === "expo" || Constants.isDevice === false;

    if (isDevEnvironment) {
      Alert.alert(
        "NFC Not Available",
        "NFC scanning is not available in this environment. Use Test Mode to continue.",
        [
          {
            text: "Use Test Mode",
            onPress: () => setShowDeveloperMode(true),
          },
          { text: "Cancel" },
        ],
      );
    } else {
      Alert.alert("NFC Not Supported", "NFC is not supported on this device.", [
        { text: "OK" },
      ]);
    }
  } else if (
    errorMessage.includes("permission") ||
    errorMessage.includes("Permission")
  ) {
    Alert.alert(
      "Permission Required",
      "Please enable NFC in your device settings.",
      [{ text: "OK" }],
    );
  } else {
    Alert.alert(
      "Scan Failed",
      "Unable to scan NFC tag. Please try again or use Test Mode.",
      [
        {
          text: "Use Test Mode",
          onPress: () => setShowDeveloperMode(true),
        },
        { text: "Try Again", onPress: () => readNfc() },
        { text: "Cancel" },
      ],
    );
  }
};

// Main scanning logic for real NFC
const useNFCScanning = (
  onLocationCheckIn: (location: string, tagId: string) => void,
  onScanStart: () => void,
  onScanEnd: () => void,
  setShowDeveloperMode: (show: boolean) => void,
) => {
  const readNfc = async () => {
    try {
      onScanStart();
      logInfo("Scan Start", "Starting NFC scan");

      // Initialize NFC if needed
      try {
        await NfcManager.start();
      } catch (startError) {
        logError("NFC Start", startError);
        // Continue anyway - sometimes scanning works even if start fails
      }

      await NfcManager.requestTechnology(NfcTech.Ndef);
      const tag = await NfcManager.getTag();
      logInfo("Tag Found", tag?.id);

      const { locationName, locationKey } = parseLocationFromTag(tag);
      handleScanResult(locationName, locationKey, onLocationCheckIn);
    } catch (ex: any) {
      logError("NFC Scan", ex);
      handleNfcError(ex, setShowDeveloperMode, readNfc);
    } finally {
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch (_ex) {
        // Silent cleanup error
      }
      onScanEnd();
    }
  };

  return { readNfc };
};

// Fallback simulation for testing
const simulateLocationCheckIn = (
  tagId: string,
  onLocationCheckIn: (location: string, tagId: string) => void,
  onScanStart: () => void,
  onScanEnd: () => void,
) => {
  onScanStart();
  // Instant simulation - no artificial delay!
  onLocationCheckIn(tagId, tagId);
  onScanEnd();
};

// Development mode fallback locations
function FallbackLocations({
  onLocationCheckIn,
  onScanStart,
  onScanEnd,
  isScanning,
}: {
  onLocationCheckIn: (location: string, tagId: string) => void;
  onScanStart: () => void;
  onScanEnd: () => void;
  isScanning: boolean;
}) {
  return (
    <View className="mb-4">
      <Text
        className="mb-2 font-medium text-orange-800"
        style={{ fontFamily: "Inter" }}
      >
        🧪 Development Mode - Simulate Check-ins:
      </Text>
      <View className="space-y-2">
        {[
          { name: "🐧 Helzberg Penguin Plaza", key: "helzbergpenguinplaza" },
          { name: "🐘 Elephant", key: "elephant" },
          { name: "🦁 Lion", key: "lion" },
          { name: "🐅 Sumatran Tiger", key: "sumatrantiger" },
          { name: "🦍 Lowland Gorilla", key: "lowlandgorilla" },
        ].map(({ name, key }) => (
          <View key={key} className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-orange-600"
              style={{ fontFamily: "Inter" }}
            >
              {name}
            </Text>
            <Button
              label="Check In"
              onPress={() =>
                simulateLocationCheckIn(
                  key,
                  onLocationCheckIn,
                  onScanStart,
                  onScanEnd,
                )
              }
              disabled={isScanning}
              className="bg-orange-500 px-3 py-1"
              size="sm"
            />
          </View>
        ))}
      </View>
    </View>
  );
}

// Real NFC locations display
function LocationList() {
  return (
    <View className="mb-4">
      <Text
        className="mb-2 font-medium text-teal-800"
        style={{ fontFamily: "Inter" }}
      >
        📍 Available Zoo Locations:
      </Text>
      <View className="space-y-1">
        <Text className="text-teal-600" style={{ fontFamily: "Inter" }}>
          🐧 Helzberg Penguin Plaza
        </Text>
        <Text className="text-teal-600" style={{ fontFamily: "Inter" }}>
          🐘 Elephant
        </Text>
        <Text className="text-teal-600" style={{ fontFamily: "Inter" }}>
          🦁 Lion
        </Text>
        <Text className="text-teal-600" style={{ fontFamily: "Inter" }}>
          🐅 Sumatran Tiger
        </Text>
        <Text className="text-teal-600" style={{ fontFamily: "Inter" }}>
          ...and 16 more locations to discover!
        </Text>
      </View>
    </View>
  );
}

// Clear locations function
function ClearLocationsSection({
  onClearLocations,
}: {
  onClearLocations?: () => void;
}) {
  const handleClear = () => {
    Alert.alert(
      "Clear All Check-ins",
      "Are you sure you want to clear all checked-in locations? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: onClearLocations,
        },
      ],
    );
  };

  if (!onClearLocations) return null;

  return (
    <View className="mt-4 border-t border-gray-200 pt-4">
      <Button
        label="🗑️ Clear All Check-ins"
        onPress={handleClear}
        variant="outline"
        className="border-red-300 text-red-600"
      />
      <Text
        className="mt-2 text-center text-xs text-gray-500"
        style={{ fontFamily: "Inter" }}
      >
        For testing purposes only
      </Text>
    </View>
  );
}

// Clear locations function
export function NFCScanner({
  onLocationCheckIn,
  onClearLocations,
  isScanning,
  onScanStart,
  onScanEnd,
}: NFCScannerProps) {
  const [isNfcSupported, setIsNfcSupported] = React.useState<boolean>(false);
  const [isNfcEnabled, setIsNfcEnabled] = React.useState<boolean>(false);
  const [showDeveloperMode, setShowDeveloperMode] =
    React.useState<boolean>(__DEV__);

  const { readNfc } = useNFCScanning(
    onLocationCheckIn,
    onScanStart,
    onScanEnd,
    setShowDeveloperMode,
  );

  React.useEffect(() => {
    const checkNfcSupport = async () => {
      logInfo("NFC Initialization", {
        platform: Platform.OS,
        isDevice: Constants.isDevice,
        appOwnership: Constants.appOwnership,
        executionEnvironment: Constants.executionEnvironment,
      });

      try {
        // Initialize NFC
        await NfcManager.start();
        const supported = await NfcManager.isSupported();
        setIsNfcSupported(supported);

        if (supported) {
          try {
            const enabled = await NfcManager.isEnabled();
            setIsNfcEnabled(enabled);
          } catch (_enabledError) {
            setIsNfcEnabled(true); // Assume enabled if check fails
          }
        } else {
          setIsNfcEnabled(false);
        }
      } catch (ex: any) {
        logError("NFC Initialization", ex);

        // Handle common iOS development environment issues
        if (Platform.OS === "ios" && ex.message?.includes("not support")) {
          // Assume NFC is available but show test mode option
          setIsNfcSupported(true);
          setIsNfcEnabled(true);
        } else {
          setIsNfcSupported(false);
          setIsNfcEnabled(false);
        }
      }
    };

    checkNfcSupport();
  }, []);

  const initNfc = async () => {
    try {
      await NfcManager.start();
      setIsNfcEnabled(true);
    } catch (ex) {
      console.warn("NFC init failed:", ex);
      Alert.alert(
        "NFC Initialization Failed",
        "Please enable NFC in your device settings and try again.",
        [{ text: "OK" }],
      );
    }
  };

  return (
    <View className="rounded-2xl border border-teal-200 bg-teal-50 p-6">
      <Text
        className="mb-2 text-lg font-semibold text-teal-900"
        style={{ fontFamily: "Inter" }}
      >
        📍 Zoo Location Scanner
      </Text>

      {/* Debug Info - Only in Development */}
      {__DEV__ && (
        <View className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
          <Text
            className="text-xs text-blue-800"
            style={{ fontFamily: "Inter" }}
          >
            🔧 Debug: NFC {isNfcSupported ? "Supported" : "Not Supported"} |{" "}
            {isNfcEnabled ? "Enabled" : "Disabled"}
          </Text>
        </View>
      )}

      {/* NFC Support Status */}
      {!isNfcSupported && (
        <View className="mb-4 rounded-lg border border-gray-300 bg-gray-100 p-3">
          <Text
            className="text-center text-gray-600"
            style={{ fontFamily: "Inter" }}
          >
            📱 NFC not supported on this device
          </Text>
        </View>
      )}

      {isNfcSupported && !isNfcEnabled && (
        <View className="mb-4 rounded-lg border border-orange-300 bg-orange-100 p-3">
          <Text
            className="mb-2 text-center text-orange-800"
            style={{ fontFamily: "Inter" }}
          >
            📡 NFC is disabled
          </Text>
          <Button
            label="Enable NFC"
            onPress={initNfc}
            className="bg-orange-500"
            size="sm"
          />
        </View>
      )}

      {/* Real NFC Scanning */}
      {isNfcSupported && isNfcEnabled && (
        <View className="mb-4">
          <Text className="mb-4 text-teal-700" style={{ fontFamily: "Inter" }}>
            Scan NFC tags at zoo locations to check in!
          </Text>

          <LocationList />

          <Button
            label={isScanning ? "Scanning... 📡" : "Scan NFC Tag 📱"}
            onPress={readNfc}
            disabled={isScanning}
            className={isScanning ? "bg-teal-400" : "bg-teal-600"}
          />

          <Text
            className="mt-2 text-center text-sm text-teal-600"
            style={{ fontFamily: "Inter" }}
          >
            ⚡ Will automatically check you in when location tag is found
          </Text>

          {/* Quick access to developer mode if NFC fails */}
          <View className="mt-3">
            <Button
              label="Having NFC issues? Use Test Mode"
              onPress={() => setShowDeveloperMode(true)}
              variant="outline"
              className="border-orange-300"
              size="sm"
            />
          </View>
        </View>
      )}

      {/* Developer Mode Toggle */}
      {__DEV__ && (
        <View className="mb-4">
          <Button
            label={
              showDeveloperMode ? "Hide Developer Mode" : "Show Developer Mode"
            }
            onPress={() => setShowDeveloperMode(!showDeveloperMode)}
            variant="outline"
            className="border-orange-300"
            size="sm"
          />
        </View>
      )}

      {/* Fallback/Developer Mode */}
      {showDeveloperMode && (
        <FallbackLocations
          onLocationCheckIn={onLocationCheckIn}
          onScanStart={onScanStart}
          onScanEnd={onScanEnd}
          isScanning={isScanning}
        />
      )}

      {/* Clear Locations */}
      <ClearLocationsSection onClearLocations={onClearLocations} />
    </View>
  );
}
