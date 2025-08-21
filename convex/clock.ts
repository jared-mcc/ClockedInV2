import { v } from "convex/values";

import { mutation, query } from "./_generated/server";

// All zoo locations for the scavenger hunt
export const ZOO_LOCATIONS = [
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

// Location display names
export const LOCATION_DISPLAY_NAMES: Record<string, string> = {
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

// Check in at a location
export const checkInAtLocation = mutation({
  args: {
    userId: v.string(),
    location: v.string(),
    nfcTag: v.optional(v.string()),
  },
  handler: async (ctx, { userId, location, nfcTag }) => {
    // Validate location
    if (!ZOO_LOCATIONS.includes(location as any)) {
      throw new Error(`Invalid location: ${location}`);
    }

    // Check if user has already checked in at this location
    const existingCheckin = await ctx.db
      .query("locationCheckins")
      .withIndex("by_user_location", (q) =>
        q.eq("userId", userId).eq("location", location),
      )
      .first();

    if (existingCheckin) {
      throw new Error(`Already checked in at ${LOCATION_DISPLAY_NAMES[location]}`);
    }

    // Create new check-in
    await ctx.db.insert("locationCheckins", {
      userId,
      location,
      timestamp: Date.now(),
      nfcTag,
    });

    return {
      success: true,
      location: LOCATION_DISPLAY_NAMES[location],
      message: `Checked in at ${LOCATION_DISPLAY_NAMES[location]}!`,
    };
  },
});

// Get all user's check-ins
export const getUserCheckins = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const checkins = await ctx.db
      .query("locationCheckins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return checkins.map((checkin) => ({
      ...checkin,
      displayName: LOCATION_DISPLAY_NAMES[checkin.location],
    }));
  },
});

// Get user's progress (how many locations visited)
export const getUserProgress = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const checkins = await ctx.db
      .query("locationCheckins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const visitedLocations = new Set(checkins.map((c) => c.location));
    
    return {
      visitedCount: visitedLocations.size,
      totalCount: ZOO_LOCATIONS.length,
      percentage: Math.round((visitedLocations.size / ZOO_LOCATIONS.length) * 100),
      visitedLocations: Array.from(visitedLocations),
      remainingLocations: ZOO_LOCATIONS.filter(loc => !visitedLocations.has(loc)),
    };
  },
});

// Get all users' progress for leaderboard
export const getAllUsersProgress = query({
  args: {},
  handler: async (ctx) => {
    const allCheckins = await ctx.db
      .query("locationCheckins")
      .collect();

    // Group by user
    const userStats: Record<string, {
      userId: string;
      visitedCount: number;
      lastCheckIn?: number;
      locations: string[];
    }> = {};

    for (const checkin of allCheckins) {
      if (!userStats[checkin.userId]) {
        userStats[checkin.userId] = {
          userId: checkin.userId,
          visitedCount: 0,
          locations: [],
        };
      }
      
      if (!userStats[checkin.userId].locations.includes(checkin.location)) {
        userStats[checkin.userId].locations.push(checkin.location);
        userStats[checkin.userId].visitedCount++;
      }
      
      if (!userStats[checkin.userId].lastCheckIn || 
          checkin.timestamp > userStats[checkin.userId].lastCheckIn!) {
        userStats[checkin.userId].lastCheckIn = checkin.timestamp;
      }
    }

    // Sort by visited count (descending), then by last check-in (ascending)
    return Object.values(userStats)
      .sort((a, b) => {
        if (a.visitedCount !== b.visitedCount) {
          return b.visitedCount - a.visitedCount;
        }
        return (a.lastCheckIn || 0) - (b.lastCheckIn || 0);
      })
      .map(user => ({
        ...user,
        percentage: Math.round((user.visitedCount / ZOO_LOCATIONS.length) * 100),
      }));
  },
});

// Clear all check-ins for a user (for testing purposes)
export const clearUserCheckins = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const userCheckins = await ctx.db
      .query("locationCheckins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Delete all checkins for this user
    for (const checkin of userCheckins) {
      await ctx.db.delete(checkin._id);
    }

    return {
      success: true,
      cleared: userCheckins.length,
      message: `Cleared ${userCheckins.length} check-ins`,
    };
  },
});
