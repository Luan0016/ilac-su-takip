# Play Store bilgileri (hocaya gönderilecek)

## 1. .aab dosyası
EAS ile derlenir (aşağıdaki "Derleme" bölümü). Çıkan `.aab` dosyası Drive'a yüklenip link gönderilir.

## 2. Paket adı
`com.ilacsutakip.app`

## 3. Uygulama adı ve açıklama
**Ad:** İlaç & Su

**Kısa açıklama (80 karakter sınırı):**
İlaçlarını ve günlük su tüketimini takip et, saati gelince hatırlatma al.

**Açıklama:**
İlaç & Su, ilaçlarınızı ve günlük su tüketiminizi tek yerden takip etmenizi sağlar. İlaç saatleri geldiğinde ve su içme zamanında bildirim gönderir, aldığınız ve kaçırdığınız dozları kaydeder, stok azaldığında uyarır. Veriler önce telefonda tutulur; isteğe bağlı hesapla cihazlar arasında senkronize edilebilir, dışa aktarılabilir ve tamamen silinebilir.

## 4. İkon
`ikon-512.png` (512x512 PNG)

## 5. Ekran görüntüleri
`1-bugun.jpg`, `2-su.jpg`, `3-ilac-ekle.jpg` (9:16 dikey telefon oranı)

## 6. İzinler ve veri kullanımı
- **İnternet:** Yalnızca isteğe bağlı hesap açıldığında, verileri sunucuyla (Render, Frankfurt) senkronize etmek için.
- **Bildirim:** İlaç ve su hatırlatmaları için (Android 13+ izni sorulur). Telefon yeniden başlayınca hatırlatmaları geri kurmak için açılış izni.
- **Alarm (SCHEDULE_EXACT_ALARM):** İlaç hatırlatmasının tam saatinde gelmesi için. Android 14+ sürümlerinde kullanıcı uygulama içindeki uyarıdan açar.
- **Konum, kamera, mikrofon, rehber:** Kullanılmıyor.
- **Kullanıcıdan alınan veri:** Hesap açılırsa e-posta ve şifre (şifre sunucuda hash'li saklanır). İlaç adları, dozlar, saatler ve su kayıtları; hesap yoksa yalnızca telefonda kalır. Sağlık verisi niteliğindedir, reklam veya üçüncü tarafla paylaşım yok. Uygulama içinden hesap ve tüm veriler silinebilir.

---

## Derleme (.aab) — bir kez yapılır
Bilgisayarda Android Studio/SDK olmadığı için derleme Expo'nun bulut sunucusunda (EAS) yapılır; sonuç aynı imzalı `.aab` dosyasıdır.

1. https://expo.dev adresinde ücretsiz hesap aç.
2. `apps/mobile` klasöründe:
   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest build -p android --profile production
   ```
   - "EAS project oluşturulsun mu?" → **Yes**
   - "Generate a new Android Keystore?" → **Yes** (keystore Expo hesabında saklanır)
3. Derleme ~15-20 dakika sürer; bitince terminaldeki linkten `.aab` dosyasını indir.

## Keystore'u yedekle (hocanın uyarısı)
```powershell
npx eas-cli@latest credentials -p android
```
→ production → **Download credentials** seçilir. İnen `.jks` dosyasını ve şifrelerini kendine ait güvenli bir yerde (ör. kişisel Drive, şifre yöneticisi) sakla. **Hocaya gönderme, GitHub'a yükleme.**
