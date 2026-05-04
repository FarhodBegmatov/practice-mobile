import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  ScrollView, SafeAreaView, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator, StatusBar 
} from 'react-native';
import { 
  ArrowLeft, User, Mail, Phone, Lock, 
  ShieldCheck, Focus, CheckCircle2, Users 
} from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../src/api/axios';
import FaceScannerModal from '../../src/components/FaceScannerModal';

export default function StudentAddScreen() {
  const router = useRouter();
  const { groupId, groupName } = useLocalSearchParams<{ groupId: string; groupName: string }>();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState<number[] | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState(groupId || '');

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const response = await api.get('/admin/groups');
      if (response.data?.status) {
        const fetchedGroups = response.data.data.data ?? response.data.data;
        setGroups(fetchedGroups);
        if (!selectedGroupId && fetchedGroups.length > 0) {
          setSelectedGroupId(fetchedGroups[0].id.toString());
        }
      }
    } catch (e) {
      console.error('Failed to fetch groups', e);
    }
  };

  const handleFaceSuccess = (descriptor: number[], uri: string) => {
    setFaceDescriptor(descriptor);
    setShowScanner(false);
    Alert.alert('Muvaffaqiyat', 'Biometrik ma\'lumot saqlandi ✅');
  };

  const handleCreateStudent = async () => {
    if (!name || !email || !phone || !password) {
      Alert.alert('Xato', 'Iltimos, barcha maydonlarni to\'ldiring');
      return;
    }

    if (!faceDescriptor) {
      Alert.alert('Xato', 'Talabaning yuzini skanerlash majburiy');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/admin/users', {
        name,
        email,
        phone,
        password,
        role: 'student',
        group_id: selectedGroupId,
        face_descriptor: JSON.stringify(faceDescriptor)
      });

      if (response.data.status) {
        Alert.alert('Muvaffaqiyat', 'Yangi talaba muvaffaqiyatli qo\'shildi!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      }
    } catch (e: any) {
      console.error('Failed to create student', e);
      Alert.alert('Xatolik', e.response?.data?.message || 'Talaba qo\'shishda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#065F46', '#10B981']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.push('/(supervisor)')} style={styles.backBtn}>
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Talaba qo'shish</Text>
            <View style={{ width: 44 }} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.formSection}>
            <Text style={styles.sectionLabel}>GURUHNI TANLANG</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupSelector}>
              {groups.map((g) => (
                <TouchableOpacity 
                  key={g.id} 
                  style={[styles.groupChip, selectedGroupId === g.id.toString() && styles.groupChipActive]}
                  onPress={() => setSelectedGroupId(g.id.toString())}
                >
                  <Users size={14} color={selectedGroupId === g.id.toString() ? '#fff' : '#64748B'} />
                  <Text style={[styles.groupChipText, selectedGroupId === g.id.toString() && styles.groupChipTextActive]}>{g.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.divider} />
            
            <Text style={styles.sectionLabel}>ASOSIY MA'LUMOTLAR</Text>
            
            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><User size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="F.I.SH"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Mail size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Elektron pochta"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Phone size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Telefon raqami"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Lock size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Parol"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionLabel}>BIOMETRIK MA'LUMOTLAR</Text>
            
            <TouchableOpacity 
              style={[styles.scannerBtn, faceDescriptor && styles.scannerBtnSuccess]} 
              onPress={() => setShowScanner(true)}
            >
              <View style={styles.scannerIconWrapper}>
                {faceDescriptor ? (
                  <CheckCircle2 size={24} color="#10B981" />
                ) : (
                  <Focus size={24} color="#2563EB" />
                )}
              </View>
              <View style={styles.scannerTextWrapper}>
                <Text style={[styles.scannerTitle, faceDescriptor && styles.scannerTitleSuccess]}>
                  {faceDescriptor ? 'Yuz skanerlandi' : 'Yuzni skanerlash'}
                </Text>
                <Text style={styles.scannerDesc}>
                  {faceDescriptor ? 'Biometrik ma\'lumot muvaffaqiyatli olindi' : 'Talabaning yuzini tizimga saqlash uchun bosing'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.submitBtn, loading && { opacity: 0.7 }]} 
              onPress={handleCreateStudent}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <ShieldCheck size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.submitBtnText}>TALABANI RO'YXATDAN O'TKAZISH</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <FaceScannerModal 
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onSuccess={handleFaceSuccess}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  groupBadge: { textAlign: 'center', color: '#D1FAE5', fontSize: 12, fontWeight: '700', marginTop: 10 },
  scrollView: { flex: 1 },
  formSection: { padding: 24 },
  sectionLabel: { fontSize: 12, fontWeight: '900', color: '#94A3B8', letterSpacing: 1.5, marginBottom: 16 },
  inputGroup: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#fff', borderRadius: 16, 
    paddingHorizontal: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#E2E8F0', height: 56
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1E293B' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 32 },
  
  scannerBtn: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#EFF6FF', borderRadius: 20, 
    padding: 20, marginBottom: 32,
    borderWidth: 1, borderColor: '#DBEAFE', borderStyle: 'dashed'
  },
  scannerBtnSuccess: {
    backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderStyle: 'solid'
  },
  scannerIconWrapper: { 
    width: 50, height: 50, borderRadius: 15, 
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2
  },
  scannerTextWrapper: { flex: 1, marginLeft: 16 },
  scannerTitle: { fontSize: 16, fontWeight: '800', color: '#2563EB' },
  scannerTitleSuccess: { color: '#10B981' },
  scannerDesc: { fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 16 },
  
  submitBtn: { 
    backgroundColor: '#10B981', height: 60, borderRadius: 20, 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#10B981', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5
  },
  submitBtnText: { color: '#fff', fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  groupSelector: { flexDirection: 'row', marginBottom: 10 },
  groupChip: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, marginRight: 10, gap: 8
  },
  groupChipActive: { backgroundColor: '#10B981', borderColor: '#10B981' },
  groupChipText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  groupChipTextActive: { color: '#fff' }
});
