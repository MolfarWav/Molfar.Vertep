<!-- source: b64952e175d8 -->
# Bu bilgisayarda bir model

Molfar Vertep küçük bir metin modeli indirip kendi bilgisayarınızda çalıştırabilir. Ücretsizdir, indirildikten sonra internetsiz çalışır ve metin bilgisayardan hiç çıkmaz. Bulut modelinden daha zayıf ve yavaştır, bu yüzden ona küçük görevler verin. Bağlantılarınız işinizi görüyorsa buna ihtiyacınız yoktur.

## İndirme

Ayarlar bölümünü, ardından "Bağlantılar ve modeller" ve "Bu bilgisayarda (isteğe bağlı)" kısmını açıp "Modelleri göster" düğmesine basın. Üç grup vardır:

- **Hafif modeller**: uygulama hakkında sorular, sıralama, kısa notlar.
- **Orta modeller**: ayrıca küçük düzenlemeler ve bir metinden alan doldurma.
- **Güçlü modeller**: belleği çok olan bir bilgisayarda daha uzun metinler ve daha zor istekler.

Her kart indirme boyutunu ve modelin ne kadar bellek istediğini gösterir. Bellek bizim tahminimizdir, ölçüm değildir. Bilgisayarınızda az bellek varsa kart bunu söyler ve daha hafif bir model önerir. "Ayrıntılar" lisansı, dosyanın nereden geldiğini ve yayıncının ne dediğini gösterir.

"İndir" düğmesine basın. Motor ilk modelle birlikte onu çalıştıran llama.cpp programını da alır. Pencereyi kapatabilirsiniz: indirme sürer, yarıda kalan kaldığı yerden devam eder. Her dosya kullanılmadan önce denetlenir.

## Deneme

"Dene" modele İngilizce ve Ukraynaca iki kısa soru sorar; kaç ayrıntının doğru olduğunu, ilk sözcüğün ne kadar sürdüğünü, hızı ve belleği gösterir. Bu, sizin bilgisayarınızda ölçülür. Model istenen biçimde yanıt vermediyse ona görev vermeyin.

## Görev verme

"Bu cihazdaki görevler" modelin burada ne yaptığını belirler:

- **Molfar: Quick answer (hızlı yanıt)** ve **Molfar: Assistant (yardımcı)**: Molfar'ın bu iki kipi, sohbette hangi model seçili olursa olsun bu modeli kullanır.
- **Uygulamaların arka plan görevleri**: bir uygulamanın kendi modelini belirtmediği küçük işler. Sohbet yanıtları bunlara dahil değildir.

"Eskisi gibi, burada model yok" hiçbir şeyi değiştirmez. Model başarısız olursa görev bir iletiyle biter; metin onun yerine asla buluta gönderilmez. Modeli herhangi bir model listesinden adıyla da seçebilirsiniz.

Seçim bu cihaza aittir. Eşitleme ya da yedek, sohbetlerinizi ve kartlarınızı taşır; modeli, ayarlarını ve görevlerini asla taşımaz. Bu yüzden aynı çalışma alanını kullanan bir telefon hiçbir şey indirmez.

## Bellek ve hız

- Model önce yüklendiği için ilk yanıt yavaştır. On dakika boşta kalınca bellekten çıkar; "Belleği boşalt" bunu hemen yapar.
- "Bağlam" modelin alabileceği metin miktarıdır. Uzunu daha çok bellek ister. Metin sığmazsa hata bunu söyler.
- "Çalıştığı yer": "Yalnızca işlemci" güvenli başlangıçtır. "Ekran kartı, sığdığı kadar" daha hızlı olabilir. Programın ekran kartı kullanamadığı yerlerde bu seçenek yoktur.
- Model aynı anda bir isteği yanıtlar; diğerleri bekler.

## Güncelleme, geri dönme, silme

Bir motor güncellemesi daha yeni bir sürüm getirdiğinde "Güncelle" onu indirir ve ancak bir deneme sorusunu yanıtladıktan sonra kullanır. O zamana kadar eskisi çalışır. "Diğer sürümü kullan" geri döner. "Sil" disk alanını boşaltır; son model silinince program da silinir.

Telefonda ve Intel işlemcili Mac'te çalışmaz.

Ayrıca bkz. [[models]], [[settings]] ve [[molfar]].
