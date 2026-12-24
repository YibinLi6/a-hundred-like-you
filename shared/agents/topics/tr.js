// What people say in Turkish for each topic of the cards. topics.js explains the lines, and phrases.js how the
// phrases are written. Accents fold away, so some words look the same: "duş" (shower) and "düş" (fall), "akşam"
// (evening) and "aksa" (limp), "başla" (begin) and "bas" (tread). Those stand here with their whole endings.
export default {
  quiet: `ne/neler ters/kötü/yanlış gid* | ilk yardım* | adım adım | yavaş yavaş | uzun vadede/vadeli | ne olur ne olmaz | göz önünde | bakış açı* | bana göre | kilo verdim/verdi/aldım/aldı | bekleme salon* | geçmiş olsun | elimden gelen* | işe yara*`,
  none: `köpe*/kedi*/evcil … hastane* | iki/her diz*/kalça* … birden/aynı/birlikte | her iki diz*/kalça* | iki dizim*/dizimi/kalçam*/kalçamı | robot*/masaj*/akupunktur*/osteopat*/kayropraktik*/cbd/kenevir*/zerdeçal*/glukozamin*/kolajen*/homeopati*/kaplıca*/çamur | elektrikli battaniye* | sıcak su torba* | hangi el*/elim*/elde/elle | bağımlı*
    tıraş*/traş*/ağda*/epilasyon* | park yer*/et*/kart* | otopark* | engelli kart*/rapor*/maaş* | malul*/tazminat*/şikayet*/emekli* | ziyaretçi* | ziyaret saat* | dişçi*/dişim*/dişler*/dişimi | diş hekim*/ağrı*/çek*/tedavi* | aşı/aşısı/aşım/aşımı/aşılar*/grip*/covid*/korona* | alerji* … metal*/nikel*/titanyum* | metal*/nikel*/titanyum* … alerji*
    mr/emar/tomografi*/röntgen*/film | krem*/merhem*/yağ … yara*/izi*/cilt* | yara* … krem*/merhem* | yara izi*/iz ne/kadar/büyük/uzun | köpek*/köpeğ*/kedi* … yat*/uyu*/zıpla*/atla*/yatak*/yatağ* | wifi/televizyon*/menü* | alkol*/şarap*/bira/birayı/rakı*/içki* | diyet*/perhiz*/vitamin*/takviye*/protein*/besin*/beslen*
    dövme*/sauna*/jakuzi*/hamam* | sigara*/tütün*/nikotin* | kaç para/lira | ne kadar tut*/para/öde* | fiyat*/maliyet* | özel hastane* | dizlik*/korse* | ikinci görüş* | başka … görüş* | topuklu* | seyyar/portatif merdiven* | sağlık/özel sigorta* | tarih* … değiştir* | yurt dışında/yurtdışında ameliyat* | kan bağış*/ver*
    hava*/soğuk*/yağmur* … ağrı* | ağrı* … hava*/soğuk*/yağmur* | depresyon*/ağlıyorum/moral*/üzgün* | işten at*/çıkar*/kov* | güneş*/solaryum* … yara*/izi*/iz | bilek*/bileğ*/omuz*/omzu*/avuç*/avuc* … değnek*/değneğ* | değnek*/değneğ* … iade*/geri/bilek*/bileğ*/omuz*/omzu*/avuç*/avuc* | bacak*/bacağ* … kısa/uzun/kısaldı | tabanlık* | belge*/evrak*/kimlik*`,
  elsewhere: `omuz/omzum/omuzum/omzumdan/omzu/dirsek/dirseğim/dirseğimden/bilek/bileğim/bileğimden/ayak/parmak/parmağım/kalp/kalbim/bel/belim/belimden/omurga/boyun/boynum/boynumdan/göz/gözüm/gözümden/beyin/akciğer/böbrek/mide/meme/rahim/tiroid/menisküs … ameliyat*/protez*/ameliyatı*
    katarakt*/fıtık*/fıtığ*/apandis*/bademcik*/prostat*/bypass*/sezaryen* | varis ameliyat* | safra kese* | karpal tünel*`,

  "warning signs": `tehlike/uyarı/alarm işaret*/belirti* | hangi/ne/neler belirti*/işaret*/durum* | belirti*/belirtiler*/bulgu* … neler*/ne/hangi/dikkat*/ciddi*/doktor*/enfeksiyon*/pıhtı* | enfeksiyon*/iltihap*/pıhtı*/tromboz*/çıkık* … belirti*/anlar*/anlay*/bil*/fark*
    kimi arayayım/aramalıyım/aramalı/aramam/ararım/arayalım/arayacağım/arayabilirim/arayacağız | kime haber/başvur*/danış*/gideyim/gitmeliyim/söyle* | ne zaman … arayayım/aramalıyım/aramalı/aramam/doktora/doktoru/acile/ambulans*/endişelen*/kork* | aramalı/arasam mıyım/mı/mıyız
    acil/acile/acilen/aciliyet*/ambulans*/112/ateş/ateşim/ateşi/ateşin/ateşlen*/titreme*/titriyor*/üşüme* | nasıl anlar*/anlay*/bilirim/bileceğim … enfeksiyon*/iltihap*/pıhtı*/çıktı*/kötü/ters | yerinden çık*/oyna* | çıkık*/çıktığını | kalça* çıkarsa/çıktı/çıkmış | ters gid*/gitti/giderse/giden/bir
    bir şey/şeyler ters/yanlış/kötü | nelere/neye dikkat | normal değil | sepsis* | endişelenmeli*/endişeleneyim`,
  "warning signs not": "kim/kime/kimden … yardım* | ne zaman … araba*/çalış*/yüz*/uçak*/uçağ* | dikkat … ederek | normal değil mi",
  "a fall": "düştüm/düştü/düştük/düştüğüm*/düştükten/düşmüş/düşersem/düşerse/düşüverdim/düşüş/kaydım/takıldım/çarptım/vurdum/tosladım | ayağım kaydı/takıldı | düşünce ne | yere kapaklan*",
  "a fall not": "ateş*/tansiyon*/şeker*/dikiş*/saç*/fiyat*/kilo* düştü/düşerse/düşünce | kaldırım* … takıl*",
  "giving way": "diz*/dizim*/bacağ*/bacağım*/bacak* … boşal*/boşalıyor/kilitlen*/kitlen*/takılıyor/tutmuyor/çözül*/kaçıyor/bırakıyor | boşal*/kilitlen* … diz*/bacağ*",

  "living alone": `yalnız/yanlız/tek yaşıyorum/yaşıyor/yaşayan/yaşarım/yaşıyoruz/yaşamak/yaşayabilir*/kalıyorum/kalacağım/kalırım/kalırsam/kalabilir*/kalmak/kalsam/kalması/bırak*/bırakabil*/idare/başa/başıma/başına | tek/kendi/yalnız başıma/başına/kendime/kendine | kendime bak*/bakabil*/yet*
    kimsem yok* | kimse … yok/evde/yardım*/yanımda/bak* | kimsesiz*/dul/bekarım | evde yalnız*/yanlız*/tek | yalnız*/yanlız* … ev*/gece*/ameliyat* | çocuklar*/ailem … uzak*/yurt | bakacak kimse* | başımın çaresine`,
  "living alone not": "kendi/kendiliğinden … eri*/düş* | egzersiz* … yalnız/kendi/tek | yalnız/kendi/tek … egzersiz*",
  "help at home": `evde yardım*/bakım*/hemşire*/bakıcı* | kim … yardım*/bak*/bakar/bakacak/pişir*/temizl*/alışveriş* … ev*/bana/yemek/yemeğ* | evde … kim/biri*/birin* … yardım*/bak*/kal*/ol* | kim … bana/evde … bak*/yardım* | bana kim bak*/yardım* | bana bak* | bana … bakacak/yardım
    yardıma/birine/birinin … ihtiyac*/gerek*/lazım/muhtaç | yanımda … biri/birisi/birinin/kimse/kal*/ol* | yanımda biri* | biri/birisi/birinin … yanımda/kalmalı/kalması/gerek*/evde | eve … hemşire*/bakıcı*/biri … gel* | hemşire*/bakıcı* … eve/gel* | bakıcı* ihtiya*/gerek*/lazım/tut*/bul* | huzurevi*/bakımevi* | bakım/huzur ev* | rehabilitasyon merkez*
    gece gündüz | evde idare*/başa/tek | kim … yemek*/yemeğ*/temizl* … yap*/pişir* | eşim/kocam/karım/kızım/oğlum/ailem/komşu*/arkadaş* … yardım ede*/edem*/edebil*/etsin/etmesi | ilk gece* … kim*/yalnız*/biri* | belediye*/evde sağlık`,
  "looking after": `bakıcısıyım/refakatçi*/refakat* | anneme/babama/eşime/karıma/kocama/ona/nineme/dedeme/kayınvalideme/kayınpederime/anneannem*/babaannem*/teyzeme/kardeşime/ablama … yardım*/bak*/destek*/yap* | anneme/babama/ona/eşime/karıma/kocama kim/nasıl … | kim … anneme/babama/ona/eşime
    annem/babam/eşim/karım/kocam/annemin/babamın/eşimin/karımın/kocamın/kayınvalidem*/anneannem*/babaannem*/dedem*/ninem*/kardeşim* … ameliyat*/eve/taburcu*/ihtiyac*/çıkıyor/geliyor/dönüyor/geldi/protez* | annemi/babamı/eşimi/karımı/kocamı/onu … kaldır*/yıka*/giydir*/taşı*/yatır*/götür* | ona … nasıl/ne/neler … yap*/yardım*/bak*
    eşi/kızı/oğlu/karısı/kocası olarak | bakmak için … izin* | kızım/oğlum/eşim/kocam/karım/ailem/komşum/arkadaşım … nasıl/ne … yardım*/yap* | yanımıza/bize taşın*/gel*`,
  "looking after not": "ne anlama/demek | bana … bak*/yardım* | yara*/bahçe*/kendime/ev* bak* | eşim/kocam/karım … birlikte ol* | eşim/kocam/karım/kızım/oğlum … edemez/edemiyor",

  "getting ready": `hazırla*/hazırlık*/hazır/hazırım/hazırlan*/ayarla*/düzenle*/uyarla* | evde/eve/evi/evimi/evimde/banyoyu … ne/neler/nasıl … lazım/almalı*/gerek*/değiştir*/yapmalı*/hazır*/kur* | halı*/kilim*/paspas*/buzluk*/dondurucu* … kaldır*/yemek/düş*/önce | halılar*/kilimler*
    önceden yemek/pişir* | yemek*/yemeğ* … önceden/dondur* | yatak*/yatağ* … aşağı*/salon*/alt/taşı* | ne/neler almalı*/lazım/gerek*/alayım … önce/ev* | ameliyattan önce … ev*/almalı*/hazır* | hastaneye gitmeden/yatmadan`,
  "getting ready not": "hastaneye … çanta*/götür*/al* | hazır … yemek/olur",
  precautions: `eğil*/eğilme*/eğilebil* | bacak bacak üstüne/üstü/üzerine | bacaklar*/bacağ*/bacak* … çapraz* | alçak/alçakta/yumuşak/basık … sandalye*/koltuk*/tabure*/klozet*/tuvalet*/kanepe*/otur* | doksan/90 derece* | dik açı* | çıkık*/çıkma*/çıkar* … kalça* | kalça* … çıkma*/çıkması*/çıkık*/çıkar
    yasak*/kısıtla*/tedbir*/önlem* | sakıncalı hareket* | ne/neler/neyi/nelerden … yapmamalı*/yapmamam/yapamam/kaçın*/yasak*/yapmayayım/uzak | kaçınmalı*/kaçınmam/kaçınayım | hangi hareket*/pozisyon* | tuvalete/klozete/tuvalette … otur*/oturabil* | çömel*/çömelme* | yerden … al*/kaldır*/alabil* | bacağ*/ayağ*/kalça* … çevir*/döndür*
    ne kadar eğil*/bük*`,
  "precautions not": "pozisyon* … uyu*/yat*/yatak* | kaçın*/önle* … pıhtı*/düş*/enfeksiyon*/kabız*/ameliyat* | pıhtı*/düşme*/enfeksiyon*/kabız*/ameliyat* … kaçın*/önle* | diz* … bük* | ağrı* … önle*",
  aids: `yardımcı alet*/araç*/gereç*/cihaz*/malzeme* | tutunma*/tutamak*/tutamağ*/tutacak*/tutunacak*/yükseltici*/çekecek*/çekeceğ*/kaydırmaz* | uzun saplı* | klozet*/tuvalet* yükselt* | çorap*/çorab* giyme alet*/aparat* | duş/duşta/duşa/banyo*/küvet* … sandalye*/tabure*/oturak*/tutun*/kaydırmaz* | sandalye*/tabure*/oturak* … duş/duşta/duşa/banyo*/küvet*
    ergoterapi*/ergoterapist* | tuvalete/klozete/tuvaletten/klozetten/tuvalette … otur*/kalk*/kalkabil* | yerden … al*/kaldır*/alabil* | medikal* | kirala*/ödünç … yatak*/sandalye*/cihaz*/değnek*/yürüteç* | hasta yatağ*/yatak* | hangi alet*/araç gereç*/cihaz*/malzeme*`,
  chairs: `hangi/nasıl sandalye*/koltuk*/koltuğ*/kanepe* | ne tür sandalye*/koltuk*/koltuğ*/kanepe* | nasıl bir sandalye*/koltuk*/yatak* | ne tür/çeşit bir sandalye*/koltuk*/yatak* | sandalye*/koltuk*/koltuğ*/kanepe*/yatak*/yatağ*/klozet* … yüksek*/uygun*/kolçak*/minder*/iyi/hangi/nasıl/alçak*/seç* | yükseklik*/yüksekliğ*/yüksek … sandalye*/koltuk*/yatak*/yatağ*/klozet* | kolçak*
    sandalye*/tabure* … mutfak* | mutfak* … sandalye*/tabure* | koltuk/sandalye almalı*/alayım/lazım`,
  "chairs not": "koltuk değne* | tekerlekli sandalye* | ön/arka koltuk* | koltukta uyu* | yatak* … dön*",
  "how long in hospital": `hastanede/hastanade … kaç/kadar/süre/kalacağım/kalırım/kalmam/kalınıyor/kalınır/kalıyor/kalır/kalacak/yatacağım/yatarım/yatılır/yatıyor*/gece* | kaç gün/gece/gündüz … hastane*/yatacağım/yatarım/yatılır/kalacağım/kalırım | hastaneden … ne/kaç/çık*/zaman | taburcu*/taburculuk* | eve/evime ne zaman | ne zaman … eve/evime/evde/evimde
    aynı gün … ev*/çık*/dön*/taburcu* | ertesi gün … ev*/çık*/dön* | yatış süre* | günübirlik | gece … hastane* kal*/yat* | hastanede yat* | hafta sonu* evde`,
  "how long in hospital not": "hastaneye … götür*/getir*/koy*/al* | annem*/babam*/eşim*/kocam*/karım* … taburcu*/eve/evde | eve … yürüy* | evde … yardım*/yalnız*/tek",
  passenger: `arabaya/otomobile/taksiye/araca … bin*/gir*/otur*/bineb* | arabadan/araçtan/otomobilden/taksiden … inmek/inerim/inebil*/inme*/inilir/çık* | taksi*/yolcu* | ön/arka koltuk*/koltuğ* | önde/önden mi arkada/arka/arkaya | arabada/araçta … otur*/ön*/arka* | kim/nasıl … götür*/getir*/alacak/bırak* … hastane*/ev*/beni | beni kim/nasıl … götür*/getir*/alacak/bırak*
    eve nasıl gid*/dön*/geleceğim/dönerim | arabayla … eve/götür*/dön*`,
  "passenger not": "koltuk değne* | arabaya … kullan* | önden mi arkadan",
  flying: "uçak*/uçağ*/uçabil*/uçmak/uçma/uçmam/uçmama/uçuş*/uçarım/uçayım/uçsam/havaalan*/havaliman*/havayol*/tatil/tatile/tatili/tatilde/tatilim*/tatilimiz/yurtdışı* | gemi turu* | hava alan*/liman*/yol* | yurt dışı*/dışına | cruise",
  "flying not": "ağrı*/dizim uç* | yurt dışında/yurtdışında ameliyat*",
  "the alarm at the airport": "dedektör*/detektör* | güvenlik*/x … geç*/öter*/ötüyor*/ötecek*/ötme*/alarm*/kontrol*/kapı*/ray | havaalan*/havaliman*/alan*/liman*/uçak* … öter*/ötüyor*/ötecek*/ötme*/alarm*/belge*/kart*/güvenlik*/rapor*/çalar/çalacak | alarm* … çalar/çalacak/verir | öter mi | ötecek mi",
  "long trips": "uzun yol*/yolculuk*/seyahat* | yolculuk*/seyahat*/karavan*/otoban*/gezi/geziye/gezmeye | saat* … araba*/arabada/otobüs*/tren* | araba*/arabayla/arabada/otobüs*/otobüsle/tren*/trenle … saat*/uzun/şehir*/memleket* | yola çık*",
  "long trips not": "uçak* … yolculuk* | uçak yolculuğ*",
  stairs: `merdiven*/basamak*/basamağ*/trabzan*/tırabzan* | hangi ayağ*/ayak*/bacağ*/bacak* | önce hangi* | sağlam/iyi/ameliyatlı bacak*/bacağ*/ayak*/ayağ* … önce/ilk/yukarı/aşağı | yukarı/aşağı kat*/çık*/inmek/inerken/iniş | kat/katta/kata/katı/katlar*/kattayım/asansör* | yatak oda* … üst*/yukarı*/kat* | üst kat*`,
  "stairs not": "hangi bacak*/ayak*/bacağ*/ayağ* … pantolon*/çorap*/çorab*/külot* | seyyar/portatif merdiven*",

  painkillers: `ağrı kesici*/kesiciler* | ağrıkesici* | ilaç*/ilac*/hap/hapı/haplar*/hapları*/tablet*/parol/parasetamol*/ibuprofen*/apranax*/majezik*/arveles*/dikloron*/voltaren*/kodein*/morfin*/tramadol*/opioid*/antiinflamatuar* | ağrıyı/ağrımı/ağrılar*/ağrıya/ağrıma/acıyı/acıma … azalt*/dindir*/geçir*/hafiflet*/ne/karşı/iyi/alabil*/almalı*
    ağrı/ağrım/ağrılarım için … ne/hangi/al*/iç* | ağrı band*`,
  "painkillers not": "uyku/tansiyon/kalp/şeker/kabız*/müshil … ilaç*/ilac*/hap/hapı/haplar* | kan sulandır* … ilaç*/ilac*/hap/haplar*/hapı | sulandırıcı ilaç*/ilac*/hap*",
  pain: "ağrı/ağrım/ağrısı/ağrılar*/ağrıyor*/ağrır*/ağrıya*/ağrıyı/ağrıdan/ağrılı/ağrıma/ağrımı/ağrımın/ağrıdığ*/ağrının/ağrıyla/acı/acım/acısı/acıyor*/acır/acıyacak/acıdan/acılar*/acılı/acıyı/sancı*/sızı/sızım/sızlıyor*/sızlama* | canım … yan*/acı*",
  "pain not": "bel/belim/belimde/belimdeki/sırt/sırtım/sırtımda/sırtımdaki/baş/başım/başımda/boyun/boynum/boynumda/boğaz/boğazım/karın/karnım/karnımda/mide/midem/omuz/omzum/omuzum/omzumda/bilek/bileğim/bileğimde/kulak/kulağım/diş/dişim/dişlerim/kol/kolum/kollarım/el/elim/ellerim/dirsek/dirseğim/topuk/topuğum … ağrı*/acıyor/acıması/sancı* | siyatik*",
  allergy: "alerji*/alerjik*/alerjim* | intolerans* | ilaç*/ilac*/kodein*/morfin*/tramadol*/haplar* … dokunuyor/dokundu/dokunursa/yaramıyor/yaramadı/kaldıram*/tepki*/reaksiyon* | reaksiyon*",
  "feeling sick": "bulantı*/bulanıyor*/bulandı*/bulanması/kusuyor*/kustum/kusma*/kusacak*/kustu/sersem*/sersemle* | mide*/midem* … bula*/ilaç*/ilac*/hap*/bozul*/dokun* | baş/başım/başı dön* | ilaç*/ilac*/hap*/haplar* … midem*/mideme/başım* | yan etki*",
  wound: `yara/yaram/yaramı/yaramın/yaranın/yarayı/yaraya/yarama/yaralar*/yarada/yaradan/yaramda/yaramdan/kesi/kesisi/kesinin/kesiden/pansuman*/bandaj*/sargı*/yarabandı*/izi/izim/iltihap*/irin*/cerahat*/akıntı*/sızıntı*/sızıyor*/enfeksiyon*/mikrop*/kızar*/kızarık*/kaşın*/kabuk*/kabuğ* | yara band*
    ıslan*/ıslat*/ıslak*`,
  "wound not": "yara/yaram*/yaranın/izi … uyuş*/karıncalan*/sıcak*/hissiz*/hissetmiyorum | uyuş*/karıncalan*/hissiz* … yara*/izi | kabuk* … yemiş*/meyve* | ıslak zemin*/yer* | kan … sızıyor*",
  stitches: "dikiş*/zımba*/teller*/iplikler* | eriyen ip*/dikiş* | ipler*/ipliğ* … al*/eri*/çık*",
  clots: `pıhtı*/tromboz*/emboli*/heparin*/clexane*/klexan*/kleksan*/oksapar*/xarelto*/eliquis*/coumadin*/kumadin*/varfarin*/aspirin*/ecopirin*/coraspin* | sulandırıcı*/sulandıran* | varis/basınç/baskı/kompresyon/emboli/antiembolik/sıkı/beyaz çorap*/çorab* | damar* … tıkan*
    çorap*/çorab*/çoraplar* … gece*/gündüz*/kaç/kadar/çıkar*/takmalı*/takacağ* | iğne*/iğneler* … karn*/karın*/göbek*/göbeğ*/kendim*/kendi/gün/kaç/kadar/unut*/vur*/evde | kendime/kendim iğne* | karn*/karın*/göbeğ* … iğne*`,
  "clots not": "iğne*/enjeksiyon*/iğneler* … dize/dizime/dizden/ekleme/yerine/daha/kortizon*/bele/belden/belime/ameliyatsız | dize/dizime/belden/bele/eklem* … iğne* | kortizon*/hiyalüron*/hyaluron* | nasıl … çorap*/çorab* … giy* | çorap*/çorab*/çoraplar* nasıl giy* | çorap*/çorab*/çoraplar* giyem*/giyebil*",
  bleeding: "kanama*/kanıyor*/kanadı/kanar/kanarsa/kanlı/kanamas* | kan geliyor/geldi/gelirse/sızıyor/akıyor/var/kaybı*/kaybet*/içinde/lekesi | kan … durmuyor/geliyor/sızıyor/akıyor",
  "bleeding not": "kan test*/tahlil*/değer*/grubu*/bağış*/şeker*/basınç*/sulandır*/pıhtı*/ver*",
  shower: "duş/duşa/duşu/duşta/duşum/duşumu/duştan/duşlar/duşakabin*/şampuan*/sabun*/yıkanmak/yıkanma*/yıkanabil*/yıkanır*/yıkanayım/yıkanıyor*/yıkanmalı* | banyo yap*/yapabil*/al* | banyoya gir* | banyo* … ne zaman | banyo* … nasıl | ne zaman … banyo* | saç*/ayak*/bacağ*/kendimi … yıka*",
  "shower not": "duş/duşa/duşta/banyo*/küvet* … sandalye*/tabure*/oturak*/tutun*/tutamak* | annem*/babam*/eşim*/onu … yıka* | banyo* … hazırla*/düzenle*/kat/uyarla* | bulaşık/çamaşır yıka*",
  "a bath": "küvet*/küvete/küvette | suya otur*/yat* | sıcak suya",
  "a bath not": "küvet* … sandalye*/tabure*/oturak*/tutun*/tutamak*",
  "getting dressed": "giyin*/giyinme*/giyinebil*/soyun*/giyebil*/giyer*/giymek*/giyme*/giyemiyor*/giyeyim/giyeceğ*/giymeli*/çorap*/çorab*/çoraplar*/ayakkabı*/terlik*/bağcık*/bağcığ*/pantolon*/külot*/elbise*/çizme*/pabuç* | iç çamaşır* | tırnak*/tırnağ* … kes* | ayak tırnak*/tırnağ* | ayağ*/ayaklar*/parmaklar* … uzan*/yetiş*/ulaş*/eriş*",
  "getting dressed not": "varis/basınç/baskı/emboli/kompresyon çorap*/çorab* | kıyafet*/terlik*/ayakkabı* … hastane*/götür* | hastaneye … terlik*/kıyafet*/giy* | topuklu* ayakkabı* | spor ayakkabı* al*",
  swelling: `şiş/şişlik*/şişliğ*/şişti*/şişiyor*/şişmiş*/şişer*/şişme/şişmes*/şişkin*/ödem*/davul | balon/karpuz/kütük/davul gibi | bacağ*/ayağ*/ayaklar*/bacaklar* … yukarı*/yükseğe/yüksekte/yastık*/yastığ*/uzat*/yükselt* | diz*/dizim*/eklem* … su/sıvı topla*/var/birik* | su topla*`,
  "swelling not": "bacağ* … uzat*/kaldır* … egzersiz* | yukarı* … çık*",
  bruising: "morar*/morluk*/morluğ*/çürük*/çürüğ*/hematom*/mosmor/simsiyah | bacağ*/bacak*/diz*/kalça*/baldır*/ayak* … mor/mosmor/siyah/mavi/sarı/yeşil | mor/siyah/mavi … bacağ*/bacak*/diz*/kalça*/baldır*/leke*",
  ice: "buz/buzla/buzu/buzlu/buzlar*/kompres*/soğutucu* | soğuk uygula*/pres*/jel*/bas*/tut* | sıcak mı/ya soğuk | soğuk mu/ya sıcak | sıcak mı yoksa soğuk | soğuk mu yoksa sıcak | buz torba* | dondurulmuş bezelye*",
  "ice not": "buz*/buzlu/buzda … kay*/yol*/kaldırım* | buz gibi | sıcak kompres*",
  constipation: `kabız*/müshil*/bağırsak*/bağırsağ*/dışkı*/laksatif*/lavman*/fitil/kakamı/kaka/lifli | kuru erik* | büyük tuvalet*/abdest*/abdestimi | tuvalete/büyüğe/tuvaletimi/büyük … çıkamıyor*/gidemiyor*/çıkamadı*/gidemedi*/çıkmadı*/yapamıyor*/yapamadı*/çıkamaz* | günlerdir/gündür … tuvalet*/çıkam*`,
  "pass water": "küçük tuvalet*/abdest* | idrar*/idrarımı/işemek/işeyem*/işeyebil*/işerken/işiyorum/çiş/çişim*/çişimi/mesane*/sonda/sondası*/sondayı/sidik*/prostat*",
  "pass water not": "prostat* ameliyat*",
  sex: "seks/seksi/sekse/seksten/seksüel*/cinsel*/cinsellik*/sevişme*/seviş*/sevişebil*/mahrem* | yatak hayat* | ilişkiye gir* | eşimle/kocamla/karımla/partnerimle … ilişki*/yakınlaş*/yatmak/yatabil*/yatak* | eşimle/kocamla/karımla/partnerimle … birlikte/beraber ol*/olabil* | karı koca ilişki*/hayat* | aşk yap* | evlilik hayat*",
  "sex not": "aynı yatak* | eşimle/kocamla/karımla … birlikte/beraber git*/yürü*/yaşa*/yaşıyor*/tatil*/gez* | iş ilişki*",
  swimming: "yüzmek/yüzme/yüzmeye/yüzmeyi/yüzmem/yüzebil*/yüzerim/yüzerdim/yüzeyim/yüzsem/yüzüyorum/yüzüyordum/yüzücü*/havuz*/havuza/deniz/denize/denizde/kurbağalama*/kulaç* | suya gir*",
  "swimming not": "deniz … hastane* | havuzlu",
  cycling: "bisiklet* | pedal çevir* | bisiklete bin*",
  "cycling not": "pedal* … araba*/fren*/gaz*/debriyaj*",
  dancing: "dans/dansa/dansı/dansları/danslar/halay*/zeybek*/horon*/vals*/tango*/zumba*/salsa* | dans et*/edebil*/ede* | düğün* … oyna*/oynayabil* | oyun havası",
  running: "koşu/koşuya/koşmak/koşma/koşmaya/koşabil*/koşarım/koşardım/koşuyorum/koşuyordum/koşayım/koşsam/koşar/koşamıyorum/jogging*/maraton*/zıpla*/zıplaya*/hoplama* | ip atla* | atlamak",
  "running not": "koşu* band*",
  sport: `spor/sporu/spora/sporlar*/sporcu*/golf*/tenis*/badminton*/bowling*/boccia/bocce/futbol*/basketbol*/voleybol*/hentbol*/kayak/kayağa/paten*/aerobik*/pilates*/yoga*/sörf*/judo*/karate*/boks/boksu/dağa/dağda/dağlar*/dağcı*/tırmanış*/trekking*/fitness*/avlan*/avcı* | kürek çek* | ata/at bin* | balık tut*/balığa | tai chi | spor salon* | masa tenis*`,
  "sport not": "spor ayakkabı* | spor/spor salonu … kas*/güç*/önce/merdiven* | kas*/güç* … spor*",

  "numb skin": "uyuşuk*/uyuşukluğ*/uyuşuyor*/uyuştu*/uyuşma/uyuşması/uyuşmuş/karıncalan*/hissiz*/hissizlik* | his yok*/kaybı*/kayb* | hissetmiyorum/hissedemiyorum … diz*/deri*/cilt*/cild*/yara*/bacağ* | diz*/deri*/cilt*/cildi*/yara*/bacağ*/hiçbir … hissetmiyorum/hissedemiyorum | yabancı cisim*/gibi/his* | benim değil* | bana ait değil* | garip/tuhaf/değişik his*/hissed*/bir",
  "numb skin not": "bacağ*/bacak*/bacaklar* … uyuş*/hissiz*/hissetmiyorum … iğne*/anestezi*/epidural*/spinal* | iğne*/anestezi*/epidural*/spinal* … uyuş*/hissiz*/hissetmiyorum/bacak*",
  clicking: "tıkırtı*/tıkırdıyor*/tıklıyor/çıtırtı*/çıtırdıyor*/çıtırdama*/çıtlıyor*/çıtlama*/gıcırdıyor*/gıcırtı*/kütürtü*/kütlüyor*/kütürdüyor*/takırtı*/takırdıyor*/klik* | tık/çıt/kıt/küt tık/çıt/kıt/küt/diye/sesi | ses/sesler*/sesi … gel*/geliyor/çıkar*/çıkıyor/diz*/kalça*/eklem* | diz*/dizim*/kalça*/eklem* … ses/sesler*/sesi/sesli",
  "clicking not": "ses*/gürültü* … ameliyat*/testere*/hastane*/gece*",
  "a warm joint": "sıcak/sıcaklık/sıcaklığ*/ısınıyor*/ısındı/yanıyor*/hararet* … diz*/kalça*/bacak*/bacağ*/cilt*/deri*/yara*/eklem* | diz*/dizim*/kalça*/bacak*/bacağ*/cilt*/deri*/eklem* … sıcak/sıcaklık*/ısınıyor*/ısındı/yanıyor*/hararet* | ateş gibi yan*",
  "a warm joint not": "sıcak su*/kompres*/banyo*/duş/hava*/içecek*/uygula*/tut*/gün*/yaz* | sıcak mı/ya/soğuk | soğuk mu/ya sıcak",
  "the operation itself": `ameliyat/ameliyatı/ameliyatım/ameliyatın/ameliyatının/operasyon … ne/kaç kadar/saat … sür* | ameliyat/ameliyatı/ameliyatım/operasyon … sürer/sürüyor/sürecek/sürüyormuş/saat* | kaç saat | ne/kaç … sürer/sürüyor/sürecek … ameliyat/ameliyatı/ameliyatım/operasyon | ameliyathane*/ameliyatta/ameliyattayken | ameliyat masa*/sırasında/esnasında/anında | bıçak alt*
    nasıl … yapılıyor/yapılır/takıyorlar/takılıyor/takılır/değiştiriyorlar/değiştirilir/keserler/kesiyorlar | ameliyat/ameliyatı nasıl yap*/ol*/geç* | duyar*/duyacak*/duyuyor*/hisseder*/hissedecek* … ameliyat*/testere*/çekiç*/matkap* | ameliyat* … duyar*/duyacak*/hisseder*/hissedecek*/testere* | testere*/matkap*/çekiç* | ameliyat günü/gününde ne/neler`,
  "the operation itself not": "ameliyattan sonra/önce/sonraki/önceki | ameliyat sonrası*/öncesi* | iyileş*/toparlan* … sür* | ameliyat günü … ye*/iç*/yiy*/kahvaltı* | ağrı* … sür*",
  "the anaesthetic": `anestezi*/anestezist*/narkoz*/epidural*/spinal*/sedasyon* | uyutul*/uyutac*/uyutuyor*/uyutur*/uyuşturul*/uyuşturac*/uyuşturma* | belden iğne*/aşağı*/uyuş* | bel* … uyuştur* | tam/tamamen uyut*/uyuş* | uyanık*/uyanığ*/uyuyor/bilinc*/bilinç*/baygın* … ameliyat*/olacak*/mı/miyim/mıyım | ameliyat*/ameliyatta … uyanık*/uyanığ*/uyuyor*/uyuyacak*/uyan*/bilinc*/bilinç*/baygın*
    uyanık/uyuyor mu/mı … uyanık/uyuyor/uyur`,
  "the anaesthetic not": "gece* … uyanık*/uyan* | anestezi*/iğne*/epidural*/spinal* … geç*/etki*/uyuş*/kalk*",
  "eating before the operation": `ameliyat*/anestezi*/narkoz* … önce/öncesi*/evvel/sabah*/akşam*/gece*/günü/gün … yemek/yiyebil*/yiyeyim/yiyem*/yemeli*/yiyip/içebil*/içeyim/içmeli*/içilir/kahvaltı*/kahve*/çay/çayı/su/aç/tok | yemek/yiyebil*/yemeli*/içebil*/içmeli*/kahvaltı*/kahve*/çay/su/aç … ameliyat*/anestezi*/narkoz* … önce/öncesi*/sabah*/akşam*/günü
    aç karn*/kal*/gel*/olmalı*/gitmeli* | ameliyata aç*/tok* | oruç* | en son ne zaman ye*/iç*/yiy* | gece yarısı* … ye*/iç*/yiy*/su`,
  "eating before the operation not": "yemekten/yemek önce/sonra | yemek yap*/pişir*/hazırla* | ilaç*/ilac*/hap/haplar* … aç/tok karn* | aç/tok karn* … ilaç*/ilac*/hap/haplar*",
  packing: `valiz*/bavul*/çanta/çantam*/çantama/çantaya/çantada/çantası*/pijama*/gecelik*/sabahlık*/bornoz*/havlu*/mücevher*/alyans*/takılar*/takılarım*/yüzük*/yüzüğ*/küpe*/kolye*/makyaj*/oje*/ojemi/lens*/gözlük*/gözlüğ*/telefon*/telefonum*/şarj* | diş fırça* | takma/protez diş*
    hastaneye … ne/neler … götür*/getir*/al*/koy*/lazım/gerek* | ne/neler … hastaneye … götür*/al*/getir* | ne/neler götür*/getirmeli* | yanıma/yanımda … ne/neler … al*/götür*/getir* | yanıma ne* | hastane çanta*`,
  "packing not": "köpe*/kedi*/evcil/kuş*/papağan*/tavşan*/muhabbet … getir*/götür*/al*/hastane* | çanta* … ağır/taşı*/alışveriş*/market* | telefon* … ara*/numara* | valiz*/bavul* … kaldır*/taşı*",

  driving: `araba/arabayı/arabamı/araç/aracı/aracımı/otomobil/otomobili … kullan*/kullanabil*/sürmek/sürebil*/sürem*/sürerim/sürsem/süreyim | kullan*/kullanabil* … araba*/araç/aracı/otomobil* | direksiyon*/debriyaj*/fren/frene/freni/frenler*/ehliyet*/şoför*/sürücü*/vites* | gaza/frene/pedala bas* | otomatik araba*/araç* | trafiğe çık* | arabama … ne zaman | araba sür*`,
  "driving not": "şoför* … tut*/götür* | toplu/yardımcı araç* | araç gereç* | araba … ne kadar süre otur*",
  "car insurance": "kasko* | sigorta* … araba*/araç/aracım*/araç*/trafik*/kullan*/bildir*/haber* | araba*/araç*/aracım*/trafik* … sigorta*",
  "car insurance not": "sağlık/özel/hayat sigorta*",
  "back to work": `işe … dön*/dönebil*/başla*/git*/gidebil*/ne | iş/işime/işimin/işimi … dön*/başla*/başın* | işyer*/patron*/müdür*/ofis*/büro*/fabrika*/dükkan*/işveren*/vardiya*/mesai*/meslek*/mesleğ*/şantiye* | iş yer*/arkadaş*/izni*/veren* | işim/işimde … ayakta/ağır/masa* | çalışabil*/çalışmaya/çalışırım/çalışıyorum/çalışmak/çalışayım/çalışacağım/çalışamam
    evden çalış* | yarım gün* | ne zaman … işe/işime/çalış* | kaç gün/hafta/ay … izin/izinli/rapor*/işe | izinli/izne ayrıl* | memur*/öğretmen*/hemşire*/şoför*/garson*/inşaat*/tesisat*/elektrikçi*/kasiyer*/aşçı*/çiftçi*/temizlikçi*/kuaför*/satıcı*/boyacı* … dön*/başla*/zaman/hafta*/çalış* | boyacıyım/şoförüm/öğretmenim/hemşireyim/garsonum/aşçıyım/çiftçiyim/işçiyim/memurum/temizlikçiyim`,
  "back to work not": "ev/bahçe iş* | kaslar*/kasım/dizim … çalış* | eşim/oğlum/kızım/kocam/karım/çocuklar* … çalış* | işe yara* | hemşire* … eve/gel*",
  "sick note": "rapor/raporu/raporum*/raporlu/raporumu/istirahat*/işgöremezlik*/maaş*/ödeneğ*/ödenek* | iş göremezlik* | hastalık izn*/izin* | rapor* … kim/ver*/al*/yaz*/kaç/uzat* | kim … rapor* … ver*/yaz* | para/maaş/ücret … alır*/alabilir*/kesil*/öde* | sgk … öde*",
  "sick note not": "engelli rapor* | havaalan*/uçak*/güvenlik* … rapor* | ameliyat rapor* | istirahat et*",
  shopping: "alışveriş*/market*/süpermarket*/bakkal*/poşet*/migros/bim/a101 | pazara/pazar git*/çık*/araba*/alışveriş* | pazardan | torba*/torbalar* … taşı*/market*/ağır",
  "shopping not": "buz/su torba* | medikal market*",
  lifting: `ağır* … kaldır*/kaldırabil*/taşı*/taşıyabil*/taşıma* | kaldır*/kaldırabil*/taşı*/taşıyabil* … ağır*/kilo*/kg/çanta*/koli*/kutu*/bavul*/valiz*/mobilya*/eşya*/torun*/çocuk*/bebek*/odun*/kova*/tüp*/torba*/poşet* | kilo*/kg/çanta*/koli*/kutu*/bavul*/valiz*/mobilya*/eşya*/torun*/çocuğ*/bebeğ*/odun*/kova*/tüp*/tüpü/damacana* … kaldır*/kaldırabil*/taşı*/taşıyabil*
    kucağ*/kucak* … al*/torun*/çocuk*/bebek* | torun* … kucağ*/kucak* | kaç kilo … kaldır*/taşı* | mobilya*/dolap*/dolab* … it*/çek*/taşı*`,
  "lifting not": "bacağ*/ayağ*/yerden/kendimi/ayağa … kaldır* | bacak*/bacağ* … ağır*",
  housework: `temizlik*/temizliğ*/süpür*/süpürge*/ütü*/bulaşık*/bulaşığ*/çamaşır*/paspas*/badana*/çöp/çöpü/çimler*/bahçıvanlık | yemek yap*/pişir* | ev/evin iş*/temizl* | evi temizle* | yer*/cam*/camlar* sil* | toz al* | çim biç* | duvar boya* | yatak*/yatağ* yap*/topla* | çarşaf* | kar küre*`,
  "housework not": "yara*/kesi … temizle*/temizlik* | iç çamaşır* | diz* … yer sil* | kim … yemek/temizlik*/temizle* | yemek* … dondur*/önceden | çöpe | temizlikçi*",
  "public transport": "otobüs*/metro/metroya/metroda/metrobüs*/tramvay*/dolmuş*/minibüs*/vapur*/durak/durağ*/durakta/marmaray* | toplu taşı*/ulaşım*",
  "public transport not": "otobüs* … saat*/uzun/memleket*/şehir*",

  "told not to": `diz çök*/çökme*/çökmek/üstü … dedi*/söyledi*/yasak*/deniyor/deniliyor/söyleniyor/dediler | çökme/çökmemem/çökmemelisin/çökmeyin/çökmemeliyim … dedi*/söyle*/dediler | asla/hiç/bir … diz çök*/çökem*/çökme* | çökmekten/çökmeye/çökmek … kork* | kork* … diz çök* | kaç/insan*/kişi*/başka* … diz çök*/çökebil*`,
  "told not to not": "bir/bana … diz çökmek/çökebilir",
  kneeling: `diz çök*/çökebil*/çökmek*/çökem*/üstü/üstünde/üstüne/üzerinde/üzerine | çökebil*/çökmek*/çökemiyor* | dizlerimin/dizlerinin/dizimin/dizlerim üst*/üzer* | namaz*/secde*/dua/duaya/camiye/camide/bahçe/bahçede/bahçeyi/bahçemde/bahçemle/bahçem/bahçeyle/bahçecilik* | yabani ot* | ot/otlar* yol*/ayıkla* | bostan*/ekim/ekin/dikmek/çapala*/çapa/fide*/tarla* | sebze ek*
    çiçek tarh*/ek*/dik* | yerden kalk*/kalkabil* | yere otur*/çök*/yat* | yerde … otur*/oyna*/oyun*/torun*`,
  "kneeling not": "bahçe* … düş*/uzak | yerden … bir/şey/şeyler/eşya* al*/kaldır* | yerden al*/kaldır* | yere düş* | bahçe iş*/duvar*",
  "without the operation": `ameliyatsız* | ameliyat olma*/olmadan/yerine/olmamak | ameliyattan/ameliyatından/ameliyatı/bıçaktan kaçın*/kurtul*/kaç*/atlat* | alternatif*/seçenek* | başka yol*/yöntem*/tedavi*/çare*/çözüm* | başka bir yol*/yöntem*/tedavi*/çare*/çözüm*/şey | hiçbir şey yapma* | ertele*/erteley*
    sadece/yalnızca/sırf kilo* | kilo ver*/versem/verirsem … yeter*/yerine/daha/iyi/ameliyat*/gerek* | zayıfla* … yeter*/yerine/ameliyat*/daha/gerek*/iyi | kortizon*/hiyalüron*/hyaluron*/prp | iğne*/enjeksiyon* … yerine/dize/dizime/eklem*/daha/iyi/ameliyat*
    ameliyat* olmazsam/olmazsa/olmasam/olmasa/olmazsak/istemiyor*/istemem/gerekli*/gerçekten/gerek/şart/değer/değmez/mecbur*/lazım | gerçekten/illa/mutlaka/ille … ameliyat* | böyle devam/kalırsam/bırakırsam/kalsa/yaşasam/idare | beklersem/beklersek/beklesem/beklesek/bekleyip | daha beklesem/bekleyeyim/beklemek
    hayır dersem/desem | reddet*/vazgeç* | önce … egzersiz*/fizik*/kilo … dene*/denesem | fizik tedavi*/egzersiz* … yerine/yeter* | kötüleş*/ilerle* … beklersem/ameliyat*/zamanla/bekle* | değer mi/mı | ağrı* … yaşa*/yaşamak
    risk*/tehlike*/komplikasyon* … ameliyat* | ameliyat*/protez* … risk*/riskli/tehlike*/komplikasyon* | komplikasyon*`,
  "without the operation not": "ameliyat olmalı/olmalıyım | değnek*/baston*/yardım*/ağrı*/ilaç* … olmadan/yerine | ameliyattan sonra … olmadan/yerine | risk* … pıhtı*/düş*/enfeksiyon* | pıhtı*/düşme/enfeksiyon* risk* | ameliyat öncesi* | ne gerekli/lazım | ameliyat* … ne/neler lazım/gerek*",
  "which hospital": `hastane*/klinik*/cerrah*/doktor* … seç*/tercih*/değiştir*/değiştirebil*/iyi/iyisi/öner*/yakın*/uzak* | hangi/başka/iyi/farklı hastane*/cerrah*/doktor*/klinik* | nerede … ameliyat* | ameliyat* … nerede | bekleme liste*/süre* | sıra* … bekle*/geli*/gelir | ne kadar/zaman bekle* | kaç ay/hafta/gün/yıl bekle*
    ne kadar … bekle*/bekleyeceğ* … ameliyat* | bekliyorum/bekliyoruz/bekledim/bekleyeceğim/beklerim/bekletiyorlar/bekleniyor … ameliyat*/ay/aydır/aylar*/hafta*/uzun/yıl* | aydır/aylardır/yıldır/haftalardır/uzun/çok bekli*/bekle* | ameliyat*/ameliyatım … ertelendi/ertelediler/iptal*/bekliyor* | başka/farklı yerde/şehirde/ilde/şehir*/yer | daha erken … gün/tarih/randevu*/ameliyat*`,
  "which hospital not": "ne kadar … bekle* … araba*/duş/yüz*/uçak*/çalış*/diz/işe/uçmak | hastaneye … götür* | doktor* … ne zaman/ara* | iyi … doktor*",
  "exercise before the operation": `ameliyattan/ameliyat/ameliyata önce/öncesi/öncesinde/evvel/kadar … egzersiz*/spor*/kas/kaslar*/güçlen*/fizik*/hareket*/yap*/yapabil*/kuvvet*/form*/çalış* | egzersiz*/spor/kas/kaslar*/fizik*/güçlen*/jimnastik*/hareket* … önce/öncesi*/beklerken | beklerken … ne/yap*/egzersiz*/güçlen* | bu arada … yap* | bu arada ne iyi | ameliyata … hazır*/form*/güçlü*/güçlen* gir*/ol*/hazırlan*/gel*/git* | ameliyata nasıl hazırlan*`,
  "exercise before the operation not": "ev* … hazırla* | önce … araba*/uçak*",
  "how long it lasts": `protez*/implant*/diz*/kalça*/eklem* … kaç/ne yıl/sene/kadar … dayan*/gider/kullan*/yeter/götür*/idare/ömr* | protez*/eklem*/implant* ömr* | protez*/implant*/eklem*/yeni … ömrü/dayan*/eskir*/eskime*/aşın*/gevşe*/yıpran* | ömür boyu | ömürlük | ömrümün sonuna/sonu | sonsuza kadar/dek | kalıcı mı
    yıl/sene sonra … tekrar/yeniden/değiş*/yenile* | tekrar/yeniden/ikinci/bir … ameliyat* ol*/gerek* | ikinci ameliyat*/protez* | değiştiril*/değişmesi/yenilen*/değiştirmek … protez*/yıl*/sene*/gerek*/kez | protez*/implant* … değiştir*/değiş*/yenile* | revizyon* | kaç yıl/sene … dayan*/gider/ömr*/kullan*/yeter*/protez* | 5/8/10/12/15/18/20/25/30/40/on/yirmi yıl/sene dayan*/gider`,
  "how long it lasts not": "pansuman*/hastane*/doktor* … değiştir* | ağrı* … ne kadar | değnek*/baston*/iğne*/çorap*/çorab*/ilaç* … kadar/kaç … kullan* | dizim*/dizlerim*/kalçam*/eklemim*/eklemlerim*/kıkırdağım*/kıkırdak/kıkırdağı* … aşınmış*/aşındı*/aşınma/aşınması/yıpranmış*/yıprandı* | diz/kalça eklemim*/kıkırdağım*/kıkırdağı* … aşınmış*/aşındı*/aşınma/aşınması/yıpranmış*",
  expectations: "hayal kırıkl* | pişman*/memnun*/memnuniyet*/beklenti*/mutlu/mutlular/gerçekçi*/umduğ*/beklediğ*/umutlu* | ameliyattan/protezden ne bekle* | ne beklemeli*",
  "expectations not": "ne beklemeli* … ilk/gün*/hafta* | ilk gün*/hafta* … bekle*",
  "lasting pain": `hâlâ/hala/halen/devamlı/sürekli/kronik/daimi … ağrı*/acı/acıyor*/sancı*/sızlıyor* | aylar*/yıllar*/ay/yıl/aydır/yıldır/senedir/sene … ağrı*/acı/acıyor*/sancı* | ağrı*/acı/acıyor*/sancı* … aylar*/yıllar*/ay/yıl/aydır/yıldır/geçmiyor*/geçmedi*/geçer/geçecek*/diner/dinecek*/biter/bitecek*/sürer/sürecek*/devam/hâlâ/hala
    ne zaman … geçer/geçecek*/diner/dinecek/biter/bitecek … ağrı*/acı | ne kadar … ağrı*/ağrır/acır … sür*/geç* | ne kadar ağrı*/süre ağrı* | ağrı*/ağrılar* ne kadar/zaman | kronik ağrı*`,
  "lasting pain not": "ağrı kesici* | ilk gün*/gece*/hafta* … ağrı*/acı* | ağrı*/acı* … ilk gün*/gece*/hafta* | ağrı* … şiddetli",
  groin: "kasık*/kasığ*/batma/batıyor*/saplan*/batması/keskin | bıçak gibi | ani/şiddetli … ağrı* … kalça*/kasık*/kasığ* | kalça* … ani/şiddetli ağrı*",
  approach: `önden/arkadan/yandan … ameliyat*/kesi*/yapıl*/kesiyor*/yaklaşım*/keserler/girer*/giriyor* | ameliyat*/kesi*/kesiyor*/keserler … önden/arkadan/yandan/nereden | ön/arka/yan/anterior/posterior/lateral yaklaşım*/kesi/kesiden/yöntem*/yol* | önden mi arkadan/yandan | minimal invaziv* | küçük/kapalı kesi*/ameliyat* | ameliyat yöntem*/teknik*/tür*/çeşit*/tekniğ* | hangi yöntem*/teknik* | yöntem*/teknik*/tekniğ* … ameliyat*`,
  "approach not": "başka/ameliyatsız yöntem* | önden/arkadan … araba*/bin* | yöntem* … ameliyatsız",
  limping: "topalla*/topallıyor*/topallama*/topal/topalım/aksıyor*/aksayarak/aksadığ*/aksamadan | düzgün/normal/düz/dik yürüy*/yürüm*/yürür* | yürüy*/yürüm*/yürür*/yürüyüş* … düzgün/bozuk/yamuk/çarpık/topal*",
  balance: `denge/dengem*/dengesi*/dengeyi/dengede/dengesiz*/sendele*/tökezle*/sallanıyor*/yalpala* | düşmekten/düşmeye/düşerim/düşeceğim/düşme … kork* | kork* … düşmek*/düşerim/düşeceğim/düşme* | düşmemek/düşmeden/düşmeyi/düşmeler*/düşmesini/düşmemem | düşme risk*/tehlike* | tek ayak/bacak üst* | ayakta duram*`,
  strength: "güç/gücüm/gücü/güçlen*/güçlü/güçsüz*/güçlendir*/kas/kaslar*/kaslarım*/kuvvet*/ağırlıklar*/dambıl*/squat*/uyluk*/uyluğ*/baldır*/quadriceps | bacak*/bacağ*/kas* … zayıf*/zayıfla* | zayıf … bacak*/bacağ*/kas* | çömelme hareket*",
  "strength not": "baldır*/uyluk*/uyluğ* … şiş*/ağrı*/mor*/kızar*/sıcak | güçlü ağrı*/ilaç* | güç … oluyor/geliyor",
  goals: "hedef*/amaç*/amac*/adımsayar*/hobi*/motivasyon*/motive* | adım*/adımlar* say* | telefon uygulama* | uygulama* … adım*/telefon*/indir*/öner*/takip | günlük tut*",
  "more help": `daha … yardım*/seans*/tedavi*/fizyoterapi*/destek* | ek/ilave seans*/tedavi*/fizyoterapi* | fizik/fizyoterapi*/seans*/rehabilitasyon* … bitti/bitince/bitiyor/devam/uzat*/yeniden/yeter*/tekrar | hâlâ/hala/halen … yapam*/zorlan*/yürüyem*/iyileşme*/olmuyor/çıkam*/düzelme* | ilerleme … yok/kaydedem*
    ilerleyemiyorum/düzelmiyor*/iyileşemiyorum | aylar*/ay/hafta* … düzelme*/ilerleme*/iyileşem* | sevk* | kimden yardım* | nereden yardım* | nereye başvur* | fizik … hakkım*/hak*`,

  // These come after the others that are named with them. The first ones tell most.
  stick: `baston*/bastonu*/bastonla/bastonsuz*/değneksiz*/yürüteçsiz* | ne/kaç zaman/kadar/hafta/gün/süre … değnek*/değneğ*/yürüteç*/yürüteci* | değnek*/değneğ*/yürüteç*/yürüteci* … bırak*/bırakabil*/kadar/zaman/kurtul*/at*/kaç | bırak*/bırakabil* … değnek*/değneğ*/yürüteç*/yürüteci* | tek değnek*/değneğ* | değnek*/yürüteç* olmadan`,
  further: `ne/kaç kadar/uzağa/uzun/adım/kilometre/dakika/metre … yürüy*/yürüm*/yürür* | yürüy*/yürüm*/yürür*/yürüyüş* … uzun/uzağa/mesafe*/kilometre*/dakika*/saat*/günde/her/çok/fazla/yorul*/köpek*/köpeğ* | mesafe*/kilometre*/yürüyüş*/yoruluyor*/yorulma*/nefesim/nefes/kondisyon*/dayanıklılık*/yokuş* | köpeğ*/köpek* … gezdir*/çıkar*/yürü* | daha uzağa/uzak/uzun yürü*/mesafe*/git*`,
  "further not": "ne zaman … yürü* | yeniden/tekrar yürü* | yürü* öğren* | hiç/nefes … alam*",
  physiotherapy: `fizik tedavi*/hareket* | fizyoterapi*/fizyoterapist*/egzersiz*/rehabilitasyon*/jimnastik*/seans/seanslar*/esneme*/esnet*/antrenman*/sertlik*/sertliğ*/sertleş*/tutuk/tutukluk*/tutukluğ* | diz*/dizim*/dizimi/bacağ*/bacak* … bük*/bükebil*/bükem*/bükül*/açıl*/düzleş*/düzelt*/derece*/kıvır*/kıvr*/sert | bük*/bükebil*/bükem* … diz*/dizim*/bacağ*
    daha/en hızlı/çabuk/erken/kısa … iyileş*/toparlan*/kalk*/düzel*/yol | hızlı/çabuk/erken iyileş*/toparlan*/düzel* | iyileş*/toparlan* … hızlı/çabuk/hızlandır* | hızlandır*/hızlandıra*`,
  "first steps": `ilk adım*/kez/kalk*/yürüy*/defa | ayağa kalk*/kalkabil*/dikil* | ne/hangi/kaç/aynı zaman/gün/saat/sonra … ayağa/kalk*/yürüy*/yürüm*/yürür* | yataktan … kalk*/çık*/inmek/inerken/indir* | yeniden/tekrar/yine yürüy*/yürüm*/yürür* | yürümeyi/yürümeye öğren*/başla*
    bacak*/bacağ*/bacaklar* … uyuş*/hisse*/hissiz* … anestezi*/iğne*/epidural*/spinal* | anestezi*/iğne*/epidural*/spinal* … geç*/etki*/uyuş*/kalk*/bacak*`,
  "first steps not": "sandalye*/koltuk*/koltuğ*/tuvalet*/klozet*/yerden/gece … kalk* | ne zaman … yürü* … değneksiz*/bastonsuz* | yürü* … acıyor/ağrı*/şiş* | ne kadar uzağa",
  "weight on the leg": "yük ver*/bindir*/verebil*/vermek | ayağ*/bacağ*/ayağımın/bacağımın/üzerine/üstüne … basabil*/basmak/basıyor*/basarım/basayım/basmam/basmalı*/basamıyor*/basacağ*/basarken/yük*/ağırlık*/ağırlığ* | basabil*/basmak/basarım/basmalı* … ayağ*/bacağ*/üzerine/üstüne/yere | tam/kısmi yük* | yere basabil*/basmak/basarım/basmalı*/basamıyor* | ağırlık/ağırlığ* … ver*/bacağ*/ayağ*/bin*/diz*",
  crutches: "değnek*/değneğ*/değnekler*/yürüteç*/yürüteci*/yürüteçle | koltuk değne* | tekerlekli sandalye*",
  "crutches not": "değnek*/değneğ* … bilek*/bileğ*/omuz*/omzu*/avuç*/avuc*/iade*/geri | tekerlekli sandalye* … mahkum*/kal*",
  insomnia: `uykusuz*/uyuyamıyor*/uyuyamadı*/uyuyamam/uyuyamaz*/uyuyamazsam | uyku ilaç*/ilac*/hap*/sorun*/problem*/düzen* | uyku*/uykum* … bozuk/bozul*/kötü/sorun*/problem*/düzen*/iyi/bölün*/kaç*/tutmuyor/saat*/yardım* | uyu*/uyumak* … kötü/iyi/sorun*/zor*/saat*/rahat* … uyu* | iyi/rahat/daha uyu*/uyumak* | gece* … uyan*/uyanık*/uyuyam*/uyutmuyor
    uyanıyorum/uyanıyor/uyandırıyor*/uyutmuyor* | bütün/tüm gece* | göz* kırp*/kapa* | uykuya dal*/dalam*`,
  "insomnia not": "kaç gece | ilk gece | gece gündüz | uyanık* … ameliyat* | ameliyat* … uyanık*/uyan* | yan*/sırt*/yüzüstü … uyuyam*",
  sleeping: `uyumak/uyurken/uyumam/uyumalı*/uyuyabil*/uyur*/uyuyayım/uyuyorum/uyku*/yatmak/yatabil*/yatmalı*/yatarken/yatarım/yatayım/yatsam/yatıyorum/yastık*/yastığ* | yan/yana/yanıma/sırt*/sırtüstü/yüzüstü/yüz/karın … yat*/uyu*/üstü | yatakta/yatağ* … dön*/pozisyon*/yat* | yatakta | pozisyon* … uyu*/yat* | hangi taraf*/pozisyon*`,
  "sleeping not": "yastık*/yastığ* … sandalye*/koltuk*/ayağ*/bacağ* | eşimle/kocamla/karımla … yat* | köpek*/kedi*/köpeğ* … yat*/uyu* | hastanede … yat*/uyu*",
  recovery: `iyileş*/toparlan*/düzel*/düzelir*/nekahat*/yorgun*/bitkin*/halsiz*/dinlen*/dinlenme* | kendime gel* | ne/kaç kadar/gün/hafta/ay/zaman … sür*/sürer/sürecek/alır | eskisi/önceki/eski gibi/halim*/sağlığ*/hayat* | normal hayat*/yaşam* | ne zaman … normal*/iyi/düzel*/rahat*/tamamen
    ilk gün*/hafta*/ay/aylar*/günler* | hafta/ay/gün sonra/sonrası | ne/neler … bekle* … sonra/ilk/gün* | geçen haftadan/dünden kötü | ayaklarımın üzerinde`,
  "recovery not": "ameliyat/ameliyatı … sür* | ilk gece* | ne zaman … kontrol*",
  "check-up": "kontrol/kontrole/kontrolü/kontrolüm/kontroller*/kontrolde/muayene*/randevu*/randevum* | cerrah*/doktor*/doktorum*/cerrahım* … ne/tekrar/yeniden zaman/gör* | ne zaman … cerrah*/doktor* … gör*",
  "check-up not": "güvenlik kontrol* | kontrol* … güvenlik*/havaalan*/kapı* | doktora/doktoru … ara*/gideyim/gitmeliyim",

  // These only say with which joint it is.
  "partial knee": "yarım/kısmi/tek diz/protez*/kompartman*/taraflı",
  "full knee": "tam/total/komple diz/protez* | dizin tamamı",
};
