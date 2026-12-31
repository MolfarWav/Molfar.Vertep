<!-- source: e44e42bf6f4b -->
# Masaüstü uygulaması

Molfar Vertep, Windows, macOS ve Linux için kendi başına çalışan bir programdır. Kendi penceresinde açılır ve tarayıcı gerektirmez. Tıklayacağın bir simge istiyor ama fazladan pencere istemiyorsan ya da tarayıcın sorun çıkarıyorsa bunu seç.

## Kurulum

GitHub'daki sürümler sayfasından adında "Desktop" geçen dosyayı al.

- **Windows:** Uzantısı `.exe` olan dosya. Çift tıkla ve Molfar Vertep’in duracağı klasörü seç; hangi diskte olduğu fark etmez. Program, sohbetlerin ve ayarların hep o klasörde kalır.
- **macOS:** Uzantısı `.dmg` olan dosya; Apple silicon için `arm64`, Intel için `x64`. Aç ve Molfar Vertep'i Uygulamalar'a sürükle.
- **Linux:** Ubuntu ve Debian için `.deb` dosyası, diğerleri için `.AppImage`.

Sistem ilk seferde seni uyarır çünkü dosyanın ücretli bir imzası yoktur. Windows'ta "Daha fazla bilgi"ye, ardından "Yine de çalıştır"a bas. Mac'te uygulamayı bir kez aç, uyarıyı kapat, sonra Sistem Ayarları, Gizlilik ve Güvenlik bölümünde "Yine de Aç"a bas.

İlk başlatma sonrakilerden daha uzun sürer.

## Kapatma ve durdurma

Windows ve macOS'ta pencereyi kapatmak Molfar Vertep'i durdurmaz. Tepside veya menü çubuğunda bir simge kalır ve telefonun ona hâlâ erişebilir. Windows'ta pencereyi geri getirmek için simgeye tıkla; durdurmak için simgeye sağ tıkla ve "Stop and quit"i seç. Mac'te her ikisi de simgenin menüsündedir. Linux'ta pencereyi kapatmak onu durdurur.

## Diğer pencerelerin üstünde bir uygulama

Bazı uygulamaların, siz çalışırken diğer pencerelerin üstünde kalan küçük bir görünümü vardır. Düğmesi uygulamanın kendi içindedir. Tepsideki simgenin menüsünde de bulunur, yani önce uygulamayı açmanız gerekmez. İstediğiniz yere sürükleyin; orada kalır ve bir sonraki açılışta geri gelir. Gizlemek veya geri getirmek için tepsideki simgenin menüsünde "Keep … over other windows" seçeneğini kullanın. Bunu yalnızca masaüstü uygulaması yapabilir ve aynı anda yalnızca bir uygulama için. Pencereniz bunun için çok eskiyse onu güncellemeniz istenir.

## Bir uygulama bilgisayarınızda neleri görebilir

Windows’ta bir uygulama ne yaptığınızı bilmek isteyebilir; örneğin buna yorum yapan bir yol arkadaşı. Siz izin verene kadar hiçbir şey görmez: tepsideki simgeye sağ tıklayın, "What … may see" seçeneğini seçin ve "Which program is open", "What is playing" ya da ikisini birden açın. Programın adını, bazı program ve sitelerde de belgenin, filmin veya şarkının başlığını öğrenir. Asla ekran görüntüsü almaz; parola yöneticilerine, bankalara, mesajlaşma uygulamalarına ve tarayıcının gizli pencerelerine bakmaz. "Edit the lists…" bakmaması gerekenleri açar. "Pause" onu bir süre durdurur. Molfar Vertep ile birlikte başlar ve biter.

## Sohbetlerin

Windows’ta sohbetlerin, uygulamayı kurarken seçtiğin klasördedir. Uygulamayı kaldırırsan orada kalırlar: aynı klasöre yeniden kur, geri gelirler. Her şeyi silmek için o klasörü sil. macOS ve Linux’ta masaüstü uygulaması ile tarayıcında açılan sürüm aynı hesabı ve aynı sohbetleri paylaşır.

Masaüstü uygulaması Windows’ta ilk açılışında bu bilgisayarda zaten bulunan sohbetleri arar: `Molfar-Vertep.bat` ile başlatılan bir kopyadan ya da tarayıcında açılan sürümden. Onları kendi klasörüne taşımayı önerir; ardından eski yer boşaltılır. Daha sonra simgenin menüsündeki “Move chats here from another copy…” aynısını yapar. `Molfar-Vertep.bat` ile de kalabilirsin: menüsünde 9’a bas, o kopya bundan sonra kendi penceresinde açılır. Diğer taşıma yolları [[moving]] sayfasında.

## Güncellemeler ve geri dönme

Molfar Vertep her zamanki butonla güncellenir. Pencerenin kendisi nadiren değişir. Yenisi çıktığında uygulama indirmeden önce ve kurmadan önce bir daha sorar. Simge menüsündeki "Check for a newer window…" hemen bakar. Linux'ta menüyü görmek için pencerede Alt'e bas.

Molfar Vertep'in bir güncellemesi ters giderse aynı menüden "Go back to the previous version…"i seç. Sohbetlerin kalır.

Ayrıca bkz. [[devices]] ve [[first-steps]].
