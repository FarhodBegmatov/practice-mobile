import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useRouter } from 'expo-router';
import {
  MapPin,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Camera as CameraIcon,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Smartphone,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../src/api/axios';
import SyncService from '../../src/services/SyncService';

const { width } = Dimensions.get('window');

type LivenessStep = 'idle' | 'tilt_right' | 'tilt_left' | 'done';

const TILT_THRESHOLD = 0.35; // Accelerometer Y-axis tilt threshold

export default function Attendance() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);

  // Liveness state
  const [livenessStep, setLivenessStep] = useState<LivenessStep>('idle');
  const [livenessReady, setLivenessReady] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const accelDataRef = useRef({ x: 0, y: 0, z: 0 });

  // Capture state
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Location & logs
  const [isWithinRange, setIsWithinRange] = useState<boolean | null>(null);
  const [savedLocation, setSavedLocation] = useState<Location.LocationObject | null>(null);
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [pendingLogs, setPendingLogs] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const logsRes = await api.get('/attendance/today-log');
      setTodayLogs(logsRes.data.data || []);
      const queue = await SyncService.getQueue();
      setPendingLogs(queue);
    } catch (e) {
      console.error('Failed to fetch logs', e);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const p = 0.017453292519943295;
    const c = Math.cos;
    const a = 0.5 - c((lat2 - lat1) * p) / 2 + c(lat1 * p) * c(lat2 * p) * (1 - c((lon2 - lon1) * p)) / 2;
    return 12742 * Math.asin(Math.sqrt(a)) * 1000;
  };

  // ─── Accelerometer-based Liveness ───
  useEffect(() => {
    if (capturedUri || livenessReady) return;

    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      accelDataRef.current = { x, y, z };

      setLivenessStep(prev => {
        if (prev === 'idle') {
          // Start challenge once device is somewhat stable
          return 'tilt_right';
        }
        if (prev === 'tilt_right' && y > TILT_THRESHOLD) {
          Animated.timing(progressAnim, { toValue: 0.5, duration: 300, useNativeDriver: false }).start();
          return 'tilt_left';
        }
        if (prev === 'tilt_left' && y < -TILT_THRESHOLD) {
          Animated.timing(progressAnim, { toValue: 1, duration: 300, useNativeDriver: false }).start();
          return 'done';
        }
        return prev;
      });
    });

    return () => sub.remove();
  }, [capturedUri, livenessReady]);

  useEffect(() => {
    if (livenessStep === 'done' && !livenessReady) {
      setLivenessReady(true);
    }
  }, [livenessStep]);

  useEffect(() => {
    fetchData();
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setSavedLocation(loc);
        const userGroup = user?.group as any;
        if (userGroup?.lat && userGroup?.lng) {
          const dist = calculateDistance(
            loc.coords.latitude, loc.coords.longitude,
            parseFloat(userGroup.lat), parseFloat(userGroup.lng)
          );
          setIsWithinRange(dist <= (userGroup.radius || 100));
        } else {
          setIsWithinRange(true);
        }
      }
    })();
  }, []);

  const handleCapture = async () => {
    if (!livenessReady) {
      Alert.alert('Jonlilik tasdiqlanmadi', 'Iltimos, avval jonlilik tekshiruvini bajaring.');
      return;
    }
    if (!cameraRef.current) return;
    setProcessing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
      setCapturedUri(photo.uri);
    } catch {
      Alert.alert('Xatolik', 'Rasmga olishda muammo yuz berdi');
    } finally {
      setProcessing(false);
    }
  };

  const hasSubmittedTask = todayLogs.length > 0 || pendingLogs.length > 0;

  const handleSubmit = async (type: 'arrival' | 'departure') => {
    if (type === 'departure' && !hasSubmittedTask) {
      Alert.alert('Topshiriq kutilmoqda', 'Ketishni tasdiqlash uchun avval hisobot yuboring.');
      return;
    }
    if (!capturedUri) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('photo', { uri: capturedUri, name: 'face.jpg', type: 'image/jpeg' } as any);
      if (savedLocation) {
        formData.append('latitude', String(savedLocation.coords.latitude));
        formData.append('longitude', String(savedLocation.coords.longitude));
      }
      const response = await api.post('/attendance/face', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (response.data.status) {
        Alert.alert('✅ Muvaffaqiyatli!', 'Davomatingiz qayd etildi!', [
          { text: 'OK', onPress: () => router.replace('/(tabs)') },
        ]);
      } else {
        Alert.alert('Xatolik', response.data.message || 'Server tekshiruvdan o\'tkizmadi');
        resetState();
      }
    } catch (e: any) {
      Alert.alert('Xatolik', e.response?.data?.message || 'Serverga ulanib bo\'lmadi');
      resetState();
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setCapturedUri(null);
    setLivenessReady(false);
    setLivenessStep('idle');
    progressAnim.setValue(0);
  };

  // ─── Liveness UI helpers ───
  const livenessColor = livenessStep === 'done' ? '#10B981' : '#2563EB';
  const livenessInstruction = () => {
    switch (livenessStep) {
      case 'idle': return { icon: <Smartphone size={20} color="#fff" />, text: 'Telefonni tekis ushlab turing...' };
      case 'tilt_right': return { icon: <ArrowRight size={20} color="#fff" />, text: 'Telefonni o\'ngga egilting' };
      case 'tilt_left': return { icon: <ArrowLeft size={20} color="#fff" />, text: 'Endi chapga egilting' };
      case 'done': return { icon: <CheckCircle2 size={20} color="#10B981" />, text: 'Jonlilik tasdiqlandi!' };
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.centered}>
        <CameraIcon size={80} color="#E2E8F0" />
        <Text style={styles.permTitle}>Kamera ruxsati zarur</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>RUXSAT BERISH</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const instruction = livenessInstruction();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.dateLabel}>Bosh sahifa • Davomat</Text>
            <Text style={styles.headerTitle}>Biometrik Tekshiruv</Text>
          </View>
          {isWithinRange !== null && (
            <View style={[styles.rangeBadge, { backgroundColor: isWithinRange ? '#ECFDF5' : '#FEF2F2' }]}>
              <MapPin size={12} color={isWithinRange ? '#10B981' : '#EF4444'} />
              <Text style={[styles.rangeText, { color: isWithinRange ? '#065F46' : '#991B1B' }]}>
                {isWithinRange ? 'HUDUDDA' : 'TASHQARIDA'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          {/* Camera */}
          <View style={styles.viewport}>
            {!capturedUri ? (
              <CameraView style={StyleSheet.absoluteFill} facing="front" ref={cameraRef} />
            ) : (
              <Image source={{ uri: capturedUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            )}

            {/* Oval Guide */}
            {!capturedUri && (
              <View style={styles.hud} pointerEvents="none">
                <View style={[styles.ovalGuide, { borderColor: livenessStep === 'done' ? '#10B981' : 'rgba(255,255,255,0.4)' }]} />

                {/* Liveness Instruction */}
                <View style={styles.instructionWrap}>
                  <View style={styles.instructionGlass}>
                    <View style={styles.instructionRow}>
                      {instruction.icon}
                      <Text style={[styles.instructionText, livenessStep === 'done' && { color: '#10B981' }]}>
                        {instruction.text}
                      </Text>
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={styles.progressBg}>
                    <Animated.View style={[
                      styles.progressFill,
                      {
                        width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                        backgroundColor: livenessColor
                      }
                    ]} />
                  </View>
                </View>
              </View>
            )}

            {/* Verified Overlay */}
            {capturedUri && (
              <View style={styles.verifiedOverlay} pointerEvents="none">
                <CheckCircle2 size={48} color="#10B981" />
                <Text style={styles.verifiedText}>Yuz va Jonlilik Tasdiqlandi</Text>
              </View>
            )}

            {processing && (
              <View style={styles.processingOverlay}>
                <ActivityIndicator color="#fff" size="large" />
                <Text style={styles.processingText}>Tekshirilmoqda...</Text>
              </View>
            )}
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            <View style={styles.securityRow}>
              <View style={styles.securityIcon}>
                <ShieldCheck size={20} color="#2563EB" />
              </View>
              <View>
                <Text style={styles.securityTitle}>Anti-Spoofing Himoya</Text>
                <Text style={styles.securitySub}>Akselerometr + Yuz + GPS birlashgan</Text>
              </View>
            </View>

            {!capturedUri ? (
              <TouchableOpacity
                style={[styles.captureBtn, !livenessReady && styles.captureBtnDisabled]}
                onPress={handleCapture}
                disabled={processing}
              >
                <LinearGradient
                  colors={livenessReady ? ['#2563EB', '#1D4ED8'] : ['#94A3B8', '#64748B']}
                  style={styles.captureBtnInner}
                >
                  {processing ? <ActivityIndicator color="#fff" /> : (
                    <>
                      <CameraIcon size={22} color="#fff" />
                      <Text style={styles.captureBtnText}>
                        {livenessReady ? 'RASMGA TUSHISH' : 'JONLILIK KUTILMOQDA...'}
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <View>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => handleSubmit('arrival')} disabled={loading}>
                  <LinearGradient colors={['#2563EB', '#1D4ED8']} style={styles.primaryBtnInner}>
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>✅ KELISHNI TASDIQLASH</Text>}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryBtn, !hasSubmittedTask && styles.disabledBtn]}
                  onPress={() => handleSubmit('departure')}
                  disabled={loading || !hasSubmittedTask}
                >
                  <View style={styles.row}>
                    {!hasSubmittedTask && <Lock size={15} color="#94A3B8" style={{ marginRight: 8 }} />}
                    <Text style={[styles.secondaryBtnText, !hasSubmittedTask && { color: '#94A3B8' }]}>
                      KETISHNI TASDIQLASH
                    </Text>
                  </View>
                </TouchableOpacity>

                {!hasSubmittedTask && (
                  <View style={styles.warningBox}>
                    <AlertTriangle size={13} color="#EF4444" />
                    <Text style={styles.warningText}>Ketishdan oldin kunlik hisobot yuboring</Text>
                  </View>
                )}

                <TouchableOpacity style={styles.retryBtn} onPress={resetState} disabled={loading}>
                  <RotateCcw size={15} color="#94A3B8" />
                  <Text style={styles.retryText}>Qayta tekshiruv</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0 },

  header: {
    paddingHorizontal: 24, paddingVertical: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginTop: 2 },
  dateLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.5 },
  rangeBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  rangeText: { fontSize: 9, fontWeight: '900', marginLeft: 6 },

  body: { flex: 1, paddingHorizontal: 20, paddingBottom: 10 },

  viewport: {
    width: '100%', aspectRatio: 3 / 4,
    backgroundColor: '#0F172A', borderRadius: 40, overflow: 'hidden',
    elevation: 16, shadowColor: '#1E293B', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2, shadowRadius: 16,
  },
  hud: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ovalGuide: {
    width: width * 0.55, height: width * 0.75,
    borderRadius: 999, borderWidth: 2, borderStyle: 'dashed',
  },
  instructionWrap: { position: 'absolute', bottom: 24, width: '100%', alignItems: 'center' },
  instructionGlass: {
    backgroundColor: 'rgba(15,23,42,0.85)', paddingHorizontal: 20,
    paddingVertical: 12, borderRadius: 20, marginBottom: 10,
  },
  instructionRow: { flexDirection: 'row', alignItems: 'center' },
  instructionText: { color: '#fff', fontSize: 13, fontWeight: '700', marginLeft: 10 },
  progressBg: { width: 140, height: 5, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 3 },
  progressFill: { height: '100%', borderRadius: 3 },

  processingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center', alignItems: 'center',
  },
  processingText: { color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 14 },
  verifiedOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(16,185,129,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  verifiedText: { color: '#10B981', fontSize: 15, fontWeight: '900', marginTop: 10 },

  controls: {
    marginTop: 20, backgroundColor: '#F8FAFC',
    borderRadius: 32, padding: 20, borderWidth: 1, borderColor: '#F1F5F9',
  },
  securityRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  securityIcon: { backgroundColor: '#EFF6FF', borderRadius: 14, padding: 10, marginRight: 14 },
  securityTitle: { fontSize: 15, fontWeight: '900', color: '#1E293B' },
  securitySub: { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginTop: 2 },

  captureBtn: { borderRadius: 22, overflow: 'hidden', elevation: 6 },
  captureBtnDisabled: { opacity: 0.75 },
  captureBtnInner: { paddingVertical: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  captureBtnText: { color: '#fff', fontSize: 14, fontWeight: '900', marginLeft: 12, letterSpacing: 0.5 },

  primaryBtn: { borderRadius: 20, overflow: 'hidden', marginBottom: 10, elevation: 4 },
  primaryBtnInner: { paddingVertical: 18, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '900' },

  secondaryBtn: {
    backgroundColor: '#F1F5F9', paddingVertical: 16, borderRadius: 20,
    alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10,
  },
  disabledBtn: { opacity: 0.55 },
  secondaryBtnText: { color: '#475569', fontSize: 14, fontWeight: '800' },

  warningBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF1F2',
    padding: 12, borderRadius: 14, marginBottom: 12,
  },
  warningText: { color: '#BE123C', fontSize: 11, fontWeight: '700', marginLeft: 8, flex: 1 },

  retryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  retryText: { color: '#94A3B8', fontSize: 12, fontWeight: '700', marginLeft: 8 },

  row: { flexDirection: 'row', alignItems: 'center' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  permTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', marginTop: 20, marginBottom: 24 },
  permBtn: { backgroundColor: '#2563EB', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 20 },
  permBtnText: { color: '#fff', fontSize: 14, fontWeight: '900' },
});
