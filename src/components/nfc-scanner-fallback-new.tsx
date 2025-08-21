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
  const simulateLocationCheckIn = async (location: string, tagId: string) => {
    onScanStart();
    
    // Simulate scanning delay
    setTimeout(() => {
      onLocationCheckIn(tagId, tagId);
      Alert.alert(
        "Location Found! 📍",
        `Checking in at: ${location}`,
        [{ text: "OK" }],
      );
      onScanEnd();
    }, 1500);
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
    <View className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
      <Text
        className="mb-2 text-lg font-semibold text-blue-900"
        style={{ fontFamily: "Inter" }}
      >
        📍 Zoo Scavenger Hunt
      </Text>
      <Text className="mb-4 text-blue-700" style={{ fontFamily: "Inter" }}>
        {__DEV__
          ? "Tap a location below to simulate checking in"
          : "Scan NFC tags to check in at zoo locations and complete your hunt!"}
      </Text>

      <View className="mb-4">
        <Text
          className="mb-2 font-medium text-blue-800"
          style={{ fontFamily: "Inter" }}
        >
          Featured Zoo Locations:
        </Text>
        <View className="space-y-2">
          <View className="flex-row items-center space-x-2">
            <Text className="flex-1 text-blue-600" style={{ fontFamily: "Inter" }}>
              🐧 Helzberg Penguin Plaza
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🐧 Helzberg Penguin Plaza", "helzbergpenguinplaza")}
                disabled={isScanning}
                className="bg-blue-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text className="flex-1 text-blue-600" style={{ fontFamily: "Inter" }}>
              🐘 Elephant
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🐘 Elephant", "elephant")}
                disabled={isScanning}
                className="bg-blue-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text className="flex-1 text-blue-600" style={{ fontFamily: "Inter" }}>
              🦁 Lion
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🦁 Lion", "lion")}
                disabled={isScanning}
                className="bg-blue-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text className="flex-1 text-blue-600" style={{ fontFamily: "Inter" }}>
              🐅 Sumatran Tiger
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🐅 Sumatran Tiger", "sumatrantiger")}
                disabled={isScanning}
                className="bg-blue-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <View className="flex-row items-center space-x-2">
            <Text className="flex-1 text-blue-600" style={{ fontFamily: "Inter" }}>
              🦍 Lowland Gorilla
            </Text>
            {__DEV__ && (
              <Button
                label="Check In"
                onPress={() => simulateLocationCheckIn("🦍 Lowland Gorilla", "lowlandgorilla")}
                disabled={isScanning}
                className="bg-blue-500 px-3 py-1"
                size="sm"
              />
            )}
          </View>
          <Text className="text-sm text-blue-500" style={{ fontFamily: "Inter" }}>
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
          className={isScanning ? "bg-blue-400" : "bg-blue-600"}
        />
      )}
      
      <Text className="mt-3 text-center text-sm text-blue-600" style={{ fontFamily: "Inter" }}>
        🏆 Collect all 20 locations to complete your scavenger hunt!
      </Text>
    </View>
  );
}
