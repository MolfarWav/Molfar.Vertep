<!-- source: cd84ae9fc9b0 -->
# Molfar, ajanın

Molfar, Molfar Vertep'e yerleşik yapay zekâ ajanıdır. Buradaki her şey düz dosyalardır ve o bu dosyaları senin için düzenler. Uygulamalarınla ilgili bir şeyi değiştirmek istiyor ama bunu elle yapmak istemiyorsan bu sayfayı oku.

## Nerede yaşar

Başlangıç sayfasındaki "Molfar" satırını aç. Kendi sekmesi vardır: ajan sayfası. Kutuya yaz ve göndermek için Enter'a bas (telefonda Enter yeni satır açar, ok düğmesi gönderir). Komutlar ve şablonlar için `/` yaz; ya da bir dosyayı veya bir uygulamanın bir şeyini (bir karakter, bilgi kitabı, ön ayar, persona, grup, dünya, ajan, sohbet veya Chronicle kaydı) adlandırmak için `@` yaz, böylece tam olarak ona bakar. Liste, `@`'den sonra yazdığın şeyi arama satırı olarak gösterir; altındaki çipler yalnızca tek bir türü ya da yalnızca dosyaları gösterir.

"Stop" bir çalışmayı hemen bitirir; o yanıtta bundan sonra "Stopped" yazar, böylece yarıda kesilmiş bir yanıt asla bitmiş gibi görünmez. Verilemeyen bir yanıtta nedeniyle birlikte "Failed" yazar; henüz hiçbir şey yapılmadıysa "Try again" aynı mesajı yeniden gönderir. Notlar ve hatalar sağ üstte görünür: bir not kendiliğinden kaybolur, bir hata sen kapatana kadar kalır ve "Show all" uzun olanı tamamen açar.

Bir uygulama açıkken "Split", Molfar'ı sola ve uygulamayı canlı olarak sağa koyar; böylece sen sorarken uygulamanın değişmesini izlersin. Telefonda o yalnızca başka bir sekmedir.

## Neler yapabilir

Molfar aynı anda birçok dosya üzerinde çalışabilir, örneğin tüm karakter kartları ya da bir bilgi kitabının tüm girdileri. "Kaç kartta etiket yok?", "Hangi girdiler kapalı?" ya da "Bu iki kitap arasında ne fark var?" gibi şeyler sor. Yanıtı senin bilgisayarında hesaplar ve modele yalnızca sayıyı ve kısa bir örneği gönderir; bu da böyle soruları ucuz tutar. Bir dosya okunamadıysa bunu söyler, çünkü o zaman sayım o dosyayı dışarıda bırakır.

Aynı alanı birkaç dosyada tek adımda da değiştirebilir. Önce her dosya kontrol edilir: bir kontrol başarısız olursa hiçbir şey yazılmaz. O çalışırken bir dosya değişirse, hangi dosyaların değiştirildiğini ve hangilerinin olduğu gibi bırakıldığını bildirir.

- Bir uygulamayı değiştirmek: ekranlarını, davranışını, renklerini, yerleşimini.
- Bir başlangıç şablonundan yeni bir uygulama oluşturmak, sonra onu seninle birlikte geliştirmek.
- Uygulamaların içindeki verileri düzenlemek, örneğin karakter kartlarını ve bilgi kitaplarını, çok büyük olsalar bile.
- Eklenti eklemek ve temaları değiştirmek.
- Kurduğun görsel modelleriyle görsel üretmek.
- Bir resme bakmak: eklediğin bir ekran görüntüsü ya da çalışma alanındaki bir resim dosyası. Onun kendi modeli göremiyorsa, "Bağlantılar ve modeller" içindeki "Görüntü modeli" bakar ve ona söyler.
- Notlar tutmak, bellek girdileri ve beceriler önermek.
- Yöneticiysen, hesaplar ve sunucu ayarları konusunda yardım etmek. Bu tür her değişiklik senin onayını bekler.

Değiştirmeden önce bakar, küçük adımlarla çalışır, işini kontrol eder ve neyin değiştiğini ve nasıl geri alınacağını anlatan kısa bir raporla bitirir. O çalışırken, yanıtının üstündeki satır hangi adımda olduğunu sade sözcüklerle söyler ("Reading a file", "Changing settings"), bitince adımları sayar ve başarısız olan bir adımın adını verir. Onun altında adım listesi açık kalır: okumalar ve aramalar tek bir "Looked around" satırında toplanır, akıl yürütmesi tek bir "Reasoning" satırında toplanır ve her değişiklik kendi diff'iyle ayrı bir adımdır. Listenin üstündeki "Steps / Master view" ham kayda geçer (her aracın kendi adı, argümanları ve ne kadar sürdüğü), denetçideki prompt'a bir bağlantıyla birlikte. Son seçimin tüm sohbetler için geçerli kalır.

## Adı, resmi ve renklerin

Ayarlar > Molfar'da "Name and portrait" bloğu ona başka bir ad vermene ve kendi resmini vermene izin verir. Ad uygulamanın her yerinde, bildirimlerde ve kılavuzda görünür ve o bu ada yanıt verir. "Use the default name" ve "Use the default picture" Molfar'ı geri getirir. Resim kare olacak şekilde kırpılır. Onları yalnızca sen değiştirebilirsin: o değiştiremez. Kalıcı talimatlarında, kendi adını söylemesi gereken yere `{{agent}}` yazabilirsin.

Arayüzün renklerini değiştirmek için sağ üstteki menüyü aç ve Theme altındaki "New theme from this one"a bas. Şu an gördüğün renkleri `themes/<name>.json` dosyası olarak kaydeder ve ona geçer. Sonra Assistant'tan onları değiştirmesini iste: @ yaz, o dosyayı seç ve ne istediğini söyle, örneğin "vurgu rengini bordo'ya yaklaştır ve koyu renkleri biraz daha mavi yap". Değişikliği Apply'a basmadan önce görürsün. Assistant var olmayan bir renk adı kullanacaksa ya da metni okunması zor hale getirecekse, önce kendini düzeltir. Agent modu ayrıca "shell-theme" becerisiyle sıfırdan bir tema yapabilir.

## Önce ne sorar

- **Büyük veya belirsiz istekler.** Yeni bir uygulama veya büyük bir özellik için önce seçenekli birkaç soru sorar.
- **Korumalı dosyalar.** Varsayılan olarak bir uygulamanın kaynak dosyaları ve ana sayfası korunur; onun kendi kalıcı talimatları ve model parametreleri dosyası da öyle. Bir kart "Allow" veya "Don't allow" diye sorar ve yanıt yalnızca o tek isteği kapsar. Listeyi Ayarlar, Molfar'da düzenlersin.
- **Maliyet.** Büyük bir görevden, ücretli bir test üretiminden veya ücretli bir görselden önce bir tahmin gösterir ve onayını bekler. Büyük bir göreve devam de dediğinde, mesaj kutusunun üstündeki ince bir çubuk çalışmanın o tahmine göre ne kadar harcadığını gösterir ("80% of the estimate · $0.40 of $0.50"); yanında "Review" (tüm adımlar eksiksiz) ve "Stop" vardır. %80'den itibaren çubuk kehribar rengine döner ve "Close to the estimate", tahmin aşılınca "Over the estimate" yazar. Çubuk yalnızca ölçer: tahmin dolduğunda hiçbir şey kendiliğinden durmaz. Bunu Ayarlar, Molfar, "Maliyet kontrolleri"nde değiştir.
- **Kabuk komutları.** Moda bağlıdır, aşağıya bak.
- **Bir uygulamanın verilerindeki değişiklikler.** Bir uygulama, Molfar onun üzerinden verilerini değiştirmeden önce sormasını isteyebilir; Roleplay bunu bir karakter kartındaki değişiklikleri uygularken veya geri alırken yapar. Bir kart uygulamanın sorusunu, neyin değişeceğini ve uygulamanın iki düğmesini ("Apply" ve "Skip", uygulama başka adlar vermediyse) gösterir; her modda, "Works on its own"da da. Değişiklik yalnızca evet dersen gönderilir; hayır dersen hiçbir şey yazılmaz ve o, değişiklik olmadan devam eder.

Atmak üzere olduğu bir adımla ilgili evet ya da hayır sorusu (korumalı bir dosya, bir kabuk komutu, bir bellek girdisi, bir maliyet) yanıtındaki o adımın içinde, "Waiting for you" işaretiyle görünür: komut ya da diff, seçenekler ve onun okuyacağı bir gerekçeyle hayır demek için "Skip and explain". Adım listesi kendiliğinden açılır ve mesaj kutusunun üstündeki bir satır onun beklediğini söyler; "Show" seni o adıma geri kaydırır. Sana sorduğu bir soru (seçenekli ya da kendi sözlerinle yanıtlamak için) mesaj kutusunun üstünde kalır.
- **Çok uzun bir görev.** Her 150 araç çağrısından sonra devam edip etmeyeceğini sorar; "Stop" ona neyin yapıldığını ve neyin kaldığını bildirtir. Maliyet kontrolleri kapalıyken sormaz.

Ayrıca kendi etrafında dönmeye başladığında kendiliğinden durur: aynı yanıtı alan aynı çağrı beşinci seferden itibaren reddedilir ve çok sayıda retten sonra çalışma bunu söyleyen bir satırla biter. Değiştirdikleri kalır.

## Bir mesaj nasıl çalışır

Mesaj kutusunun üstündeki satır, bir sonraki mesajının nasıl çalışacağını belirleyen her şeyi barındırır: Molfar'ın ne kadar iş yapacağı, model ve akıl yürütmesi, izinler. O çalışırken orada yaptığın bir değişiklik bir sonraki mesaj için geçerli olur. Agent olarak, bu sırada gönderdiğin bir mesajı da o anki adımından sonra okur. Hızlı yanıt ve Assistant hiçbirini okumaz: sözlerin yanıt bitene kadar kutuda bekler.

- **Quick answer** (2 model çağrısı) kılavuzun danışma masasıdır: Molfar Vertep'te ya da kurulu bir uygulamada bir şeyin nasıl çalıştığını sor. İlk çağrı soruyu yanıtlayan kılavuz sayfalarını seçer, ikincisi onlara dayanarak adımlarıyla birlikte yanıtlar. Araç yok, dosya yok, önceki mesajlar yok; bu yüzden ucuz ve hızlıdır. Kılavuz soruyu kapsamıyorsa yanıt bunu söyler ve en yakın sayfaları adlandırır. Çalışma alanında bir şey yapmasını ya da kontrol etmesini istersen, yanıt bunun Agent'ın işi olduğunu söyler ve "Ask again as Agent" önerir. Hızlı bir yanıt "Quick answer" olarak işaretlenir.
- **Assistant** @ ile seçtiğin en fazla 3 dosya üzerinde çalışır: bir kart, bir bilgi kitabı, bir ön ayar, bir ajan, bir dünya, bir sohbet, bir Chronicle kaydı ya da herhangi bir metin dosyası. Yalnızca o dosyaları ve senin sözlerini okur. Ya onlar hakkında yanıtlar (örneğin bir sohbeti özetler ya da bir kartı değerlendirir) ya da birini değiştirir; değişiklik "Apply" ve "Don't apply" ile bir diff olarak gösterilir; sen "Apply"a basmadan hiçbir şey yazılmaz. Bir dosyanın içinde saklanan bir görsel, örneğin bir kartın portresi, dosyanın ne kadar büyük olabileceğine sayılmaz ve olduğu gibi kalır. Sohbetler yalnızca okunur, asla değiştirilmez. Yalnızca plan yapan bir sohbette değişikliği gösterir ve hiçbir şey yazmaz. Kart açıkken dosya değiştiyse hiçbir şey yazılmaz ve yanıt bunu söyler. Onun için fazla büyük bir istek "Ask again as Agent" ile biter. Yanıt, nasıl bittiğiyle birlikte "Assistant" olarak işaretlenir.
  Menüde Assistant'ın yanında (telefonda altında) bir mesajın alabileceği en fazla çağrıyı seçersin: 1-2 (varsayılan), 2-3, 3-5 veya 5-7. Daha büyük bir bütçe uzun bir değişikliğin adım adım ilerlemesini sağlar, yine sonunda tek bir Apply ile. Çağrılar önce tükenirse, o ana kadar yapılan kısmı uygulaman için alırsın ve yanıt daha fazla çağrı seçmeni ya da geri kalanı için yeniden sormanı söyler.
- **Agent** (çok sayıda çağrı) çalışma alanında çalışır: dosyaları, uygulamaları ve ayarları okur, değiştirir ve kontrol eder.

Son seçim, sen değiştirene kadar tüm sohbetler için geçerli kalır.

Bir projede, yeni bir sohbet o projede en son seçtiğin model ve akıl yürütmeyle başlar.

Modelin yanındaki küçük bir işaret onun nerede çalıştığını söyler: "On this machine" (kendi bilgisayarında ya da ev ağında bir model) veya "Cloud" (sağlayıcıda, internet üzerinden). Model listesi bir modelin nerede çalıştığını söylemiyorsa "Not known" yazar. Telefonda aynı satır model sayfasının altındadır.

Her yanıtın altında bir satır onun neye mal olduğunu söyler, örneğin "2 model calls · 6 tool calls · 12.0k tok". Ayrıntılar için ona dokun. Token sayıları sağlayıcının kendi sayılarıdır; girdinin prompt, araçlar, önceki görevler ve araç sonuçları arasındaki dağılımı Molfar'ın tahminidir. Sağlayıcı sayı bildirmediyse satırda 0 yerine "usage not reported" yazar. Prompt denetçisi hızlı yanıtları ve Assistant isteklerini işaretler ve onları ait oldukları sohbetle birlikte listeler.

## Mod

O satırdaki izin seçici (kalkan), sormadan neler yapabileceğine karar verir. Her sohbet kendi seçimini tutar; yeni bir sohbet senin son seçiminle başlar.

- **Works on its own** önce büyük değişiklikleri planlar, sonra düzenler ve komut çalıştırır.
- **Asks before commands** plan adımını atlar ve her kabuk komutunu onayın için gösterir.
- **Only plans** yalnızca okur ve plan yapar, hiçbir şeyi değiştirmez. Bir plandan sonra "Apply proposal", "Works on its own"a geçer ve planı uygular.

## Nasıl geri alınır

Bir şeyi değiştiren yanıtın altında "Changed 3 files · memory +1 · 2 questions" gibi tek bir satır görürsün; yanında "What changed" (dosyaların, bellek girdilerinin ve becerilerin listesi) ve "Undo" vardır. "Undo" önce sorar, sonra her uygulamanın kodunu o çalışmadan önceki haline getirir ve çalışmanın kaydettiği bellek girdilerini unutur. Sohbetlerin ve yüklemelerin kalır. Çalışmanın kaydettiği bir beceri, daha eskisinin yerini alan bir girdi ya da onun kaldırdığı bir girdi ("memory −1") orada geri alınmaz; bunları "Memory and skills" içinde değiştir. Bir uygulamanın proje ayarlarında ayrıca "Checkpoints" vardır: Molfar'ın uygulamayı değiştirmeden önce aldığı, uygulama kodunun kaydedilmiş noktaları. "Save checkpoint" ile kendin de ekleyebilirsin ve "Restore" önce sorar. Her geri yükleme de kaydedilir, yani geri alınabilir.

## Bellek ve beceriler

"Memory and skills", sohbetin üstündeki ⋯ menüsündedir. Kartlar olarak açılır: "About you" ve genel her şey, belleği olan her proje için bir kart, "Skills", "My commands" (komutlar klasöründeki kendi prompt'ların), "Templates" ve prompt denetçisi; bir kart kendi düzenleyicisini açar, "Back" kartlara döndürür. Kartların üstündeki arama kutusu tüm bellekte arar. Bellek, sohbetler arasında tuttuğu şeyleri barındırır; girdileri önerir ve yalnızca sen kabul ettiğinde kaydeder. Bir şeyi unutmasını istersen girdiyi "Remove", "Later" ve "Keep" ile gösterir; yalnızca "Remove" siler. Beceriler, bir iş türü için kısa talimatlardır; "New skill" bir tane yazar ve "Improve with Molfar" onu iyileştirir. Projeye özel olanlar için bkz. [[projects-and-chats]].

### Gelen kutusu

Sayfanın üstündeki zil, seni bekleyenleri tutar; bir şey beklediğinde üzerinde bir sayı görünür. Bir bellek girdisi ya da beceri öneren kartın üç yanıtı vardır: "Save", "Later" ve "Skip". "Later" öneriyi gelen kutusunda bırakır; kimsenin yanıtlamadığı bir kart ve Molfar'ın uzun bir görevden sonra yaptığı bir öneri de orada kalır.

- Bir bellek girdisi kaydetmeden önce düzenlenebilir. Bir beceri tam olarak gösterilir, ya da zaten sahip olduğun bir beceriyi değiştiriyorsa diff olarak gösterilir ve gösterildiği gibi kaydedilir. Değiştirmek için onu atla ve Molfar'a neyi düzeltmesi gerektiğini söyle.
- "Skip" hatırlanır, böylece Molfar aynı öneriyi geri getirmez. "Skip all" listeyi temizler.
- Sen başka bir sohbetteyken biten bir sohbet de "Open" ve "Dismiss" ile gelen kutusunda bekler. Sohbet listesi de onu aynı şekilde işaretler.

## Bilinmesi iyi olanlar

- Küçük veya ücretsiz modeller: Ayarlar, Molfar'daki "Küçük model modu" daha kısa bir prompt gönderir.
- Prompt denetçisi (üstteki ⋯ menüsü), modele gerçekte ne gönderildiğini gösterir. "≈" ile verilen toplamı motorun kendi tahminidir ve yüksek taraftan sayılır; "in / out" sağlayıcının saydığıdır. Roleplay prompt önizlemesi başka bir yöntemle sayar, bu yüzden aynı prompt için daha düşük bir sayı gösterir.
- Uzun sohbetler "Compact conversation" veya `/compact` ile bir özete katlanabilir.
- Burada kullanılan kelimeler [[glossary]] içinde açıklanmıştır.
