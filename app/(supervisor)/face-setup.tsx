import { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, 
  Alert, ActivityIndicator, SafeAreaView, Platform, StatusBar, Dimensions 
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, UserCheck, Camera, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImageManipulator from 'expo-image-manipulator';
import faceEngine from '../../src/utils/faceEngine';
import api from '../../src/api/axios';

const { width } = Dimensions.get('window');
const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/';

export default function FaceSetup() {
  const router = useRouter();
  const { userId, userName } = useLocalSearchParams<{ userId: string; userName: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  
  const [isReady, setIsReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedCount, setCapturedCount] = useState(0);
  const [descriptors, setDescriptors] = useState<number[][]>([]);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const cameraRef = useRef<any>(null);
  const processingRef = useRef(false);

  useEffect(() => {
    const init = async () => {
      try {
        await faceEngine.init(MODEL_URL);
        setIsReady(true);
      } catch (e) {
        console.error('AI Init failed', e);
        Alert.alert('AI Error', 'Modellarni yuklab olishda xatolik.');
      }
    };
    init();
  }, []);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Kameraga ruxsat berilmagan</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Ruxsat Berish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const captureFrame = async () => {
    if (processingRef.current || !cameraRef.current || capturedCount >= 1) return;
    
    processingRef.current = true;
    setIsProcessing(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5, // Sifatni qayta kamaytiramiz (Tezlik uchun)
        base64: true,
        skipProcessing: true,
        shutterSound: false
      });

      // Descriptor uchun 160px yetarli
      const optimized = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 150 } }], // 160 dan 150 ga
        { base64: true, format: ImageManipulator.SaveFormat.JPEG }
      );

      const detection = await faceEngine.detectFace(optimized.base64!, true, true);
      
      if (detection && detection.descriptor) {
        const descArray = Array.from(detection.descriptor) as number[];
        setDescriptors([descArray]); 
        setCapturedCount(1);
      } else {
        Alert.alert('Xatolik', 'Rasmda yuz aniqlanmadi. Iltimos, kamera obyektivi toza ekanligini va yuzingizga yorug\'lik tushayotganini tekshiring.');
      }
    } catch (e) {
      console.error('Capture error', e);
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  const saveBiometrics = async () => {
    if (descriptors.length === 0) return;
    
    setIsProcessing(true);
    try {
      const response = await api.post(`/admin/biometrics/register`, {
        user_id: Number(userId),
        descriptor: descriptors[0]
      });

      if (response.data.status) {
        setIsSuccess(true);
        setTimeout(() => router.back(), 2000);
      } else {
        throw new Error(response.data.message);
      }
    } catch (e: any) {
      Alert.alert('Xatolik', e.message || 'Biometrikani saqlashda xatolik');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isSuccess) {
    return (
      <View style={styles.successContainer}>
        <LinearGradient colors={['#10B981', '#059669']} style={styles.successBg}>
          <CheckCircle2 size={80} color="#fff" />
          <Text style={styles.successTitle}>Muvaffaqiyatli!</Text>
          <Text style={styles.successSub}>{userName} uchun biometrika o'rnatildi.</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={24} color="#1E293B" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
            <Text style={styles.headerTitle}>Yuzni Ro'yxatdan O'tkazish</Text>
            <Text style={styles.headerSub}>{userName}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.cameraWrapper}>
            <CameraView 
              ref={cameraRef}
              style={styles.camera} 
              facing="front"
              animateShutter={false}
            />
            <View style={styles.overlay}>
              <View style={[styles.target, capturedCount >= 1 && styles.targetActive]} />
            </View>
            
            {isProcessing && (
              <View style={styles.processingOverlay}>
                <ActivityIndicator color="#fff" size="large" />
                <Text style={styles.processingText}>Tahlil qilinmoqda...</Text>
              </View>
            )}
          </View>

          <View style={styles.infoSection}>
            <View style={styles.stepRow}>
              <ShieldCheck size={20} color="#10B981" />
              <Text style={styles.stepText}>Yuzingizni kadr markazida tuting</Text>
            </View>
            
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${(capturedCount / 1) * 100}%` }]} />
              </View>
              <Text style={styles.progressLabel}>{capturedCount} / 1 namuna olindi</Text>
            </View>

            {capturedCount < 1 ? (
              <TouchableOpacity 
                style={[styles.captureBtn, isProcessing && styles.btnDisabled]} 
                onPress={captureFrame}
                disabled={isProcessing}
              >
                <Camera size={24} color="#fff" />
                <Text style={styles.captureBtnText}>RASMGA OLISH</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={[styles.saveBtn, isProcessing && styles.btnDisabled]} 
                onPress={saveBiometrics}
                disabled={isProcessing}
              >
                <UserCheck size={24} color="#fff" />
                <Text style={styles.saveBtnText}>TIZIMGA BOG'LASH</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
  headerSub: { fontSize: 12, color: '#64748B', fontWeight: '700', marginTop: 2 },
  
  content: { flex: 1, paddingHorizontal: 25, justifyContent: 'center', paddingBottom: 40 },
  cameraWrapper: { width: '100%', aspectRatio: 1, borderRadius: width / 2, overflow: 'hidden', borderWidth: 4, borderColor: '#F1F5F9' },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  target: { width: '80%', height: '80%', borderRadius: width, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)', borderStyle: 'dashed' },
  targetActive: { borderColor: '#10B981', borderStyle: 'solid', borderWidth: 3 },
  
  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  processingText: { color: '#fff', fontSize: 12, fontWeight: '800', marginTop: 12 },
  
  infoSection: { marginTop: 30, marginBottom: 20 },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  stepText: { fontSize: 13, color: '#475569', fontWeight: '700', marginLeft: 10 },
  
  progressContainer: { marginBottom: 30 },
  progressBar: { height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#10B981' },
  progressLabel: { textAlign: 'center', marginTop: 8, fontSize: 11, fontWeight: '800', color: '#94A3B8' },
  
  captureBtn: { backgroundColor: '#3B82F6', borderRadius: 20, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  saveBtn: { backgroundColor: '#10B981', borderRadius: 20, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  btnDisabled: { opacity: 0.7 },
  captureBtnText: { color: '#fff', fontSize: 14, fontWeight: '900', marginLeft: 12, letterSpacing: 1 },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '900', marginLeft: 12, letterSpacing: 1 },
  
  successContainer: { flex: 1 },
  successBg: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  successTitle: { color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 30 },
  successSub: { color: '#D1FAE5', fontSize: 16, textAlign: 'center', marginTop: 12, fontWeight: '600' },
  
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  permissionText: { textAlign: 'center', color: '#64748B', marginBottom: 20 },
  permissionBtn: { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  permissionBtnText: { color: '#fff', fontWeight: '800' }
});
