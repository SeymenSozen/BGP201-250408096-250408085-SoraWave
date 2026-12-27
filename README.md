# SoraWave

Yerel grupların konserlerini duyurduğu, dinleyicilerin bu konserleri keşfettiği mobil uygulama.

**Ders:** BGP 201 Mobil Programlama, Dönem Sonu Projesi (Şube 1)

| Öğrenci | Numara |
|---|---|
| Seymen Sözen | 250408096 |
| Ataberk Yılmazer | 250408085 |

## Amaç

Küçük grupların konser duyuruları sosyal medyada kolayca kayboluyor. SoraWave; konser duyurusu, grup tanıtımı ve müzisyen arama işlerini tek uygulamada toplar.

## Özellikler

**Dinleyici**
- Konserleri şehre, tarihe ve takip edilen gruplara göre süzme, yaklaşık uzaklığı görme
- Konsere katılma ve katılanları görme
- Grupları takip etme, gönderileri beğenme ve yorum yazma
- Grupların 30 saniyelik şarkı örneklerini dinleme

**Müzisyen (ek olarak)**
- Grup kurma, grup fotoğrafı ve en fazla 3 şarkı ekleme
- Konser açma, iptal etme ve gönderi paylaşma
- Gruba davet gönderme, katılma isteklerini onaylama veya reddetme
- Müzisyen kartı oluşturma ve grup aradığını belirtme

## Ekran görüntüleri

| Akış | Konserler | Konser | Grup profili |
|---|---|---|---|
| ![Akış](docs/ekran/akis.png) | ![Konserler](docs/ekran/konserler.png) | ![Konser](docs/ekran/konser.png) | ![Grup profili](docs/ekran/grup.png) |

| Keşfet | Gruplarım | Grup yönetimi | Giriş |
|---|---|---|---|
| ![Keşfet](docs/ekran/kesfet.png) | ![Gruplarım](docs/ekran/gruplarim.png) | ![Grup yönetimi](docs/ekran/yonet.png) | ![Giriş](docs/ekran/giris.png) |

Ekranlardaki kişiler, gruplar ve konserler örnek veridir.

## Demo videosu

[Demo videosunu izle (2,5 dk, sessiz)](docs/demo.mp4)

## Kütüphaneler ve API'ler

| Araç | Kullanım |
|---|---|
| React Native 0.88, React 19, TypeScript | Uygulama |
| Firebase Authentication (`@react-native-firebase/auth`) | Kayıt ve giriş |
| Cloud Firestore (`@react-native-firebase/firestore`) | Veritabanı ve canlı güncelleme |
| `react-native-image-picker` | Galeriden görsel seçme |
| `react-native-safe-area-context` | Güvenli ekran alanı |
| Kotlin yerel modülleri (`SoraSample`, `Location`) | Şarkı kısaltma ve çalma, yaklaşık konum |
| Jest, ESLint | Test ve kod denetimi |

## Klasör yapısı

```
src/screens      Ekranlar
src/components   Ortak bileşenler
src/context      Ekranlar arası ortak veri
src/services     Firebase ve yerel modül işlemleri
src/utils        Tarih, konum ve metin yardımcıları
android/         Android projesi ve Kotlin modülleri
__tests__/       Otomatik testler
```

## Kurulum

Gerekenler: Node.js, JDK, Android Studio ve bir Android emülatörü.

1. Depoyu indirip klasörüne girin, paketleri kurun:
   ```sh
   npm install
   ```
2. [Firebase Console](https://console.firebase.google.com)'da bir proje açın. E-posta/şifre ile girişi ve Cloud Firestore'u etkinleştirin.
3. `com.SoraWave` paket adıyla bir Android uygulaması ekleyin, indirilen `google-services.json` dosyasını `android/app/` içine koyun. Bu dosya güvenlik nedeniyle depoda yoktur.
4. Kuralları ve dizini yükleyin:
   ```sh
   npx firebase-tools deploy --only firestore --project PROJE_KIMLIGI
   ```
5. Uygulamayı başlatın:
   ```sh
   npm start
   npm run android
   ```

Şarkı ekleme ve çalma şu an yalnızca Android'de çalışır.

## Kontroller

```sh
npx tsc --noEmit
npm run lint
npm test
```

## Yapay zekâ kullanım beyanı

Bu projede **Claude Code** (Anthropic) kullanılmıştır. Yararlanılan yerler:

- Servis, ekran ve Kotlin modülü kodlarının yazılması ve düzenlenmesi
- Otomatik testlerin yazılması, hata ayıklama ve uygulamanın emülatörde denenmesi
- Firestore güvenlik kurallarının ve dizinin hazırlanması
- Örnek (demo) verilerin, bu README'nin ve sunum taslağının hazırlanması
- Git dallarının ve commit'lerin düzenlenmesi

Proje fikri, özellik kararları ve son kontroller ekip üyelerine aittir.
