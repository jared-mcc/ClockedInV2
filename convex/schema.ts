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
});
