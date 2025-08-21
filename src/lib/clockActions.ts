import convex from "@/lib/convexClient";

import { api } from "./convex-api";

// Replace this with real user ID logic as needed
const USER_ID = "demo-user";

export async function clockIn() {
  await convex.mutation(api.clock.clockIn, { userId: USER_ID });
}

export async function clockOut() {
  await convex.mutation(api.clock.clockOut, { userId: USER_ID });
}

export async function getLastClockEvent() {
  return await convex.query(api.clock.getLastClockEvent, { userId: USER_ID });
}
