import { useState, useRef } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Platform
} from 'react-native';
import MapView, { Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { Navigation, Check, X, MapPin } from 'lucide-react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
  onConfirm: (lat: string, lng: string) => void;
  initialLat?: string;
  initialLng?: string;
}

export default function MapPickerModal({ visible, onClose, onConfirm, initialLat, initialLng }: Props) {
  const mapRef = useRef<MapView>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [currentRegion, setCurrentRegion] = useState<Region>({
    latitude: initialLat ? parseFloat(initialLat) : 41.2995,
    longitude: initialLng ? parseFloat(initialLng) : 69.2401,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  const goToMyLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Ruxsat berilmadi', 'Joylashuvni aniqlash uchun ruxsat bering.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const region: Region = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      mapRef.current?.animateToRegion(region, 800);
      setCurrentRegion(region);
    } catch {
      Alert.alert('Xatolik', 'Joylashuvni aniqlab bo\'lmadi.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleConfirm = () => {
    onConfirm(
      currentRegion.latitude.toFixed(6),
      currentRegion.longitude.toFixed(6)
    );
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <X size={20} color="#64748B" />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.title}>Amaliyot Joyi</Text>
            <Text style={styles.subtitle}>Xaritani siljiting, markazga joylang</Text>
          </View>
        </View>

        {/* Map with crosshair */}
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={currentRegion}
            onRegionChangeComplete={(region) => setCurrentRegion(region)}
            showsUserLocation
            showsMyLocationButton={false}
            moveOnMarkerPress={false}
          />

          {/* Fixed crosshair pin in center */}
          <View style={styles.crosshairWrapper} pointerEvents="none">
            <View style={styles.pinShadow} />
            <View style={styles.pinBody}>
              <MapPin size={28} color="#fff" fill="#10B981" />
            </View>
          </View>

          {/* GPS button */}
          <TouchableOpacity
            style={styles.gpsBtn}
            onPress={goToMyLocation}
            disabled={isLocating}
          >
            {isLocating
              ? <ActivityIndicator color="#fff" size="small" />
              : <Navigation size={20} color="#fff" />
            }
          </TouchableOpacity>
        </View>

        {/* Bottom confirm panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.coordCard}>
            <MapPin size={16} color="#10B981" />
            <Text style={styles.coordText}>
              {currentRegion.latitude.toFixed(5)},{'  '}{currentRegion.longitude.toFixed(5)}
            </Text>
          </View>
          <Text style={styles.hint}>Pin markazga to'g'ri kelganda tasdiqlang</Text>

          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} activeOpacity={0.85}>
            <Check size={18} color="#fff" />
            <Text style={styles.confirmText}>SHU JOYNI TANLASH</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? 44 : 58,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
  subtitle: { fontSize: 12, color: '#94A3B8', marginTop: 2 },

  mapContainer: { flex: 1, position: 'relative' },
  map: { ...StyleSheet.absoluteFillObject },

  crosshairWrapper: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -18,
    marginTop: -44,
    alignItems: 'center',
  },
  pinBody: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#10B981',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  pinShadow: {
    position: 'absolute',
    bottom: -6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },

  gpsBtn: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    width: 52, height: 52,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    alignItems: 'center', justifyContent: 'center',
    elevation: 6,
    shadowColor: '#3B82F6',
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },

  bottomPanel: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'android' ? 24 : 38,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  coordCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F0FDF4', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 12,
    marginBottom: 8,
    borderWidth: 1, borderColor: '#D1FAE5',
  },
  coordText: {
    fontSize: 14, fontWeight: '700', color: '#065F46',
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier',
    flex: 1,
  },
  hint: {
    textAlign: 'center', color: '#94A3B8',
    fontSize: 12, fontWeight: '600', marginBottom: 16,
  },
  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#10B981', borderRadius: 18,
    paddingVertical: 16,
    elevation: 4,
    shadowColor: '#10B981',
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  confirmText: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 0.8 },
});
