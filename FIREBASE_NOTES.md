# Firebase Configuration Guide

## Firebase Entegrasyonu için Hazırlık

### Şu an yapılanlar:
1. ✅ Login, SignUp, Dashboard ekranları hazır
2. ✅ Kayıt olma → "Kayıt başarılı" alert'i → Login'e yönlendirme
3. ✅ Login → Email/şifre ile giriş → Dashboard'a yönlendirme
4. ✅ Navigation sistemi çalışıyor

### Firebase için kaydedilecek veriler:
**Authentication (Giriş bilgileri):**
- Email
- Password

**Firestore Database (Kullanıcı bilgileri):**
- firstName (Ad)
- lastName (Soyad)
- age (Yaş)
- weight (Kilo)
- height (Boy)
- gender (Cinsiyet: 'female' veya 'male')
- goal (Hedef: 'Kilo Ver', 'Kilo Al', 'Kilo Koru')
- email

### Sonraki adım:
Firebase entegrasyonu için hazırız! Size söylediğinizde:
1. Firebase projesi oluşturup config bilgilerini paylaşacaksınız
2. Firebase SDK'larını kuracağız
3. Authentication ve Firestore'u entegre edeceğiz
