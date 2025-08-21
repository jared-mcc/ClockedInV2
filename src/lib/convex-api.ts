// Manually define the API for better compatibility
export const api = {
  clock: {
    clockIn: "clock:clockIn" as any,
    clockOut: "clock:clockOut" as any,
    getLastClockEvent: "clock:getLastClockEvent" as any,
    getAllActiveUsers: "clock:getAllActiveUsers" as any,
  },
};
