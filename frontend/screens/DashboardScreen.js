import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { collection, query, where, getDocs, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebase';

export default function DashboardScreen({ navigation }) {
  const [selectedTab, setSelectedTab] = useState('breakfast');
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showCalendar, setShowCalendar] = useState(false);
  const [userData, setUserData] = useState(null);
  const [dailyStats, setDailyStats] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });

  // BMR Hesaplama Fonksiyonu (Mifflin-St Jeor)
  const calculateBMR = (weight, height, age, gender) => {
    if (gender === 'male') {
      return (10 * weight) + (6.25 * height) - (5 * age) + 5;
    } else {
      return (10 * weight) + (6.25 * height) - (5 * age) - 161;
    }
  };

  // Aktivite Çarpanı
  const getActivityMultiplier = (activityLevel) => {
    switch (activityLevel) {
      case 'az': return 1.2;
      case 'orta': return 1.375;
      case 'cok': return 1.55;
      default: return 1.2;
    }
  };

  // Hedef Kalori Hesaplama
  const calculateTargetCalories = () => {
    if (!userData) return 2000;

    const bmr = calculateBMR(userData.weight, userData.height, userData.age, userData.gender);
    const tdee = bmr * getActivityMultiplier(userData.activityLevel);

    // Hedefe göre ayarlama
    if (userData.goal === 'Kilo Ver') {
      return Math.round(tdee - 500);
    } else if (userData.goal === 'Kilo Al') {
      return Math.round(tdee + 500);
    } else {
      return Math.round(tdee);
    }
  };

  const targetCalories = calculateTargetCalories();
  const caloriePercentage = (dailyStats.calories / targetCalories) * 100;

  // Kullanıcı verisini yükle
  useEffect(() => {
    loadUserData();
  }, []);

  // Firebase'den meals verilerini çek
  useEffect(() => {
    loadMeals();
  }, [selectedDate]);

  const loadUserData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }
    } catch (error) {
      console.error('Kullanıcı verisi yüklenirken hata:', error);
    }
  };

  const loadMeals = async () => {
    try {
      setLoading(true);
      const user = auth.currentUser;
      if (!user) return;

      // Seçilen tarihi al (CameraScreen ile aynı format)
      const targetDate = new Date(selectedDate);
      targetDate.setHours(0, 0, 0, 0);
      const dateStr = targetDate.toISOString();

      // Meals collection'ından seçilen günün yemeklerini çek
      const mealsQuery = query(
        collection(db, 'meals'),
        where('userId', '==', user.uid),
        where('date', '==', dateStr)
      );

      const querySnapshot = await getDocs(mealsQuery);
      const mealsData = [];
      let totalCalories = 0;
      let totalProtein = 0;
      let totalCarbs = 0;
      let totalFat = 0;

      querySnapshot.forEach((doc) => {
        const meal = { id: doc.id, ...doc.data() };
        mealsData.push(meal);
        
        // Günlük toplamları hesapla
        totalCalories += meal.calories || 0;
        totalProtein += meal.protein || 0;
        totalCarbs += meal.carbs || 0;
        totalFat += meal.fat || 0;
      });

      setMeals(mealsData);
      setDailyStats({
        calories: Math.round(totalCalories),
        protein: Math.round(totalProtein),
        carbs: Math.round(totalCarbs),
        fat: Math.round(totalFat),
      });
    } catch (error) {
      console.error('Meals yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  // Yemek silme fonksiyonu
  const deleteMeal = async (mealId) => {
    try {
      // Firebase'den sil
      await deleteDoc(doc(db, 'meals', mealId));
      
      // Local state'i güncelle
      await loadMeals();
      
      Alert.alert('Başarılı', 'Yemek silindi.');
    } catch (error) {
      console.error('Yemek silme hatası:', error);
      Alert.alert('Hata', 'Yemek silinirken bir hata oluştu.');
    }
  };

  const confirmDelete = (meal) => {
    Alert.alert(
      'Yemek Sil',
      `${meal.foodName} silinsin mi?`,
      [
        {
          text: 'İptal',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => deleteMeal(meal.id),
        },
      ]
    );
  };

  // Tab'a göre yemekleri filtrele
  const filteredMeals = meals.filter(meal => meal.mealType === selectedTab);

  // Tarih format fonksiyonu
  const formatDate = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    if (targetDate.getTime() === today.getTime()) {
      return 'Bugün';
    }
    
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return targetDate.toLocaleDateString('tr-TR', options);
  };

  // Takvim için günleri oluştur
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Önceki aydan boşlukları ekle
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Bu ayın günlerini ekle
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const monthDays = getDaysInMonth(currentMonth);

  const changeMonth = (direction) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
  };

  const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
                      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const dayNames = ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'];

  // Progress ring hesaplamaları
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * caloriePercentage) / 100;

  return (
    <View style={styles.container}>
      {/* Main Content */}
      <ScrollView style={styles.mainContent} showsVerticalScrollIndicator={false}>
        {/* Tarih Başlığı ve Takvim Butonu */}
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{formatDate(selectedDate)}</Text>
          <TouchableOpacity 
            style={styles.calendarButton}
            onPress={() => setShowCalendar(true)}
          >
            <Ionicons name="calendar-outline" size={24} color="#34D399" />
          </TouchableOpacity>
        </View>

        {/* Calorie Ring Card */}
        <View style={styles.card}>
          <View style={styles.ringContainer}>
            <Svg width={160} height={160} viewBox="0 0 100 100">
              {/* Background circle */}
              <Circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#E5E7EB"
                strokeWidth="10"
                fill="transparent"
              />
              {/* Progress circle */}
              <Circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#34D399"
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin="50, 50"
              />
            </Svg>
            <View style={styles.ringText}>
              <Text style={styles.calorieNumber}>{dailyStats.calories}</Text>
              <Text style={styles.calorieTarget}>/ {targetCalories} kcal</Text>
            </View>
          </View>

          {/* Macros */}
          <View style={styles.macrosContainer}>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>Protein</Text>
              <Text style={styles.macroValue}>{dailyStats.protein}g</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>Karbonhidrat</Text>
              <Text style={styles.macroValue}>{dailyStats.carbs}g</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>Yağ</Text>
              <Text style={styles.macroValue}>{dailyStats.fat}g</Text>
            </View>
          </View>
        </View>

        {/* Meal Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={selectedTab === 'breakfast' ? styles.tabActive : styles.tab}
            onPress={() => setSelectedTab('breakfast')}
          >
            <Text style={selectedTab === 'breakfast' ? styles.tabTextActive : styles.tabText}>
              Sabah
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={selectedTab === 'lunch' ? styles.tabActive : styles.tab}
            onPress={() => setSelectedTab('lunch')}
          >
            <Text style={selectedTab === 'lunch' ? styles.tabTextActive : styles.tabText}>
              Öğle
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={selectedTab === 'dinner' ? styles.tabActive : styles.tab}
            onPress={() => setSelectedTab('dinner')}
          >
            <Text style={selectedTab === 'dinner' ? styles.tabTextActive : styles.tabText}>
              Akşam
            </Text>
          </TouchableOpacity>
        </View>

        {/* Meal Items */}
        <View style={styles.mealsContainer}>
          {loading ? (
            <ActivityIndicator size="large" color="#34D399" />
          ) : filteredMeals.length > 0 ? (
            filteredMeals.map((meal) => (
              <View key={meal.id} style={styles.mealCard}>
                <View style={styles.mealInfo}>
                  <Text style={styles.mealName}>
                    {meal.foodName} - {meal.servingSize || '100g'}
                  </Text>
                  <Text style={styles.mealCalories}>{Math.round(meal.calories)} kcal</Text>
                  <Text style={styles.mealMacros}>
                    P: {Math.round(meal.protein)}g • C: {Math.round(meal.carbs)}g • F: {Math.round(meal.fat)}g
                  </Text>
                </View>
                
                {/* Silme Butonu */}
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => confirmDelete(meal)}
                >
                  <Ionicons name="trash-outline" size={22} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <View style={styles.addMealCard}>
              <Text style={styles.addMealText}>Henüz bir öğün eklenmedi.</Text>
              <TouchableOpacity 
                style={styles.addMealButton}
                onPress={() => navigation?.navigate('Camera')}
              >
                <Ionicons name="add" size={20} color="#34D399" />
                <Text style={styles.addMealButtonText}>Öğün Ekle</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.navItem}>
          <Ionicons name="grid-outline" size={24} color="#34D399" />
          <Text style={styles.navTextActive}>Günlük</Text>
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
        
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation?.navigate('Settings')}
        >
          <Ionicons name="settings-outline" size={24} color="#6B7280" />
          <Text style={styles.navText}>Ayarlar</Text>
        </TouchableOpacity>
      </View>

      {/* Takvim Modal */}
      <Modal
        visible={showCalendar}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCalendar(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            {/* Takvim Başlığı */}
            <View style={styles.calendarHeader}>
              <TouchableOpacity onPress={() => changeMonth(-1)}>
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.calendarTitle}>
                {monthNames[currentMonth.getMonth()].toUpperCase()} {currentMonth.getFullYear()}
              </Text>
              <TouchableOpacity onPress={() => changeMonth(1)}>
                <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Haftanın Günleri */}
            <View style={styles.weekDays}>
              {dayNames.map((day, index) => (
                <Text key={index} style={styles.weekDayText}>{day}</Text>
              ))}
            </View>

            {/* Takvim Günleri */}
            <View style={styles.calendarGrid}>
              {monthDays.map((day, index) => {
                if (!day) {
                  return <View key={index} style={styles.emptyDay} />;
                }
                
                const isSelected = day.toDateString() === selectedDate.toDateString();
                const isToday = day.toDateString() === new Date().toDateString();
                const isPast = day <= new Date();
                
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.calendarDay,
                      isSelected && styles.calendarDaySelected,
                      isToday && !isSelected && styles.calendarDayToday,
                    ]}
                    onPress={() => {
                      if (isPast) {
                        setSelectedDate(day);
                        setShowCalendar(false);
                      }
                    }}
                    disabled={!isPast}
                  >
                    <Text style={[
                      styles.calendarDayText,
                      isSelected && styles.calendarDayTextSelected,
                      !isPast && styles.calendarDayTextDisabled,
                    ]}>
                      {day.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Kapat Butonu */}
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowCalendar(false)}
            >
              <Text style={styles.closeButtonText}>Kapat</Text>
            </TouchableOpacity>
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
  mainContent: {
    flex: 1,
    padding: 24,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  calendarButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  ringText: {
    position: 'absolute',
    alignItems: 'center',
  },
  calorieNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  calorieTarget: {
    fontSize: 14,
    color: '#6B7280',
  },
  macrosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#34D399',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  tabTextActive: {
    fontSize: 14,
    fontWeight: '500',
    color: '#34D399',
  },
  mealsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  mealCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  mealCalories: {
    fontSize: 14,
    color: '#6B7280',
  },
  mealMacros: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  mealBadge: {
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34D399',
  },
  mealImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  addMealCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMealText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  addMealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  addMealButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34D399',
  },
  footer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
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
    color: '#6B7280',
    marginTop: 4,
  },
  navTextActive: {
    fontSize: 12,
    fontWeight: '500',
    color: '#34D399',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxWidth: 400,
    overflow: 'hidden',
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#34D399',
    padding: 20,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  weekDays: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  emptyDay: {
    width: '14.28%',
    aspectRatio: 1,
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  calendarDaySelected: {
    backgroundColor: '#A855F7',
    borderRadius: 50,
  },
  calendarDayToday: {
    backgroundColor: '#E0F2FE',
    borderRadius: 50,
  },
  calendarDayText: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  calendarDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  calendarDayTextDisabled: {
    color: '#D1D5DB',
  },
  closeButton: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  datesList: {
    padding: 16,
  },
  dateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  dateItemSelected: {
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderWidth: 2,
    borderColor: '#34D399',
  },
  dateText: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  dateTextSelected: {
    color: '#34D399',
    fontWeight: '600',
  },
  todayBadge: {
    fontSize: 12,
    color: '#34D399',
    marginTop: 4,
  },
});
