<!-- source: f3dcb085e166 -->
# Harici uygulamalar için erişim

Bilgisayarındaki başka bir yapay zekâ uygulaması, örneğin Claude Desktop veya Claude Code, karakter kartlarını Molfar Vertep'ten okuyabilir. Bir kartı orada metinleri elle kopyalamadan konuşmak ya da kontrol etmek istediğinde kullan. Sen açana kadar kapalıdır. Uygulama okur ve izin verirsen bir değişiklik isteyebilir; kendi başına hiçbir şeyi değiştirmez.

## Açmak

1. Ayarlar'ı aç ve **MCP sunucuları**'nı seç. **Harici uygulamalar için erişim** bloğunu yalnızca yönetici görür.
2. **Harici uygulamaların okumasına izin ver** kutusunu işaretle.
3. **Uygulama ekle**'ye bas, bir ad ver, erişimin ne kadar süreceğini (1, 7, 30 veya 90 gün) ve lorebook'ları da okuyup okuyamayacağını seç. Sonra yine **Uygulama ekle**'ye bas.
4. **Kurulum** altında uygulaman için olan metni kopyala. Claude Desktop için onu yapılandırma dosyasına ekle ve Claude Desktop'u yeniden başlat. Claude Code için komutu bir terminalde çalıştır.

Diğer uygulama okurken Molfar Vertep çalışıyor olmalı. İkisi aynı bilgisayarda çalışır; bir telefon ya da başka bir bilgisayar bunu kullanamaz.

## Uygulama neyi okuyabilir

- Kartlarının listesi: adlar ve etiketler.
- Bir kartın alanları, birkaçı birden.
- İzin verdiysen lorebook kayıtları.

Sohbetleri, bir sohbetin kendi dünya kitabını, belleği, alışkanlıkları, API anahtarlarını ya da dosyalarını asla almaz.

## Değişiklik istemesine izin vermek

Uygulamanın adının altında ayrı bir anahtar vardır: **Kartlarda değişiklik isteyebilir**. Sen işaretleyene kadar her uygulama için kapalıdır. Açıkken uygulama her seferinde tek bir kartın tek bir metin alanını, örneğin senaryoyu değiştirmeyi isteyebilir. Ad, etiketler, karşılamalar, lorebook'lar, alışkanlıklar, Ruh ve resimler erişim dışında kalır.

1. Bir uygulama istediğinde üst çubukta **İncelenecek değişiklikler** düğmesi belirir. Aynı liste Ayarlar'da **MCP sunucuları** bölümünden de açılır.
2. Değişikliği oku: çıkarılan sözcüklerin üstü çizilidir, yenilerin altı çizilidir. Görünmeyen karakterler U+200B gibi kodlarla gösterilir. Değişikliği sen istemiş olsan bile oku: bir uygulama okuduğu bir metin yüzünden yanılmış olabilir.
3. **Bu değişikliği uygula**, **Reddet** ya da **Reddet ve bu uygulamanın istemesini durdur** düğmesine bas.

- Bir istek 30 dakika bekler ve bir uygulamanın bekleyen 3 isteği olabilir. Molfar Vertep'i kapatmak onları siler.
- Kart istekten sonra değiştiyse hiçbir şey yazılmaz ve uygulamanın yeniden istemesi gerekir.
- **Geri al** uyguladıktan sonra neredeyse bir saat boyunca eski metni geri getirir.

## Durdurmak

- Uygulamanın adının yanındaki **Erişimi kaldır** onu hemen durdurur. Yeniden erişim vermek için uygulamayı baştan ekle.
- **Harici uygulamaların okumasına izin ver** işaretini kaldırmak tüm uygulamaları duraklatır ve listeyi korur.
- Erişim kendi tarihinde de sona erer.

Satır, uygulamanın en son ne zaman bir şey okuduğunu gösterir.

## Maliyet

Molfar Vertep bunun için ücret almaz ve hiçbir model çağırmaz. Ama diğer uygulamanın okuduğu şey kendi model sağlayıcısına gider; o da senden ücret alabilir ya da bunu planından düşebilir.

> Ters yön, yani Molfar Vertep'in kendisinin çağırdığı araçlar, bu bloğun üstündeki listedir. Bkz. [[settings]].
