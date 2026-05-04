import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, Modal, TouchableOpacity, 
  ActivityIndicator, Image, Dimensions, Platform, Alert 
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { X, ShieldCheck, RotateCcw, Camera as CameraIcon } from 'lucide-react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { useFaceDetection } from '../hooks/useFaceDetection';
import faceEngine from '../utils/faceEngine';

const { width } = Dimensions.get('window');
const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/';

interface FaceScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (descriptor: number[], uri: string) => void;
}

export default function FaceScannerModal({ visible, onClose, onSuccess }: FaceScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [isModelsLoaded, setIsModelsLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Liveness Detection Hook
  const { 
    stage, 
    progress, 
    message, 
    capturedUri, 
    reset 
  } = useFaceDetection(cameraRef, visible, visible);

  useEffect(() => {
    if (visible && !isModelsLoaded) {
      loadModels();
    }
  }, [visible]);

  const loadModels = async () => {
    try {
      await faceEngine.init(MODEL_URL);
      setIsModelsLoaded(true);
    } catch (err) {
      console.error('AI Init failed:', err);
      Alert.alert('AI Error', 'Modellarni yuklab olishda xatolik. Internet aloqasini tekshiring.');
    }
  };

  const handleConfirm = async () => {
    if (!capturedUri) return;

    setIsProcessing(true);
    try {
      // 1. Optimize image for descriptor extraction
      const optimized = await ImageManipulator.manipulateAsync(
        capturedUri,
        [{ resize: { width: 160 } }],
        { base64: true, format: ImageManipulator.SaveFormat.JPEG }
      );
      
      // 2. Extract Descriptor
      const detection = await faceEngine.detectFace(optimized.base64!, true, true);
      if (detection && detection.descriptor) {
        onSuccess(Array.from(detection.descriptor), capturedUri);
      } else {
        Alert.alert('Xatolik', 'Yuz aniqlanmadi. Qayta urinib ko\'ring.');
        reset();
      }
    } catch (err) {
      console.error('Descriptor extraction failed:', err);
      Alert.alert('Xatolik', 'Biometrik ma\'lumotni qayta ishlashda xatolik.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!permission) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient colors={['#1e3a8a', '#2563eb']} style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Biometrik Skaner</Text>
          <View style={{ width: 44 }} />
        </LinearGradient>

        <View style={styles.content}>
          {!permission.granted ? (
            <View style={styles.centered}>
              <ShieldCheck size={60} color="#2563EB" />
              <Text style={styles.title}>Kamera ruxsati zarur</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
                <Text style={styles.primaryBtnText}>Ruxsat berish</Text>
              </TouchableOpacity>
            </View>
          ) : !isModelsLoaded ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#2563EB" />
              <Text style={styles.loadingText}>AI Modellar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.scannerWrapper}>
              {!capturedUri ? (
                <View style={styles.cameraContainer}>
                  <CameraView 
                    style={styles.camera} 
                    facing="front" 
                    ref={cameraRef}
                  />
                  <View style={styles.overlay} pointerEvents="none">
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
                </View>
              ) : (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: capturedUri }} style={styles.camera} />
                  <View style={styles.verifiedTag}>
                    <ShieldCheck size={18} color="#10B981" />
                    <Text style={styles.verifiedText}>YUZ ANIQLANDI</Text>
                  </View>
                  
                  <View style={styles.actionSection}>
                    <TouchableOpacity 
                      style={styles.confirmBtn} 
                      onPress={handleConfirm}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={styles.confirmBtnText}>SAQLASH VA DAVOM ETISH</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.retryBtn} onPress={reset} disabled={isProcessing}>
                      <RotateCcw size={18} color="#64748B" />
                      <Text style={styles.retryText}>Qayta urinish</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { 
    height: 100, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingTop: Platform.OS === 'android' ? 30 : 40 
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  closeBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  title: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginTop: 20, textAlign: 'center' },
  loadingText: { marginTop: 15, fontSize: 14, color: '#64748B', fontWeight: '600' },
  primaryBtn: { backgroundColor: '#2563EB', paddingHorizontal: 40, paddingVertical: 18, borderRadius: 20, marginTop: 25 },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  scannerWrapper: { flex: 1 },
  cameraContainer: { flex: 1, position: 'relative' },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  targetMask: { width: width * 0.65, height: width * 0.85, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)', borderRadius: 130, borderStyle: 'dashed' },
  maskSuccess: { borderColor: '#10B981', borderStyle: 'solid', borderWidth: 4 },
  maskError: { borderColor: '#EF4444', borderStyle: 'solid' },
  instructionContainer: { position: 'absolute', bottom: 50, width: '85%' },
  instructionBox: { padding: 20, borderRadius: 25, alignItems: 'center' },
  instructionText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1, marginBottom: 12, textAlign: 'center' },
  progressBarBg: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2 },
  progressBarFill: { height: '100%', backgroundColor: '#3B82F6', borderRadius: 2 },
  previewContainer: { flex: 1 },
  verifiedTag: { position: 'absolute', top: 30, right: 30, backgroundColor: '#fff', flexDirection: 'row', padding: 12, borderRadius: 15, alignItems: 'center', elevation: 5 },
  verifiedText: { color: '#10B981', fontSize: 10, fontWeight: '900', marginLeft: 8 },
  actionSection: { position: 'absolute', bottom: 50, width: '100%', paddingHorizontal: 30 },
  confirmBtn: { backgroundColor: '#10B981', height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  confirmBtnText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  retryBtn: { marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  retryText: { color: '#64748B', fontSize: 14, fontWeight: '700', marginLeft: 10 }
});
