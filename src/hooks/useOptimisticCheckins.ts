import React from "react";

import { useMutation, useQuery } from "convex/react";

import { api } from "../../convex/_generated/api";
import { CheckinStorage, type StoredCheckin } from "../lib/storage";

interface OptimisticCheckin {
  _id: string;
  userId: string;
  location: string;
  timestamp: number;
  nfcTag?: string;
  isOptimistic?: boolean;
  displayName: string;
}

export function useOptimisticCheckins(userId: string) {
  const [optimisticCheckins, setOptimisticCheckins] = React.useState<OptimisticCheckin[]>([]);
  const [pendingCheckins, setPendingCheckins] = React.useState<Set<string>>(new Set());

  // Get real data from Convex
  const realCheckins = useQuery(api.clock.getUserCheckins, { userId });
  const realProgress = useQuery(api.clock.getUserProgress, { userId });
  const checkInMutation = useMutation(api.clock.checkInAtLocation);

  // Location display names map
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
    "alligatoralley",
    "auditorium", 
    "blackrhinoceros",
    "camel",
    "cheetah",
    "chimpanzee",
    "dwarfcrocodile",
    "elephant",
    "helzbergpenguinplaza",
    "hippopotamus",
    "lion",
    "lorikeetencounters",
    "lowlandgorilla",
    "painteddog",
    "polarbearpassage",
    "snakes",
    "sobelaaquarium",
    "sumatrantiger",
    "treekangaroo",
    "tropics",
  ] as const;

  // Merge real and optimistic checkins
  const allCheckins = React.useMemo(() => {
    if (!realCheckins) return optimisticCheckins;

    // Remove optimistic checkins that have been confirmed by server
    const confirmedLocations = new Set(realCheckins.map(c => c.location));
    const validOptimisticCheckins = optimisticCheckins.filter(
      opt => !confirmedLocations.has(opt.location)
    );

    // Combine and sort by timestamp
    return [...realCheckins, ...validOptimisticCheckins]
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [realCheckins, optimisticCheckins]);

  // Calculate optimistic progress
  const progress = React.useMemo(() => {
    if (!realProgress && optimisticCheckins.length === 0) return null;

    const visitedLocations = new Set([
      ...(realProgress?.visitedLocations || []),
      ...optimisticCheckins.map(c => c.location)
    ]);

    const visitedCount = visitedLocations.size;
    const totalCount = ZOO_LOCATIONS.length;
    const percentage = Math.round((visitedCount / totalCount) * 100);

    return {
      visitedCount,
      totalCount,
      percentage,
      visitedLocations: Array.from(visitedLocations),
      remainingLocations: ZOO_LOCATIONS.filter(loc => !visitedLocations.has(loc)),
    };
  }, [realProgress, optimisticCheckins]);

  // Optimistic check-in function
  const optimisticCheckIn = async (location: string, nfcTag?: string) => {
    // Check if already checked in (real or optimistic)
    const alreadyCheckedIn = allCheckins.some(c => c.location === location);
    if (alreadyCheckedIn) {
      throw new Error(`Already checked in at ${LOCATION_DISPLAY_NAMES[location]}`);
    }

    // Add optimistic checkin immediately
    const optimisticId = `opt_${Date.now()}_${location}`;
    const optimisticCheckin: OptimisticCheckin = {
      _id: optimisticId,
      userId,
      location,
      timestamp: Date.now(),
      nfcTag,
      isOptimistic: true,
      displayName: LOCATION_DISPLAY_NAMES[location] || location,
    };

    setOptimisticCheckins(prev => [optimisticCheckin, ...prev]);
    setPendingCheckins(prev => new Set([...prev, location]));

    try {
      // Attempt to sync with server
      await checkInMutation({
        userId,
        location,
        nfcTag,
      });

      // Success - remove from pending and optimistic (will be replaced by real data)
      setPendingCheckins(prev => {
        const newSet = new Set(prev);
        newSet.delete(location);
        return newSet;
      });

      setOptimisticCheckins(prev => 
        prev.filter(c => c.location !== location)
      );

      return {
        success: true,
        location: LOCATION_DISPLAY_NAMES[location],
        message: `Checked in at ${LOCATION_DISPLAY_NAMES[location]}!`,
      };
    } catch (error) {
      // Keep optimistic update but mark as failed sync
      console.error("Failed to sync check-in:", error);
      
      // For now, keep the optimistic update
      // In a real app, you might want to show a "pending sync" indicator
      setPendingCheckins(prev => {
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
      const confirmedLocations = new Set(realCheckins.map(c => c.location));
      setOptimisticCheckins(prev => 
        prev.filter(opt => !confirmedLocations.has(opt.location))
      );
    }
  }, [realCheckins]);

  return {
    checkins: allCheckins,
    progress,
    checkIn: optimisticCheckIn,
    isCheckinPending: (location: string) => pendingCheckins.has(location),
    hasPendingCheckins: pendingCheckins.size > 0,
  };
}
