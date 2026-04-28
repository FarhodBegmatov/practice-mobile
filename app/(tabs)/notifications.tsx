import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  SafeAreaView, Platform, StatusBar, RefreshControl, 
  ActivityIndicator, Animated
} from 'react-native';
import { Bell, CheckCircle2, Clock, Trash2, ChevronRight, BellOff } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../src/api/axios';

interface NotificationData {
  id: string;
  data: {
    type: string;
    title: string;
    message: string;
  };
  read_at: string | null;
  created_at: string;
}

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await api.get('/notifications/list');
      if (response.data?.status) {
        setNotifications(response.data.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      // Update local state to show all as read
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
    } catch (error) {
      console.error('Failed to mark all as read', error);
    }
  };

  const renderItem = ({ item, index }: { item: NotificationData; index: number }) => {
    const isUnread = !item.read_at;
    const date = new Date(item.created_at);
    const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    const dateStr = date.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });

    return (
      <TouchableOpacity 
        style={[styles.notificationCard, isUnread && styles.unreadCard]}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, item.data.type === 'check-in' ? styles.inIcon : styles.outIcon]}>
          {item.data.type === 'check-in' ? <Clock size={20} color="#10B981" /> : <CheckCircle2 size={20} color="#3B82F6" />}
        </View>

        <View style={styles.contentContainer}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, isUnread && styles.unreadTitle]}>{item.data.title}</Text>
            {isUnread && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.message} numberOfLines={2}>{item.data.message}</Text>
          <View style={styles.cardFooter}>
            <Text style={styles.time}>{dateStr}, {timeStr}</Text>
          </View>
        </View>
        
        <ChevronRight size={18} color="#CBD5E1" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#2563eb', '#3b82f6']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerSubtitle}>Sizga kelgan</Text>
              <Text style={styles.headerTitle}>Bildirishnomalar</Text>
            </View>
            <TouchableOpacity 
              style={styles.markReadBtn} 
              onPress={markAllRead}
              disabled={!notifications.some(n => !n.read_at)}
            >
              <CheckCircle2 size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.centered}>
            <View style={styles.emptyIconBox}>
                <BellOff size={40} color="#94A3B8" />
            </View>
            <Text style={styles.emptyText}>Bildirishnomalar mavjud emas</Text>
            <Text style={styles.emptySubText}>Hozircha sizda hech qanday yangi xabarlar yo'q.</Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => fetchNotifications(true)} tintColor="#2563eb" />
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  headerTitle: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  markReadBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  content: { flex: 1 },
  listContainer: { padding: 20, paddingBottom: 100 },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  unreadCard: {
    backgroundColor: '#F0F7FF',
    borderColor: '#DBEAFE',
  },
  iconContainer: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  inIcon: { backgroundColor: '#ECFDF5' },
  outIcon: { backgroundColor: '#EFF6FF' },
  contentContainer: { flex: 1, marginLeft: 16, marginRight: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  unreadTitle: { color: '#1E40AF' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3B82F6' },
  message: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  cardFooter: { marginTop: 8 },
  time: { fontSize: 10, fontWeight: '600', color: '#94A3B8' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIconBox: { width: 80, height: 80, borderRadius: 30, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyText: { fontSize: 16, fontWeight: '800', color: '#475569', textAlign: 'center' },
  emptySubText: { fontSize: 13, color: '#94A3B8', textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
