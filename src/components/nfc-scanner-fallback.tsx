import React from "react";
import { Alert, Platform } from "react-native";

import { Button, Text, View } from "@/components/ui";

interface NFCScannerProps {
  onLocationCheckIn: (location: string, tagId: string) => void;
  isScanning: boolean;
  onScanStart: () => void;
  onScanEnd: () => void;
}

// Mock NFC scanner for development/testing when NFC library isn't available
export function NFCScanner({
  onLocationCheckIn,
  isScanning,
  onScanStart,
  onScanEnd,
}: NFCScannerProps) {
  const simulateLocationCheckIn = async (displayName: string, tagId: string) => {
    onScanStart();
    
    // Simulate scanning delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    // Pass the tagId (location key) instead of display name
    onLocationCheckIn(tagId, tagId);
    onScanEnd();
  };

  const isNfcSupported = Platform.OS === 'ios' || Platform.OS === 'android';

  if (!isNfcSupported) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
        <Text
          className="text-center text-gray-600"
          style={{ fontFamily: "Inter" }}
        >
          📱 NFC is not supported on this platform
        </Text>
      </View>
    );
  }

  return (
    <View className="rounded-2xl border border-teal-200 bg-teal-50 p-6">
      <Text
        className="mb-2 text-lg font-semibold text-teal-900"
        style={{ fontFamily: "Inter" }}
      >
        📍 Auto Clock-In Ready
      </Text>
      <Text className="mb-4 text-teal-700" style={{ fontFamily: "Inter" }}>
        {__DEV__
          ? "Tap a location below to simulate checking in"
          : "Scan NFC tags to check in at zoo locations and complete your hunt!"}
      </Text>

      <View className="mb-4">
        <Text
          className="mb-2 font-medium text-teal-800"
          style={{ fontFamily: "Inter" }}
        >
          Featured Zoo Locations:
        </Text>
        <View className="space-y-2">
          <View className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-teal-600"
              style={{ fontFamily: "Inter" }}
            >
              🐧 Helzberg Penguin Plaza
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() =>
                  simulateLocationCheckIn(
                    "🐧 Helzberg Penguin Plaza",
                    "helzbergpenguinplaza",
                  )
                }
                disabled={isScanning}
                className="bg-teal-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-teal-600"
              style={{ fontFamily: "Inter" }}
            >
              🐘 Elephant
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🐘 Elephant", "elephant")}
                disabled={isScanning}
                className="bg-teal-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-teal-600"
              style={{ fontFamily: "Inter" }}
            >
              🦁 Lion
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🦁 Lion", "lion")}
                disabled={isScanning}
                className="bg-teal-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-teal-600"
              style={{ fontFamily: "Inter" }}
            >
              🐅 Sumatran Tiger
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() =>
                  simulateLocationCheckIn("🐅 Sumatran Tiger", "sumatrantiger")
                }
                disabled={isScanning}
                className="bg-teal-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text
              className="flex-1 text-teal-600"
              style={{ fontFamily: "Inter" }}
            >
              🦍 Lowland Gorilla
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() =>
                  simulateLocationCheckIn(
                    "🦍 Lowland Gorilla",
                    "lowlandgorilla",
                  )
                }
                disabled={isScanning}
                className="bg-teal-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <Text
            className="text-sm text-teal-500"
            style={{ fontFamily: "Inter" }}
          >
            ...and 15 more locations to discover!
          </Text>
        </View>
      </View>

      {!__DEV__ && (
        <Button
          label={isScanning ? "Scanning... 📡" : "Scan NFC Tag 📱"}
          onPress={() => {
            Alert.alert(
              "NFC Not Available",
              "NFC functionality requires the native library to be properly linked. Using development simulation instead.",
              [{ text: "OK" }],
            );
          }}
          disabled={isScanning}
          className={isScanning ? "bg-teal-400" : "bg-teal-600"}
        />
      )}
    </View>
  );
}
