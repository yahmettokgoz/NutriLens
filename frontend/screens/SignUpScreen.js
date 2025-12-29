import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export default function SignUpScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [gender, setGender] = useState(''); // 'female' or 'male'
  const [goal, setGoal] = useState('Kilo Ver');
  const [activityLevel, setActivityLevel] = useState('orta'); // 'az', 'orta', 'cok'

  const handleSignUp = async () => {
    // Validasyon
    if (!firstName || !lastName || !email || !password || !age || !weight || !height || !gender || !goal || !activityLevel) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurunuz.');
      return;
    }

    try {
      // Firebase Authentication ile kullanıcı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Firestore'a kullanıcı bilgilerini kaydet
      await setDoc(doc(db, 'users', user.uid), {
        firstName,
        lastName,
        email,
        age: parseInt(age),
        weight: parseInt(weight),
        height: parseInt(height),
        gender,
        goal,
        activityLevel,
        createdAt: new Date().toISOString(),
      });

      console.log('Kayıt başarılı:', user.uid);
      
      // Kayıt başarılı mesajı
      Alert.alert('Başarılı!', 'Kayıt başarılı! Giriş yapabilirsiniz.');
      
      // Login sayfasına yönlendir
      navigation?.navigate('Login');
    } catch (error) {
      console.error('Kayıt hatası:', error);
      let errorMessage = 'Kayıt sırasında bir hata oluştu.';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Bu e-posta adresi zaten kullanımda.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Şifre en az 6 karakter olmalıdır.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Geçersiz e-posta adresi.';
      }
      
      Alert.alert('Hata', errorMessage);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Logo Section */}
          <View style={styles.logoContainer}>
            <Ionicons name="happy-outline" size={40} color="#4CAF50" />
            <Text style={styles.logoText}>NutriLens</Text>
          </View>

          {/* Title Section */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Aramıza Katılın</Text>
            <Text style={styles.subtitle}>
              Sağlıklı yaşam yolculuğunuza başlamak için bilgilerinizi girin.
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formContainer}>
            {/* Name Row */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Ad</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Adınız"
                  placeholderTextColor="#9CA3AF"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                />
              </View>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Soyad</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Soyadınız"
                  placeholderTextColor="#9CA3AF"
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>E-posta</Text>
              <TextInput
                style={styles.input}
                placeholder="ornek@email.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Şifre</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Şifrenizi oluşturun"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Age, Weight, Height Row */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.thirdWidth]}>
                <Text style={styles.label}>Yaş</Text>
                <TextInput
                  style={styles.input}
                  placeholder="25"
                  placeholderTextColor="#9CA3AF"
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputGroup, styles.thirdWidth]}>
                <Text style={styles.label}>Kilo (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="70"
                  placeholderTextColor="#9CA3AF"
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputGroup, styles.thirdWidth]}>
                <Text style={styles.label}>Boy (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="175"
                  placeholderTextColor="#9CA3AF"
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Gender and Goal Row */}
            <View style={styles.row}>
              {/* Gender */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Cinsiyet</Text>
                <View style={styles.genderRow}>
                  <TouchableOpacity
                    style={[
                      styles.genderButton,
                      gender === 'female' && styles.genderButtonActive,
                    ]}
                    onPress={() => setGender('female')}
                  >
                    <Text
                      style={[
                        styles.genderButtonText,
                        gender === 'female' && styles.genderButtonTextActive,
                      ]}
                    >
                      Kadın
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.genderButton,
                      gender === 'male' && styles.genderButtonActive,
                    ]}
                    onPress={() => setGender('male')}
                  >
                    <Text
                      style={[
                        styles.genderButtonText,
                        gender === 'male' && styles.genderButtonTextActive,
                      ]}
                    >
                      Erkek
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Goal */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Hedef</Text>
                <View style={styles.pickerWrapper}>
                  <TouchableOpacity
                    style={styles.picker}
                    onPress={() => {
                      // Goal seçimi için modal veya picker açılabilir
                      const goals = ['Kilo Ver', 'Kilo Al', 'Kilo Koru'];
                      const currentIndex = goals.indexOf(goal);
                      const nextIndex = (currentIndex + 1) % goals.length;
                      setGoal(goals[nextIndex]);
                    }}
                  >
                    <Text style={styles.pickerText}>{goal}</Text>
                    <Ionicons
                      name="chevron-down-outline"
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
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
          </View>

          {/* Sign Up Button */}
          <TouchableOpacity
            style={styles.signUpButton}
            onPress={handleSignUp}
            activeOpacity={0.8}
          >
            <Text style={styles.signUpButtonText}>Kaydol</Text>
          </TouchableOpacity>

          {/* Login Link */}
          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>Zaten bir hesabın var mı? </Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Login')}>
              <Text style={styles.loginLink}>Giriş Yap</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 32,
  },
  content: {
    width: '100%',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    gap: 8,
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  titleContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  formContainer: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  inputGroup: {
    gap: 4,
  },
  halfWidth: {
    flex: 1,
  },
  thirdWidth: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  input: {
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#1F2937',
    borderWidth: 0,
  },
  passwordWrapper: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    top: 14,
    padding: 4,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderButtonActive: {
    backgroundColor: '#4CAF50',
  },
  genderButtonText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  genderButtonTextActive: {
    color: '#FFFFFF',
  },
  activityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  activityButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  activityButtonActive: {
    backgroundColor: '#4CAF50',
  },
  activityButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  activityButtonTextActive: {
    color: '#FFFFFF',
  },
  pickerWrapper: {
    position: 'relative',
  },
  picker: {
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: {
    fontSize: 14,
    color: '#1F2937',
  },
  signUpButton: {
    backgroundColor: '#4CAF50',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  signUpButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  loginText: {
    fontSize: 14,
    color: '#6B7280',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
});
