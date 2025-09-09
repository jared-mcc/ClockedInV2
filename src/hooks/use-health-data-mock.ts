import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

interface HealthData {
  steps: number;
  distance: number; // in meters (estimated from steps)
}

interface UseHealthDataReturn {
  isAvailable: boolean;
  hasPermission: boolean;
  requestPermission: () => Promise<boolean>;
  getHealthDataForPeriod: (
    startDate: Date,
    endDate: Date,
  ) => Promise<HealthData>;
  error: string | null;
}

// Temporary mock implementation that works without crashing
// This simulates step tracking until we can rebuild with proper expo-sensors
export const useHealthData = (): UseHealthDataReturn => {
  const [hasPermission, setHasPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Always available for mock
  const isAvailable = true;

  const requestPermission = useCallback(async (): Promise<boolean> => {
    console.log("🏃‍♂️ Using mock step tracking (no crashes)");
    
    // Simulate permission being granted immediately
    setTimeout(() => {
      setHasPermission(true);
      setError(null);
      console.log("✅ Mock permission granted!");
    }, 500);
    
    return true;
  }, []);

  const getHealthDataForPeriod = useCallback(
    async (startDate: Date, endDate: Date): Promise<HealthData> => {
      if (!hasPermission) {
        throw new Error("Permission not granted");
      }

      // Generate realistic mock data based on time period
      const durationHours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
      const baseStepsPerHour = 200 + Math.random() * 600; // 200-800 steps per hour
      const steps = Math.floor(durationHours * baseStepsPerHour);
      const distance = steps * 0.762; // Average step length in meters

      console.log(`📊 Mock health data: ${steps} steps, ${distance.toFixed(1)}m over ${durationHours.toFixed(1)}h`);

      return {
        steps,
        distance,
      };
    },
    [hasPermission],
  );

  return {
    isAvailable,
    hasPermission,
    requestPermission,
    getHealthDataForPeriod,
    error,
  };
};
