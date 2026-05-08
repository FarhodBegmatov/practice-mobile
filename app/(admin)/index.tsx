import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform, StatusBar, ScrollView, RefreshControl, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, Building2, GraduationCap, TrendingUp, Presentation } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';
import { useAuthStore } from '../../src/store/useAuthStore';

const { width } = Dimensions.get('window');

interface DashboardStats {
  totals: {
    faculties: number;
    departments: number;
    groups: number;
    students: number;
    supervisors: number;
  };
  attendance: {
    today_percentage: number;
  };
}

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const response = await api.get('/org-admin/statistics/overview');
      if (response.data?.status) {
        setStats(response.data.data);
      }
    } catch (e) {
      console.error('Failed to fetch org stats', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  interface StatBlockProps {
    icon: any;
    title: string;
    value: number | string;
    color: string;
    gradient: [string, string];
    onPress: () => void;
  }

  const StatBlock = ({ icon: Icon, title, value, color, gradient, onPress }: StatBlockProps) => (
    <TouchableOpacity style={styles.statWrapper} activeOpacity={0.8} onPress={onPress}>
      <LinearGradient colors={gradient} style={styles.statCard}>
        <View style={styles.statIconBox}>
          <Icon size={24} color={color} />
        </View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#5B21B6', '#7C3AED']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.welcomeSubtitle}>Tashkilot Admini</Text>
                <Text style={styles.welcomeTitle}>Salom, {user?.name?.split(' ')[0]}!</Text>
                <Text style={styles.orgName}>{user?.organization?.name}</Text>
              </View>
              <TouchableOpacity 
                style={styles.profileIcon}
                onPress={() => router.push('/profile-edit')}
                activeOpacity={0.7}
              >
                <Users size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" />}
      >
        <Text style={styles.sectionTitle}>Umumiy Statistika</Text>
        
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
        ) : (
          <View style={styles.statsGrid}>
            <StatBlock 
              icon={Building2} title="Fakultetlar" 
              value={stats?.totals?.faculties || 0} 
              color="#3B82F6" gradient={['#EFF6FF', '#DBEAFE']} 
              onPress={() => router.push('/(admin)/faculties')}
            />
            <StatBlock 
              icon={Presentation} title="Kafedralar" 
              value={stats?.totals?.departments || 0} 
              color="#F59E0B" gradient={['#FFFBEB', '#FEF3C7']} 
              onPress={() => router.push('/(admin)/departments')}
            />
            <StatBlock 
              icon={Users} title="Guruhlar" 
              value={stats?.totals?.groups || 0} 
              color="#10B981" gradient={['#ECFDF5', '#D1FAE5']} 
              onPress={() => router.push('/(admin)/groups')}
            />
            <StatBlock 
              icon={GraduationCap} title="Talabalar" 
              value={stats?.totals?.students || 0} 
              color="#8B5CF6" gradient={['#F5F3FF', '#EDE9FE']} 
              onPress={() => router.push('/(admin)/students')}
            />
            <StatBlock 
              icon={Users} title="O'qituvchilar" 
              value={stats?.totals?.supervisors || 0} 
              color="#EF4444" gradient={['#FEF2F2', '#FEE2E2']} 
              onPress={() => router.push('/(admin)/supervisors')}
            />
            <StatBlock 
              icon={TrendingUp} title="Davomat (%)" 
              value={stats?.attendance?.today_percentage || 0} 
              color="#06B6D4" gradient={['#ECFEFF', '#CFFAFE']} 
              onPress={() => router.push('/(admin)/org-monitoring')}
            />
          </View>
        )}
        
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 10 : 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerContent: { paddingHorizontal: 24, paddingVertical: 10 },
  welcomeSubtitle: { color: '#DDD6FE', fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold', marginTop: 4 },
  orgName: { color: '#A78BFA', fontSize: 14, fontWeight: '600', marginTop: 8 },
  profileIcon: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, padding: 10 },
  
  content: { flex: 1, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginTop: 24, marginBottom: 16, paddingHorizontal: 4 },
  
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statWrapper: { width: (width - 56) / 2, marginBottom: 16 },
  statCard: { borderRadius: 24, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  statIconBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontSize: 28, fontWeight: '900', color: '#1E293B' },
  statTitle: { fontSize: 12, color: '#64748B', fontWeight: '700', marginTop: 4, textAlign: 'center' },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 }
});
