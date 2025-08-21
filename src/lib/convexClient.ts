// convexClient.ts
import { ConvexHttpClient } from "convex/browser";

// Use your Convex deployment URL from environment variables
const convex = new ConvexHttpClient(
  process.env.EXPO_PUBLIC_CONVEX_URL ||
    "https://animated-caribou-93.convex.cloud",
);

export default convex;
