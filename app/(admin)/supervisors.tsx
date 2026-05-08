import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, TextInput, Image, Modal, Alert, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, ChevronRight, Search, X, ArrowLeft, Phone, Plus, Edit2, Trash2, Check, Shield } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../src/api/axios';

interface Supervisor {
  id: string | number;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar_url?: string;
}

export default function AdminSupervisors() {
  const router = useRouter();
  const { departmentId, departmentName } = useLocalSearchParams<{ departmentId: string; departmentName: string }>();
  
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'supervisor' });
  const [showRolePicker, setShowRolePicker] = useState(false);

  const ROLES = [
    { id: 'supervisor', name: 'Amaliyot rahbari (Supervisor)' },
    { id: 'admin', name: 'Mas\'ul shaxs (Admin)' },
    { id: 'auditor', name: 'Auditor' }
  ];

  const fetchSupervisors = useCallback(async () => {
    try {
      const url = departmentId 
        ? `/admin/users?role=supervisor&department_id=${departmentId}`
        : '/admin/users?role=supervisor';
      const response = await api.get(url);
      if (response.data?.status) {
        // UserCollection returns data.users
        setSupervisors(response.data.data.users || []);
      }
    } catch (e) {
      console.error('Failed to fetch supervisors', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => { fetchSupervisors(); }, [fetchSupervisors]);
  const onRefresh = () => { setRefreshing(true); fetchSupervisors(); };

  const saveSupervisor = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      Alert.alert('Xato', 'Ism, email va telefon maydonlarini to\'ldiring');
      return;
    }
    if (!editingId && form.password.length < 8) {
      Alert.alert('Xato', 'Parol kamida 8 ta belgidan iborat bo\'lishi kerak');
      return;
    }
    setSaving(true);
    try {
      const payload = { 
        name: form.name, 
        email: form.email, 
        phone: form.phone, 
        role: form.role || 'supervisor', 
        department_id: departmentId,
        ...(form.password ? { password: form.password } : {})
      };
      
      if (editingId) {
        const response = await api.put(`/admin/users/${editingId}`, payload);
        if (response.data?.status) {
          closeModal();
          fetchSupervisors();
        }
      } else {
        const response = await api.post('/admin/users', payload);
        if (response.data?.status) {
          closeModal();
          fetchSupervisors();
        }
      }
    } catch (e: any) {
      const msg = e?.response?.data?.message || (editingId ? 'O\'qituvchini yangilab bo\'lmadi' : 'O\'qituvchi qo\'shib bo\'lmadi');
      Alert.alert('Xato', msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteSupervisor = async (id: string | number, name: string) => {
    Alert.alert(
      'O\'qituvchini o\'chirish',
      `Rosdan ham "${name}" ni o'chirmoqchimisiz?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        { 
          text: 'O\'chirish', 
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/admin/users/${id}`);
              if (response.data?.status) {
                fetchSupervisors();
              }
            } catch (e) {
              Alert.alert('Xato', 'O\'qituvchini o\'chirib bo\'lmadi.');
            }
          }
        }
      ]
    );
  };

  const openEditModal = (user: Supervisor) => {
    setEditingId(user.id.toString());
    setForm({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      role: user.role || 'supervisor',
      password: '' // empty password so they don't overwrite it unless typed
    });
    setShowModal(true);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: '', email: '', phone: '', password: '', role: 'supervisor' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ name: '', email: '', phone: '', password: '', role: 'supervisor' });
  };

  const filteredSupervisors = supervisors.filter((s: Supervisor) => 
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderSupervisorCard = ({ item }: { item: Supervisor }) => (
    <View style={styles.cardWrapper}>
      <TouchableOpacity 
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => router.push({ 
          pathname: '/(admin)/groups', 
          params: { supervisorId: item.id, supervisorName: item.name } 
        })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatarBox}>
            {item.avatar_url ? (
              <Image source={{ uri: item.avatar_url }} style={styles.avatar} />
            ) : (
              <Users size={24} color="#EF4444" />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.sub}>{item.email || 'Email kiritilmagan'}</Text>
          </View>
          <ChevronRight size={20} color="#CBD5E1" />
        </View>
        <View style={styles.cardFooter}>
          <View style={styles.statBox}>
            <Phone size={14} color="#64748B" />
            <Text style={styles.statText}>{item.phone || 'Telefon kiritilmagan'}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {item.role === 'admin' ? 'Mas\'ul shaxs' : item.role === 'auditor' ? 'Auditor' : 'Amaliyot rahbari'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(item)}>
          <Edit2 size={18} color="#EF4444" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => deleteSupervisor(item.id, item.name)}>
          <Trash2 size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#991B1B', '#EF4444']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>{departmentName || 'O\'qituvchilar'}</Text>
            <TouchableOpacity onPress={openCreateModal} style={styles.backBtn}>
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>
              {departmentName ? `${departmentName} kafedrasi o'qituvchilari` : 'Tashkilotdagi barcha o\'qituvchilar ro\'yxati'}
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
              placeholder="Ism yoki telefon bo'yicha qidirish..."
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
            <ActivityIndicator size="large" color="#EF4444" />
          </View>
        ) : filteredSupervisors.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>{searchQuery ? 'Qidiruv bo\'yicha o\'qituvchi topilmadi' : 'O\'qituvchilar topilmadi'}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredSupervisors}
            keyExtractor={(item: Supervisor) => item.id.toString()}
            renderItem={renderSupervisorCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#EF4444" />}
          />
        )}
      </View>

      {/* Create/Edit Supervisor Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>{editingId ? 'O\'qituvchini Tahrirlash' : 'Yangi O\'qituvchi'}</Text>
              <Text style={styles.modalLabel}>To'liq ism</Text>
              <TextInput style={styles.modalInput} placeholder="Ism Familiya" value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} placeholderTextColor="#94A3B8" />
              <Text style={styles.modalLabel}>Email</Text>
              <TextInput style={styles.modalInput} placeholder="email@example.com" value={form.email} onChangeText={v => setForm(f => ({ ...f, email: v }))} placeholderTextColor="#94A3B8" keyboardType="email-address" autoCapitalize="none" />
              <Text style={styles.modalLabel}>Telefon</Text>
              <TextInput style={styles.modalInput} placeholder="+998901234567" value={form.phone} onChangeText={v => setForm(f => ({ ...f, phone: v }))} placeholderTextColor="#94A3B8" keyboardType="phone-pad" />
              
              <Text style={styles.modalLabel}>Roli</Text>
              <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowRolePicker(true)} activeOpacity={0.8}>
                <Shield size={18} color="#EF4444" />
                <Text style={styles.pickerText}>
                  {ROLES.find(r => r.id === form.role)?.name || 'Rolni tanlang...'}
                </Text>
                <ChevronRight size={18} color="#CBD5E1" />
              </TouchableOpacity>

              <Text style={styles.modalLabel}>{editingId ? 'Parol (O\'zgartirish uchun kiriting)' : 'Parol (kamida 8 belgi)'}</Text>
              <TextInput style={styles.modalInput} placeholder="••••••••" value={form.password} onChangeText={v => setForm(f => ({ ...f, password: v }))} placeholderTextColor="#94A3B8" secureTextEntry />
              <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={saveSupervisor} disabled={saving} activeOpacity={0.8}>
                <LinearGradient colors={['#EF4444', '#991B1B']} style={styles.saveBtnGradient}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Saqlash</Text>}
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={closeModal} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Bekor qilish</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* Role Picker Modal */}
      <Modal visible={showRolePicker} transparent animationType="slide" onRequestClose={() => setShowRolePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Rolni tanlang</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {ROLES.map((r: { id: string, name: string }) => (
                <TouchableOpacity
                  key={r.id}
                  style={styles.pickerItem}
                  onPress={() => { setForm(f => ({ ...f, role: r.id })); setShowRolePicker(false); }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.pickerItemText}>{r.name}</Text>
                  {form.role === r.id && <Check size={18} color="#EF4444" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={() => setShowRolePicker(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Yopish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerSubtitle: { color: '#FEE2E2', fontSize: 13, fontWeight: '600' },
  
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
  cardWrapper: { marginBottom: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatarBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: '100%', height: '100%' },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  sub: { fontSize: 12, color: '#94A3B8', marginTop: 4, fontWeight: '600' },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
  statBox: { flexDirection: 'row', alignItems: 'center' },
  statText: { fontSize: 12, color: '#64748B', fontWeight: '700', marginLeft: 6 },
  badge: { backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: '#EF4444', fontSize: 10, fontWeight: '800' },
  
  actionButtons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, paddingHorizontal: 10 },
  actionBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginLeft: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingBottom: 44, maxHeight: '90%' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 24 },
  modalLabel: { fontSize: 13, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  modalInput: { backgroundColor: '#F8FAFC', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 20 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 20 },
  pickerText: { flex: 1, marginLeft: 10, fontSize: 16, color: '#1E293B', fontWeight: '600' },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pickerItemText: { fontSize: 15, color: '#1E293B', fontWeight: '600' },
  saveBtn: { borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },
});
