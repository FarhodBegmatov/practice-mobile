import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  ScrollView, SafeAreaView, KeyboardAvoidingView, Platform,
  Image, Alert, ActivityIndicator, StatusBar 
} from 'react-native';
import { 
  ArrowLeft, Camera, User, Mail, Phone, Lock, 
  Check, Save, Eye, EyeOff, ShieldCheck 
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../src/store/useAuthStore';
import api from '../src/api/axios';

export default function ProfileEditScreen() {
  const router = useRouter();
  const { user, fetchMe } = useAuthStore();
  
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
      uploadAvatar(result.assets[0].uri);
    }
  };

  const uploadAvatar = async (uri: string) => {
    const formData = new FormData();
    const filename = uri.split('/').pop() || 'avatar.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image`;

    formData.append('image', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: filename,
      type,
    } as any);

    try {
      setLoading(true);
      await api.post('/profile/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchMe();
      Alert.alert('Muvaffaqiyat', 'Profil rasmi yangilandi');
    } catch (e) {
      console.error('Failed to upload avatar', e);
      Alert.alert('Xato', 'Rasmni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!name || !email) {
      Alert.alert('Xato', 'Ism va email majburiy');
      return;
    }

    try {
      setLoading(true);
      await api.put('/profile', { name, email, phone });
      await fetchMe();
      Alert.alert('Muvaffaqiyat', 'Profil ma\'lumotlari saqlandi');
    } catch (e) {
      console.error('Update failed', e);
      Alert.alert('Xato', 'Ma\'lumotlarni saqlashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Xato', 'Barcha parol maydonlarini to\'ldiring');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Xato', 'Yangi parollar mos kelmadi');
      return;
    }

    try {
      setLoading(true);
      await api.put('/profile/password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Muvaffaqiyat', 'Parol o\'zgartirildi');
    } catch (e) {
      console.error('Password change failed', e);
      Alert.alert('Xato', 'Joriy parol noto\'g\'ri yoki boshqa xatolik');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#1e3a8a', '#2563eb']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Profilni tahrirlash</Text>
            <View style={{ width: 44 }} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarContainer}>
              <Image 
                source={{ uri: avatarUri || user?.avatar_url || 'https://via.placeholder.com/150' }} 
                style={styles.avatar} 
              />
              <TouchableOpacity style={styles.cameraBtn} onPress={handlePickImage}>
                <Camera size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.userRole}>{user?.role?.toUpperCase()}</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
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

            <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateProfile} disabled={loading}>
              <Save size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.saveBtnText}>MA'LUMOTLARNI SAQLASH</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <Text style={styles.sectionLabel}>XAVFSIZLIK</Text>
            
            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Lock size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Joriy parol"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={20} color="#64748B" /> : <Eye size={20} color="#64748B" />}
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Lock size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Yangi parol"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showPassword}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}><Lock size={20} color="#64748B" /></View>
              <TextInput 
                style={styles.input}
                placeholder="Yangi parolni tasdiqlang"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
              />
            </View>

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: '#64748B' }]} 
              onPress={handleChangePassword}
              disabled={loading}
            >
              <ShieldCheck size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.saveBtnText}>PAROLNI YANGILASH</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}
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
  scrollView: { flex: 1 },
  avatarSection: { alignItems: 'center', marginTop: -50, zIndex: 10 },
  avatarContainer: { position: 'relative', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 10 },
  avatar: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: '#fff' },
  cameraBtn: { 
    position: 'absolute', bottom: 0, right: 0, 
    width: 40, height: 40, borderRadius: 20, 
    backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#fff'
  },
  userRole: { marginTop: 12, fontSize: 12, fontWeight: '900', color: '#1e3a8a', letterSpacing: 2 },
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
  saveBtn: { 
    backgroundColor: '#2563eb', height: 56, borderRadius: 16, 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: 8, shadowColor: '#2563eb', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 32 },
  loadingOverlay: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: 'rgba(0,0,0,0.5)', 
    alignItems: 'center', justifyContent: 'center', zIndex: 100 
  }
});
