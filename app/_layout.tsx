import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../src/store/useAuthStore';
import { View, ActivityIndicator } from 'react-native';
import { NotificationService } from '../src/services/NotificationService';

export default function RootLayout() {
  const { token, isLoading, restoreToken } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    restoreToken();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!token && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    } else if (token && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [token, isLoading, segments]);

  useEffect(() => {
    if (token) {
      // Register for push notifications
      NotificationService.registerForPushNotificationsAsync().then(pushToken => {
        if (pushToken) {
          NotificationService.updateServerPushToken(pushToken);
        }
      });

      // Handle notification clicks
      const subscription = NotificationService.addNotificationResponseListener(url => {
        router.push(url as any);
      });

      return () => subscription.remove();
    }
  }, [token]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return <Slot />;
}
