import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Start a new zoo session
export const startZooSession = mutation({
  args: { 
    userId: v.string(),
    startTime: v.number(),
  },
  handler: async (ctx, args) => {
    // Check if user already has an active session
    const existingSession = await ctx.db
      .query("zooSessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (existingSession) {
      // End the existing session first
      await ctx.db.patch(existingSession._id, {
        isActive: false,
        endTime: args.startTime,
      });
    }

    // Create new session
    const date = new Date(args.startTime).toISOString().split('T')[0]; // YYYY-MM-DD
    
    const sessionId = await ctx.db.insert("zooSessions", {
      userId: args.userId,
      startTime: args.startTime,
      steps: 0,
      distance: 0,
      checkinsCount: 0,
      isActive: true,
      date,
    });

    return sessionId;
  },
});

// Update session with current health data
export const updateZooSession = mutation({
  args: {
    userId: v.string(),
    steps: v.number(),
    distance: v.number(),
    checkinsCount: v.number(),
  },
  handler: async (ctx, args) => {
    const activeSession = await ctx.db
      .query("zooSessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (!activeSession) {
      throw new Error("No active session found for user");
    }

    await ctx.db.patch(activeSession._id, {
      steps: args.steps,
      distance: args.distance,
      checkinsCount: args.checkinsCount,
    });

    return activeSession._id;
  },
});

// End the current zoo session
export const endZooSession = mutation({
  args: {
    userId: v.string(),
    endTime: v.number(),
    finalSteps: v.number(),
    finalDistance: v.number(),
    finalCheckinsCount: v.number(),
  },
  handler: async (ctx, args) => {
    const activeSession = await ctx.db
      .query("zooSessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (!activeSession) {
      throw new Error("No active session found for user");
    }

    await ctx.db.patch(activeSession._id, {
      endTime: args.endTime,
      steps: args.finalSteps,
      distance: args.finalDistance,
      checkinsCount: args.finalCheckinsCount,
      isActive: false,
    });

    return activeSession._id;
  },
});

// Get user's active session
export const getActiveSession = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("zooSessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();
  },
});

// Get user's session history
export const getUserSessions = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("zooSessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(10); // Last 10 sessions
  },
});

// Get fitness leaderboards
export const getFitnessLeaderboard = query({
  args: { 
    date: v.optional(v.string()), // YYYY-MM-DD, defaults to today
    metric: v.union(v.literal("steps"), v.literal("distance"), v.literal("checkins"), v.literal("explorer_score")),
  },
  handler: async (ctx, args) => {
    const today = args.date || new Date().toISOString().split('T')[0];
    
    const sessions = await ctx.db
      .query("zooSessions")
      .withIndex("by_date", (q) => q.eq("date", today))
      .filter((q) => q.eq(q.field("isActive"), false)) // Only completed sessions
      .collect();

    // Group by user and calculate metrics
    const userMetrics = new Map<string, {
      userId: string;
      steps: number;
      distance: number;
      checkins: number;
      explorerScore: number;
    }>();

    sessions.forEach(session => {
      const existing = userMetrics.get(session.userId) || {
        userId: session.userId,
        steps: 0,
        distance: 0,
        checkins: 0,
        explorerScore: 0,
      };

      existing.steps = Math.max(existing.steps, session.steps);
      existing.distance = Math.max(existing.distance, session.distance);
      existing.checkins = Math.max(existing.checkins, session.checkinsCount);
      existing.explorerScore = Math.max(existing.explorerScore, session.steps * session.checkinsCount);

      userMetrics.set(session.userId, existing);
    });

    // Sort by requested metric
    const sortedUsers = Array.from(userMetrics.values()).sort((a, b) => {
      switch (args.metric) {
        case "steps":
          return b.steps - a.steps;
        case "distance":
          return b.distance - a.distance;
        case "checkins":
          return b.checkins - a.checkins;
        case "explorer_score":
          return b.explorerScore - a.explorerScore;
        default:
          return 0;
      }
    });

    return sortedUsers.slice(0, 10); // Top 10
  },
});

// Daily cleanup - end sessions that are still active at end of day
export const cleanupExpiredSessions = mutation({
  args: { 
    endOfDayTimestamp: v.number(),
  },
  handler: async (ctx, args) => {
    const expiredSessions = await ctx.db
      .query("zooSessions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .filter((q) => q.lt(q.field("startTime"), args.endOfDayTimestamp - (12 * 60 * 60 * 1000))) // Started more than 12 hours ago
      .collect();

    for (const session of expiredSessions) {
      await ctx.db.patch(session._id, {
        isActive: false,
        endTime: args.endOfDayTimestamp,
      });
    }

    return expiredSessions.length;
  },
});
