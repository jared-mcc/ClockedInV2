import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

// Import react-native-health with proper error handling
let AppleHealthKit: any = null;
if (Platform.OS === "ios") {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const healthModule = require("react-native-health");
    AppleHealthKit = healthModule.default || healthModule;
    
    // Log successful load for debugging
    if (AppleHealthKit && AppleHealthKit.isAvailable) {
      console.log("✅ HealthKit module loaded successfully");
    } else {
      console.warn("⚠️ HealthKit module loaded but functions not available");
    }
  } catch (error) {
    console.warn(
      "react-native-health not available (this is expected in simulator):",
      error,
    );
  }
}

interface HealthData {
  steps: number;
  distance: number; // in meters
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

// Load health kit module
const getHealthKitModule = () => {
  return AppleHealthKit;
};

const checkHealthAvailability = (
  AppleHealthKit: any,
  setIsAvailable: (value: boolean) => void,
  setError: (error: string | null) => void,
) => {
  if (Platform.OS !== "ios") {
    setError("Health data is only available on iOS");
    setIsAvailable(false);
    return;
  }

  if (!AppleHealthKit) {
    setError("Health data is not available in this environment (simulator)");
    setIsAvailable(false);
    return;
  }

  try {
    // Check if the native module is available
    if (
      !AppleHealthKit.isAvailable ||
      typeof AppleHealthKit.isAvailable !== "function"
    ) {
      setError("Health data is not available on this device/simulator");
      setIsAvailable(false);
      return;
    }

    AppleHealthKit.isAvailable((err: any, results: any) => {
      if (err) {
        setError("Health data is not available");
        setIsAvailable(false);
        return;
      }
      setIsAvailable(!!results);
      setError(null);
    });
  } catch {
    setError("Health data is not available on this device/simulator");
    setIsAvailable(false);
    // Don't log the error as it's expected in simulator
  }
};

const getHealthDataFromKit = (
  AppleHealthKit: any,
  options: any,
): Promise<{ steps: number; distance: number }> => {
  return new Promise((resolve, reject) => {
    AppleHealthKit.getStepCount(options, (error: string, results: any) => {
      if (error) {
        reject(new Error("Failed to fetch steps data"));
        return;
      }

      const steps = results?.value || 0;

      AppleHealthKit.getDistanceWalkingRunning(
        options,
        (distanceError: string, distanceResults: any) => {
          if (distanceError) {
            reject(new Error("Failed to fetch distance data"));
            return;
          }

          const distance = distanceResults?.value || 0;

          resolve({
            steps: Math.round(steps),
            distance: Math.round(distance * 1000), // Convert km to meters
          });
        },
      );
    });
  });
};

const useHealthPermissions = (AppleHealthKit: any) => {
  return useMemo(
    () => ({
      permissions: {
        read: AppleHealthKit
          ? [
              AppleHealthKit.Constants?.Permissions?.Steps,
              AppleHealthKit.Constants?.Permissions?.DistanceWalkingRunning,
            ].filter(Boolean)
          : [],
        write: [],
      },
    }),
    [AppleHealthKit],
  );
};

const useHealthAvailability = (AppleHealthKit: any) => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkAvailability = useCallback(() => {
    checkHealthAvailability(AppleHealthKit, setIsAvailable, setError);
  }, [AppleHealthKit]);

  useEffect(() => {
    checkAvailability();
  }, [checkAvailability]);

  return { isAvailable, error, setError };
};

export const useHealthData = (): UseHealthDataReturn => {
  // Get health kit module on each render to ensure it's available
  const AppleHealthKit = useMemo(() => getHealthKitModule(), []);

  const { isAvailable, error, setError } =
    useHealthAvailability(AppleHealthKit);
  const [hasPermission, setHasPermission] = useState(false);
  const permissions = useHealthPermissions(AppleHealthKit);

  const requestPermission = useCallback((): Promise<boolean> => {
    console.log("🚀 Starting health permission request...");
    
    if (!isAvailable || !AppleHealthKit) {
      console.warn("❌ Health not available:", { isAvailable, hasAppleHealthKit: !!AppleHealthKit });
      setError("Health data is not available on this device");
      return Promise.resolve(false);
    }

    if (!AppleHealthKit.initHealthKit) {
      console.warn("❌ initHealthKit function not available");
      setError("Health initialization function not available");
      return Promise.resolve(false);
    }

    console.log("📋 Using permissions:", permissions);

    return new Promise((resolve) => {
      try {
        AppleHealthKit.initHealthKit(permissions as any, (initError: string) => {
          console.log("🔄 Health permission callback:", { initError });
          
          if (initError) {
            console.warn("❌ Health permission denied:", initError);
            setError("Health permission denied");
            setHasPermission(false);
            resolve(false);
          } else {
            console.log("✅ Health permission granted!");
            setHasPermission(true);
            setError(null);
            resolve(true);
          }
        });
      } catch (error) {
        console.error("💥 Error during health permission request:", error);
        setError("Error requesting health permissions");
        setHasPermission(false);
        resolve(false);
      }
    });
  }, [isAvailable, permissions, setError, AppleHealthKit]);

  const getHealthDataForPeriod = useCallback(
    (startDate: Date, endDate: Date): Promise<HealthData> => {
      if (!hasPermission || !AppleHealthKit) {
        return Promise.reject(new Error("Health permission not granted"));
      }

      const options = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      return getHealthDataFromKit(AppleHealthKit, options);
    },
    [hasPermission, AppleHealthKit],
  );

  return {
    isAvailable,
    hasPermission,
    requestPermission,
    getHealthDataForPeriod,
    error,
  };
};
