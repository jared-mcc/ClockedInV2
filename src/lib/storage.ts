import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StoredCheckin {
  _id: string;
  userId: string;
  location: string;
  timestamp: number;
  nfcTag?: string;
  synced: boolean;
}

const STORAGE_KEYS = {
  CHECKINS: 'zoo_checkins',
  PENDING_SYNC: 'pending_sync_checkins',
} as const;

export class CheckinStorage {
  // Save checkin locally
  static async saveCheckin(checkin: StoredCheckin): Promise<void> {
    try {
      const existingCheckins = await this.getStoredCheckins();
      const updatedCheckins = [checkin, ...existingCheckins.filter(c => c.location !== checkin.location)];
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.CHECKINS,
        JSON.stringify(updatedCheckins)
      );
    } catch (error) {
      console.error('Failed to save checkin locally:', error);
    }
  }

  // Get all locally stored checkins
  static async getStoredCheckins(): Promise<StoredCheckin[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.CHECKINS);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load stored checkins:', error);
      return [];
    }
  }

  // Add to pending sync queue
  static async addToPendingSync(checkin: StoredCheckin): Promise<void> {
    try {
      const pending = await this.getPendingSyncCheckins();
      const updated = [checkin, ...pending.filter(c => c.location !== checkin.location)];
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.PENDING_SYNC,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Failed to add to pending sync:', error);
    }
  }

  // Get pending sync checkins
  static async getPendingSyncCheckins(): Promise<StoredCheckin[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_SYNC);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load pending sync checkins:', error);
      return [];
    }
  }

  // Remove from pending sync (after successful sync)
  static async removeFromPendingSync(location: string): Promise<void> {
    try {
      const pending = await this.getPendingSyncCheckins();
      const updated = pending.filter(c => c.location !== location);
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.PENDING_SYNC,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Failed to remove from pending sync:', error);
    }
  }

  // Mark checkin as synced
  static async markAsSynced(location: string): Promise<void> {
    try {
      const checkins = await this.getStoredCheckins();
      const updated = checkins.map(c => 
        c.location === location ? { ...c, synced: true } : c
      );
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.CHECKINS,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Failed to mark checkin as synced:', error);
    }
  }

  // Clear all stored data (for debugging)
  static async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.CHECKINS, STORAGE_KEYS.PENDING_SYNC]);
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }
}
