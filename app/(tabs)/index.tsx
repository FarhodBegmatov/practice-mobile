import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  RefreshControl, 
  ActivityIndicator, 
  Platform,
  Dimensions, 
  StatusBar 
} from 'react-native';
import { 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  MapPin, 
  ChevronRight, 
  WifiOff, 
  ClipboardList, 
  FileText,
  User as UserIcon,
  MapPinned
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';
import { useNetwork } from '../../src/hooks/useNetwork';

const { width } = Dimensions.get('window');

export default function Home() {
  const { user } = useAuthStore();
  const router = useRouter();
  const { isConnected, isSyncing } = useNetwork();
  const [loading, setLoading] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const hasTask = todayLogs.length > 0;

  const fetchTodayStatus = async () => {
    if (!isConnected) return;
    setLoading(true);
    try {
      const [attRes, logsRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance/today-log')
      ]);
      setTodayAttendance(attRes.data.data);
      setTodayLogs(logsRes.data.data || []);
    } catch (e) {
      console.error('Failed to fetch today status', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTodayStatus();
    }, [isConnected, isSyncing])
  );

  const todayText = new Date().toLocaleDateString('uz-UZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchTodayStatus} tintColor="#2563eb" />
        }
      >
        {/* Status Indicators */}
        <View style={styles.statusOverlay}>
          {isSyncing && (
            <LinearGradient colors={['#2563eb', '#1d4ed8']} style={styles.statusBanner}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.statusText}>SINXRONIZATSIYA...</Text>
            </LinearGradient>
          )}
          {!isConnected && (
            <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.statusBanner}>
              <WifiOff size={14} color="#fff" />
              <Text style={styles.statusText}>OFFLINE REJIM</Text>
            </LinearGradient>
          )}
        </View>

        {/* Hero Header */}
        <LinearGradient
          colors={['#1E3A8A', '#2563EB', '#3B82F6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <View style={styles.dateBadge}>
                <Calendar size={12} color="#DBEAFE" />
                <Text style={styles.dateText}>{todayText}</Text>
              </View>
              <TouchableOpacity 
                style={styles.profileIcon}
                onPress={() => router.push('/profile-edit')}
                activeOpacity={0.7}
              >
                <UserIcon size={18} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.greetingText}>Salom, {user?.name?.split(' ')[0]}! 👋</Text>
            <View style={styles.orgBadge}>
              <MapPinned size={14} color="#DBEAFE" />
              <Text style={styles.orgText}>{user?.organization?.name || 'Tashkilot nomi'}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Main Interface Content */}
        <View style={styles.content}>
          {/* Hero Card: Attendance */}
          <View style={styles.mainCard}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardLabel}>HOZIRGI HOLATINGIZ</Text>
                <Text style={styles.cardTitle}>Davomat Holati</Text>
              </View>
              {todayAttendance ? (
                <View style={[styles.badge, styles.badgeActive]}>
                  <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                  <Text style={[styles.badgeText, { color: '#065f46' }]}>FAOL</Text>
                </View>
              ) : (
                <View style={[styles.badge, styles.badgeInactive]}>
                  <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                  <Text style={[styles.badgeText, { color: '#991b1b' }]}>YO'Q</Text>
                </View>
              )}
            </View>

            <View style={styles.timesContainer}>
              <View style={[styles.timeBox, styles.timeBoxBorder]}>
                <Text style={styles.timeLabel}>KIRISH</Text>
                <Text style={[styles.timeValue, !todayAttendance?.check_in && styles.timePlaceholder]}>
                  {todayAttendance?.check_in || '--:--'}
                </Text>
              </View>
              <View style={styles.timeBox}>
                <Text style={styles.timeLabel}>CHIQISH</Text>
                <Text style={[styles.timeValue, !todayAttendance?.check_out && styles.timePlaceholder]}>
                  {todayAttendance?.check_out || '--:--'}
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/attendance')}
              disabled={!!todayAttendance?.check_out || (!!todayAttendance?.check_in && !hasTask)}
              style={[
                styles.actionButton, 
                (!!todayAttendance?.check_out || (!!todayAttendance?.check_in && !hasTask)) && styles.buttonDisabled
              ]}
            >
              <LinearGradient
                colors={(!!todayAttendance?.check_out || (!!todayAttendance?.check_in && !hasTask)) ? ['#F1F5F9', '#F1F5F9'] : ['#2563EB', '#1E40AF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.buttonGradient}
              >
                <Text style={[styles.buttonText, (!!todayAttendance?.check_out || (!!todayAttendance?.check_in && !hasTask)) && styles.buttonTextDisabled]}>
                  {todayAttendance 
                    ? (todayAttendance.check_out 
                        ? 'BUGUN YAKUNLANDI' 
                        : (hasTask ? "CHIQISHNI QAYD ETISH" : "HISOBOT KUTILMOQDA")) 
                    : "DAVOMATNI BOSHLASH"}
                </Text>
                {(!todayAttendance?.check_out && !(!hasTask && !!todayAttendance?.check_in)) && <ChevronRight size={18} color="#fff" style={{ marginLeft: 8 }} />}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Secondary Card: Report */}
          <TouchableOpacity 
            activeOpacity={0.9}
            onPress={() => router.push('/(tabs)/tasks')}
            style={[styles.taskCard, { borderColor: hasTask ? '#E0E7FF' : '#FEF3C7', backgroundColor: hasTask ? '#F5F7FF' : '#FFFBEB' }]}
          >
            <View style={styles.taskCardLeft}>
              <View style={[styles.iconContainer, { backgroundColor: hasTask ? '#EEF2FF' : '#FEF3C7' }]}>
                <ClipboardList size={22} color={hasTask ? "#4F46E5" : "#D97706"} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.taskTitle}>Kunlik Hisobot</Text>
                <Text style={[styles.taskSubtitle, { color: hasTask ? '#4F46E5' : '#D97706' }]}>
                  {hasTask ? 'Hisobot muvaffaqiyatli topshirildi' : 'Hisobotni hali topshirmadingiz'}
                </Text>
              </View>
            </View>
            {!hasTask && (
              <View style={styles.tinyButton}>
                <Text style={styles.tinyButtonText}>TOPSHIRISH</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Quick Info Grid */}
          <View style={styles.grid}>
            <View style={styles.miniCard}>
              <View style={[styles.miniIcon, { backgroundColor: '#EFF6FF' }]}>
                <MapPin size={20} color="#2563EB" />
              </View>
              <Text style={styles.miniLabel}>GURUHINGIZ</Text>
              <Text style={styles.miniValue}>{user?.group?.name || 'Guruh nomi'}</Text>
            </View>
            
            <View style={styles.miniCard}>
              <View style={[styles.miniIcon, { backgroundColor: '#F5F3FF' }]}>
                <Clock size={20} color="#7C3AED" />
              </View>
              <Text style={styles.miniLabel}>ISH TARTIBI</Text>
              <Text style={styles.miniValue}>Dush - Jum</Text>
            </View>
          </View>

          {/* Recent Activity Section */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionLabel}>FAOLLIK</Text>
              <Text style={styles.sectionTitle}>Oxirgi harakatlar</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/tasks')}>
              <Text style={styles.allLink}>BARCHASI</Text>
            </TouchableOpacity>
          </View>

          {todayLogs.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <FileText size={32} color="#CBD5E1" />
              </View>
              <Text style={styles.emptyText}>Bugun hali hech qanday harakat sodir etilmadi</Text>
            </View>
          ) : (
            todayLogs.slice(0, 3).map((log) => (
              <View key={log.id} style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <FileText size={20} color="#2563eb" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityTitle} numberOfLines={1}>{log.description}</Text>
                  <Text style={styles.activityTime}>{log.time || 'Hozirgina'}</Text>
                </View>
                <View style={styles.checkBadge}>
                  <CheckCircle2 size={12} color="#fff" />
                </View>
              </View>
            ))
          )}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  statusOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
  statusBanner: { paddingVertical: 8, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '900', marginLeft: 8, letterSpacing: 1 },
  
  header: { paddingBottom: 60, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 },
  headerContent: { paddingHorizontal: 24, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 40 : 60 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', opacity: 0.8 },
  dateBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  dateText: { color: '#fff', fontSize: 10, fontWeight: '700', marginLeft: 6, textTransform: 'uppercase' },
  profileIcon: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, padding: 8 },
  greetingText: { color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 12 },
  orgBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 8, opacity: 0.9 },
  orgText: { color: '#DBEAFE', fontSize: 14, fontWeight: '600', marginLeft: 8 },

  content: { paddingHorizontal: 24, marginTop: -40 },
  mainCard: { 
    backgroundColor: '#fff', 
    borderRadius: 32, 
    padding: 24, 
    shadowColor: '#1E293B', 
    shadowOffset: { width: 0, height: 12 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 20, 
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  cardLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  cardTitle: { color: '#1E293B', fontSize: 22, fontWeight: '900', marginTop: 2 },
  
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeActive: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#10B981' },
  badgeInactive: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#EF4444' },
  badgeText: { fontSize: 10, fontWeight: '900', marginLeft: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  
  timesContainer: { flexDirection: 'row', backgroundColor: '#F8FAFC', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#F1F5F9' },
  timeBox: { flex: 1, alignItems: 'center' },
  timeBoxBorder: { borderRightWidth: 1, borderRightColor: '#E2E8F0' },
  timeLabel: { color: '#94A3B8', fontSize: 9, fontWeight: '800', marginBottom: 4 },
  timeValue: { color: '#1E293B', fontSize: 20, fontWeight: '900' },
  timePlaceholder: { color: '#CBD5E1' },

  actionButton: { marginTop: 24, borderRadius: 20, overflow: 'hidden' },
  buttonGradient: { paddingVertical: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  buttonDisabled: { backgroundColor: '#F1F5F9' },
  buttonTextDisabled: { color: '#94A3B8' },

  taskCard: { marginTop: 16, padding: 20, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1 },
  taskCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconContainer: { padding: 12, borderRadius: 20, marginRight: 16 },
  taskTitle: { color: '#1E293B', fontSize: 16, fontWeight: '900' },
  taskSubtitle: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  tinyButton: { backgroundColor: '#D97706', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  tinyButtonText: { color: '#fff', fontSize: 9, fontWeight: '900' },

  grid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  miniCard: { backgroundColor: '#fff', padding: 20, borderRadius: 28, width: '48%', borderWidth: 1, borderColor: '#F1F5F9', elevation: 2 },
  miniIcon: { padding: 10, borderRadius: 16, alignSelf: 'flex-start', marginBottom: 12 },
  miniLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  miniValue: { color: '#1E293B', fontSize: 14, fontWeight: '900', marginTop: 2 },

  sectionHeader: { marginTop: 32, marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 4 },
  sectionLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  sectionTitle: { color: '#0F172A', fontSize: 24, fontWeight: '900' },
  allLink: { color: '#2563EB', fontSize: 11, fontWeight: '900', marginBottom: 4 },

  emptyState: { backgroundColor: '#fff', padding: 40, borderRadius: 32, borderWidth: 1, borderColor: '#F1F5F9', alignItems: 'center', borderStyle: 'dashed' },
  emptyIconCircle: { backgroundColor: '#F8FAFC', borderRadius: 40, padding: 20, marginBottom: 16 },
  emptyText: { color: '#94A3B8', fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 20 },

  activityItem: { backgroundColor: '#fff', padding: 18, borderRadius: 24, marginBottom: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#F8FAFC', elevation: 1 },
  activityIcon: { backgroundColor: '#EFF6FF', borderRadius: 16, padding: 12, marginRight: 16, borderWidth: 1, borderColor: '#DBEAFE' },
  activityTitle: { color: '#1E293B', fontSize: 15, fontWeight: '900' },
  activityTime: { color: '#94A3B8', fontSize: 10, fontWeight: '800', marginTop: 4, textTransform: 'uppercase' },
  checkBadge: { backgroundColor: '#10B981', borderRadius: 10, padding: 4 }
});
