import React from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

// Location display names
const LOCATION_DISPLAY_NAMES: Record<string, string> = {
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
};

const ZOO_LOCATIONS = [
  "alligatoralley", "auditorium", "blackrhinoceros", "camel", "cheetah",
  "chimpanzee", "dwarfcrocodile", "elephant", "helzbergpenguinplaza", 
  "hippopotamus", "lion", "lorikeetencounters", "lowlandgorilla", 
  "painteddog", "polarbearpassage", "snakes", "sobelaaquarium", 
  "sumatrantiger", "treekangaroo", "tropics",
] as const;

interface OptimisticCheckin {
  _id: string;
  userId: string;
  location: string;
  timestamp: number;
  nfcTag?: string;
  displayName: string;
  isOptimistic?: boolean;
}

export function useOptimisticCheckins(userId: string) {
  const [optimisticCheckins, setOptimisticCheckins] = React.useState<
    OptimisticCheckin[]
  >([]);
  const [pendingLocations, setPendingLocations] = React.useState<Set<string>>(
    new Set(),
  );

  // Get real data from Convex
  const realCheckins = useQuery(api.clock.getUserCheckins, { userId });
  const realProgress = useQuery(api.clock.getUserProgress, { userId });
  const checkInMutation = useMutation(api.clock.checkInAtLocation);
  const clearMutation = useMutation(api.clock.clearUserCheckins);

  // Combine real and optimistic checkins
  const allCheckins = React.useMemo(() => {
    if (!realCheckins) return optimisticCheckins;

    const confirmedLocations = new Set(realCheckins.map((c) => c.location));
    const validOptimisticCheckins = optimisticCheckins.filter(
      (opt) => !confirmedLocations.has(opt.location),
    );

    return [...realCheckins, ...validOptimisticCheckins].sort(
      (a, b) => b.timestamp - a.timestamp,
    );
  }, [realCheckins, optimisticCheckins]);

  // Calculate progress with optimistic updates
  const progress = React.useMemo(() => {
    if (!realProgress && optimisticCheckins.length === 0) return null;

    const visitedLocations = new Set([
      ...(realProgress?.visitedLocations || []),
      ...optimisticCheckins.map((c) => c.location),
    ]);

    const visitedCount = visitedLocations.size;
    const totalCount = ZOO_LOCATIONS.length;
    const percentage = Math.round((visitedCount / totalCount) * 100);

    return {
      visitedCount,
      totalCount,
      percentage,
      visitedLocations: Array.from(visitedLocations),
      remainingLocations: ZOO_LOCATIONS.filter(
        (loc) => !visitedLocations.has(loc),
      ),
    };
  }, [realProgress, optimisticCheckins]);

  // Optimistic check-in function
  const checkIn = async (location: string, nfcTag?: string) => {
    // Check if already checked in
    const alreadyCheckedIn = allCheckins.some((c) => c.location === location);
    if (alreadyCheckedIn) {
      throw new Error(
        `Already checked in at ${LOCATION_DISPLAY_NAMES[location]}`,
      );
    }

    // Create optimistic checkin immediately
    const optimisticId = `opt_${Date.now()}_${location}`;
    const optimisticCheckin: OptimisticCheckin = {
      _id: optimisticId,
      userId,
      location,
      timestamp: Date.now(),
      nfcTag,
      displayName: LOCATION_DISPLAY_NAMES[location] || location,
      isOptimistic: true,
    };

    // Add to local state immediately for instant UI update
    setOptimisticCheckins((prev) => [optimisticCheckin, ...prev]);
    setPendingLocations((prev) => new Set([...prev, location]));

    try {
      // Sync with server in background
      await checkInMutation({
        userId,
        location,
        nfcTag,
      });

      // Success - remove from pending (optimistic will be replaced by real data)
      setPendingLocations((prev) => {
        const newSet = new Set(prev);
        newSet.delete(location);
        return newSet;
      });

      return {
        success: true,
        location: LOCATION_DISPLAY_NAMES[location],
        message: `Checked in at ${LOCATION_DISPLAY_NAMES[location]}!`,
      };
    } catch (error) {
      // Server sync failed - keep optimistic update but show it's pending
      console.error("Failed to sync check-in:", error);
      
      // Remove from pending but keep optimistic update
      setPendingLocations((prev) => {
        const newSet = new Set(prev);
        newSet.delete(location);
        return newSet;
      });

      throw error;
    }
  };

  // Clean up confirmed checkins when real data updates
  React.useEffect(() => {
    if (realCheckins) {
      const confirmedLocations = new Set(realCheckins.map((c) => c.location));
      setOptimisticCheckins((prev) =>
        prev.filter((opt) => !confirmedLocations.has(opt.location)),
      );
    }
  }, [realCheckins]);

  // Clear all optimistic checkins (for testing)
  const clearOptimisticCheckins = () => {
    setOptimisticCheckins([]);
    setPendingLocations(new Set());
  };

  // Clear all checkins (both local and server)
  const clearAllCheckins = async () => {
    try {
      // Clear local optimistic checkins immediately
      clearOptimisticCheckins();
      
      // Clear server checkins
      await clearMutation({ userId });
      
      return { success: true };
    } catch (error) {
      console.error("Failed to clear checkins:", error);
      throw error;
    }
  };

  return {
    checkins: allCheckins,
    progress,
    checkIn,
    clearOptimisticCheckins,
    clearAllCheckins,
    isCheckinPending: (location: string) => pendingLocations.has(location),
    hasPendingCheckins: pendingLocations.size > 0,
  };
}
