import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, TextInput, Modal, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Building2, ChevronRight, Search, X, ArrowLeft, Plus, Edit2, Trash2 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import api from '../../src/api/axios';

interface Faculty {
  id: string | number;
  name: string;
  departments?: any[];
}

export default function AdminFaculties() {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const fetchFaculties = useCallback(async () => {
    try {
      const response = await api.get('/org-admin/structure/faculties');
      if (response.data?.status) {
        setFaculties(response.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch faculties', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFaculties();
  }, [fetchFaculties]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFaculties();
  };

  const saveFaculty = async () => {
    if (!newName.trim()) {
      Alert.alert('Xato', 'Fakultet nomini kiriting');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const response = await api.put(`/org-admin/structure/faculties/${editingId}`, { name: newName.trim() });
        if (response.data?.status) {
          closeModal();
          fetchFaculties();
        }
      } else {
        const response = await api.post('/org-admin/structure/faculties', { name: newName.trim() });
        if (response.data?.status) {
          closeModal();
          fetchFaculties();
        }
      }
    } catch (e) {
      Alert.alert('Xato', editingId ? 'Fakultetni yangilab bo\'lmadi' : 'Fakultet qo\'shib bo\'lmadi');
    } finally {
      setSaving(false);
    }
  };

  const deleteFaculty = async (id: string | number, name: string) => {
    Alert.alert(
      'Fakultetni o\'chirish',
      `Rosdan ham "${name}" fakultetini o'chirmoqchimisiz?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        { 
          text: 'O\'chirish', 
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/org-admin/structure/faculties/${id}`);
              if (response.data?.status) {
                fetchFaculties();
              }
            } catch (e) {
              Alert.alert('Xato', 'Fakultetni o\'chirib bo\'lmadi. Ehtimol unga tegishli ma\'lumotlar mavjud.');
            }
          }
        }
      ]
    );
  };

  const openEditModal = (faculty: Faculty) => {
    setEditingId(faculty.id.toString());
    setNewName(faculty.name);
    setShowModal(true);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setNewName('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setNewName('');
  };

  const filteredFaculties = faculties.filter((f: Faculty) => 
    f.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderFacultyCard = ({ item }: { item: Faculty }) => (
    <View style={styles.cardWrapper}>
      <TouchableOpacity 
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => router.push({ 
          pathname: '/(admin)/departments', 
          params: { facultyId: item.id, facultyName: item.name } 
        })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconBox}>
            <Building2 size={20} color="#3B82F6" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.sub}>{item.departments?.length || 0} ta kafedra</Text>
          </View>
          <ChevronRight size={20} color="#CBD5E1" />
        </View>
      </TouchableOpacity>
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(item)}>
          <Edit2 size={18} color="#3B82F6" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => deleteFaculty(item.id, item.name)}>
          <Trash2 size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#1E40AF', '#3B82F6']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Fakultetlar</Text>
            <TouchableOpacity onPress={openCreateModal} style={styles.backBtn}>
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>Tashkilotdagi barcha fakultetlar ro'yxati</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Search size={20} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Fakultetni qidirish..."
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
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : filteredFaculties.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>{searchQuery ? 'Qidiruv bo\'yicha fakultet topilmadi' : 'Fakultetlar topilmadi'}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredFaculties}
            keyExtractor={(item: Faculty) => item.id.toString()}
            renderItem={renderFacultyCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3B82F6" />}
          />
        )}
      </View>

      {/* Create/Edit Faculty Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editingId ? 'Fakultetni Tahrirlash' : 'Yangi Fakultet'}</Text>
            <Text style={styles.modalLabel}>Fakultet nomi</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Masalan: Texnika fakulteti"
              value={newName}
              onChangeText={setNewName}
              placeholderTextColor="#94A3B8"
              autoFocus
            />
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={saveFaculty}
              disabled={saving}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#3B82F6', '#1E40AF']} style={styles.saveBtnGradient}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Saqlash</Text>}
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={closeModal} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Bekor qilish</Text>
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
  headerSubtitle: { color: '#DBEAFE', fontSize: 13, fontWeight: '600' },
  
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
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  sub: { fontSize: 12, color: '#64748B', marginTop: 4, fontWeight: '600' },
  
  actionButtons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, paddingHorizontal: 10 },
  actionBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginLeft: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingBottom: 44 },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 24 },
  modalLabel: { fontSize: 13, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  modalInput: { backgroundColor: '#F8FAFC', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 24 },
  saveBtn: { borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },
});
