import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, ChevronRight, CalendarDays, Search } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';

export default function AdminGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchGroups = useCallback(async () => {
    try {
      const response = await api.get('/admin/groups');
      if (response.data?.status) {
        setGroups(response.data.data);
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
      onPress={() => router.push({ pathname: '/(admin)/monitoring', params: { groupId: item.id, groupName: item.name } })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Users size={20} color="#7C3AED" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupSub}>Kafedra: {item.department?.name || 'Kiritilmagan'}</Text>
        </View>
        <ChevronRight size={20} color="#CBD5E1" />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Ustoz:</Text>
          <Text style={styles.statText}>{item.supervisor?.name || 'Noma\'lum'}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Davomiylik:</Text>
          <Text style={styles.statText}>{item.total_days} kun</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#5B21B6', '#7C3AED']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Barcha Guruhlar</Text>
            <Text style={styles.headerSubtitle}>Tashkilotdagi umumiy guruhlar ro'yxati</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
        ) : groups.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Guruhlar topilmadi</Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(item: any) => item.id.toString()}
            renderItem={renderGroupCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" />}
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
  headerTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  headerSubtitle: { color: '#DDD6FE', fontSize: 13, fontWeight: '600', marginTop: 4 },
  
  content: { flex: 1, paddingHorizontal: 20, marginTop: -20 },
  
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
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  groupName: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  groupSub: { fontSize: 11, color: '#64748B', marginTop: 4, fontWeight: '600' },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
  statBox: { flexDirection: 'row', alignItems: 'center' },
  statLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginRight: 4 },
  statText: { fontSize: 11, color: '#334155', fontWeight: '700' },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 }
});
