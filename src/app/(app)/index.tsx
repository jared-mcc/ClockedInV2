import { Link } from "expo-router";
import React from "react";
import { RefreshControl, ScrollView } from "react-native";

import { Button, Text, View } from "@/components/ui";
// Use hybrid NFC scanner that includes both real NFC and fallback
import { NFCScanner } from "@/components/nfc-scanner-hybrid";
import { useOptimisticCheckins } from "@/hooks/use-optimistic-checkins";

// Replace this with real user ID logic as needed
const USER_ID = "demo-user";

const formatTimestamp = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

function useUserProgress() {
  // Use optimistic checkins hook for real-time local-first experience
  const { checkins, progress, hasPendingCheckins } = useOptimisticCheckins(USER_ID);
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // For real-time queries, refresh is mostly just for UI feedback
    setTimeout(() => setRefreshing(false), 500);
  };

  return { 
    progress, 
    checkins, 
    refreshing: refreshing || hasPendingCheckins, 
    handleRefresh 
  };
}

function ProgressCard({
  progress,
}: {
  progress: any;
}) {
  if (!progress) return null;

  const progressPercentage = (progress.visitedCount / progress.totalCount) * 100;

  return (
    <View className="mb-6 rounded-2xl border border-green-100 bg-gradient-to-r from-green-50 to-emerald-50 p-6">
      <View className="mb-4 flex-row items-center justify-between">
        <Text
          className="text-xl font-semibold text-gray-900"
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
  return (
    <View className="px-6 pb-8 pt-16">
      <Text
        className="mb-2 text-3xl font-bold text-white"
        style={{ fontFamily: "Inter" }}
      >
        Zoo Explorer! 🦁
      </Text>
      <Text className="text-lg text-teal-100" style={{ fontFamily: "Inter" }}>
        Discover all 20 amazing zoo locations!
      </Text>
    </View>
  );
}

export default function Home() {
  const [loading, setLoading] = React.useState(false);
  const [nfcScanning, setNfcScanning] = React.useState(false);

  const { progress, checkins, refreshing, handleRefresh } = useUserProgress();
  
  // Use optimistic checkins for instant local-first updates
  const { checkIn, clearAllCheckins } = useOptimisticCheckins(USER_ID);

  const handleLocationCheckIn = async (location: string, tagId: string) => {
    setLoading(true);
    try {
      // This will update the UI immediately and sync in the background
      await checkIn(location, tagId);
    } catch (error) {
      console.error("Location check-in failed:", error);
      // You could show a toast notification here
    } finally {
      setLoading(false);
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
    <ScrollView
      className="flex-1 bg-gradient-to-br from-green-600 via-emerald-700 to-teal-800"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <HomeHeader />

      <View className="flex-1 rounded-t-3xl bg-white px-6 pt-8">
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

          {/* Loading indicator */}
          {loading && (
            <View className="mb-6 rounded-2xl border border-yellow-200 bg-yellow-50 p-6">
              <Text
                className="text-center text-lg font-semibold text-yellow-900"
                style={{ fontFamily: "Inter" }}
              >
                ⏳ Checking in...
              </Text>
            </View>
          )}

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
                    className="flex-row items-center justify-between"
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

          <View className="mt-8 border-t border-gray-100 pt-6">
            <Text
              className="mb-4 text-center text-gray-800"
              style={{ fontFamily: "Inter" }}
            >
              Management
            </Text>
            <Link href="/dashboard" asChild>
              <Button
                label="View Leaderboard"
                variant="outline"
                className="border-green-200"
              />
            </Link>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
