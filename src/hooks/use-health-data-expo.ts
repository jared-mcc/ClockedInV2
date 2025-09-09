import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

// Safely import Pedometer with extensive debugging
let Pedometer: any = null;
let isPedometerAvailable = false;

console.log("🔍 STARTING EXPO-SENSORS IMPORT DEBUG");

try {
  console.log("🔍 Step 1: Attempting to require expo-sensors...");
  const expoSensors = require("expo-sensors");
  console.log("🔍 Step 2: expo-sensors module:", typeof expoSensors, Object.keys(expoSensors));
  
  if (expoSensors.Pedometer) {
    Pedometer = expoSensors.Pedometer;
    console.log("🔍 Step 3: Pedometer found:", typeof Pedometer, Object.keys(Pedometer));
    isPedometerAvailable = true;
    console.log("✅ Expo Pedometer module loaded successfully");
  } else {
    console.error("❌ Pedometer not found in expo-sensors");
    console.log("🔍 Available in expo-sensors:", Object.keys(expoSensors));
  }
} catch (error) {
  console.error("❌ Failed to load expo-sensors:", error);
  console.error("❌ Error stack:", error instanceof Error ? error.stack : "No stack");
  isPedometerAvailable = false;
}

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

// Expo Pedometer implementation - works with EAS builds and React Native 0.76+
export const useHealthData = (): UseHealthDataReturn => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if pedometer is available
  useEffect(() => {
    const checkAvailability = async () => {
      console.log("🔍 Checking Expo Pedometer availability...");
      
      if (!isPedometerAvailable || !Pedometer) {
        console.log("📱 Expo Pedometer module not available in this build");
        setError("Pedometer module not available - rebuild with expo-sensors required");
        setIsAvailable(false);
        return;
      }
      
      if (Platform.OS !== "ios" && Platform.OS !== "android") {
        setError("Pedometer is only available on iOS and Android");
        setIsAvailable(false);
        return;
      }

      try {
        const available = await Pedometer.isAvailableAsync();
        console.log("📱 Pedometer available:", available);
        setIsAvailable(available);
        setError(null);
      } catch (err) {
        console.warn("❌ Error checking pedometer availability:", err);
        setError("Error checking pedometer availability");
        setIsAvailable(false);
      }
    };

    checkAvailability();
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    console.log("🚀 Starting pedometer permission request...");
    console.log("🔍 DEBUG: isPedometerAvailable:", isPedometerAvailable);
    console.log("🔍 DEBUG: Pedometer object:", !!Pedometer);
    console.log("🔍 DEBUG: isAvailable state:", isAvailable);
    
    if (!isPedometerAvailable || !Pedometer) {
      console.warn("❌ Pedometer module not available");
      setError("Pedometer module not available - rebuild with expo-sensors required");
      return false;
    }
    
    if (!isAvailable) {
      console.warn("❌ Pedometer not available");
      setError("Pedometer is not available on this device");
      return false;
    }

    try {
      console.log("🔍 DEBUG: About to call requestPermissionsAsync");
      console.log("🔍 DEBUG: Pedometer.requestPermissionsAsync type:", typeof Pedometer.requestPermissionsAsync);
      
      // First try to get current permissions
      if (Pedometer.getPermissionsAsync) {
        console.log("� DEBUG: Checking current permissions first...");
        const currentPerms = await Pedometer.getPermissionsAsync();
        console.log("🔍 DEBUG: Current permissions:", currentPerms);
        
        if (currentPerms.status === "granted") {
          console.log("✅ Permission already granted!");
          setHasPermission(true);
          setError(null);
          return true;
        }
      }
      
      console.log("🔍 DEBUG: Requesting new permissions...");
      const result = await Pedometer.requestPermissionsAsync();
      console.log("🔍 DEBUG: Permission result:", result);
      
      const { status } = result;
      console.log("📋 Permission status:", status);
      
      if (status === "granted") {
        console.log("✅ Pedometer permission granted!");
        setHasPermission(true);
        setError(null);
        return true;
      } else {
        console.warn("❌ Pedometer permission denied:", status);
        setError("Pedometer permission denied");
        setHasPermission(false);
        return false;
      }
    } catch (err) {
      console.error("💥 Error requesting pedometer permissions:", err);
      console.error("💥 Error type:", typeof err);
      console.error("💥 Error constructor:", err?.constructor?.name);
      console.error("💥 Error message:", err instanceof Error ? err.message : String(err));
      console.error("� Error stack:", err instanceof Error ? err.stack : "No stack");
      
      setError(`Permission error: ${err instanceof Error ? err.message : String(err)}`);
      setHasPermission(false);
      return false;
    }
  }, [isAvailable]);

  const getHealthDataForPeriod = useCallback(
    async (startDate: Date, endDate: Date): Promise<HealthData> => {
      console.log("📊 Getting step data for period:", { startDate, endDate });
      
      if (!hasPermission) {
        throw new Error("Pedometer permission not granted");
      }

      try {
        const result = await Pedometer.getStepCountAsync(startDate, endDate);
        console.log("👣 Step count result:", result);
        
        const steps = result.steps;
        // Estimate distance: average step length is about 0.762 meters
        const distance = Math.round(steps * 0.762);
        
        console.log("📈 Calculated health data:", { steps, distance });
        
        return {
          steps,
          distance,
        };
      } catch (err) {
        console.error("💥 Error getting step count:", err);
        throw new Error("Failed to fetch step data");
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
