import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Presentation, Users, Building2, TrendingUp } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../src/api/axios';

const { width } = Dimensions.get('window');

interface DepartmentStats {
  id: number;
  name: string;
  students_count: number;
  present_today: number;
  groups_count: number;
  attendance_percentage: number;
}

export default function AdminFacultyMonitoring() {
  const router = useRouter();
  const { facultyId, facultyName } = useLocalSearchParams<{ facultyId: string; facultyName: string }>();
  
  const [departments, setDepartments] = useState<DepartmentStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [facultyStats, setFacultyStats] = useState({ students_count: 0, departments_count: 0, attendance_percentage: 0 });

  const fetchData = useCallback(async () => {
    if (!facultyId) return;
    try {
      // We can get faculty info from the faculties list or fetch specifically if needed
      // For now we use the departments endpoint which provides stats per department
      const response = await api.get(`/org-admin/statistics/faculties/${facultyId}/departments`);
      
      if (response.data?.status) {
        const depts: DepartmentStats[] = response.data.data || [];
        setDepartments(depts);
        
        // Calculate faculty totals from departments
        const totalStudents = depts.reduce((acc: number, d: DepartmentStats) => acc + (d.students_count || 0), 0);
        const totalPresent = depts.reduce((acc: number, d: DepartmentStats) => acc + (d.present_today || 0), 0);
        const avgPercentage = totalStudents > 0 ? round((totalPresent / totalStudents) * 100, 1) : 0;
        
        setFacultyStats({
          students_count: totalStudents,
          departments_count: depts.length,
          attendance_percentage: avgPercentage
        });
      }
    } catch (e) {
      console.error('Failed to fetch faculty monitoring data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [facultyId]);

  const round = (value: number, precision: number) => {
    var multiplier = Math.pow(10, precision || 0);
    return Math.round(value * multiplier) / multiplier;
  }

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const renderDeptRow = ({ item }: { item: DepartmentStats }) => (
    <TouchableOpacity 
      style={styles.card}
      activeOpacity={0.8}
      onPress={() => router.push({ pathname: '/(admin)/groups' })}
    >
      <View style={styles.rowHeader}>
        <View style={styles.iconBox}>
          <Presentation size={20} color="#F59E0B" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.sub}>{item.students_count} talaba • {item.groups_count} guruh</Text>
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
      <LinearGradient colors={['#7C3AED', '#8B5CF6']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>{facultyName || 'Fakultet Monitoringi'}</Text>
            <View style={{ width: 40 }} />
          </View>
          
          <View style={styles.statsSummary}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{facultyStats.attendance_percentage}%</Text>
              <Text style={styles.statLabel}>Davomat</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{facultyStats.students_count}</Text>
              <Text style={styles.statLabel}>Talaba</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{facultyStats.departments_count}</Text>
              <Text style={styles.statLabel}>Kafedra</Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Kafedralar bo'yicha</Text>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
        ) : departments.length === 0 ? (
          <View style={styles.centered}>
            <TrendingUp size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Ma'lumotlar topilmadi</Text>
          </View>
        ) : (
          <FlatList
            data={departments}
            keyExtractor={(item: DepartmentStats) => item.id.toString()}
            renderItem={renderDeptRow}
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
    paddingBottom: 30,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', maxWidth: width - 120 },
  
  statsSummary: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'rgba(255,255,255,0.15)', 
    marginHorizontal: 24, 
    marginTop: 20, 
    borderRadius: 24, 
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  statLabel: { fontSize: 9, color: '#DDD6FE', fontWeight: '800', textTransform: 'uppercase', marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)' },
  
  content: { flex: 1, paddingHorizontal: 20, marginTop: 20 },
  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  
  listContent: { paddingBottom: 100 },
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
  rowHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  sub: { fontSize: 11, color: '#94A3B8', marginTop: 4, fontWeight: '600' },
  percentageBadge: { backgroundColor: '#FFFBEB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  percentageText: { color: '#F59E0B', fontSize: 14, fontWeight: '800' },
  
  progressContainer: { height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 3 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 }
});
