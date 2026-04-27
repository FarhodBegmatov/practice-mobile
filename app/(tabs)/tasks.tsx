import { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  ActivityIndicator, 
  Image, 
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Dimensions,
  Platform
} from 'react-native';
import { useAuthStore } from '../../src/store/useAuthStore';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { 
  ClipboardList, 
  Plus, 
  FileText, 
  ImageIcon, 
  Send, 
  X, 
  Clock, 
  CheckCircle2, 
  File, 
  WifiOff, 
  Cloud,
  FileUp,
  Image as LucideImage
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../src/api/axios';
import { useNetwork } from '../../src/hooks/useNetwork';
import SyncService, { UnsentLog } from '../../src/services/SyncService';

const { width } = Dimensions.get('window');

export default function Tasks() {
  const { user } = useAuthStore();
  const { isConnected, isSyncing } = useNetwork();
  const [logs, setLogs] = useState<any[]>([]);
  const [pendingLogs, setPendingLogs] = useState<UnsentLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [description, setDescription] = useState('');
  const [selectedImages, setSelectedImages] = useState<any[]>([]);
  const [selectedDocuments, setSelectedDocuments] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const localQueue = await SyncService.getQueue();
      setPendingLogs(localQueue);
      const attendanceRes = await api.get('/attendance/today');
      setTodayAttendance(attendanceRes.data.data);
      if (isConnected) {
        const logsRes = await api.get('/attendance/today-log');
        setLogs(logsRes.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch tasks', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isConnected, isSyncing]);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 10, // Bir vaqtda 10 tagacha rasm
        allowsEditing: false, // Qirqish oynasini butunlay o'chiramiz
        quality: 0.7,
      });
      
      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => ({
          uri: asset.uri,
          name: asset.fileName || `image-${Date.now()}.jpg`,
          type: 'image/jpeg'
        }));
        setSelectedImages(prev => [...prev, ...newImages]);
      }
    } catch (e) {
      console.error('Image picking error:', e);
      Alert.alert('Xatolik', 'Rasmni tanlashda xatolik yuz berdi');
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({ 
      type: '*/*',
      multiple: true 
    });
    
    if (!result.canceled) {
      const newDocs = result.assets.map(asset => ({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || 'application/octet-stream'
      }));
      setSelectedDocuments(prev => [...prev, ...newDocs]);
    }
  };

  const handleSubmit = async () => {
    if (!description || description.length < 10) {
      Alert.alert('Xatolik', 'Hisobot kamida 10 ta belgidan iborat bo\'lishi kerak');
      return;
    }
    if (!todayAttendance) {
      Alert.alert('Davomat topilmadi', 'Avval Davomat sahifasida kirishni qayd eting');
      return;
    }

    setSubmitting(true);
    try {
      if (!isConnected) {
        await SyncService.addToQueue({
          attendance_id: todayAttendance.id,
          description: description,
          images: selectedImages,
          documents: selectedDocuments
        });
        Alert.alert('Offline saqlandi', 'Internet qaytgach avtomatik yuboriladi');
        resetForm();
        fetchData();
      } else {
        const formData = new FormData();
        formData.append('attendance_id', todayAttendance.id.toString());
        formData.append('description', description);
        
        // Bir nechta rasmlarni yuborish
        for (const img of selectedImages) {
          const optimized = await ImageManipulator.manipulateAsync(
            img.uri,
            [{ resize: { width: 1024 } }],
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
          );
          formData.append('images[]', { 
            uri: optimized.uri, 
            name: img.name, 
            type: 'image/jpeg' 
          } as any);
        }

        // Bir nechta hujjatlarni yuborish
        selectedDocuments.forEach(doc => {
          formData.append('documents[]', {
            uri: doc.uri,
            name: doc.name,
            type: doc.type
          } as any);
        });

        const response = await api.post('/attendance/logs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        
        if (response.data.status) {
          Alert.alert('Muvaffaqiyatli', 'Hisobot yuborildi');
          resetForm();
          fetchData();
        }
      }
    } catch (e: any) {
      Alert.alert('Xatolik', e.response?.data?.message || 'Yuborishda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setDescription('');
    setSelectedImages([]);
    setSelectedDocuments([]);
    setIsFormVisible(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSubtitle}>Bugun nimalar qildingiz?</Text>
            <Text style={styles.headerTitle}>Topshiriqlar</Text>
          </View>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setIsFormVisible(!isFormVisible)}
          >
            <LinearGradient colors={['#2563EB', '#1D4ED8']} style={styles.addBtnGradient}>
              {isFormVisible ? <X size={22} color="#fff" /> : <Plus size={22} color="#fff" />}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Dynamic Status Banners */}
        {isSyncing && (
          <View style={styles.syncBanner}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.syncText}>Sinxronizatsiya qilinmoqda...</Text>
          </View>
        )}
        {!isConnected && (
          <View style={styles.offlineBanner}>
            <WifiOff size={14} color="#fff" />
            <Text style={styles.offlineText}>Offline Rejim Faol</Text>
          </View>
        )}

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchData} colors={["#2563EB"]} />}
        >
          {isFormVisible && (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>Yangi hisobot yuborish</Text>
              
              <TextInput
                style={styles.textInput}
                placeholder="Bajarilgan ishlar haqida umumiy ma'lumot..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />

              <View style={styles.attachmentRow}>
                <TouchableOpacity style={styles.attachmentBtn} onPress={pickImage}>
                  <LucideImage size={20} color="#64748B" />
                  <Text style={styles.attachmentBtnText}>Rasm qo'shish</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.attachmentBtn} onPress={pickDocument}>
                  <FileUp size={20} color="#64748B" />
                  <Text style={styles.attachmentBtnText}>Fayl qo'shish</Text>
                </TouchableOpacity>
              </View>

              {(selectedImages.length > 0 || selectedDocuments.length > 0) && (
                <View style={styles.previewSection}>
                  {selectedImages.map((img, idx) => (
                    <View key={`img-${idx}`} style={styles.previewItem}>
                      <ImageIcon size={14} color="#10B981" />
                      <Text style={styles.previewText} numberOfLines={1}>{img.name}</Text>
                      <TouchableOpacity onPress={() => setSelectedImages(prev => prev.filter((_, i) => i !== idx))}>
                        <X size={14} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  {selectedDocuments.map((doc, idx) => (
                    <View key={`doc-${idx}`} style={[styles.previewItem, { borderColor: '#DBEAFE' }]}>
                      <File size={14} color="#3B82F6" />
                      <Text style={[styles.previewText, { color: '#3B82F6' }]} numberOfLines={1}>{doc.name}</Text>
                      <TouchableOpacity onPress={() => setSelectedDocuments(prev => prev.filter((_, i) => i !== idx))}>
                        <X size={14} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity 
                style={[styles.submitBtn, submitting && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Send size={18} color="#fff" />
                    <Text style={styles.submitBtnText}>{isConnected ? 'HISOBOTNI YUBORISH' : 'OFFLINE SAQLASH'}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Timeline View */}
          <View style={styles.timelineContainer}>
            {pendingLogs.length > 0 && (
              <View style={styles.timelineGroup}>
                <Text style={styles.groupTitle}>NAVBATDAGI (OFFLINE)</Text>
                {pendingLogs.map((log, idx) => (
                  <View key={`pending-${idx}`} style={styles.logCard}>
                    <View style={styles.timelineLine} />
                    <View style={[styles.timelineDot, { backgroundColor: '#F97316' }]} />
                    <View style={styles.logContent}>
                      <View style={styles.logHeader}>
                        <View style={styles.offlineBadge}>
                          <WifiOff size={10} color="#F97316" />
                          <Text style={styles.offlineBadgeText}>OFFLINE</Text>
                        </View>
                      </View>
                      <Text style={styles.logDesc}>{log.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.groupTitle}>BUGUNGI HISOBOTLAR</Text>
            {logs.length === 0 && pendingLogs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                  <ClipboardList size={40} color="#E2E8F0" />
                </View>
                <Text style={styles.emptyText}>Hali hech qanday hisobot yuborilmagan</Text>
              </View>
            ) : (
              logs.map((log) => (
                <View key={log.id} style={styles.logCard}>
                  <View style={styles.timelineLine} />
                  <View style={styles.timelineDot} />
                  <View style={styles.logContent}>
                    <View style={styles.logHeader}>
                      <View style={styles.timeRow}>
                        <Clock size={12} color="#94A3B8" />
                        <Text style={styles.timeText}>{log.created_at || log.time}</Text>
                      </View>
                      <View style={styles.statusBadge}>
                        <CheckCircle2 size={10} color="#10B981" />
                        <Text style={styles.statusText}>TASDIQLANDI</Text>
                      </View>
                    </View>
                    <Text style={styles.logDesc}>{log.description}</Text>
                    
                    <View style={styles.attachmentIndicatorRow}>
                      {log.image_url && (
                        <View style={styles.indicator}>
                          <ImageIcon size={12} color="#059669" />
                          <Text style={styles.indicatorText}>Rasm</Text>
                        </View>
                      )}
                      {log.document_url && (
                        <View style={[styles.indicator, { backgroundColor: '#EFF6FF' }]}>
                          <File size={12} color="#2563EB" />
                          <Text style={[styles.indicatorText, { color: '#2563EB' }]}>Hujjat</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 24, 
    paddingTop: 12, 
    paddingBottom: 24 
  },
  headerTitle: { fontSize: 32, fontWeight: '900', color: '#1E293B' },
  headerSubtitle: { fontSize: 12, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  addButton: { borderRadius: 20, overflow: 'hidden', elevation: 8, shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  addBtnGradient: { padding: 12, alignItems: 'center', justifyContent: 'center' },

  syncBanner: { backgroundColor: '#2563EB', paddingVertical: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  syncText: { color: '#fff', fontSize: 11, fontWeight: '800', marginLeft: 8 },
  offlineBanner: { backgroundColor: '#F97316', paddingVertical: 6, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  offlineText: { color: '#fff', fontSize: 10, fontWeight: '900', marginLeft: 6, letterSpacing: 1 },

  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 12 },

  formContainer: { 
    backgroundColor: '#F8FAFC', 
    padding: 24, 
    borderRadius: 32, 
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  formTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 20 },
  textInput: { 
    backgroundColor: '#fff', 
    borderRadius: 20, 
    padding: 20, 
    fontSize: 15, 
    color: '#1E293B', 
    borderWidth: 1, 
    borderColor: '#E2E8F0',
    minHeight: 120
  },
  attachmentRow: { flexDirection: 'row', marginTop: 16 },
  attachmentBtn: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#fff', 
    paddingVertical: 14, 
    borderRadius: 16, 
    borderWidth: 1, 
    borderStyle: 'dashed', 
    borderColor: '#CBD5E1',
    marginHorizontal: 4
  },
  attachmentBtnText: { color: '#64748B', fontSize: 13, fontWeight: '700', marginLeft: 8 },

  previewSection: { marginTop: 16, gap: 8 },
  previewItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#ECFDF5', 
    padding: 12, 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: '#D1FAE5' 
  },
  previewText: { flex: 1, color: '#059669', fontSize: 11, fontWeight: '700', marginLeft: 8 },

  submitBtn: { 
    backgroundColor: '#2563EB', 
    paddingVertical: 18, 
    borderRadius: 20, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginTop: 24,
    elevation: 4,
    shadowColor: '#2563EB',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },
  btnDisabled: { backgroundColor: '#CBD5E1' },
  submitBtnText: { color: '#fff', fontSize: 13, fontWeight: '900', marginLeft: 10, letterSpacing: 0.5 },

  timelineContainer: { marginTop: 8 },
  timelineGroup: { marginBottom: 32 },
  groupTitle: { fontSize: 10, fontWeight: '900', color: '#94A3B8', letterSpacing: 1.5, marginBottom: 20 },
  
  logCard: { flexDirection: 'row', marginBottom: 24, minHeight: 80 },
  timelineLine: { position: 'absolute', left: 6, top: 24, bottom: -24, width: 2, backgroundColor: '#F1F5F9' },
  timelineDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#2563EB', borderWidth: 3, borderColor: '#FFFFFF', zIndex: 10, marginTop: 4 },
  logContent: { flex: 1, marginLeft: 20, backgroundColor: '#FFFFFF', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F8FAFC', elevation: 2, shadowColor: '#000', shadowOpacity: 0.02, shadowRadius: 10 },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'center' },
  timeText: { fontSize: 11, color: '#94A3B8', marginLeft: 6, fontWeight: '700' },
  statusBadge: { backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  statusText: { color: '#10B981', fontSize: 9, fontWeight: '900', marginLeft: 4 },
  offlineBadge: { backgroundColor: '#FFF7ED', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  offlineBadgeText: { color: '#F97316', fontSize: 9, fontWeight: '900', marginLeft: 4 },
  logDesc: { fontSize: 14, color: '#475569', lineHeight: 22, fontWeight: '500' },

  attachmentIndicatorRow: { flexDirection: 'row', marginTop: 12, gap: 8 },
  indicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  indicatorText: { fontSize: 9, color: '#16A34A', fontWeight: '800', marginLeft: 4 },

  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyText: { color: '#CBD5E1', fontSize: 14, fontWeight: '600', textAlign: 'center' }
});
