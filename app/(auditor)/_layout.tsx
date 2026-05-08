import { Tabs } from 'expo-router';
import { LayoutDashboard, Users, User } from 'lucide-react-native';
import { StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminTabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#7C3AED', // Violet for Admin
        tabBarInactiveTintColor: '#94A3B8',
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarStyle: {
          ...styles.tabBar,
          height: Platform.OS === 'ios' ? 88 : 75 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom + 5 : 15,
          paddingTop: 12,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Statistika',
          tabBarIcon: ({ color }) => <LayoutDashboard size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: 'Guruhlar',
          tabBarIcon: ({ color }) => <Users size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="monitoring"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="faculties"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="departments"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="supervisors"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="org-monitoring"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="faculty-monitoring"
        options={{
          href: null,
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
    position: 'absolute',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 4,
  },
});
