import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, TrendingUp, Users, Building2, ChevronRight, PieChart } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';

const { width } = Dimensions.get('window');

interface FacultyStats {
  id: number;
  name: string;
  students_count: number;
  departments_count: number;
  attendance_percentage: number;
}

export default function AdminOrgMonitoring() {
  const router = useRouter();
  const [faculties, setFaculties] = useState<FacultyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overallStats, setOverallStats] = useState({ 
    total_students: 0, 
    present_today: 0, 
    percentage: 0,
    faculties: 0,
    departments: 0,
    supervisors: 0
  });

  const fetchData = useCallback(async () => {
    try {
      const [facultiesRes, overviewRes] = await Promise.all([
        api.get('/org-admin/statistics/faculties'),
        api.get('/org-admin/statistics/overview')
      ]);

      if (facultiesRes.data?.status) {
        setFaculties(facultiesRes.data.data || []);
      }

      if (overviewRes.data?.status) {
        const stats = overviewRes.data.data;
        setOverallStats({
          total_students: stats.totals.students,
          present_today: stats.attendance.today_present,
          percentage: stats.attendance.today_percentage,
          faculties: stats.totals.faculties,
          departments: stats.totals.departments,
          supervisors: stats.totals.supervisors
        });
      }
    } catch (e) {
      console.error('Failed to fetch org monitoring data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const renderFacultyRow = ({ item }: { item: FacultyStats }) => (
    <TouchableOpacity 
      style={styles.facultyCard}
      activeOpacity={0.8}
      onPress={() => router.push({ 
        pathname: '/(admin)/faculty-monitoring', 
        params: { facultyId: item.id, facultyName: item.name } 
      })}
    >
      <View style={styles.facultyHeader}>
        <View style={styles.facultyIconBox}>
          <Building2 size={20} color="#7C3AED" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.facultyName}>{item.name}</Text>
          <Text style={styles.facultySub}>{item.students_count} talaba • {item.departments_count} kafedra</Text>
        </View>
        <View style={styles.percentageBadge}>
          <Text style={styles.percentageText}>{item.attendance_percentage}%</Text>
        </View>
      </View>
      
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${item.attendance_percentage}%`, backgroundColor: item.attendance_percentage > 70 ? '#10B981' : item.attendance_percentage > 40 ? '#F59E0B' : '#EF4444' }]} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0891B2', '#06B6D4']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Tashkilot Monitoringi</Text>
            <View style={{ width: 40 }} />
          </View>
          
          <View style={styles.statsSummary}>
            <View style={styles.mainStatRow}>
              <View style={styles.mainStatCircle}>
                <Text style={styles.mainStatValue}>{overallStats.percentage}%</Text>
                <Text style={styles.mainStatLabel}>Davomat</Text>
              </View>
              
              <View style={styles.statsGrid}>
                <View style={styles.miniStat}>
                  <Text style={styles.miniStatValue}>{overallStats.faculties}</Text>
                  <Text style={styles.miniStatLabel}>Fakultet</Text>
                </View>
                <View style={styles.miniStat}>
                  <Text style={styles.miniStatValue}>{overallStats.departments}</Text>
                  <Text style={styles.miniStatLabel}>Kafedra</Text>
                </View>
                <View style={styles.miniStat}>
                  <Text style={styles.miniStatValue}>{overallStats.supervisors}</Text>
                  <Text style={styles.miniStatLabel}>O'qituvchi</Text>
                </View>
                <View style={styles.miniStat}>
                  <Text style={styles.miniStatValue}>{overallStats.total_students}</Text>
                  <Text style={styles.miniStatLabel}>Talaba</Text>
                </View>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Fakultetlar bo'yicha</Text>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#0891B2" />
          </View>
        ) : faculties.length === 0 ? (
          <View style={styles.centered}>
            <TrendingUp size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Ma'lumotlar topilmadi</Text>
          </View>
        ) : (
          <FlatList
            data={faculties}
            keyExtractor={(item: FacultyStats) => item.id.toString()}
            renderItem={renderFacultyRow}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0891B2" />}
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
  
  statsSummary: { 
    backgroundColor: 'rgba(255,255,255,0.15)', 
    marginHorizontal: 20, 
    marginTop: 20, 
    borderRadius: 28, 
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  mainStatRow: { flexDirection: 'row', alignItems: 'center' },
  mainStatCircle: { 
    width: 90, 
    height: 90, 
    borderRadius: 45, 
    backgroundColor: 'rgba(255,255,255,0.2)', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)'
  },
  mainStatValue: { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  mainStatLabel: { fontSize: 8, color: '#CFFAFE', fontWeight: '800', textTransform: 'uppercase', marginTop: 2 },
  
  statsGrid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', marginLeft: 15 },
  miniStat: { width: '50%', paddingVertical: 6, paddingHorizontal: 10 },
  miniStatValue: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  miniStatLabel: { fontSize: 9, color: '#CFFAFE', fontWeight: '700', textTransform: 'uppercase', marginTop: 2 },
  
  content: { flex: 1, paddingHorizontal: 20, marginTop: 20 },
  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  
  listContent: { paddingBottom: 100 },
  facultyCard: {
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
  facultyHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  facultyIconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  facultyName: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  facultySub: { fontSize: 11, color: '#94A3B8', marginTop: 4, fontWeight: '600' },
  percentageBadge: { backgroundColor: '#ECFEFF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  percentageText: { color: '#0891B2', fontSize: 14, fontWeight: '800' },
  
  progressContainer: { height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 3 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 }
});
