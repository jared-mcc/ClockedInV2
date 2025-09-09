import { Link } from "expo-router";
import React from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useColorScheme } from "nativewind";

import { Button, Text, View } from "@/components/ui";
// Use hybrid NFC scanner that includes both real NFC and fallback
import { NFCScanner } from "@/components/nfc-scanner-hybrid";
import { useOptimisticCheckins } from "@/hooks/use-optimistic-checkins";
import { useZooSession } from "@/hooks/use-zoo-session";

// Replace this with real user ID logic as needed
const USER_ID = "demo-user";

const formatTimestamp = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};


function ProgressCard({
  progress,
}: {
  progress: any;
}) {
  if (!progress) return null;

  const progressPercentage = (progress.visitedCount / progress.totalCount) * 100;

  return (
    <View className="mb-6 rounded-2xl border border-green-100 bg-gradient-to-r from-green-50 to-emerald-50 p-6">
      <View className="mb-4 flex-column items-center justify-between">
        <Text
          className="text-xl mb-2 font-semibold text-gray-900"
          style={{ fontFamily: "Inter" }}
        >
          Scavenger Hunt Progress
        </Text>
        <View className="rounded-full bg-green-100 px-3 py-1">
          <Text
            className="text-sm font-medium text-green-700"
            style={{ fontFamily: "Inter" }}
          >
            {progress.percentage}% Complete
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="mb-4">
        <View className="h-3 rounded-full bg-gray-200">
          <View 
            className="h-3 rounded-full bg-gradient-to-r from-green-400 to-emerald-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </View>
        <Text className="mt-2 text-center text-gray-700" style={{ fontFamily: "Inter" }}>
          {progress.visitedCount} of {progress.totalCount} locations discovered
        </Text>
      </View>

      {progress.visitedCount === progress.totalCount && (
        <View className="rounded-xl bg-yellow-100 border border-yellow-200 p-4">
          <Text className="text-center text-lg font-bold text-yellow-800" style={{ fontFamily: "Inter" }}>
            🏆 Congratulations! Hunt Complete! 🏆
          </Text>
        </View>
      )}
    </View>
  );
}

function HomeHeader() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View
      className={`px-6 pb-8 pt-16 ${
        isDark ? "bg-emerald-700" : "bg-emerald-600"
      }`}
    >
      <Text
        className="mb-2 text-3xl font-bold text-white"
        style={{ fontFamily: "Inter" }}
      >
        Zoo Explorer! 🦁
      </Text>
      <Text
        className={`text-lg ${
          isDark ? "text-emerald-100" : "text-emerald-100"
        }`}
        style={{ fontFamily: "Inter" }}
      >
        Discover all 20 amazing zoo locations!
      </Text>
    </View>
  );
}

export default function Home() {
  const { colorScheme } = useColorScheme();
  const [nfcScanning, setNfcScanning] = React.useState(false);

  // Single source of truth for optimistic checkins
  const { progress, checkins, checkIn, clearAllCheckins, hasPendingCheckins } =
    useOptimisticCheckins(USER_ID);

  // Zoo session management
  const {
    activeSession,
    isSessionActive,
    startSession,
    updateSession,
    endSession,
    sessionStats,
    healthPermissionNeeded,
    requestHealthPermission,
  } = useZooSession();

  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // For real-time queries, refresh is mostly just for UI feedback
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleLocationCheckIn = async (location: string, tagId: string) => {
    try {
      // Start session on first check-in if not already active
      if (!isSessionActive) {
        await startSession();
      }

      // This will update the UI immediately and sync in the background
      await checkIn(location, tagId);

      // Update session with new checkin count
      if (isSessionActive) {
        const newCheckinCount = checkins.length + 1;
        await updateSession(newCheckinCount);
      }
    } catch (error) {
      console.error("Location check-in failed:", error);
    }
  };

  const handleClearData = async () => {
    try {
      // End current session before clearing data
      if (isSessionActive) {
        await endSession();
      }
      clearAllCheckins();
    } catch (error) {
      console.error("Clear data failed:", error);
    }
  };

  const handleClearLocations = async () => {
    try {
      await clearAllCheckins();
    } catch (error) {
      console.error("Failed to clear locations:", error);
    }
  };

  return (
    <View
      className={`flex-1 ${
        colorScheme === "dark" ? "bg-gray-900" : "bg-gray-50"
      }`}
    >
      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={refreshing || hasPendingCheckins}
            onRefresh={handleRefresh}
          />
        }
      >
        <HomeHeader />

        <View
          className={`flex-1 rounded-t-3xl px-6 pt-8 ${
            colorScheme === "dark" ? "bg-gray-800" : "bg-white"
          }`}
        >
        {/* Container to center content and limit width */}
        <View className="mx-auto w-full max-w-lg">
          <ProgressCard progress={progress} />
          
          {/* NFC Scanner Section */}
          <View className="mb-6">
            <NFCScanner
              onLocationCheckIn={handleLocationCheckIn}
              onClearLocations={handleClearLocations}
              isScanning={nfcScanning}
              onScanStart={() => setNfcScanning(true)}
              onScanEnd={() => setNfcScanning(false)}
            />
          </View>

          {/* Recent Check-ins */}
          {checkins && checkins.length > 0 && (
            <View className="mb-6 rounded-2xl border border-purple-200 bg-purple-50 p-6">
              <Text
                className="mb-3 text-lg font-semibold text-purple-900"
                style={{ fontFamily: "Inter" }}
              >
                Recent Discoveries
              </Text>
              <View className="space-y-2">
                {checkins.slice(0, 3).map((checkin) => (
                  <View
                    key={checkin._id}
                    className="flex-column items-center justify-between"
                  >
                    <View className="flex-row items-center">
                      <Text
                        className="text-purple-700"
                        style={{ fontFamily: "Inter" }}
                      >
                        {checkin.displayName}
                      </Text>
                      {(checkin as any).isOptimistic && (
                        <View className="ml-2 rounded-full bg-yellow-100 px-2 py-1">
                          <Text className="text-xs text-yellow-600">Local</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      className="text-xs text-purple-500"
                      style={{ fontFamily: "Inter" }}
                    >
                      {formatTimestamp(checkin.timestamp)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Zoo Session Stats */}
          {isSessionActive && sessionStats && (
            <View className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-6">
              <Text
                className="mb-3 text-lg font-semibold text-green-900"
                style={{ fontFamily: "Inter" }}
              >
                🏃‍♂️ Active Session
              </Text>
              <View className="space-y-2">
                <View className="flex-row justify-between">
                  <Text className="text-green-700" style={{ fontFamily: "Inter" }}>
                    Steps taken:
                  </Text>
                  <Text className="font-semibold text-green-900" style={{ fontFamily: "Inter" }}>
                    {sessionStats.steps.toLocaleString()}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-green-700" style={{ fontFamily: "Inter" }}>
                    Distance walked:
                  </Text>
                  <Text className="font-semibold text-green-900" style={{ fontFamily: "Inter" }}>
                    {(sessionStats.distance / 1000).toFixed(2)} km
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-green-700" style={{ fontFamily: "Inter" }}>
                    Session time:
                  </Text>
                  <Text className="font-semibold text-green-900" style={{ fontFamily: "Inter" }}>
                    {sessionStats.duration} min
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Health Permission Request */}
          {healthPermissionNeeded && (
            <View className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-6">
              <Text
                className="mb-3 text-lg font-semibold text-blue-900"
                style={{ fontFamily: "Inter" }}
              >
                📊 Enable Step Tracking
              </Text>
              <Text
                className="mb-4 text-blue-700"
                style={{ fontFamily: "Inter" }}
              >
                Allow access to your health data to track steps and distance during your zoo visit!
              </Text>
              <Button
                label="Enable Step Tracking"
                onPress={requestHealthPermission}
                className="bg-blue-600"
              />
            </View>
          )}

          <View className="mt-8 border-t border-gray-100 pt-6">
            <Text
              className="mb-4 text-center text-gray-800"
              style={{ fontFamily: "Inter" }}
            >
              Management
            </Text>
            <View className="space-y-3">
              <Link href="/dashboard" asChild>
                <Button
                  label="View Leaderboard"
                  variant="outline"
                  className="border-green-200"
                />
              </Link>
              <Button
                label="Clear All Data"
                onPress={handleClearData}
                variant="outline"
                className="border-red-200 text-red-700"
              />
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
    </View>
  );
}
