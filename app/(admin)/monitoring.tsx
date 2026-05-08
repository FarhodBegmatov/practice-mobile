import { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  SafeAreaView, Platform, StatusBar, ActivityIndicator, Alert,
  RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Download, CheckCircle2, XCircle, Search, User, Filter } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api, { API_URL } from '../../src/api/axios';
import { useAuthStore } from '../../src/store/useAuthStore';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

interface StudentAttendance {
  id: number;
  name: string;
  status: 'present' | 'absent';
  check_in_time?: string;
  check_out_time?: string;
}

export default function AdminMonitoring() {
  const router = useRouter();
  const { groupId, groupName } = useLocalSearchParams<{ groupId: string; groupName: string }>();
  const { token } = useAuthStore();

  const [students, setStudents] = useState<StudentAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [stats, setStats] = useState({ total: 0, present: 0, absent: 0 });

  const fetchAttendance = useCallback(async () => {
    if (!groupId) {
      setLoading(false);
      return;
    }
    try {
      const response = await api.get(`/attendance/daily/${groupId}`);
      if (response.data?.status) {
        const dailyRecords = response.data.data.daily_records || [];
        setStudents(dailyRecords);
        
        const presentCount = dailyRecords.filter((s: StudentAttendance) => s.status === 'present').length;
        const totalCount = dailyRecords.length;
        setStats({ total: totalCount, present: presentCount, absent: totalCount - presentCount });
      }
    } catch (e) {
      console.error('Failed to fetch attendance', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleExport = async () => {
    if (!groupId) return;
    setDownloading(true);
    try {
      const exportUrl = `${API_URL}/attendance/daily/${groupId}/export?token=${token}`;
      const dateStr = new Date().toISOString().split('T')[0];
      const fileUri = FileSystem.documentDirectory + `Davomat_${groupName || 'Guruh'}_${dateStr}.csv`;

      const downloadResumable = FileSystem.createDownloadResumable(
        exportUrl,
        fileUri,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const result = await downloadResumable.downloadAsync();

      if (result && result.status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(result.uri, {
            mimeType: 'text/csv',
            dialogTitle: 'Davomatni eksport qilish',
          });
        } else {
          Alert.alert('Muvaffaqiyatli', 'Fayl saqlandi, lekin qurilma ulashish (share) funksiyasini qo\'llab-quvvatlamaydi.');
        }
      } else {
        Alert.alert('Xatolik', 'Faylni yuklab olishda xatolik yuz berdi.');
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Xatolik', 'Faylni yuklab olish imkonsiz.');
    } finally {
      setDownloading(false);
    }
  };

  const renderStudentRow = ({ item }: { item: StudentAttendance }) => (
    <View style={styles.studentCard}>
      <View style={styles.studentInfoRow}>
        <View style={styles.avatarBox}>
          <User size={20} color="#64748B" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.studentName}>{item.name}</Text>
          <Text style={styles.studentId}>ID: {item.id}</Text>
        </View>
        
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'present' ? '#ECFDF5' : '#FEF2F2' }]}>
          {item.status === 'present' ? (
            <CheckCircle2 size={14} color="#10B981" style={{ marginRight: 4 }} />
          ) : (
            <XCircle size={14} color="#EF4444" style={{ marginRight: 4 }} />
          )}
          <Text style={[styles.statusText, { color: item.status === 'present' ? '#059669' : '#DC2626' }]}>
            {item.status === 'present' ? 'Kelgan' : 'Kelmagan'}
          </Text>
        </View>
      </View>
      
      {item.status === 'present' && (
        <View style={styles.timeRow}>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Keldi:</Text>
            <Text style={styles.timeValue}>{item.check_in_time || '--:--'}</Text>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Ketdi:</Text>
            <Text style={styles.timeValue}>{item.check_out_time || 'Jarayonda'}</Text>
          </View>
        </View>
      )}
    </View>
  );

  if (!groupId) {
    return (
      <View style={styles.emptyContainer}>
        <SafeAreaView>
          <View style={styles.headerGeneric}>
            <Text style={styles.headerTitle}>Monitoring</Text>
          </View>
        </SafeAreaView>
        <View style={styles.centered}>
          <Filter size={64} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>Guruh tanlanmagan</Text>
          <Text style={styles.emptySub}>Davomat jadvalini ko'rish uchun "Guruhlar" bo'limidan birorta guruhni tanlang.</Text>
          
          <TouchableOpacity style={styles.returnBtn} onPress={() => router.push('/(admin)/groups')}>
             <Text style={styles.returnBtnText}>Guruhlarga qaytish</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <LinearGradient colors={['#5B21B6', '#7C3AED']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>{groupName || 'GuruhDavomati'}</Text>
            <View style={{ width: 40 }} />
          </View>
          
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statLabel}>Jami Talaba</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { color: '#C4B5FD' }]}>{stats.present}</Text>
              <Text style={styles.statLabel}>Kelgan</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { color: '#FECACA' }]}>{stats.absent}</Text>
              <Text style={styles.statLabel}>Kelmagan</Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.actionsRow}>
        <Text style={styles.sectionTitle}>Bugungi Kunlik Holat</Text>
        
        <TouchableOpacity 
          style={[styles.exportBtn, downloading && { opacity: 0.7 }]} 
          onPress={handleExport}
          disabled={downloading || students.length === 0}
        >
          {downloading ? <ActivityIndicator size="small" color="#7C3AED" /> : <Download size={16} color="#7C3AED" />}
          <Text style={styles.exportText}>Excel Export</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : students.length === 0 ? (
        <View style={styles.centered}>
          <Search size={48} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>Ma'lumot topilmadi</Text>
          <Text style={styles.emptySub}>Bu guruhda talabalar biriktirilmagan yoki xatolik.</Text>
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item: StudentAttendance) => item.id ? item.id.toString() : Math.random().toString()}
          renderItem={renderStudentRow}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAttendance(); }} tintColor="#7C3AED" />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  emptyContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  
  headerGeneric: { padding: 20, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  header: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 10 : 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    elevation: 10,
    shadowColor: '#7C3AED',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 10 },
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 30, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 20, borderRadius: 24, paddingVertical: 16 },
  statBox: { alignItems: 'center', flex: 1 },
  statNumber: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  statLabel: { fontSize: 11, fontWeight: '600', color: '#DDD6FE', marginTop: 4 },
  divider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.2)' },
  
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginVertical: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F3FF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#EDE9FE' },
  exportText: { color: '#6D28D9', fontSize: 12, fontWeight: '800', marginLeft: 6 },
  
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  
  studentCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  studentInfoRow: { flexDirection: 'row', alignItems: 'center' },
  avatarBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  studentName: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  studentId: { fontSize: 12, color: '#94A3B8', marginTop: 2, fontWeight: '600' },
  
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: '800' },
  
  timeRow: { flexDirection: 'row', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  timeBlock: { flex: 1 },
  timeLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  timeValue: { fontSize: 14, color: '#334155', fontWeight: '800', marginTop: 4 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#334155', marginTop: 16 },
  emptySub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  returnBtn: { marginTop: 24, backgroundColor: '#7C3AED', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 16 },
  returnBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' }
});
