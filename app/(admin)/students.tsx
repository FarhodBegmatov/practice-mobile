import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, TextInput, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GraduationCap, ChevronRight, Search, X, ArrowLeft, Phone, Users as GroupsIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';

interface Student {
  id: string | number;
  name: string;
  phone: string;
  avatar_url?: string;
  group?: {
    name: string;
  };
}

export default function AdminStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const fetchStudents = useCallback(async () => {
    try {
      const response = await api.get('/admin/users?role=student');
      if (response.data?.status) {
        // UserCollection returns data.users
        setStudents(response.data.data.users || []);
      }
    } catch (e) {
      console.error('Failed to fetch students', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStudents();
  };

  const filteredStudents = students.filter((s: Student) => 
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.group?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderStudentCard = ({ item }: { item: Student }) => (
    <TouchableOpacity 
      style={styles.card}
      activeOpacity={0.8}
      onPress={() => {}}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatarBox}>
          {item.avatar_url ? (
            <Image source={{ uri: item.avatar_url }} style={styles.avatar} />
          ) : (
            <GraduationCap size={24} color="#7C3AED" />
          )}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.name}>{item.name}</Text>
          <View style={styles.infoRow}>
            <GroupsIcon size={12} color="#94A3B8" />
            <Text style={styles.sub}> {item.group?.name || 'Guruhsiz'}</Text>
          </View>
        </View>
        <ChevronRight size={20} color="#CBD5E1" />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.statBox}>
          <Phone size={14} color="#64748B" />
          <Text style={styles.statText}>{item.phone || 'Kiritilmagan'}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: item.group ? '#ECFDF5' : '#FEF2F2' }]}>
          <Text style={[styles.badgeText, { color: item.group ? '#059669' : '#DC2626' }]}>
            {item.group ? 'Biriktirilgan' : 'Guruhsiz'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#4C1D95', '#7C3AED']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Talabalar</Text>
            <View style={{ width: 40 }} />
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>Tashkilotdagi barcha talabalar ro'yxati</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Search size={20} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Talabani qidirish..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#94A3B8"
              autoCorrect={false}
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={20} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
        ) : filteredStudents.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>{searchQuery ? 'Qidiruv bo\'yicha talaba topilmadi' : 'Talabalar topilmadi'}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredStudents}
            keyExtractor={(item: Student) => item.id.toString()}
            renderItem={renderStudentCard}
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
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  headerContent: { paddingHorizontal: 24, marginTop: 10 },
  headerSubtitle: { color: '#DDD6FE', fontSize: 13, fontWeight: '600' },
  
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
  searchInput: { flex: 1, marginLeft: 12, fontSize: 15, color: '#1E293B', fontWeight: '600' },
  
  listContent: { paddingBottom: 100, paddingTop: 5 },
  card: {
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
  avatarBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: '100%', height: '100%' },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  sub: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
  statBox: { flexDirection: 'row', alignItems: 'center' },
  statText: { fontSize: 12, color: '#64748B', fontWeight: '700', marginLeft: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 }
});
