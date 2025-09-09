import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Location check-ins for scavenger hunt
  locationCheckins: defineTable({
    userId: v.string(),
    location: v.string(), // Location name where user checked in
    timestamp: v.number(),
    nfcTag: v.optional(v.string()), // NFC tag ID for verification
  })
    .index("by_user", ["userId"])
    .index("by_user_location", ["userId", "location"])
    .index("by_timestamp", ["timestamp"]),

  // Zoo visit sessions with fitness tracking
  zooSessions: defineTable({
    userId: v.string(),
    startTime: v.number(), // Unix timestamp when session started
    endTime: v.optional(v.number()), // Unix timestamp when session ended
    steps: v.number(), // Total steps during session
    distance: v.number(), // Total distance in meters
    checkinsCount: v.number(), // Number of locations checked in during session
    isActive: v.boolean(), // Whether session is currently active
    date: v.string(), // YYYY-MM-DD for easy daily queries
  })
    .index("by_user", ["userId"])
    .index("by_user_date", ["userId", "date"])
    .index("by_active", ["isActive"])
    .index("by_date", ["date"]),
});
