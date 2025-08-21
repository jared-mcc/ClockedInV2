import React from "react";

import { Button, Text, View } from "@/components/ui";
import { clockIn, clockOut, getLastClockEvent } from "@/lib/clockActions";

import type { Doc } from "../../../convex/_generated/dataModel";

const formatTimestamp = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

function useClockEvents() {
  const [lastEvent, setLastEvent] = React.useState<Doc<"clockEvents"> | null>(
    null,
  );
  const [refreshing, setRefreshing] = React.useState(false);

  const refreshLastEvent = async () => {
    try {
      const event = await getLastClockEvent();
      setLastEvent(event);
    } catch (error) {
      console.error("Failed to fetch last event:", error);
    }
  };

  React.useEffect(() => {
    refreshLastEvent();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshLastEvent();
    } finally {
      setRefreshing(false);
    }
  };

  return { lastEvent, refreshing, refreshLastEvent, handleRefresh };
}

interface LastEventDisplayProps {
  lastEvent: Doc<"clockEvents"> | null;
  onRefresh: () => void;
  refreshing: boolean;
}

function LastEventDisplay({
  lastEvent,
  onRefresh,
  refreshing,
}: LastEventDisplayProps) {
  if (!lastEvent) {
    return null;
  }

  return (
    <View className="mb-6 rounded-lg bg-gray-100 p-4">
      <Text className="mb-2 text-lg font-semibold">Last Clock Event:</Text>
      <Text className="mb-1">
        Action: {lastEvent.type === "in" ? "Clocked In" : "Clocked Out"}
      </Text>
      <Text className="mb-1">Time: {formatTimestamp(lastEvent.timestamp)}</Text>
      <Button
        label="Refresh"
        onPress={onRefresh}
        disabled={refreshing}
        className="mt-2"
        variant="outline"
      />
    </View>
  );
}

export default function Home() {
  const [loading, setLoading] = React.useState(false);
  const { lastEvent, refreshing, refreshLastEvent, handleRefresh } =
    useClockEvents();

  const handleClockIn = async () => {
    setLoading(true);
    try {
      await clockIn();
      await refreshLastEvent();
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async () => {
    setLoading(true);
    try {
      await clockOut();
      await refreshLastEvent();
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 items-center justify-center">
      <Text className="mb-4 text-2xl">Welcome!</Text>

      <LastEventDisplay
        lastEvent={lastEvent}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      <Button
        testID="clock-in-btn"
        className="mb-2"
        onPress={handleClockIn}
        disabled={loading}
        label="Clock In"
      />
      <Button
        testID="clock-out-btn"
        onPress={handleClockOut}
        disabled={loading}
        label="Clock Out"
      />
    </View>
  );
}
