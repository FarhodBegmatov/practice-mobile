import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, ChevronRight, UserCheck, CalendarDays } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function SupervisorDashboard() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const { user } = useAuthStore();

  const fetchGroups = useCallback(async () => {
    try {
      const response = await api.get('/admin/groups');
      if (response.data?.status) {
        setGroups(response.data.data.data ?? response.data.data);
      }
    } catch (e) {
      console.error('Failed to fetch groups', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGroups();
  };

  const renderGroupCard = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.groupCard}
      activeOpacity={0.8}
      onPress={() => router.push({ pathname: '/(supervisor)/monitoring', params: { groupId: item.id, groupName: item.name } })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Users size={20} color="#10B981" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupSub}>Jami kunlar: {item.total_days} kun</Text>
        </View>
        <ChevronRight size={20} color="#CBD5E1" />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.statBox}>
          <CalendarDays size={14} color="#64748B" />
          <Text style={styles.statText}>Boshlanish: {item.start_date || 'Noma\'lum'}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#065F46', '#10B981']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <Text style={styles.welcomeSubtitle}>Ustoz Paneli</Text>
            <Text style={styles.welcomeTitle}>Xush kelibsiz, {user?.name?.split(' ')[0]}!</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Sizning Guruhlaringiz</Text>
        
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#10B981" />
          </View>
        ) : groups.length === 0 ? (
          <View style={styles.centered}>
            <Users size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Sizga biriktirilgan guruhlar yo'q</Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(item: any) => item.id.toString()}
            renderItem={renderGroupCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />}
          />
        )}
      </View>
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
  welcomeSubtitle: { color: '#D1FAE5', fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold', marginTop: 4 },
  
  content: { flex: 1, paddingHorizontal: 24, marginTop: -20 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 16 },
  
  listContent: { paddingBottom: 100 },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' },
  groupName: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  groupSub: { fontSize: 12, color: '#64748B', marginTop: 4, fontWeight: '600' },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
  statBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  statText: { fontSize: 11, color: '#475569', fontWeight: '700', marginLeft: 6 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 }
});
