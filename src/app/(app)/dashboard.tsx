import React from "react";
import { useQuery } from "convex/react";
import { ScrollView, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";

import { Button, Text, View } from "@/components/ui";
import { api } from "../../../convex/_generated/api";

interface UserProgress {
  userId: string;
  visitedCount: number;
  percentage: number;
  lastCheckIn?: number;
  locations: string[];
}

const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

function LeaderboardCard({ user, rank }: { user: UserProgress; rank: number }) {
  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return "🥇";
      case 2: return "🥈"; 
      case 3: return "🥉";
      default: return `#${rank}`;
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return "from-yellow-400 to-yellow-500";
    if (percentage >= 75) return "from-green-400 to-green-500";
    if (percentage >= 50) return "from-blue-400 to-blue-500";
    if (percentage >= 25) return "from-purple-400 to-purple-500";
    return "from-gray-400 to-gray-500";
  };

  return (
    <View className="mb-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text
              className="mr-3 text-2xl font-bold"
              style={{ fontFamily: "Inter" }}
            >
              {getRankEmoji(rank)}
            </Text>
            <Text
              className="text-xl font-semibold text-gray-900"
              style={{ fontFamily: "Inter" }}
            >
              {user.userId}
            </Text>
          </View>
          
          <View className="mt-3">
            <Text className="mb-2 text-gray-800" style={{ fontFamily: "Inter" }}>
              {user.visitedCount} of 20 locations discovered
            </Text>
            
            {/* Progress Bar */}
            <View className="mb-2 h-2 rounded-full bg-gray-200">
              <View 
                className={`h-2 rounded-full bg-gradient-to-r ${getProgressColor(user.percentage)}`}
                style={{ width: `${user.percentage}%` }}
              />
            </View>
            
            {user.lastCheckIn && (
              <Text className="text-sm text-gray-600" style={{ fontFamily: "Inter" }}>
                Last discovery: {formatTime(user.lastCheckIn)}
              </Text>
            )}
          </View>
        </View>

        <View className="ml-4">
          <View className="rounded-full bg-teal-100 px-4 py-2">
            <Text
              className="text-lg font-bold text-teal-700"
              style={{ fontFamily: "Inter" }}
            >
              {user.percentage}%
            </Text>
          </View>
          {user.percentage === 100 && (
            <Text className="mt-1 text-center text-xs text-yellow-600" style={{ fontFamily: "Inter" }}>
              COMPLETE!
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

function DashboardHeader() {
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
        🏆 Leaderboard
      </Text>
      <Text
        className={`text-lg ${
          isDark ? "text-emerald-100" : "text-emerald-100"
        }`}
        style={{ fontFamily: "Inter" }}
      >
        Zoo Scavenger Hunt Champions
      </Text>
    </View>
  );
}

function StatsOverview({ users }: { users: UserProgress[] }) {
  const totalUsers = users.length;
  const completedUsers = users.filter(u => u.percentage === 100).length;
  const averageProgress = totalUsers > 0 
    ? Math.round(users.reduce((sum, u) => sum + u.percentage, 0) / totalUsers)
    : 0;

  return (
    <View className="mb-6 rounded-2xl border border-green-100 bg-white p-6 shadow-lg">
      <Text
        className="mb-4 text-xl font-semibold text-gray-900"
        style={{ fontFamily: "Inter" }}
      >
        📊 Hunt Statistics
      </Text>
      <View className="flex-row justify-between">
        <View className="items-center">
          <Text className="text-2xl font-bold text-green-600" style={{ fontFamily: "Inter" }}>
            {totalUsers}
          </Text>
          <Text className="text-sm text-gray-600" style={{ fontFamily: "Inter" }}>
            Explorers
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-bold text-yellow-600" style={{ fontFamily: "Inter" }}>
            {completedUsers}
          </Text>
          <Text className="text-sm text-gray-600" style={{ fontFamily: "Inter" }}>
            Completed
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-bold text-teal-600" style={{ fontFamily: "Inter" }}>
            {averageProgress}%
          </Text>
          <Text className="text-sm text-gray-600" style={{ fontFamily: "Inter" }}>
            Avg Progress
          </Text>
        </View>
      </View>
    </View>
  );
}

function LeaderboardContent({ users }: { users: UserProgress[] }) {
  if (!users || users.length === 0) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-gray-50 p-8">
        <Text
          className="text-center text-gray-600"
          style={{ fontFamily: "Inter" }}
        >
          No explorers yet! Start your scavenger hunt to appear on the leaderboard.
        </Text>
      </View>
    );
  }

  return (
    <View>
      <StatsOverview users={users} />
      
      <Text
        className="mb-4 text-xl font-semibold text-gray-900"
        style={{ fontFamily: "Inter" }}
      >
        Rankings
      </Text>
      
      {users.map((user, index) => (
        <LeaderboardCard 
          key={user.userId} 
          user={user} 
          rank={index + 1}
        />
      ))}
    </View>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const [refreshing, setRefreshing] = React.useState(false);
  
  // Get all users' progress for leaderboard
  const allUsersProgressQuery = useQuery(api.clock.getAllUsersProgress, {});

  const handleRefresh = async () => {
    setRefreshing(true);
    // For real-time queries, refresh is mostly just for UI feedback
    setTimeout(() => setRefreshing(false), 500);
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
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <DashboardHeader />

        <View
          className={`flex-1 rounded-t-3xl px-6 pt-8 ${
            colorScheme === "dark" ? "bg-gray-800" : "bg-gray-50"
          }`}
        >
        <View className="mx-auto w-full max-w-2xl">
          <LeaderboardContent users={allUsersProgressQuery || []} />
          
          <View className="mt-8 pb-8">
            <Button
              label="← Back to Hunt"
              onPress={() => {
                // Use Expo Router to go back
                router.back();
              }}
              variant="outline"
              className="border-green-300"
            />
          </View>
        </View>
      </View>
    </ScrollView>
    </View>
  );
}
