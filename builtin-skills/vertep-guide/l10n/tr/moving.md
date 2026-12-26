<!-- source: 6827b22e7288 -->
# Sohbetlerini taşı ve telefonda oyna

Sohbetlerini telefonda, başka bir bilgisayarda veya Molfar Vertep'in başka bir kopyasında istediğinde hangi yolu seçeceğin. Aynı sorular hesap menüsündeki "Telefon ve diğer cihazlar" bölümünde de var.

## Hangi yola ihtiyacım var?

- **Telefonda oyna, bilgisayar açık kalsın:** Bilgisayardaki Molfar Vertep'i telefonda aç. Hiçbir şey taşınmaz.
- **Bilgisayar olmadan Android telefonda oyna:** Android uygulamasını kur, sonra Eşitleme'yi kullan.
- **Başka bir bilgisayara taşın:** Eşitleme'yi kullan.
- **`Molfar-Vertep.bat` dosyasından masaüstü uygulamasına geçmek:** Masaüstü uygulaması sohbetlerini kendi içine taşır.
- **Bir şey bozulursa diye bir kopya tut:** Bir yedek dosyası dışa aktar.

## Telefonda, bilgisayar açıkken

1. Bilgisayarda Ayarlar, "Sunucu" bölümünü aç ve "Ağımdaki diğer cihazlara izin ver"i aç. Bir QR kodu görünür.
2. Telefonun kamerasını koda tut. İkisi de aynı Wi-Fi ağında olmalı.
3. Aynı ad ve parolayla oturum aç.

Bunlar aynı sohbetlerdir, yani telefonda yazdığın anda bilgisayarda görünür. Bu iPhone'da da çalışır. Bilgisayar uyuyunca veya Molfar Vertep durdurulunca telefon ona ulaşamaz.

## Android telefonda, bilgisayar olmadan

1. Telefonda Android uygulamasını kur: GitHub'daki sürümler sayfasındaki `.apk` dosyası. İçinde bir hesap oluştur.
2. Bilgisayarda hesap menüsündeki "Cihazları eşitle"yi aç, Google ile oturum aç ve "Gönder"e bas.
3. Telefonda "Cihazları eşitle"yi aç, aynı Google hesabıyla oturum aç ve "Çek"e bas.

O andan sonra kaldığın yerde "Gönder", devam ettiğin yerde "Çek"e basarsın. iPhone için uygulama yoktur.

## Başka bir bilgisayara veya bu bilgisayardaki başka bir kopyaya

1. Eski kopyada "Cihazları eşitle"yi aç ve Google ile oturum aç. Google olmadan, iki kopyanın da açabileceği bir klasör seç: bir USB bellek veya paylaşılan bir klasör.
2. API anahtarlarını da almak için "Neler taşınır" altında aç ve bir parola belirle. Yoksa anahtarları yeniden girersin.
3. "Gönder"e bas ve bitmesini bekle.
4. Yeni kopyada bir hesap oluştur ve karşılama ekranındaki "Sohbetlerim zaten başka bir yerde var"ı aç. Aynı Google hesabını veya klasörü bağla ve "Çek"e bas.

4. adımı yeni kopyaya uygulamaları kurmadan önce yap: o zaman sana hiçbir şey sormaz. Hangi sürümü tutacağını sorarsa "Eşitleneni al"ı seç. Eski kopya her şeyi tutar. Taşımadan sonra her kopya, yeniden eşitleyene kadar kendi yeni sohbetlerine sahip olur.

## Molfar-Vertep.bat'tan masaüstü uygulamasına

Masaüstü uygulaması ilk açılışında `Molfar-Vertep.bat` ile başlattığın kopyayı bulur ve sohbetlerini taşımayı önerir. Önce o kopyayı durdur, sonra “Move my chats” seçeneğini seç. Hesabın, sohbetlerin, karakterlerin, uygulamaların, ayarların ve anahtarların uygulamaya taşınır. Uygulamayı kurarken seçtiğin klasöre giderler. Çok sohbetin varsa bu birkaç dakika sürebilir; en uzunu, klasör başka bir diskteyken. Pencere ne kadarının bittiğini gösterir.

Uygulama her dosyayı denetler ve sohbetleri yeni yerinde açar. Eski yeri ancak ondan sonra boşaltır. Eski yer başka bir diskteyse eski kopya “Molfar Vertep old chats” adlı bir klasör olarak Geri Dönüşüm Kutusu’na gider. Her şeyin yerinde olduğunu görünce kutuyu boşalt. Yolda bir şey ters giderse sohbetlerin oldukları yerde kalır.

Taşımadan sonra `Molfar-Vertep.bat` aynı sohbetleri açar. Eski bir sürümü, güncellenene kadar boş bir Molfar Vertep gösterir.

“Start empty” seçtiysen ya da kopyan başka bir yerdeyse saatin yanındaki simgeye sağ tıkla ve “Move chats here from another copy…” seçeneğini seç. Uygulamada zaten bulunan sohbetler yenilerle karışmaz: ayrı bir klasöre kaldırılır ve uygulama yerini gösterir. Aynı menü seçeneği onları geri getirir.

## Bir yedek dosyası

Ayarlar, "Yedek", "Profili dışa aktar" tek bir dosya yapar. Bu dosya en çok 512 MB'lık bir profil tutar. Daha büyüğü, genelde çok resim yüzünden, sığmaz: Eşitleme'yi kullan.

Ayrıca bak: [[devices]], [[desktop-app]].
