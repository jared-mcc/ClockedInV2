import AsyncStorage from "@react-native-async-storage/async-storage";

// Fallback to AsyncStorage for now due to MMKV compatibility issues
export const storage = {
  getString: (key: string): string | undefined => {
    // This is sync in the interface but async underneath
    // We'll handle this with a different approach - return undefined for sync access
    // Use getItem for async access instead
    try {
      // Check if storage is available
      if (typeof AsyncStorage !== 'undefined') {
        return undefined; // Force async usage
      }
      return undefined;
    } catch {
      return undefined;
    }
  },
  set: (key: string, value: string): void => {
    try {
      AsyncStorage.setItem(key, value);
    } catch {
      // Silent fail
    }
  },
  delete: (key: string): void => {
    try {
      AsyncStorage.removeItem(key);
    } catch {
      // Silent fail
    }
  },
};

// Async versions for proper AsyncStorage usage
export async function getItem<T>(key: string): Promise<T | null> {
  try {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function setItem<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Silent fail
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Silent fail
  }
}
