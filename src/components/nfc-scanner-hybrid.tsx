import React from "react";
import { Alert, Platform } from "react-native";
import NfcManager, { NfcTech, Ndef } from "react-native-nfc-manager";

import { Button, Text, View } from "@/components/ui";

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
    Alert.alert(
      "Location Found! 📍",
      `Checking in at: ${locationName}`,
      [{ text: "OK" }],
    );
  } else {
    Alert.alert(
      "Unknown Location",
      "This NFC tag is not recognized. Please try a different location.",
      [{ text: "OK" }],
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
      console.log("Starting NFC scan on platform:", Platform.OS);
      
      // For iOS, skip the problematic start/status checks and go straight to scanning
      if (Platform.OS === 'ios') {
        console.log("iOS: Attempting direct NFC scan (bypassing status checks)");
        
        try {
          // Try to request NFC technology directly
          await NfcManager.requestTechnology(NfcTech.Ndef);
          console.log("iOS: NFC technology requested successfully");
          
          // Wait for tag
          const tag = await NfcManager.getTag();
          console.log("iOS: NFC Tag detected:", tag);

          const { locationName, locationKey } = parseLocationFromTag(tag);
          handleScanResult(locationName, locationKey, onLocationCheckIn);
          return; // Success!
        } catch (iosError) {
          console.log("iOS: Direct NFC scan failed:", iosError);
          throw iosError; // Let the main error handler deal with it
        }
      }
      
      // For Android, do the full initialization process
      try {
        await NfcManager.start();
        console.log("Android: NFC Manager started for scan");
      } catch (startError) {
        console.log("Android: NFC start error during scan:", startError);
        throw startError;
      }
      
      // Check NFC status on Android
      try {
        const isSupported = await NfcManager.isSupported();
        const isEnabled = await NfcManager.isEnabled();
        console.log("Android: NFC status - supported:", isSupported, "enabled:", isEnabled);
        
        if (!isSupported) {
          throw new Error("NFC not supported on this Android device");
        }
        if (!isEnabled) {
          throw new Error("NFC is disabled. Please enable NFC in your device settings.");
        }
      } catch (statusError) {
        console.log("Android: NFC status check failed:", statusError);
        throw statusError;
      }
      
      // Request NFC technology
      console.log("Android: Requesting NFC technology...");
      await NfcManager.requestTechnology(NfcTech.Ndef);
      
      console.log("Android: Waiting for NFC tag...");
      const tag = await NfcManager.getTag();
      console.log("Android: NFC Tag detected:", tag);

      const { locationName, locationKey } = parseLocationFromTag(tag);
      handleScanResult(locationName, locationKey, onLocationCheckIn);
      
    } catch (ex: any) {
      console.error("NFC scan failed:", ex);
      
      const errorMessage = ex.message || ex.toString() || 'Unknown error';
      const errorName = ex.name || '';
      
      // Handle iOS-specific issues
      if (Platform.OS === 'ios') {
        if (errorMessage.includes('not support') || errorMessage.includes('Not support') || 
            errorMessage.includes('not available') || errorMessage === '' || 
            errorName === 'Error' && !errorMessage) {
          
          Alert.alert(
            "iOS NFC Limitation", 
            "NFC scanning is having issues on this iOS device. This is common due to:\n\n" +
            "• iOS Simulator (NFC only works on real devices)\n" + 
            "• iOS NFC library limitations\n" +
            "• App permissions or settings\n\n" +
            "Use Test Mode to try the app functionality without real NFC tags.", 
            [
              { text: "Use Test Mode", onPress: () => setShowDeveloperMode(true) },
              { text: "Try Again", onPress: readNfc },
              { text: "Cancel" }
            ]
          );
          return;
        }
      }
      
      // Handle other specific errors
      if (errorMessage.includes('cancelled') || errorMessage.includes('Cancel') || errorName.includes('Cancel')) {
        Alert.alert("Scan Cancelled", "NFC scan was cancelled.", [{ text: "OK" }]);
      } else if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
        Alert.alert("Scan Timeout", "No NFC tag found. Please try again.", [{ text: "OK" }]);
      } else if (errorMessage.includes('permission') || errorMessage.includes('Permission')) {
        Alert.alert(
          "Permission Required", 
          "NFC permission is required. Please enable NFC in your device settings.", 
          [{ text: "OK" }]
        );
      } else {
        // Generic error with option to use test mode
        Alert.alert(
          "NFC Scan Failed", 
          `Unable to scan NFC tag.\n\nError: ${errorMessage}\n\nTry Test Mode for app functionality.`, 
          [
            { text: "Use Test Mode", onPress: () => setShowDeveloperMode(true) },
            { text: "OK" }
          ]
        );
      }
    } finally {
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch (ex) {
        console.warn("NFC cleanup failed:", ex);
      }
      onScanEnd();
    }
  };

  return { readNfc };
};

// Fallback simulation for testing
const simulateLocationCheckIn = async (
  displayName: string,
  tagId: string,
  onLocationCheckIn: (location: string, tagId: string) => void,
  onScanStart: () => void,
  onScanEnd: () => void,
) => {
  onScanStart();
  await new Promise((resolve) => setTimeout(resolve, 1500));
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
                simulateLocationCheckIn(name, key, onLocationCheckIn, onScanStart, onScanEnd)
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
function ClearLocationsSection({ onClearLocations }: { onClearLocations?: () => void }) {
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
      <Text className="mt-2 text-center text-xs text-gray-500" style={{ fontFamily: "Inter" }}>
        For testing purposes only
      </Text>
    </View>
  );
}

// Main NFC scanner component
export function NFCScanner({
  onLocationCheckIn,
  onClearLocations,
  isScanning,
  onScanStart,
  onScanEnd,
}: NFCScannerProps) {
  const [isNfcSupported, setIsNfcSupported] = React.useState<boolean>(false);
  const [isNfcEnabled, setIsNfcEnabled] = React.useState<boolean>(false);
  const [showDeveloperMode, setShowDeveloperMode] = React.useState<boolean>(__DEV__);
  
  const { readNfc } = useNFCScanning(onLocationCheckIn, onScanStart, onScanEnd, setShowDeveloperMode);

  React.useEffect(() => {
    const checkNfcSupport = async () => {
      console.log("Checking NFC support on platform:", Platform.OS);
      
      // For iOS devices, the react-native-nfc-manager library often incorrectly 
      // reports "not supported" even on devices that do support NFC (iPhone 7+)
      // So we'll assume iOS devices support NFC and let the user try
      if (Platform.OS === 'ios') {
        console.log("iOS device detected - assuming NFC support (bypassing library check)");
        setIsNfcSupported(true);
        setIsNfcEnabled(true);
        
        // Still try to initialize for good measure, but ignore failures
        try {
          await NfcManager.start();
          console.log("NFC Manager started successfully on iOS");
        } catch (startError) {
          console.log("NFC Manager start failed on iOS (this is common):", startError);
        }
        return;
      }
      
      // For Android, do proper NFC detection since it's more reliable
      try {
        await NfcManager.start();
        const supported = await NfcManager.isSupported();
        console.log("Android NFC supported:", supported);
        
        setIsNfcSupported(supported);
        
        if (supported) {
          try {
            const enabled = await NfcManager.isEnabled();
            setIsNfcEnabled(enabled);
            console.log("Android NFC enabled:", enabled);
          } catch (enabledError) {
            console.log("Android NFC enabled check failed:", enabledError);
            setIsNfcEnabled(false);
          }
        } else {
          setIsNfcEnabled(false);
        }
      } catch (ex) {
        console.warn("Android NFC check failed:", ex);
        setIsNfcSupported(false);
        setIsNfcEnabled(false);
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

      {/* NFC Support Status */}
      {!isNfcSupported && (
        <View className="mb-4 rounded-lg border border-gray-300 bg-gray-100 p-3">
          <Text className="text-center text-gray-600" style={{ fontFamily: "Inter" }}>
            📱 NFC not supported on this device
          </Text>
        </View>
      )}

      {isNfcSupported && !isNfcEnabled && (
        <View className="mb-4 rounded-lg border border-orange-300 bg-orange-100 p-3">
          <Text className="mb-2 text-center text-orange-800" style={{ fontFamily: "Inter" }}>
            📡 NFC is disabled
          </Text>
          <Button label="Enable NFC" onPress={initNfc} className="bg-orange-500" size="sm" />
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
            label={showDeveloperMode ? "Hide Developer Mode" : "Show Developer Mode"}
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
