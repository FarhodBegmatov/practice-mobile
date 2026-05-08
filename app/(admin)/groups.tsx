import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, ChevronRight, CalendarDays, Search, X, ArrowLeft } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../src/api/axios';

interface Group {
  id: string | number;
  name: string;
  department?: {
    name: string;
  };
  supervisor?: {
    name: string;
  };
  total_days?: number;
}

export default function AdminGroups() {
  const router = useRouter();
  const { supervisorId, supervisorName } = useLocalSearchParams<{ supervisorId: string; supervisorName: string }>();
  
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchGroups = useCallback(async () => {
    try {
      const url = supervisorId 
        ? `/admin/groups?supervisor_id=${supervisorId}`
        : '/admin/groups';
      const response = await api.get(url);
      if (response.data?.status) {
        // Backend wraps data in a Collection which adds another 'data' key
        const rawData = response.data.data;
        const groupsList = Array.isArray(rawData) ? rawData : (rawData.data || []);
        setGroups(groupsList);
      }
    } catch (e) {
      console.error('Failed to fetch groups', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supervisorId]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGroups();
  };
  
  const filteredGroups = groups.filter((group: Group) => 
    group.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.department?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.supervisor?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderGroupCard = ({ item }: { item: Group }) => (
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
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>{supervisorName || 'Barcha Guruhlar'}</Text>
            <View style={{ width: 40 }} />
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>
              {supervisorName ? `${supervisorName} mas'ul bo'lgan guruhlar` : 'Tashkilotdagi umumiy guruhlar ro\'yxati'}
            </Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Search size={20} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Guruhni qidirish..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#94A3B8"
              autoCorrect={false}
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={20} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
        ) : filteredGroups.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>{searchQuery ? 'Qidiruv bo\'yicha guruh topilmadi' : 'Guruhlar topilmadi'}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredGroups}
            keyExtractor={(item: Group) => item.id.toString()}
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
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { color: '#DDD6FE', fontSize: 13, fontWeight: '600', marginTop: 4 },
  
  content: { flex: 1, paddingHorizontal: 20, marginTop: -30 },
  
  searchContainer: { marginBottom: 20 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '600',
    paddingVertical: 0,
  },
  
  listContent: { paddingBottom: 100, paddingTop: 5 },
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
