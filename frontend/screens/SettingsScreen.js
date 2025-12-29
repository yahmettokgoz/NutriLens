import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../config/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

export default function SettingsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [goal, setGoal] = useState('Kilo Ver');
  const [activityLevel, setActivityLevel] = useState('orta');
  
  // Kullanıcı bilgileri
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserData(data);
          setWeight(data.weight?.toString() || '');
          setHeight(data.height?.toString() || '');
          setGoal(data.goal || 'Kilo Ver');
          setActivityLevel(data.activityLevel || 'orta');
        }
      }
      setLoading(false);
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
      setLoading(false);
      Alert.alert('Hata', 'Kullanıcı bilgileri yüklenirken bir hata oluştu.');
    }
  };

  const handleSave = async () => {
    if (!weight || !height) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
      return;
    }

    setSaving(true);
    try {
      const user = auth.currentUser;
      if (user) {
        await updateDoc(doc(db, 'users', user.uid), {
          weight: parseInt(weight),
          height: parseInt(height),
          goal: goal,
          activityLevel: activityLevel,
        });

        Alert.alert('Başarılı', 'Bilgileriniz güncellendi!', [
          {
            text: 'Tamam',
            onPress: () => navigation?.navigate('Dashboard'),
          },
        ]);
      }
    } catch (error) {
      console.error('Güncelleme hatası:', error);
      Alert.alert('Hata', 'Bilgiler güncellenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Çıkış Yap',
      'Çıkış yapmak istediğinize emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              navigation?.navigate('Login');
            } catch (error) {
              console.error('Çıkış hatası:', error);
              Alert.alert('Hata', 'Çıkış yapılırken bir hata oluştu.');
            }
          },
        },
      ]
    );
  };

  const goals = ['Kilo Ver', 'Kilo Al', 'Kilo Koru'];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#28A745" />
        <Text style={styles.loadingText}>Yükleniyor...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil Ayarları</Text>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          {/* Kullanıcı Bilgisi */}
          {userData && (
            <View style={styles.userInfoCard}>
              <View style={styles.avatarContainer}>
                <Ionicons name="person-circle-outline" size={50} color="#28A745" />
              </View>
              <Text style={styles.userName}>
                {userData.firstName} {userData.lastName}
              </Text>
              <Text style={styles.userEmail}>{userData.email}</Text>
            </View>
          )}

          {/* Kilo ve Boy */}
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Text style={styles.label}>Kilo (kg)</Text>
              <TextInput
                style={styles.input}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                placeholder="75"
              />
            </View>
            <View style={styles.halfInput}>
              <Text style={styles.label}>Boy (cm)</Text>
              <TextInput
                style={styles.input}
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
                placeholder="180"
              />
            </View>
          </View>

          {/* Hedef */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Hedef</Text>
            <View style={styles.goalContainer}>
              {goals.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[
                    styles.goalButton,
                    goal === g && styles.goalButtonActive,
                  ]}
                  onPress={() => setGoal(g)}
                >
                  <Text
                    style={[
                      styles.goalButtonText,
                      goal === g && styles.goalButtonTextActive,
                    ]}
                  >
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Aktivite Seviyesi */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Günlük Aktivite Seviyesi</Text>
            <View style={styles.activityRow}>
              <TouchableOpacity
                style={[
                  styles.activityButton,
                  activityLevel === 'az' && styles.activityButtonActive,
                ]}
                onPress={() => setActivityLevel('az')}
              >
                <Text
                  style={[
                    styles.activityButtonText,
                    activityLevel === 'az' && styles.activityButtonTextActive,
                  ]}
                >
                  Az Aktif
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.activityButton,
                  activityLevel === 'orta' && styles.activityButtonActive,
                ]}
                onPress={() => setActivityLevel('orta')}
              >
                <Text
                  style={[
                    styles.activityButtonText,
                    activityLevel === 'orta' && styles.activityButtonTextActive,
                  ]}
                >
                  Orta Aktif
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.activityButton,
                  activityLevel === 'cok' && styles.activityButtonActive,
                ]}
                onPress={() => setActivityLevel('cok')}
              >
                <Text
                  style={[
                    styles.activityButtonText,
                    activityLevel === 'cok' && styles.activityButtonTextActive,
                  ]}
                >
                  Çok Aktif
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Kaydet Butonu */}
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Kaydet</Text>
            )}
          </TouchableOpacity>

          {/* Çıkış Yap Butonu */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={20} color="#DC3545" />
            <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation?.navigate('Dashboard')}
        >
          <Ionicons name="grid-outline" size={24} color="#6C757D" />
          <Text style={styles.navText}>Günlük</Text>
        </TouchableOpacity>
        
        {/* Büyük Orta Buton */}
        <TouchableOpacity 
          style={styles.navItemCenter}
          onPress={() => navigation?.navigate('Camera')}
        >
          <View style={styles.centerButton}>
            <Ionicons name="camera" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.navText}>Besin Yükle</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem}>
          <Ionicons name="settings-outline" size={24} color="#28A745" />
          <Text style={styles.navTextActive}>Ayarlar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6C757D',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 48,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#212529',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  formContainer: {
    gap: 16,
    paddingBottom: 100,
  },
  userInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  avatarContainer: {
    marginBottom: 8,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 13,
    color: '#6C757D',
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  halfInput: {
    flex: 1,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6C757D',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#212529',
  },
  goalContainer: {
    gap: 12,
  },
  goalButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  goalButtonActive: {
    backgroundColor: '#EAF6EC',
    borderColor: '#28A745',
  },
  goalButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6C757D',
  },
  goalButtonTextActive: {
    color: '#28A745',
  },
  activityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  activityButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  activityButtonActive: {
    backgroundColor: '#EAF6EC',
    borderColor: '#28A745',
  },
  activityButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6C757D',
  },
  activityButtonTextActive: {
    color: '#28A745',
  },
  saveButton: {
    backgroundColor: '#28A745',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#DC3545',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC3545',
  },
  footer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E9ECEF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navItemCenter: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
    top: -20,
  },
  centerButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#34D399',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#34D399',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  navText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6C757D',
    marginTop: 4,
  },
  navTextActive: {
    fontSize: 12,
    fontWeight: '500',
    color: '#28A745',
    marginTop: 4,
  },
});
