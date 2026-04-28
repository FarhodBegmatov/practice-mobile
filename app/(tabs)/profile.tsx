import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ScrollView, SafeAreaView, StatusBar, Dimensions, Platform } from 'react-native';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useRouter } from 'expo-router';
import { 
  User as UserIcon, 
  Mail, 
  Phone, 
  Building2, 
  Users, 
  LogOut, 
  ChevronRight, 
  ShieldCheck, 
  Settings,
  Bell,
  Info,
  CreditCard
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function Profile() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert(
      'Tizimdan chiqish',
      'Haqiqatan ham hisobdan chiqmoqchimisiz?',
      [
        { text: 'Yo\'q', style: 'cancel' },
        { 
          text: 'Chiqish', 
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/sign-in');
          }
        }
      ]
    );
  };

  const ActionItem = ({ icon: Icon, label, color, onPress, isLast = false }: any) => (
    <TouchableOpacity 
      style={[styles.actionItem, isLast && { borderBottomWidth: 0 }]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
        <Icon size={20} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
      <ChevronRight size={18} color="#CBD5E1" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        
        {/* Header Hero Section */}
        <LinearGradient 
          colors={['#1E293B', '#334155']} 
          start={{ x: 0, y: 0 }} 
          end={{ x: 1, y: 1 }} 
          style={styles.hero}
        >
          <SafeAreaView>
            <View style={styles.heroContent}>
              <View style={styles.avatarWrapper}>
                <View style={styles.avatarBorder}>
                  {user?.avatar_url ? (
                    <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
                  ) : (
                    <UserIcon size={56} color="#94A3B8" />
                  )}
                </View>
                <View style={styles.activeDot} />
              </View>
              
              <Text style={styles.userName}>{user?.name}</Text>
              <View style={styles.roleBadge}>
                <ShieldCheck size={12} color="#10B981" />
                <Text style={styles.roleText}>{user?.role === 'student' ? 'TALABA' : user?.role?.toUpperCase()}</Text>
              </View>

              <TouchableOpacity 
                style={styles.editBtn} 
                onPress={() => router.push('/profile-edit')}
                activeOpacity={0.7}
              >
                <Text style={styles.editBtnText}>PROFILNI TAHRIRLASH</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* Content Section */}
        <View style={styles.content}>
          
          {/* Organization Info Card */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Ma'lumotlar</Text>
            
            <View style={styles.infoRow}>
              <View style={styles.infoIconBg}><Building2 size={18} color="#2563EB" /></View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>TASHKILOT</Text>
                <Text style={styles.infoValue}>{user?.organization?.name || 'Kiritilmagan'}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconBg}><Users size={18} color="#7C3AED" /></View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>GURUH</Text>
                <Text style={styles.infoValue}>{user?.group?.name || 'Kiritilmagan'}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconBg}><Phone size={18} color="#F59E0B" /></View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>TELEFON RAQAMI</Text>
                <Text style={styles.infoValue}>{user?.phone || 'Kiritilmagan'}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconBg}><Mail size={18} color="#065F46" /></View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>EMAIL</Text>
                <Text style={styles.infoValue}>{user?.email || 'Kiritilmagan'}</Text>
              </View>
            </View>
          </View>

          {/* Settings Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sozlamalar</Text>
            <ActionItem 
              icon={Bell} 
              label="Bildirishnomalar" 
              color="#F59E0B" 
              onPress={() => router.push('/(tabs)/notifications')} 
            />
            <ActionItem 
              icon={Settings} 
              label="Ilova sozlamalari" 
              color="#64748B" 
              onPress={() => {}} 
            />
            <ActionItem 
              icon={Info} 
              label="Ilova haqida" 
              color="#3B82F6" 
              onPress={() => {}} 
              isLast={true}
            />
          </View>

          {/* Danger Zone */}
          <View style={[styles.card, { borderColor: '#FEE2E2', backgroundColor: '#FFFDFD' }]}>
            <Text style={[styles.sectionTitle, { color: '#EF4444' }]}>Xavfli hudud</Text>
            <TouchableOpacity 
              style={styles.logoutBtn} 
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <View style={styles.logoutIconBg}>
                <LogOut size={20} color="#EF4444" />
              </View>
              <Text style={styles.logoutLabel}>Tizimdan chiqish</Text>
              <ChevronRight size={18} color="#FCA5A5" />
            </TouchableOpacity>
          </View>

          <Text style={styles.versionText}>Versiya 1.2.0 • Premium Edition</Text>
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollView: { flex: 1 },
  hero: { 
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 20 : 40,
    paddingBottom: 60, 
    borderBottomLeftRadius: 48, 
    borderBottomRightRadius: 48,
    elevation: 20,
    shadowColor: '#1E293B',
    shadowOpacity: 0.3,
    shadowRadius: 20
  },
  heroContent: { alignItems: 'center', marginTop: 20 },
  avatarWrapper: { position: 'relative' },
  avatarBorder: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: '#334155', 
    borderWidth: 4, 
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', 
    justifyContent: 'center',
    overflow: 'hidden'
  },
  avatar: { width: '100%', height: '100%' },
  activeDot: { 
    position: 'absolute', 
    bottom: 5, 
    right: 5, 
    width: 22, 
    height: 22, 
    borderRadius: 11, 
    backgroundColor: '#10B981', 
    borderWidth: 4, 
    borderColor: '#1E293B' 
  },
  userName: { fontSize: 28, fontWeight: '900', color: '#FFFFFF', marginTop: 16 },
  roleBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'rgba(255,255,255,0.1)', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12, 
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)'
  },
  roleText: { color: '#10B981', fontSize: 10, fontWeight: '900', marginLeft: 6, letterSpacing: 1 },
  editBtn: { 
    marginTop: 15, 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 12, 
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  editBtnText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  content: { paddingHorizontal: 24, marginTop: -30 },
  card: { 
    backgroundColor: '#FFFFFF', 
    borderRadius: 32, 
    padding: 24, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 15,
    elevation: 4
  },
  sectionTitle: { fontSize: 12, fontWeight: '900', color: '#94A3B8', letterSpacing: 1.5, marginBottom: 20, textTransform: 'uppercase' },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  infoIconBg: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 9, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.5 },
  infoValue: { fontSize: 15, fontWeight: '700', color: '#1E293B', marginTop: 2 },

  actionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  actionLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: '#334155' },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  logoutIconBg: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  logoutLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: '#EF4444' },

  versionText: { textAlign: 'center', color: '#CBD5E1', fontSize: 11, fontWeight: '600', marginTop: 10 }
});
