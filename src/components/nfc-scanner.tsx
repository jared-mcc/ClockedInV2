import React from "react";
import { Alert } from "react-native";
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
      locationName = "Penguin Plaza";
      locationKey = "penguin_plaza";
    } else if (tagId.includes("BB") || tagId.includes("22")) {
      locationName = "Elephant Overlook";
      locationKey = "elephant_overlook";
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
    // Automatically check in when location is detected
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

// Component for unsupported NFC
function NFCUnsupported() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
      <Text
        className="text-center text-gray-600"
        style={{ fontFamily: "Inter" }}
      >
        📱 NFC is not supported on this device
      </Text>
    </View>
  );
}

// Component for disabled NFC
function NFCDisabled({ onEnable }: { onEnable: () => void }) {
  return (
    <View className="rounded-2xl border border-orange-200 bg-orange-50 p-6">
      <Text
        className="mb-4 text-center text-orange-800"
        style={{ fontFamily: "Inter" }}
      >
        📡 NFC is disabled
      </Text>
      <Button label="Enable NFC" onPress={onEnable} className="bg-orange-500" />
    </View>
  );
}

// Main scanning logic
const useNFCScanning = (
  onLocationCheckIn: (location: string, tagId: string) => void,
  onScanStart: () => void,
  onScanEnd: () => void,
) => {
  const readNfc = async () => {
    try {
      onScanStart();

      // Request NFC technology
      await NfcManager.requestTechnology(NfcTech.Ndef);

      // Read the NFC tag
      const tag = await NfcManager.getTag();
      console.log("NFC Tag detected:", tag);

      // Parse location from tag
      const { locationName, locationKey } = parseLocationFromTag(tag);

      // Handle scan result
      handleScanResult(locationName, locationKey, onLocationCheckIn);
    } catch (ex) {
      console.warn("NFC read failed:", ex);
      Alert.alert("Scan Failed", "Unable to read NFC tag. Please try again.", [
        { text: "OK" },
      ]);
    } finally {
      // Clean up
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

// Location list component
function LocationList() {
  return (
    <View className="mb-4">
      <Text
        className="mb-2 font-medium text-teal-800"
        style={{ fontFamily: "Inter" }}
      >
        Some Available Locations:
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
          ...and 16 more!
        </Text>
      </View>
    </View>
  );
}

// NFC Scanner content when enabled
function NFCScannerContent({
  isScanning,
  readNfc,
}: {
  isScanning: boolean;
  readNfc: () => void;
}) {
  return (
    <View className="rounded-2xl border border-teal-200 bg-teal-50 p-6">
      <Text
        className="mb-2 text-lg font-semibold text-teal-900"
        style={{ fontFamily: "Inter" }}
      >
        📍 Scavenger Hunt
      </Text>
      <Text className="mb-4 text-teal-700" style={{ fontFamily: "Inter" }}>
        Scan NFC tags to check in at zoo locations and complete your hunt!
      </Text>

      <LocationList />

      <Button
        label={isScanning ? "Scanning... 📡" : "Scan NFC Tag 📱"}
        onPress={readNfc}
        disabled={isScanning}
        className={isScanning ? "bg-teal-400" : "bg-teal-600"}
      />
      
      <Text
        className="mt-3 text-center text-sm text-teal-600"
        style={{ fontFamily: "Inter" }}
      >
        ⚡ Will automatically check you in when location tag is found
      </Text>
    </View>
  );
}

// Main NFC scanner component
export function NFCScanner({
  onLocationCheckIn,
  isScanning,
  onScanStart,
  onScanEnd,
}: NFCScannerProps) {
  const [isNfcSupported, setIsNfcSupported] = React.useState<boolean>(false);
  const [isNfcEnabled, setIsNfcEnabled] = React.useState<boolean>(false);
  const { readNfc } = useNFCScanning(onLocationCheckIn, onScanStart, onScanEnd);

  React.useEffect(() => {
    const checkNfcSupport = async () => {
      try {
        const supported = await NfcManager.isSupported();
        setIsNfcSupported(supported);

        if (supported) {
          const enabled = await NfcManager.isEnabled();
          setIsNfcEnabled(enabled);
        }
      } catch (ex) {
        console.warn("NFC check failed:", ex);
        setIsNfcSupported(false);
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

  if (!isNfcSupported) {
    return <NFCUnsupported />;
  }

  if (!isNfcEnabled) {
    return <NFCDisabled onEnable={initNfc} />;
  }

  return <NFCScannerContent isScanning={isScanning} readNfc={readNfc} />;
}
