import { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  SafeAreaView, Platform, StatusBar, RefreshControl, 
  ActivityIndicator, Modal, TextInput, ScrollView, Alert 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, ChevronRight, CalendarDays, Plus, X, MapPin, Building2, School, Map, Calendar, ArrowRight, Target } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../../src/api/axios';
import { useAuthStore } from '../../src/store/useAuthStore';
import MapPickerModal from '../../src/components/MapPickerModal';

export default function SupervisorDashboard() {
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [newGroup, setNewGroup] = useState({
    name: '', faculty_id: '', department_id: '', lat: '', lng: ''
  });
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  const [showPicker, setShowPicker] = useState<'start' | 'end' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalDays, setTotalDays] = useState('30');
  const [radius, setRadius] = useState('100');
  const [startTime, setStartTime] = useState<Date>(new Date(new Date().setHours(9, 0, 0, 0)));
  const [endTime, setEndTime] = useState<Date>(new Date(new Date().setHours(18, 0, 0, 0)));
  const [showTimePicker, setShowTimePicker] = useState<'start' | 'end' | null>(null);


  const router = useRouter();
  const { user } = useAuthStore();

  const fetchGroups = useCallback(async () => {
    try {
      const response = await api.get('/admin/groups');
      if (response.data?.status) {
        setGroups(response.data.data.data ?? response.data.data);
      }
    } catch (e) {
      console.error('Failed to fetch groups', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchStructure = async () => {
    try {
      const response = await api.get('/admin/structure/faculties');
      if (response.data?.status) {
        setFaculties(response.data.data);
      }
    } catch (e) {
      console.error('Structure fetch failed', e);
    }
  };

  useEffect(() => {
    fetchGroups();
    fetchStructure();
  }, [fetchGroups]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGroups();
  };

  const handleMapConfirm = (lat: string, lng: string) => {
    setNewGroup(prev => ({ ...prev, lat, lng }));
  };

  const handleStartDateChange = (date: Date) => {
    setStartDate(date);
    const days = parseInt(totalDays) || 30;
    const newEndDate = new Date(date.getTime());
    newEndDate.setDate(newEndDate.getDate() + days);
    setEndDate(newEndDate);
  };

  const handleEndDateChange = (date: Date) => {
    setEndDate(date);
    const diffTime = date.getTime() - startDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    setTotalDays(diffDays > 0 ? diffDays.toString() : '1');
  };

  const handleTotalDaysChange = (val: string) => {
    const cleanVal = val.replace(/[^0-9]/g, '');
    setTotalDays(cleanVal);
    const days = parseInt(cleanVal) || 0;
    if (days > 0) {
      const newEndDate = new Date(startDate.getTime());
      newEndDate.setDate(newEndDate.getDate() + days);
      setEndDate(newEndDate);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroup.name.trim()) { Alert.alert('Xatolik', 'Guruh nomini kiriting.'); return; }
    if (!newGroup.faculty_id) { Alert.alert('Xatolik', 'Fakultetni tanlang.'); return; }
    if (!newGroup.department_id) { Alert.alert('Xatolik', 'Kafedrani tanlang.'); return; }
    if (!newGroup.lat || !newGroup.lng) { Alert.alert('Xatolik', 'Joylashuvni aniqlang.'); return; }

    const total_days = parseInt(totalDays) || 1;
    const start_date = startDate.toISOString().split('T')[0];
    const end_date = endDate.toISOString().split('T')[0];
    const start_time = startTime.toTimeString().split(' ')[0].substring(0, 5); // HH:mm
    const end_time = endTime.toTimeString().split(' ')[0].substring(0, 5); // HH:mm

    setIsSubmitting(true);
    try {
      const response = await api.post('/admin/groups', {
        name: newGroup.name,
        faculty_id: Number(newGroup.faculty_id),
        department_id: Number(newGroup.department_id),
        total_days: total_days,
        start_date: start_date,
        end_date: end_date,
        start_time: start_time,
        end_time: end_time,
        lat: Number(newGroup.lat),
        lng: Number(newGroup.lng),
        radius: Number(radius) || 100
      });

      if (response.data.status) {
        Alert.alert('Muvaffaqiyatli ✅', 'Yangi guruh yaratildi!');
        setShowModal(false);
        setNewGroup({ name: '', faculty_id: '', department_id: '', lat: '', lng: '' });
        setStartDate(new Date());
        setEndDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
        setTotalDays('30');
        setRadius('100');
        setStartTime(new Date(new Date().setHours(9, 0, 0, 0)));
        setEndTime(new Date(new Date().setHours(18, 0, 0, 0)));
        fetchGroups();
      }
    } catch (e: any) {
      Alert.alert('Xatolik', e.response?.data?.message || 'Guruh yaratishda xatolik yuz berdi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedFaculty = faculties.find(f => f.id.toString() === newGroup.faculty_id);

  const renderGroupCard = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.groupCard}
      activeOpacity={0.8}
      onPress={() => router.push({ pathname: '/(supervisor)/monitoring', params: { groupId: item.id, groupName: item.name } })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Users size={20} color="#10B981" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupSub}>Jami kunlar: {item.total_days} kun</Text>
        </View>
        <ChevronRight size={20} color="#CBD5E1" />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.statBox}>
          <CalendarDays size={14} color="#64748B" />
          <Text style={styles.statText}>Boshlanish: {item.start_date || 'Noma\'lum'}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#065F46', '#10B981']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.welcomeSubtitle}>Ustoz Paneli</Text>
                <Text style={styles.welcomeTitle}>Xush kelibsiz, {user?.name?.split(' ')[0]}!</Text>
              </View>
              <TouchableOpacity 
                style={styles.profileIcon}
                onPress={() => router.push('/profile-edit')}
                activeOpacity={0.7}
              >
                <Users size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <View style={styles.content}>
        {/* Guruhlar sarlavhasi — alohida card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Sizning Guruhlaringiz</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
              <Plus size={18} color="#fff" />
              <Text style={styles.addBtnText}>Qo'shish</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#10B981" />
          </View>
        ) : groups.length === 0 ? (
          <View style={styles.centered}>
            <Users size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Sizga biriktirilgan guruhlar yo'q</Text>
            <Text style={styles.emptySubText}>Yangi guruh qo'shish uchun yuqoridagi tugmani bosing</Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(item: any) => item.id.toString()}
            renderItem={renderGroupCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />}
          />
        )}
      </View>

      {/* Yangi Guruh Modal */}
      <Modal visible={showModal} animationType="slide" transparent={true} onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Yangi Guruh</Text>
                <Text style={styles.modalSub}>Guruh ma'lumotlarini kiriting</Text>
              </View>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeBtn}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.formScroll} keyboardShouldPersistTaps="handled">
              {/* Guruh Nomi */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Guruh Nomi *</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Masalan: 411-20"
                  placeholderTextColor="#CBD5E1"
                  value={newGroup.name}
                  onChangeText={(val) => setNewGroup(p => ({...p, name: val}))}
                />
              </View>

              {/* Fakultet tanlash */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Fakultet *</Text>
                {faculties.length === 0 ? (
                  <Text style={styles.helpText}>Yuklanmoqda...</Text>
                ) : (
                  <View style={styles.selectionGrid}>
                    {faculties.map((f: any) => (
                      <TouchableOpacity 
                        key={f.id} 
                        style={[styles.selectCard, newGroup.faculty_id === f.id.toString() && styles.selectCardActive]}
                        onPress={() => setNewGroup(p => ({...p, faculty_id: f.id.toString(), department_id: ''}))}
                      >
                        <School size={14} color={newGroup.faculty_id === f.id.toString() ? '#10B981' : '#94A3B8'} />
                        <Text style={[styles.selectText, newGroup.faculty_id === f.id.toString() && styles.selectTextActive]} numberOfLines={2}>{f.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Kafedra tanlash */}
              {newGroup.faculty_id ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Kafedra *</Text>
                  <View style={styles.selectionGrid}>
                    {(selectedFaculty?.departments ?? []).map((d: any) => (
                      <TouchableOpacity 
                        key={d.id} 
                        style={[styles.selectCard, newGroup.department_id === d.id.toString() && styles.selectCardActive]}
                        onPress={() => setNewGroup(p => ({...p, department_id: d.id.toString()}))}
                      >
                        <Building2 size={14} color={newGroup.department_id === d.id.toString() ? '#10B981' : '#94A3B8'} />
                        <Text style={[styles.selectText, newGroup.department_id === d.id.toString() && styles.selectTextActive]} numberOfLines={2}>{d.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Amaliyot Rekvazitlari (Sana va Davomiyligi) */}
              <View style={styles.scheduleSection}>
                <View style={styles.scheduleHeader}>
                  <CalendarDays size={18} color="#10B981" />
                  <Text style={styles.scheduleTitle}>Amaliyot Rejasi</Text>
                </View>

                <View style={styles.dateRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Boshlanish</Text>
                    <TouchableOpacity 
                      style={styles.datePickerBtn}
                      onPress={() => setShowPicker('start')}
                    >
                      <Text style={styles.dateText}>{startDate.toLocaleDateString('ru-RU')}</Text>
                      <Calendar size={14} color="#64748B" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.dateSeparator}>
                    <ArrowRight size={16} color="#CBD5E1" />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Tugash</Text>
                    <TouchableOpacity 
                      style={styles.datePickerBtn}
                      onPress={() => setShowPicker('end')}
                    >
                      <Text style={styles.dateText}>{endDate.toLocaleDateString('ru-RU')}</Text>
                      <Calendar size={14} color="#64748B" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Ish vaqtlari */}
                <View style={[styles.dateRow, { marginTop: 12 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Ish boshlanishi</Text>
                    <TouchableOpacity 
                      style={styles.datePickerBtn}
                      onPress={() => setShowTimePicker('start')}
                    >
                      <Text style={styles.dateText}>{startTime.toTimeString().substring(0, 5)}</Text>
                      <Calendar size={14} color="#64748B" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.dateSeparator}>
                    <ArrowRight size={16} color="#CBD5E1" />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Ish tugashi</Text>
                    <TouchableOpacity 
                      style={styles.datePickerBtn}
                      onPress={() => setShowTimePicker('end')}
                    >
                      <Text style={styles.dateText}>{endTime.toTimeString().substring(0, 5)}</Text>
                      <Calendar size={14} color="#64748B" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.durationBox}>
                  <View style={styles.durationInputWrapper}>
                    <Text style={styles.miniLabel}>Jami kunlar</Text>
                    <View style={styles.durationInputRow}>
                      <TextInput 
                        style={styles.durationInput} 
                        value={totalDays}
                        keyboardType="numeric"
                        onChangeText={handleTotalDaysChange}
                        maxLength={3}
                      />
                      <Text style={styles.durationUnit}>kun</Text>
                    </View>
                  </View>
                  <View style={styles.durationTip}>
                    <Text style={styles.durationTipText}>
                      Tugash sanasi tanlangan kunlarga qarab avtomatik aniqlanadi.
                    </Text>
                  </View>
                </View>

                {showPicker && (
                  <DateTimePicker
                    value={showPicker === 'start' ? startDate : endDate}
                    mode="date"
                    display="default"
                    minimumDate={showPicker === 'end' ? startDate : undefined}
                    onChange={(event, date) => {
                      setShowPicker(null);
                      if (date) {
                        if (showPicker === 'start') {
                          handleStartDateChange(date);
                        } else {
                          handleEndDateChange(date);
                        }
                      }
                    }}
                  />
                )}

                {showTimePicker && (
                  <DateTimePicker
                    value={showTimePicker === 'start' ? startTime : endTime}
                    mode="time"
                    display="default"
                    is24Hour={true}
                    onChange={(event, date) => {
                      setShowTimePicker(null);
                      if (date) {
                        if (showTimePicker === 'start') {
                          setStartTime(date);
                        } else {
                          setEndTime(date);
                        }
                      }
                    }}
                  />
                )}
              </View>

              {/* Koordinatalar va Radius — Karta orqali */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Amaliyot Joyi va Radiusi *</Text>
                
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <TouchableOpacity
                    style={[
                      styles.mapPickerBtn,
                      { flex: 1.5 },
                      newGroup.lat ? styles.mapPickerBtnActive : null
                    ]}
                    onPress={() => setShowMapPicker(true)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.mapPickerIconMini}>
                      <Map size={18} color={newGroup.lat ? '#10B981' : '#64748B'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      {newGroup.lat ? (
                        <Text style={styles.mapPickerLabelMini}>Tanlandi ✅</Text>
                      ) : (
                        <Text style={styles.mapPickerLabelMini}>Kartadan tanlang</Text>
                      )}
                    </View>
                  </TouchableOpacity>

                  <View style={[styles.radiusInputBox, { flex: 1 }]}>
                    <Target size={16} color="#64748B" style={{ marginLeft: 10 }} />
                    <TextInput
                      style={styles.radiusTextInput}
                      placeholder="Radius"
                      value={radius}
                      onChangeText={setRadius}
                      keyboardType="numeric"
                    />
                    <Text style={styles.radiusUnitMini}>m</Text>
                  </View>
                </View>

                {newGroup.lat && (
                  <View style={styles.coordsDisplay}>
                    <MapPin size={12} color="#10B981" />
                    <Text style={styles.coordsDisplayText}>
                      {parseFloat(newGroup.lat).toFixed(5)}, {parseFloat(newGroup.lng).toFixed(5)}
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]} 
              onPress={handleCreateGroup}
              disabled={isSubmitting}
            >
              {isSubmitting 
                ? <ActivityIndicator color="#fff" /> 
                : <Text style={styles.submitBtnText}>GURUHNI YARATISH</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Karta Modal */}
      <MapPickerModal
        visible={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        onConfirm={handleMapConfirm}
        initialLat={newGroup.lat}
        initialLng={newGroup.lng}
      />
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
  welcomeSubtitle: { color: '#D1FAE5', fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold', marginTop: 4 },
  profileIcon: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, padding: 10 },
  
  content: { flex: 1, paddingHorizontal: 24, marginTop: 16 },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, gap: 6 },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  
  listContent: { paddingBottom: 100 },
  groupCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  iconBox: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' },
  groupName: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  groupSub: { fontSize: 12, color: '#64748B', marginTop: 4, fontWeight: '600' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
  statBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  statText: { fontSize: 11, color: '#475569', fontWeight: '700', marginLeft: 6 },
  
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#94A3B8', fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptySubText: { color: '#CBD5E1', fontSize: 12, marginTop: 6, textAlign: 'center' },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    padding: 24, maxHeight: '92%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B' },
  modalSub: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  closeBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  
  formScroll: { marginBottom: 16 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '800', color: '#334155', marginBottom: 8 },
  input: {
    backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14,
    fontSize: 15, color: '#1E293B', borderWidth: 1, borderColor: '#E2E8F0',
  },
  helpText: { fontSize: 11, color: '#94A3B8', marginTop: 4, fontStyle: 'italic' },

  // Schedule Section Styles
  scheduleSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 20,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 16,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  dateSeparator: {
    paddingBottom: 12,
  },
  durationBox: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  durationInputWrapper: {
    flex: 1,
  },
  durationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  durationInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 16,
    fontWeight: '800',
    color: '#10B981',
    width: 60,
    textAlign: 'center',
  },
  durationUnit: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  durationTip: {
    flex: 1.5,
    marginLeft: 16,
  },
  durationTipText: {
    fontSize: 10,
    color: '#94A3B8',
    lineHeight: 14,
  },
  
  selectionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectCard: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
  },
  selectCardActive: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  selectText: { fontSize: 12, color: '#64748B', fontWeight: '600', maxWidth: 120 },
  selectTextActive: { color: '#059669', fontWeight: '800' },
  
  mapPickerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#E2E8F0',
    borderRadius: 16, padding: 14,
  },
  mapPickerBtnActive: {
    backgroundColor: '#F0FDF4', borderColor: '#10B981',
  },
  mapPickerIconMini: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2,
  },
  mapPickerLabelMini: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  
  radiusInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
  },
  radiusTextInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E293B',
    textAlign: 'center',
  },
  radiusUnitMini: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginRight: 10,
  },
  coordsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  coordsDisplayText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
    fontFamily: 'monospace',
  },
  
  submitBtn: {
    backgroundColor: '#10B981', borderRadius: 18,
    paddingVertical: 18, alignItems: 'center', elevation: 4,
  },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
});
