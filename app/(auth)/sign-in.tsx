import { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  StyleSheet, 
  Dimensions, 
  SafeAreaView, 
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator
} from 'react-native';
import { useAuthStore } from '../../src/store/useAuthStore';
import { LogIn, Mail, Lock, ShieldCheck, Eye, EyeOff } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../src/api/axios';

const { width } = Dimensions.get('window');

export default function SignIn() {
  const { login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Xatolik', 'Login va parolni kiritish shart');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      if (response.data && response.data.token) {
        await login(response.data.token, response.data.user);
      } else {
        Alert.alert('Xatolik', 'Serverdan noto\'g\'ri javob keldi');
      }
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Login yoki parol noto\'g\'ri';
      Alert.alert('Xatolik', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{ flex: 1 }}
      >
        <ScrollView style={{ flex: 1 }} bounces={false} showsVerticalScrollIndicator={false}>
          
          {/* Header Section with Gradient */}
          <LinearGradient 
            colors={['#1E293B', '#334155', '#475569']} 
            style={styles.header}
          >
            <SafeAreaView style={styles.headerInner}>
              <View style={styles.logoBadge}>
                <ShieldCheck size={32} color="#10B981" />
              </View>
              <Text style={styles.brandTitle}>Monitoring System</Text>
              <Text style={styles.brandSubtitle}>Talabalar amaliyotini nazorat qilish platformasi</Text>
            </SafeAreaView>
          </LinearGradient>

          {/* Form Section */}
          <View style={styles.formWrapper}>
            <View style={styles.formCard}>
              <Text style={styles.formLabel}>Tizimga kirish</Text>
              
              {/* Email/Login Input */}
              <View style={styles.inputBox}>
                <Mail size={20} color="#94A3B8" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email yoki Login"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              {/* Password Input */}
              <View style={[styles.inputBox, { marginTop: 16 }]}>
                <Lock size={20} color="#94A3B8" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Parol"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={20} color="#94A3B8" /> : <Eye size={20} color="#94A3B8" />}
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.forgotBtn}>
                <Text style={styles.forgotText}>Parolni unutdingizmi?</Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity 
                style={[styles.loginBtn, loading && styles.btnDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                <LinearGradient 
                  colors={['#2563EB', '#1D4ED8']} 
                  style={styles.btnGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.btnText}>TIZIMGA KIRISH</Text>
                      <LogIn size={20} color="#fff" style={{ marginLeft: 10 }} />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Agar tizimda mavjud bo'lmasangiz,</Text>
              <Text style={styles.footerTextBold}>administrator bilan bog'laning</Text>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

import { ScrollView } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { 
    height: width * 0.8, 
    borderBottomLeftRadius: 50, 
    borderBottomRightRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#1E293B',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }
  },
  headerInner: { alignItems: 'center', paddingHorizontal: 40, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0 },
  logoBadge: { 
    width: 70, 
    height: 70, 
    borderRadius: 24, 
    backgroundColor: 'rgba(255,255,255,0.1)', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  brandTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginTop: 16, letterSpacing: 0.5 },
  brandSubtitle: { color: '#94A3B8', fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 20, fontWeight: '500' },

  formWrapper: { marginTop: -60, paddingHorizontal: 24 },
  formCard: { 
    backgroundColor: '#FFFFFF', 
    borderRadius: 36, 
    padding: 32,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  formLabel: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 24, textAlign: 'center' },
  
  inputBox: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F8FAFC', 
    borderRadius: 20, 
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, height: 56, color: '#1E293B', fontSize: 15, fontWeight: '600' },
  
  forgotBtn: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { color: '#64748B', fontSize: 12, fontWeight: '700' },

  loginBtn: { marginTop: 32, borderRadius: 20, overflow: 'hidden', elevation: 5, shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  btnGradient: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  btnDisabled: { opacity: 0.7 },

  footer: { marginTop: 40, alignItems: 'center', marginBottom: 40 },
  footerText: { color: '#94A3B8', fontSize: 12, fontWeight: '500' },
  footerTextBold: { color: '#64748B', fontSize: 13, fontWeight: '800', marginTop: 4 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
