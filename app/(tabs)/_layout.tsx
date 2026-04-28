import { Tabs } from 'expo-router';
import { Home, CalendarCheck, User, ClipboardList, Bell } from 'lucide-react-native';
import { StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarStyle: {
          ...styles.tabBar,
          height: Platform.OS === 'ios' ? 88 : 75 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom + 5 : 15,
          paddingTop: 12,
        },
        headerShown: false, // Custom headers are used in screens
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Asosiy',
          tabBarIcon: ({ color }) => <Home size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Davomat',
          tabBarIcon: ({ color }) => <CalendarCheck size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Vazifalar',
          tabBarIcon: ({ color }) => <ClipboardList size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Xabarlar',
          tabBarIcon: ({ color }) => <Bell size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color }) => <User size={26} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    position: 'absolute', // Floating effect support
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 4,
  },
  header: {
    backgroundColor: '#ffffff',
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: {
    fontWeight: 'bold',
    color: '#1f2937',
  }
});

