import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";

import { api } from "../../convex/_generated/api";
import { useHealthData } from "./use-health-data-real-steps";

interface ZooSession {
  _id?: string;
  userId: string;
  startTime: number;
  endTime?: number;
  steps: number;
  distance: number;
  checkinsCount: number;
  isActive: boolean;
  date: string;
}

interface UseZooSessionReturn {
  activeSession: ZooSession | null;
  isSessionActive: boolean;
  startSession: () => Promise<void>;
  updateSession: (checkinsCount: number) => Promise<void>;
  endSession: () => Promise<void>;
  sessionStats: {
    steps: number;
    distance: number;
    duration: number; // in minutes
    checkinsCount: number;
  } | null;
  error: string | null;
  healthPermissionNeeded: boolean;
  requestHealthPermission: () => Promise<boolean>;
}

const USER_ID = "demo-user"; // Replace with actual user ID logic

export const useZooSession = (): UseZooSessionReturn => {
  const [error, setError] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
  
  // Health data hook
  const {
    isAvailable: isHealthAvailable,
    hasPermission: hasHealthPermission,
    requestPermission: requestHealthPermission,
    getHealthDataForPeriod,
    error: healthError,
  } = useHealthData();

  // Convex mutations and queries
  const startSessionMutation = useMutation(api.fitness.startZooSession);
  const updateSessionMutation = useMutation(api.fitness.updateZooSession);
  const endSessionMutation = useMutation(api.fitness.endZooSession);
  const activeSession = useQuery(api.fitness.getActiveSession, {
    userId: USER_ID,
  });

  // Update error state from health hook
  useEffect(() => {
    if (healthError && isHealthAvailable) {
      setError(healthError);
    }
  }, [healthError, isHealthAvailable]);

  // Calculate session stats
  const sessionStats = activeSession
    ? {
        steps: activeSession.steps,
        distance: activeSession.distance,
        duration: sessionStartTime
          ? Math.floor((Date.now() - sessionStartTime.getTime()) / 1000 / 60)
          : 0,
        checkinsCount: activeSession.checkinsCount,
      }
    : null;

  const startSession = useCallback(async () => {
    try {
      setError(null);
      const now = Date.now();
      setSessionStartTime(new Date(now));
      
      await startSessionMutation({
        userId: USER_ID,
        startTime: now,
      });
    } catch (err) {
      setError("Failed to start zoo session");
      console.error("Start session error:", err);
    }
  }, [startSessionMutation]);

  const updateSession = useCallback(
    async (checkinsCount: number) => {
      if (!activeSession || !hasHealthPermission) {
        return;
      }

      try {
        setError(null);
        const sessionStart = new Date(activeSession.startTime);
        const now = new Date();
        
        // Get health data for current session
        const healthData = await getHealthDataForPeriod(sessionStart, now);
        
        await updateSessionMutation({
          userId: USER_ID,
          steps: healthData.steps,
          distance: healthData.distance,
          checkinsCount,
        });
      } catch (err) {
        setError("Failed to update session with health data");
        console.error("Update session error:", err);
      }
    },
    [activeSession, hasHealthPermission, getHealthDataForPeriod, updateSessionMutation],
  );

  const endSession = useCallback(async () => {
    if (!activeSession) {
      return;
    }

    try {
      setError(null);
      const now = Date.now();
      const sessionStart = new Date(activeSession.startTime);
      const sessionEnd = new Date(now);
      
      let finalSteps = activeSession.steps;
      let finalDistance = activeSession.distance;
      
      // Get final health data if permission is available
      if (hasHealthPermission) {
        try {
          const healthData = await getHealthDataForPeriod(sessionStart, sessionEnd);
          finalSteps = healthData.steps;
          finalDistance = healthData.distance;
        } catch (healthErr) {
          console.warn("Could not get final health data:", healthErr);
        }
      }
      
      await endSessionMutation({
        userId: USER_ID,
        endTime: now,
        finalSteps,
        finalDistance,
        finalCheckinsCount: activeSession.checkinsCount,
      });
      
      setSessionStartTime(null);
    } catch (err) {
      setError("Failed to end zoo session");
      console.error("End session error:", err);
    }
  }, [activeSession, hasHealthPermission, getHealthDataForPeriod, endSessionMutation]);

  // Auto-cleanup: End session at end of day
  useEffect(() => {
    if (!activeSession) return;

    const now = new Date();
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    
    const timeUntilEndOfDay = endOfDay.getTime() - now.getTime();
    
    const timer = setTimeout(() => {
      endSession();
    }, timeUntilEndOfDay);

    return () => clearTimeout(timer);
  }, [activeSession, endSession]);

  // Auto-update steps every 30 seconds during active session
  useEffect(() => {
    if (!activeSession?.isActive || !hasHealthPermission || !sessionStartTime) {
      return;
    }

    const updateSteps = async () => {
      try {
        const now = new Date();
        const healthData = await getHealthDataForPeriod(sessionStartTime, now);
        
        // Update Convex database with latest step data
        await updateSessionMutation({
          userId: USER_ID,
          steps: healthData.steps,
          distance: healthData.distance,
          checkinsCount: activeSession.checkinsCount, // Keep existing checkin count
        });
        
        console.log(`📊 Auto-updated steps: ${healthData.steps}, distance: ${healthData.distance.toFixed(1)}m`);
      } catch (error) {
        console.warn("Failed to auto-update steps:", error);
      }
    };

    // Update immediately, then every 30 seconds
    updateSteps();
    const interval = setInterval(updateSteps, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [
    activeSession?.isActive,
    activeSession?.checkinsCount,
    hasHealthPermission,
    sessionStartTime,
    getHealthDataForPeriod,
    updateSessionMutation,
  ]);

  return {
    activeSession: activeSession || null,
    isSessionActive: !!activeSession?.isActive,
    startSession,
    updateSession,
    endSession,
    sessionStats,
    error,
    healthPermissionNeeded: isHealthAvailable && !hasHealthPermission,
    requestHealthPermission,
  };
};
