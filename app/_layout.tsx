import '../src/utils/polyfills';
import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../src/store/useAuthStore';
import { View, ActivityIndicator } from 'react-native';
import { NotificationService } from '../src/services/NotificationService';

export default function RootLayout() {
  const { token, user, isLoading, restoreToken } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    restoreToken();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    // setTimeout 0 is used to ensure the navigation happens AFTER the layout is mounted
    const timeout = setTimeout(() => {
      const inAuthGroup = segments[0] === '(auth)';

      if ((!token || !user) && !inAuthGroup) {
        router.replace('/(auth)/sign-in');
      } else if (token && user) {
        const isGlobalScreen = ['profile-edit', 'notifications'].includes(segments[0]);
        if (!isGlobalScreen) {
          if (user.role === 'admin') {
            if (segments[0] !== '(admin)') router.replace('/(admin)');
          } else if (user.role === 'auditor') {
            if (segments[0] !== '(auditor)') router.replace('/(auditor)');
          } else if (user.role === 'supervisor') {
            if (segments[0] !== '(supervisor)') router.replace('/(supervisor)');
          } else {
            if (segments[0] !== '(tabs)') router.replace('/(tabs)');
          }
        }
      }
    }, 0);

    return () => clearTimeout(timeout);
  }, [token, user, isLoading, segments]);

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
