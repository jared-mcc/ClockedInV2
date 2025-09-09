import { useCallback, useEffect, useState } from "react";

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

// Simple fallback implementation that simulates step tracking
// This is a temporary solution until we can rebuild with proper native modules
export const useHealthData = (): UseHealthDataReturn => {
  const [hasPermission, setHasPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAvailable = true; // Always available for fallback

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      console.log("🏃‍♂️ Using simple step tracking fallback");
      setHasPermission(true);
      setError(null);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      return false;
    }
  }, []);

  const getHealthDataForPeriod = useCallback(
    async (startDate: Date, endDate: Date): Promise<HealthData> => {
      if (!hasPermission) {
        throw new Error("Permission not granted");
      }

      try {
        // Simple simulation: estimate steps based on time duration
        // This is just a placeholder until we get real pedometer working
        const durationHours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
        const estimatedSteps = Math.floor(durationHours * 500); // ~500 steps per hour as rough estimate
        const estimatedDistance = estimatedSteps * 0.75; // ~0.75 meters per step

        return {
          steps: estimatedSteps,
          distance: estimatedDistance,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        throw err;
      }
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
