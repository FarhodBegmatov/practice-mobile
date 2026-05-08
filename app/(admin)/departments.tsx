import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, StatusBar, RefreshControl, ActivityIndicator, TextInput, Modal, Alert, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Presentation, ChevronRight, Search, X, ArrowLeft, Building2, Plus, Check, Edit2, Trash2 } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../src/api/axios';

interface FacultyShort {
  id: string | number;
  name: string;
  departments?: any[];
}

interface Department {
  id: string | number;
  name: string;
  faculty_id?: string | number;
  facultyName?: string;
}

export default function AdminDepartments() {
  const router = useRouter();
  const { facultyId, facultyName } = useLocalSearchParams<{ facultyId: string; facultyName: string }>();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [allFaculties, setAllFaculties] = useState<FacultyShort[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(facultyId || null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showFacultyPicker, setShowFacultyPicker] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const response = await api.get('/org-admin/structure/faculties');
      if (response.data?.status) {
        const facs: FacultyShort[] = response.data.data || [];
        setAllFaculties(facs);

        let allDepts: Department[] = [];
        facs.forEach((faculty: FacultyShort) => {
          if (!facultyId || faculty.id.toString() === facultyId) {
            (faculty.departments || []).forEach((dept: Department) => {
              allDepts.push({ ...dept, facultyName: faculty.name });
            });
          }
        });
        setDepartments(allDepts);
      }
    } catch (e) {
      console.error('Failed to fetch departments', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [facultyId]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const saveDepartment = async () => {
    if (!newName.trim()) {
      Alert.alert('Xato', 'Kafedra nomini kiriting');
      return;
    }
    if (!selectedFacultyId) {
      Alert.alert('Xato', 'Fakultetni tanlang');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const response = await api.put(`/org-admin/structure/departments/${editingId}`, { 
          name: newName.trim(),
          faculty_id: selectedFacultyId
        });
        if (response.data?.status) {
          closeModal();
          fetchData();
        }
      } else {
        const response = await api.post(`/org-admin/structure/faculties/${selectedFacultyId}/departments`, { name: newName.trim() });
        if (response.data?.status) {
          closeModal();
          fetchData();
        }
      }
    } catch (e) {
      Alert.alert('Xato', editingId ? 'Kafedrani yangilab bo\'lmadi' : 'Kafedra qo\'shib bo\'lmadi');
    } finally {
      setSaving(false);
    }
  };

  const deleteDepartment = async (id: string | number, name: string) => {
    Alert.alert(
      'Kafedrani o\'chirish',
      `Rosdan ham "${name}" kafedrasini o'chirmoqchimisiz?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        { 
          text: 'O\'chirish', 
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/org-admin/structure/departments/${id}`);
              if (response.data?.status) {
                fetchData();
              }
            } catch (e) {
              Alert.alert('Xato', 'Kafedrani o\'chirib bo\'lmadi. Ehtimol unga tegishli ma\'lumotlar mavjud.');
            }
          }
        }
      ]
    );
  };

  const openEditModal = (dept: Department) => {
    setEditingId(dept.id.toString());
    setNewName(dept.name);
    // Find faculty ID from dept.faculty_id or by matching facultyName
    const facId = dept.faculty_id || allFaculties.find((f: FacultyShort) => f.name === dept.facultyName)?.id;
    setSelectedFacultyId(facId ? facId.toString() : null);
    setShowModal(true);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setNewName('');
    setSelectedFacultyId(facultyId || null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setNewName('');
    setSelectedFacultyId(facultyId || null);
  };

  const selectedFacultyName = allFaculties.find((f: FacultyShort) => f.id.toString() === selectedFacultyId?.toString())?.name;

  const filteredDepartments = departments.filter((d: Department) =>
    d.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.facultyName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderDeptCard = ({ item }: { item: Department }) => (
    <View style={styles.cardWrapper}>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => router.push({ pathname: '/(admin)/supervisors', params: { departmentId: item.id, departmentName: item.name } })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconBox}>
            <Presentation size={20} color="#F59E0B" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.name}>{item.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Building2 size={12} color="#94A3B8" />
              <Text style={styles.sub}> {item.facultyName}</Text>
            </View>
          </View>
          <ChevronRight size={20} color="#CBD5E1" />
        </View>
      </TouchableOpacity>
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(item)}>
          <Edit2 size={18} color="#F59E0B" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => deleteDepartment(item.id, item.name)}>
          <Trash2 size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#92400E', '#F59E0B']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>{facultyName || 'Kafedralar'}</Text>
            <TouchableOpacity onPress={openCreateModal} style={styles.backBtn}>
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>
              {facultyName ? `${facultyName} fakulteti kafedralari` : 'Tashkilotdagi barcha kafedralar ro\'yxati'}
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
              placeholder="Kafedrani qidirish..."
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
            <ActivityIndicator size="large" color="#F59E0B" />
          </View>
        ) : filteredDepartments.length === 0 ? (
          <View style={styles.centered}>
            <Search size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>{searchQuery ? 'Qidiruv bo\'yicha kafedra topilmadi' : 'Kafedralar topilmadi'}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredDepartments}
            keyExtractor={(item: Department) => item.id.toString()}
            renderItem={renderDeptCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F59E0B" />}
          />
        )}
      </View>

      {/* Create/Edit Department Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editingId ? 'Kafedrani Tahrirlash' : 'Yangi Kafedra'}</Text>

            <Text style={styles.modalLabel}>Kafedra nomi</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Masalan: Informatika kafedrasi"
              value={newName}
              onChangeText={setNewName}
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.modalLabel}>Fakultet</Text>
            <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowFacultyPicker(true)} activeOpacity={0.8}>
              <Building2 size={18} color="#F59E0B" />
              <Text style={[styles.pickerText, !selectedFacultyName && { color: '#94A3B8' }]}>
                {selectedFacultyName || 'Fakultetni tanlang...'}
              </Text>
              <ChevronRight size={18} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={saveDepartment}
              disabled={saving}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#F59E0B', '#92400E']} style={styles.saveBtnGradient}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Saqlash</Text>}
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={closeModal} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Bekor qilish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Faculty Picker Modal */}
      <Modal visible={showFacultyPicker} transparent animationType="slide" onRequestClose={() => setShowFacultyPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Fakultetni tanlang</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {allFaculties.map((f: FacultyShort) => (
                <TouchableOpacity
                  key={f.id}
                  style={styles.pickerItem}
                  onPress={() => { setSelectedFacultyId(f.id.toString()); setShowFacultyPicker(false); }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.pickerItemText}>{f.name}</Text>
                  {selectedFacultyId === f.id.toString() && <Check size={18} color="#F59E0B" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={() => setShowFacultyPicker(false)} style={styles.cancelBtn}>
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
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', maxWidth: 200 },
  headerContent: { paddingHorizontal: 24, marginTop: 10 },
  headerSubtitle: { color: '#FEF3C7', fontSize: 13, fontWeight: '600' },

  content: { flex: 1, paddingHorizontal: 20, marginTop: -30 },
  searchContainer: { marginBottom: 20 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 16, height: 56, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 15, color: '#1E293B', fontWeight: '600' },

  listContent: { paddingBottom: 120, paddingTop: 5 },
  cardWrapper: { marginBottom: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  sub: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },

  actionButtons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, paddingHorizontal: 10 },
  actionBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginLeft: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingBottom: 44, maxHeight: '85%' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 24 },
  modalLabel: { fontSize: 13, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  modalInput: { backgroundColor: '#F8FAFC', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 20 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 24 },
  pickerText: { flex: 1, marginLeft: 10, fontSize: 16, color: '#1E293B', fontWeight: '600' },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pickerItemText: { fontSize: 15, color: '#1E293B', fontWeight: '600' },
  saveBtn: { borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },
});
