import { useState, useEffect, useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  SafeAreaView,
  StatusBar,
  Dimensions,
  Platform
} from 'react-native';

import { useCameraPermissions, CameraView } from 'expo-camera';
import * as Location from 'expo-location';
import { useAuthStore } from '../../src/store/useAuthStore';
import {
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRightCircle,
  MapPin,
  FileText,
  Camera as CameraIcon,
} from 'lucide-react-native';

import { useFaceDetection } from '../../src/hooks/useFaceDetection';
import faceEngine from '../../src/utils/faceEngine';
import api from '../../src/api/axios';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/'; 

export default function AttendanceScreen() {
  const { user } = useAuthStore();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);

  const [hasStarted, setHasStarted] = useState(false);

  // AI Hook Integration
  const { 
    stage, 
    progress, 
    message, 
    capturedUri, 
    capturedDescriptor, 
    reset 
  } = useFaceDetection(cameraRef, isFocused, hasStarted);

  // States
  const [isLoading, setIsLoading] = useState(false);
  const [isModelsLoaded, setIsModelsLoaded] = useState(false);
  const [isWithinRange, setIsWithinRange] = useState<boolean | null>(null);
  const [savedLocation, setSavedLocation] = useState<Location.LocationObject | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [hasActivityLog, setHasActivityLog] = useState<boolean>(false);

  const [initError, setInitError] = useState(false);

  // 1. Initial Load & Models
  const initModels = async () => {
    try {
      setIsLoading(true);
      setInitError(false);
      await faceEngine.init(MODEL_URL);
      setIsModelsLoaded(true);
    } catch (err) {
      console.error('AI Init failed:', err);
      setInitError(true);
      Alert.alert('AI Error', 'Modellarni yuklab olishda xatolik. Internet aloqasini tekshiring.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initModels();
  }, []);

  // 2. Data Fetching (Attendance & Activity Logs)
  const fetchData = async () => {
    try {
      const attRes = await api.get('/attendance/today');
      setTodayAttendance(attRes.data.data);

      // Kunlik topshiriqni tekshirish (Departure uchun zarur)
      const activityRes = await api.get('/student/activity-logs/today-check');
      setHasActivityLog(activityRes.data.has_log);
    } catch (e) {
      console.error('Fetch error', e);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  // 3. Geofencing Logic
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({});
      setSavedLocation(loc);
      
      const userGroup = user?.group as any;
      if (userGroup?.lat && userGroup?.lng) {
        const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const p = 0.017453292519943295;
          const c = Math.cos;
          const a = 0.5 - c((lat2 - lat1) * p)/2 + c(lat1 * p) * c(lat2 * p) * (1 - c((lon2 - lon1) * p))/2;
          return 12742 * Math.asin(Math.sqrt(a)) * 1000;
        };
        const dist = calculateDistance(
          loc.coords.latitude, loc.coords.longitude,
          parseFloat(userGroup.lat), parseFloat(userGroup.lng)
        );
        setIsWithinRange(dist <= (userGroup.radius || 150));
      } else {
        setIsWithinRange(true);
      }
    })();
  }, [user]);

  // 4. Submit with Business Logic (Activity validation)
  const handleSubmit = async (type: 'arrival' | 'departure') => {
    // Departure uchun xavfsizlik: Activity Log yuklangan bo'lishi shart
    if (type === 'departure' && !hasActivityLog) {
      Alert.alert(
        'Topshiriq jo\'natilmagan',
        'Bugungi kun uchun "Activity Log" (tashkilot hisoboti) yuklanmagan. Avval hisobotni to\'ldiring.',
        [{ text: 'Tushunarli' }]
      );
      return;
    }

    if (!isWithinRange) {
      Alert.alert('Xatolik', 'Siz belgilangan ish zonasidan tashqaridasiz');
      return;
    }

    setIsLoading(true);
    try {
      let descriptor = capturedDescriptor;
      
      // Agar descriptor hali olinmagan bo'lsa (yangi yengil hookda shunday)
      // Uni rasmga qarab bir marta hisoblab olamiz
      if (!descriptor && capturedUri) {
        // ImageManipulator bilan rasmni optimallashtiramiz (descriptor uchun 150px yetarli)
        const optimized = await ImageManipulator.manipulateAsync(
          capturedUri,
          [{ resize: { width: 160 } }],
          { base64: true, format: ImageManipulator.SaveFormat.JPEG }
        );
        
        const detection = await faceEngine.detectFace(optimized.base64!, true, true);
        if (detection && detection.descriptor) {
          descriptor = Array.from(detection.descriptor);
        } else {
          Alert.alert('Xatolik', 'Rasmda yuz aniqlanmadi. Qayta urinib ko\'ring.');
          reset();
          setIsLoading(false);
          return;
        }
      }

      const formData = new FormData();
      formData.append('type', type);
      descriptor?.forEach(val => formData.append('descriptor[]', String(val)));
      
      // Biometrik rasmni ham optimallashtiramiz (Submit vaqtidagi yuklamani kamaytirish uchun)
      const finalPhoto = await ImageManipulator.manipulateAsync(
        capturedUri!,
        [{ resize: { width: 800 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      formData.append('photo', { uri: finalPhoto.uri, name: 'biometric.jpg', type: 'image/jpeg' } as any);
      
      if (savedLocation) {
        formData.append('latitude', String(savedLocation.coords.latitude));
        formData.append('longitude', String(savedLocation.coords.longitude));
      }

      const res = await api.post('/attendance/face', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.status) {
        Alert.alert('Muvaffaqiyatli', 'Davomat muvaffaqiyatli saqlandi');
        reset();
        await fetchData();
      }
    } catch (err: any) {
      Alert.alert('Xatolik', err.response?.data?.message || 'Biometrik tekshiruv xatosi');
      reset();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isFocused) {
      setHasStarted(false);
      reset();
    }
  }, [isFocused]);

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <ShieldCheck size={60} color="#2563EB" />
        <Text style={styles.title}>Kamera ruxsati zarur</Text>
        <Text style={styles.errorDesc}>Iltimos, davomatdan o'tish uchun kameraga ruxsat bering</Text>
        <TouchableOpacity 
          style={styles.primaryBtn} 
          onPress={async () => {
            const res = await requestPermission();
            if (!res.granted && !res.canAskAgain) {
              Alert.alert('Ruxsat berilmadi', 'Sozlamalar orqali kameraga ruxsat bering.');
            }
          }}
        >
          <Text style={styles.primaryBtnText}>Ruxsat berish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.logoText}>FaceID <Text style={{ color: '#2563EB' }}>Attendance</Text></Text>
            <View style={styles.statusChip}>
              <View style={[styles.statusDot, { backgroundColor: isModelsLoaded ? '#10B981' : '#F59E0B' }]} />
              <Text style={styles.statusLabel}>{isModelsLoaded ? 'Offline Ready' : 'AI Loading...'}</Text>
            </View>
          </View>
          {!isModelsLoaded && <ActivityIndicator color="#2563EB" />}
        </View>

        <View style={styles.content}>
          {todayAttendance?.check_in && todayAttendance?.check_out && !capturedUri ? (
            <View style={styles.successCard}>
              <CheckCircle2 size={80} color="#10B981" />
              <Text style={styles.successTitle}>Davomat Yakunlandi</Text>
              <Text style={styles.successDesc}>Bugun uchun barcha qaydlar saqlandi.</Text>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              {(!todayAttendance?.check_in || (todayAttendance?.check_in && hasActivityLog)) ? (
                <View style={styles.viewfinderContainer}>
                  {initError ? (
                    <View style={styles.errorContainer}>
                      <AlertTriangle size={50} color="#EF4444" />
                      <Text style={styles.errorTitle}>AI Modellar Yuklanmadi</Text>
                      <Text style={styles.errorDesc}>Internet ulanishini tekshiring va qayta urining</Text>
                      <TouchableOpacity style={styles.retryInitBtn} onPress={initModels}>
                        <RotateCcw size={18} color="#fff" />
                        <Text style={styles.retryInitText}>Qayta urinish</Text>
                      </TouchableOpacity>
                    </View>
                  ) : !hasStarted ? (
                    <TouchableOpacity 
                      style={styles.startScannerBtn} 
                      onPress={() => setHasStarted(true)}
                    >
                      <View style={styles.startScannerIcon}>
                        <CameraIcon size={40} color="#2563EB" />
                      </View>
                      <Text style={styles.startScannerTitle}>Kamerani ishga tushirish</Text>
                      <Text style={styles.startScannerDesc}>Tizim yuzingizni tanishi uchun kameraga ruxsat bering</Text>
                    </TouchableOpacity>
                  ) : (
                    !capturedUri ? (
                      <>
                        <CameraView 
                          style={styles.camera} 
                          facing="front" 
                          ref={cameraRef}
                        />
                        <View style={styles.scannerOverlay} pointerEvents="none">
                          <View style={[
                            styles.targetMask, 
                            stage === 'SUCCESS' && styles.maskSuccess,
                            stage === 'TIMEOUT' && styles.maskError
                          ]} />

                          <View style={styles.instructionContainer}>
                            <LinearGradient 
                              colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.4)']} 
                              style={styles.instructionBox}
                            >
                              <Text style={styles.instructionText}>{message}</Text>
                              <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
                              </View>
                            </LinearGradient>
                          </View>
                        </View>
                      </>
                    ) : (
                      <View style={styles.previewContainer}>
                        <Image source={{ uri: capturedUri }} style={styles.camera} />
                        <View style={styles.verifiedTag}>
                          <ShieldCheck size={18} color="#10B981" />
                          <Text style={styles.verifiedText}>LIVENESS VERIFIED</Text>
                        </View>
                      </View>
                    )
                  )}
                  {isLoading && <View style={styles.fullOverlay}><ActivityIndicator size="large" color="#fff" /></View>}
                </View>
              ) : (
                <View style={styles.warningContainer}>
                  <View style={styles.warningCard}>
                    <AlertTriangle size={60} color="#F59E0B" />
                    <Text style={styles.warningTitle}>Hisobot topshirilmagan</Text>
                    <Text style={styles.warningDesc}>
                      Dasturdan chiqishni (Ketish) qayd etish uchun avval bugungi "Activity Log" hisobotingizni yuboring.
                    </Text>
                  </View>
                </View>
              )}

              {/* Action Section */}
              <View style={styles.actionSection}>
                {capturedUri ? (
                  <View>
                    <TouchableOpacity 
                      style={[
                        styles.submitBtn,
                        (!!todayAttendance?.check_in && !hasActivityLog) && { opacity: 0.5 }
                      ]} 
                      onPress={() => handleSubmit(!todayAttendance?.check_in ? 'arrival' : 'departure')}
                      disabled={isLoading || (!!todayAttendance?.check_in && !hasActivityLog)}
                    >
                      <LinearGradient 
                        colors={!todayAttendance?.check_in ? ['#2563EB', '#1D4ED8'] : ['#10B981', '#059669']} 
                        style={styles.submitBtnGradient}
                      >
                        <Text style={styles.submitText}>
                          {!todayAttendance?.check_in ? 'KELISHNI TASDIQLASH' : 'KETISHNI TASDIQLASH'}
                        </Text>
                        <ArrowRightCircle color="#fff" size={20} />
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.retryBtn} onPress={reset}>
                      <RotateCcw size={16} color="#64748B" />
                      <Text style={styles.retryText}>Qayta urinish</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.infoCard}>
                     <View style={styles.infoItem}>
                       <ShieldCheck size={18} color="#2563EB" />
                       <Text style={styles.infoLabel}>3D Anti-Spoofing yoqilgan</Text>
                     </View>
                     <View style={styles.infoSeparator} />
                     <View style={styles.infoItem}>
                       <FileText size={18} color={hasActivityLog ? '#10B981' : '#F59E0B'} />
                       <Text style={[styles.infoLabel, { color: hasActivityLog ? '#10B981' : '#F59E0B' }]}>
                         {hasActivityLog ? 'Hisobot topshirilgan' : 'Hisobot kutilmoqda'}
                       </Text>
                     </View>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F1F5F9',
    paddingTop: Platform.OS === 'android' ? 32 : 10 
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  header: { padding: 25, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#0F172A' },
  locationBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  locationText: { fontSize: 13, fontWeight: '700', marginLeft: 6 },
  content: { flex: 1, paddingHorizontal: 25 },
  viewfinderContainer: { width: '100%', aspectRatio: 3/4, borderRadius: 40, overflow: 'hidden', backgroundColor: '#000', elevation: 20 },
  camera: { flex: 1 },
  scannerOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  targetMask: { width: width * 0.62, height: width * 0.82, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)', borderRadius: 130, borderStyle: 'dashed' },
  maskSuccess: { borderColor: '#10B981', borderStyle: 'solid', borderWidth: 4 },
  maskError: { borderColor: '#EF4444', borderStyle: 'solid' },
  instructionContainer: { position: 'absolute', bottom: 30, width: '85%' },
  instructionBox: { padding: 20, borderRadius: 25, alignItems: 'center' },
  instructionText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1, marginBottom: 12, textAlign: 'center' },
  progressBarBg: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2 },
  progressBarFill: { height: '100%', backgroundColor: '#3B82F6', borderRadius: 2 },
  previewContainer: { flex: 1, position: 'relative' },
  verifiedTag: { position: 'absolute', top: 25, right: 25, backgroundColor: '#fff', flexDirection: 'row', padding: 12, borderRadius: 15, alignItems: 'center', elevation: 5 },
  verifiedText: { color: '#10B981', fontSize: 10, fontWeight: '900', marginLeft: 8 },
  actionSection: { marginTop: 30 },
  submitBtn: { borderRadius: 25, overflow: 'hidden', elevation: 10 },
  submitBtnGradient: { paddingVertical: 22, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '900', marginRight: 12, letterSpacing: 1 },
  retryBtn: { marginTop: 15, padding: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  retryText: { color: '#64748B', fontSize: 13, fontWeight: '700', marginLeft: 8 },
  infoCard: { backgroundColor: '#fff', padding: 20, borderRadius: 30, elevation: 5 },
  infoItem: { flexDirection: 'row', alignItems: 'center' },
  infoLabel: { fontSize: 13, fontWeight: '700', marginLeft: 12, color: '#475569' },
  infoSeparator: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 15 },
  successCard: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  successTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A', marginTop: 25 },
  successDesc: { color: '#64748B', marginTop: 10, fontSize: 15 },
  fullOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  primaryBtn: { backgroundColor: '#2563EB', paddingHorizontal: 40, paddingVertical: 18, borderRadius: 20, marginTop: 25 },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  title: { fontSize: 24, fontWeight: '900', color: '#0F172A', marginBottom: 10, textAlign: 'center' },
  warningContainer: { width: '100%', aspectRatio: 3/4, justifyContent: 'center', alignItems: 'center' },
  warningCard: { backgroundColor: '#FFFBEB', padding: 30, borderRadius: 30, alignItems: 'center', borderWidth: 1, borderColor: '#FEF3C7', width: '100%' },
  warningTitle: { fontSize: 20, fontWeight: '900', color: '#92400E', marginTop: 15 },
  warningDesc: { color: '#B45309', textAlign: 'center', marginTop: 10, lineHeight: 20 },
  startScannerBtn: { width: '100%', aspectRatio: 3/4, backgroundColor: '#F8FAFC', borderRadius: 30, borderWidth: 2, borderColor: '#E2E8F0', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', padding: 30 },
  startScannerIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  startScannerTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', marginBottom: 8 },
  startScannerDesc: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 18 },
  logoText: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusLabel: { fontSize: 11, fontWeight: '800', color: '#64748B' },
  errorContainer: { flex: 1, backgroundColor: '#FEF2F2', justifyContent: 'center', alignItems: 'center', padding: 25 },
  errorTitle: { fontSize: 18, fontWeight: '900', color: '#991B1B', marginTop: 15 },
  errorDesc: { fontSize: 13, color: '#B91C1C', textAlign: 'center', marginTop: 8, opacity: 0.8 },
  retryInitBtn: { marginTop: 25, backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 25, paddingVertical: 14, borderRadius: 15, elevation: 5 },
  retryInitText: { color: '#fff', fontWeight: '900', marginLeft: 10, fontSize: 14 }
});


