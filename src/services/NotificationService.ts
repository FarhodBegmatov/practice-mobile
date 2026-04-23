import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import axios from '../api/axios';

/**
 * NOTE: expo-notifications (SDK 53+) is not supported in Expo Go.
 * We are using a mocked version here to prevent the app from crashing.
 * When you switch to a Development Build, you can re-enable the real library.
 */

export class NotificationService {
  static async registerForPushNotificationsAsync(): Promise<string | undefined> {
    console.log('[NotificationService] Registration skipped (Not supported in Expo Go SDK 53+)');
    return undefined;
  }

  static async updateServerPushToken(token: string) {
    console.log('[NotificationService] Server update skipped');
  }

  static addNotificationResponseListener(callback: (url: string) => void) {
    console.log('[NotificationService] Listener skipped');
    return { remove: () => {} };
  }
}
