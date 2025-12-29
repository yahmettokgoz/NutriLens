import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { auth, db } from '../config/firebase';
import { collection, addDoc } from 'firebase/firestore';

export default function CameraScreen({ navigation, onImageCaptured }) {
  const [loading, setLoading] = useState(false);
  const [currentImageUri, setCurrentImageUri] = useState(null);

  const saveMeal = async (result, mealType, imageUri) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Hata', 'Kullanıcı oturumu bulunamadı.');
        return;
      }

      // Bugünün tarihini al (sadece tarih, saat olmadan)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Fotoğrafı base64'e çevir (küçültülmüş hali)
      let imageBase64 = null;
      if (imageUri) {
        console.log('imageUri:', imageUri);
        try {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          await new Promise((resolve) => {
            reader.onloadend = () => {
              imageBase64 = reader.result;
              console.log('imageBase64 uzunluğu:', imageBase64?.length);
              resolve();
            };
          });
        } catch (error) {
          console.error('Fotoğraf dönüştürme hatası:', error);
        }
      } else {
        console.log('imageUri boş!');
      }

      // Firebase'e kaydet
      await addDoc(collection(db, 'meals'), {
        userId: user.uid,
        foodName: result.prediction,
        confidence: result.confidence,
        calories: result.nutrition.calories,
        protein: result.nutrition.protein,
        carbs: result.nutrition.carbs,
        fat: result.nutrition.fat,
        servingSize: result.nutrition.serving_size,
        mealType: mealType, // 'breakfast', 'lunch', 'dinner'
        date: today.toISOString(),
        createdAt: new Date().toISOString(),
        imageBase64: imageBase64, // Base64 fotoğraf
      });

      Alert.alert('Başarılı!', 'Yemek eklendi.', [
        {
          text: 'Tamam',
          onPress: () => navigation?.navigate('Dashboard'),
        },
      ]);
    } catch (error) {
      console.error('Meal kaydetme hatası:', error);
      Alert.alert('Hata', 'Yemek kaydedilirken bir hata oluştu.');
    }
  };

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera kullanabilmek için izin vermeniz gerekiyor.');
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCurrentImageUri(result.assets[0].uri);
        setLoading(true);
        await sendImageToBackend(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Fotoğraf çekme hatası:', error);
      Alert.alert('Hata', 'Fotoğraf çekerken bir hata oluştu.');
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCurrentImageUri(result.assets[0].uri);
        setLoading(true);
        await sendImageToBackend(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Galeri seçme hatası:', error);
      Alert.alert('Hata', 'Galeri açılırken bir hata oluştu.');
    }
  };

  const sendImageToBackend = async (imageUri) => {
    try {
      // Resmi base64'e çevir
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      // Base64'e çevirme işlemini Promise ile wrap edelim
      const base64data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
        
      // Backend'e gönder
      const apiResponse = await fetch('http://10.107.198.177:5000/api/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: base64data,
        }),
      });

      const result = await apiResponse.json();
      setLoading(false);

      if (result.success) {
        // Öğün zamanı seçimi
        Alert.alert(
          'Yemek Tespit Edildi!',
          `${result.prediction}\nGüven: %${result.confidence}\n\nKalori: ${result.nutrition.calories} kcal\nProtein: ${result.nutrition.protein}g\nKarbonhidrat: ${result.nutrition.carbs}g\nYağ: ${result.nutrition.fat}g\n\nBu yemeği hangi öğüne eklemek istersiniz?`,
          [
            {
              text: 'Sabah',
              onPress: () => saveMeal(result, 'breakfast', imageUri),
            },
            {
              text: 'Öğle',
              onPress: () => saveMeal(result, 'lunch', imageUri),
            },
            {
              text: 'Akşam',
              onPress: () => saveMeal(result, 'dinner', imageUri),
            },
            {
              text: 'İptal',
              style: 'cancel',
            },
          ]
        );
      } else {
        Alert.alert('Hata', result.error || 'Tahmin yapılırken bir hata oluştu.');
      }
    } catch (error) {
      setLoading(false);
      console.error('Backend isteği hatası:', error);
      Alert.alert('Hata', 'Sunucuya bağlanırken bir hata oluştu. Backend çalışıyor mu?');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation?.navigate('Dashboard')}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Fotoğraf Yükle</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Ionicons name="camera-outline" size={120} color="#34D399" />
        <Text style={styles.subtitle}>Yemeğinizin fotoğrafını çekin</Text>
        <Text style={styles.description}>
          veya galerinizden bir fotoğraf seçin
        </Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.cameraButton}
            onPress={takePhoto}
            disabled={loading}
          >
            <Ionicons name="camera" size={24} color="#fff" />
            <Text style={styles.buttonText}>Fotoğraf Çek</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.galleryButton}
            onPress={pickFromGallery}
            disabled={loading}
          >
            <Ionicons name="images" size={24} color="#34D399" />
            <Text style={styles.galleryButtonText}>Galeriden Seç</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Loading Modal */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color="#34D399" />
            <Text style={styles.loadingText}>Analiz ediliyor...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 24,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 48,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  cameraButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34D399',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  galleryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#34D399',
    gap: 12,
  },
  galleryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#34D399',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
});
