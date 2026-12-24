// What people ask in Turkish. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "yeni diz*/kalça* … işe/yarar/yardım* | ameliyat … işe/yarar/yardım*/düzel*",
  training: "egzersiz*/fizik/fizyoterapi*/rehabilitasyon*/antrenman*/ders/dersi/dersler/jimnastik/denge/ağırlık*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  fillers: "ve/peki/tamam/lütfen/ama/ya/ee/evet/hayır/merhaba/şimdi/yani/acaba/pardon/tam | o zaman",
  and: "ve/veya | ya da",
  wish: "istiyor*/isterim/ister/isterdi*/umuyor*/özledim/özledi/özlüyor*/hayal*/yeniden/tekrar/yine",

  sheet: "randevu* … soru* | soru* … yaz*/hazırla* | ne sormalı*/sorma*/sormam/sorsam/sorabilir*/sorayım | neler sormalı*/sorabilir*/sorayım | doktora ne/neler | doktor*/cerrah* … ne/neler/neyi söyle*/anlat*/demeliyim",
  hospital: "hastanem*/hastanemiz* | benim/bizim hastane*",

  evidence: `ne/neler/hangi … yardımcı/iyi/yarar/yarıyor/faydalı/geliyor/gelir | iyi gelir/geliyor | işe yarar/yarıyor/yarıyor | @training … işe/faydalı/faydası/yararlı/yarar/değer/yardımcı/gerekli | faydası/faydalı/yararlı/yararı var/mı/mi | kanıt*/kanıtlan*/araştırma*/çalışmalar*/bilimsel* | doğru mu | daha iyi … yoksa/mi/mı | hangisi daha
    daha hızlı/çabuk | nasıl daha/öğren*/geliştir*/güçlen* … | bekleme listesi*/süresi* | ne kadar bekle* | hastane* … seç*/değiştir* | başka hastane*/bir | kaç kişi … araba/direksiyon* | iyileşme*/iyileşmeyi hızlandır* | hızlandır* | hiçbir şey yapma* | ameliyatsız | ameliyat olmazsam/olmadan/olmasam | ertele* | farklı ne/yap* | neyi farklı | nasıl öğren*/başar* | nasıl … öğren*/başar* | böyle devam/kalırsam/bırakırsam/kalsa/yaşasam | beklersem/beklersek/beklesem/beklersek | daha beklesem/bekleyeyim | püf noktası | bir yolu/yöntemi var | forma gir*`,
  onEvidence: "@training",
  may: `ne zaman | ne kadar sür*/zaman/süre/sonra/kalır*/kalacağ* | kaç gün/hafta/ay/gece | güvenli/tehlikeli/normal/sakıncalı/zararlı/yasak/serbest mi/mı/midir | sakıncası/zararı/tehlikesi var/olur | izin var/verir*/veriliyor | caiz mi | @can … hemen/artık/şimdi | çok erken | olursa/yaparsam ne | ne olur | kimi aramalı*/arayayım/ara* | aramalı/arasam mıyım/mı/iyi
    şimdi/artık/hemen … miyim/mıyım/muyum/müyüm | yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir miyim/mıyım | zarar ver*/verir*/görür/verebilir* … mi/mı/mu/mü | protez*/diz*/kalça*/eklem* … zarar*/bozul*/boz*/aşın* | tuvalete/büyük çıkamıyorum/gidemiyorum/çıkamadım/gidemedim/abdestimi`,
  can: "yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir/yürüyebilir/çıkabilir",
  howTo: `nasıl yap*/in*/çık*/bin*/yat*/uyu*/giy*/yıkan*/bak*/kalk*/otur*/hazırlan*/yardım* | ne/neler yapmalı*/almalı*/gerek*/lazım*/hazırla*/getir*/yapayım/yapacağım/yapmam | neye/nelere ihtiyac*/dikkat | ihtiyacım/ihtiyacı var/olur/olacak | gerekir/gerekiyor/gerek/lazım/şart mı/mi/var | yapmalı/kullanmalı/almalı/yatmalı/aramalı mıyım/mı
    hangi bacak*/ayak*/ayağ*/taraf*/pozisyon*/ayakkab* | kim bakacak/yardım/bakar | başa/başımın çık*/çare* | idare ede*`,
  onRecovery: `dikiş*/yara/yaram/yaranın/yaramın/bandaj*/pansuman*/çorab*/çorap*/pıhtı*/sulandırıcı*/iğne*/hap/haplar*/ilaç*/ilac*/kesici*/morfin/kabız*/müshil/şişlik*/şişme*/şişti/morluk*/morar*/buz/yastık*/yastığ*/koltuk/baston*/yürüteç*/tırabzan*/halı*/süpürge*/rapor/patron*/işveren*/taburcu*
    yalnız/tek/başıma yaşıyorum/yaşıyor/başıma/başına | ilk gün*/gece*/hafta*/ay* | evde/eve | hazırlan*/hazırlık* | duş mu | sigorta* … araba*/araç*/araç | araba*/araç*/araç … sigorta* | hemen sonra … ağrı*/acı* | ağrı*/acı* … hemen sonra | ameliyattan hemen sonra | yan/yanıma/yüzüstü/sırtüstü … yat*/uyu*`,

  went: "nasıl geçti/gitti/oldu/olmuş/geçmiş | sonuçlar*/sonuçları | peki ya",
  worse: "daha kötü/iyi | kötü mü | iyi mi",
  compare: "çok/az/normal/fazla mu/mı/mi | normal/olağan mi/mı | ortalama* üstünde/altında/göre",
  meaning: "ne demek | ne anlama/demektir | anlamıyorum/anlamadım/anlayamadım | açıkla*",
  wrong: "ne/neler … ters/kötü/yanlış | ters/kötü giderse/gidebilir/gider | komplikasyon* | riskleri/risk/riski/riskler/tehlikeleri ne/neler/nedir/var/nelerdir | ameliyat* … riskli/tehlikeli | en kötü",
  wrongAlone: "ya ters/kötü/yanlış giderse | ya bir şey/şeyler ters/kötü/yanlış giderse | ters/kötü giderse ne olur | bir şey/şeyler ters/kötü giderse ne olur",
  safe: "benim/onun/annem/babam için … güvenli/tehlikeli/riskli | bu/benim yaşımda/yaşta/yaşında",
  safeAlone: "güvenli/tehlikeli/riskli mi | bu/ameliyat/o/burası güvenli/tehlikeli/riskli mi | bu ameliyat güvenli/tehlikeli/riskli mi | ne kadar güvenli/tehlikeli/riskli | bu/ameliyat ne kadar güvenli/tehlikeli/riskli",
  behind: `sadece/yalnızca/ancak/topu @n | @n … yapamıyor/yapamamış/yapamadı/çökememiş/çökemiyor | hepsi bu/o | diğer*/gerisi/kalan*/geri kalan*/ötekiler* | çoğu/çoğunluğu … | iyi mi kötü | kötü mü iyi | az mı çok | çok mu az | çok/pek/bayağı/ne az | az değil | çok değil | daha iyi*/fazla* … bekl*/umu*/san*
    hayal kırıklığı* | üzücü/moral*/umutsuz*/umut* | ameliyattan önce* | öncesi*/öncesine/öncekinden | neden/niye bu/böyle/az`,
  alike: `kaç yaş* | yaşları/yaşı ne/kaç/kaçtı | benim yaşım*/yaşıt* | benden yaşlı/genç/büyük/küçük | benim gibi*/bana benz* | ne/hangi bakımdan/açıdan/yönden | bu/bunlar/onlar/o … kim/kimler/kimdi/kimlerdi/kimdir | kadın mı erkek | erkek mi kadın | nasıl seç* | ortak* | ne/neye göre`,
  coward: "korkak*/ödlek*/aptal*/saçma*/bencil*/gülünç* | abartıyorum/abartıyor | büyütüyorum",
  afraid: "korkuyorum/korkuyor/korkuyoruz/korkum/korkutuyor/korkutucu/korktum | çok kork* | dehşet*/panik*/ürküyorum/endişeleniyorum",

  owner: `nhs … mi/mı/mu/nin/ye | bunu/sayfayı/siteyi/bu kim/kimler yaptı/hazırladı/yönetiyor/işletiyor/yapıyor | kim/kimler … bunu/sayfayı/siteyi | kim ödüyor/finanse/karşılıyor bunu/ediyor/bu | bunu/bunun/parasını/masrafını kim ödüyor/karşılıyor | satıyor*/satmaya/satmak/satacak*
    ücretsiz/bedava/ücretli/paralı/dolandırıcılık/resmi/reklam/güvenilir mi/mı/mu/site* | kaç para/lira bu | hastaneden/hastanenin misiniz/mi/sitesi`,
  source: "nereden geliyor*/gelir/alındı*/aldı*/biliyor*/çıktı* | kaynağ* ne/nedir/nereden | kaynak* ne/nedir/neler | bu/doğru … doğru/olamaz | olamaz | emin mi* | kim … hesapladı/saydı/hesaplıyor/sayıyor",
  sourceAlone: "kaynak/kaynağı/kaynaklar/kaynağınız | kaynağı/kaynağınız ne/nedir | kim diyor/söylüyor | bunu kim diyor/söylüyor/söyledi | kanıt/kanıtı | kanıtı/kanıtınız ne/nedir",
  guide: `insan/kişi/robot/doktor/hemşire/makine/zeka/bilgisayar/yapay/gerçek … mısın/misin/musun/müsün/mısınız/misiniz/musunuz/müsünüz/mi/mı/mu | kimsin/kimsiniz | sen/siz kim* | kiminle konuş*/yaz*/görüş* | insanla/biriyle/doktorla konuş*/görüş* | orada/burada kimse/biri var | sana/size güven*/inan*`,
  guideAlone: "ya sen/siz",
  page: "nasıl çalışıyor/çalışır/kullanılır | ne işe yarar/yarıyor | burada ne/neler yapabilirim/yapılır/yapabiliriz | bu sayfa/site ne/nedir/niye | benim için ne/neler yapabilir*",
  pageAlone: "bu/burası ne/nedir | bu/burası sayfa/site ne/nedir | ne yapabilirsin/yapabilirsiniz/yapabilir | neler yapabilirsin/yapabilirsiniz | peki bu ne/nedir | ne sorabilirim | neler sorabilirim | sana/size ne/neler sorabilirim | burada ne/neler sorabilirim",
  privacy: "kim/kimler gör*/oku*/bil* | kim … görüyor/görebilir/okuyor/okuyabilir/görür | gizli*/mahrem*/anonim* | saklıyor*/kaydediyor*/paylaşıyor*/satıyor* … | nereye gidiyor/gider | doktorum*/cerrahım*/hastane*/ailem*/patronum* … gör*/oku*/öğren* … mü/mu/mi/mı | bunu/bunları/yazdıklarımı/yazdığımı … doktorum*/cerrahım*/hastane*/ailem*/kim* | doktoruma/doktora/hastaneye/aileme söyl*/bildir*/gönder* | kaydedil*/saklan* mı/mi/mu/mü | bir yere/yerde kaydedil*/saklan* | nerede … sakla*/kayded*/tut* | başka biri/biri/kimse … gör*/oku*",
  lasts: "protez*/diz*/kalça*/eklem*/implant* … kaç/ne yıl/sene/kadar dayan*/gider/kullanılır/yeter/götürür | protez*/eklem*/implant* ömrü | ömür boyu | ömürlük | sonsuza kadar/dek | yıl sonra … tekrar/yeniden/değiş*",
  elsewhere: "katarakt*/omuz*/omzum*/omzu/omzun*/dirsek*/dirseğ*/fıtık*/fıtığ*/apandis*/bademcik*/prostat*/bypass/omurga* | ayak/el bileğ*/bilek* | kalp/göz/sırt/boyun/el/beyin ameliyat*",
  works: "ameliyat*/protez* … işe yaramıyor/yaramaz/yaramıyorsa | ameliyat*/protez* … boşuna/faydasız/gereksiz | işe yaramıyor/yaramaz | zaman/para/vakit kaybı | başarı oranı* | herkes*/herkese … iyi*/yarıyor/yarar | ne sıklıkla … başarı*/işe | başarısız* | işe yaramazsa/yaramadıysa | fayda etmezse/etmiyor",
  worksAlone: "işe yarıyor/yarar mu/mı | gerçekten işe yarıyor/yarar mu/mı | bu işe yarıyor/yarar mu/mı | bu gerçekten işe yarıyor/yarar mu/mı | boşuna mı | faydasız mı",
  ranking: "en iyi/kötü hastane*/cerrah*/doktor*/klinik* | hangi hastane*/cerrah*/doktor*/klinik* … iyi/en/öner*/gitmeli*/gideyim/daha | hastane*/cerrah*/klinik* … en iyi* | öner* … hastane*/cerrah*/klinik* | hangi hastaneye git* | hastane*/cerrah* öner* | sıralama* | hangi … hastane*/cerrah*/klinik* … seç*/tercih*",
  tooOld: "çok/fazla yaşlı/genç/geç mı/mi/mıyım/miyim/mıyız/mıdır | yaş sınırı* | için … yaşlı/geç mı/mi | en fazla kaç yaş* | @n yaşında/yaşındayım … geç/çok/delilik",
  desks: "danışmalar/desks/masalar … ne/nedir/kim/kimdir/yapar/yapıyor | bu/bütün danışmalar/desks | neden … çok/kadar danışma/desk | kaç danışma/desk",
  lostAlone: "… ne yapacağımı bilmiyorum/bilemiyorum | … ne yapmam gerektiğini bilmiyorum | ne yapmalıyım/yapayım/yapsam | … karar veremiyorum | kararsızım | çok kararsızım | kafam karışık/karıştı | kafam çok karışık/karıştı | karar vermeme yardım et/edin/eder | bana ne yapacağımı söyle/söyleyin | nereden başlayayım/başlamalıyım/başlayacağım/başlasam | … nereden başlayacağımı bilmiyorum | … hiçbir fikrim yok",
  nextAlone: "şimdi ne | peki şimdi | peki şimdi ne | şimdi ne olacak/yapacağım/yapayım/yapmalıyım/yapabilirim | peki şimdi ne olacak/yapacağım/yapayım/yapmalıyım | ya şimdi | sonra | sonra ne | peki sonra | ee | peki ya sonra | başka ne sorabilirim/yapabilirim | başka | ve | başka bir şey | başka bir şey var mı | başka ne var",
  helpAlone: "yardım/imdat | yardım edin/et | lütfen yardım edin/et | bana yardım edin/et | yardım lütfen | yardıma ihtiyacım var | yardım eder misiniz/misin | bana yardım eder misiniz/misin | yardımcı olur musunuz/musun | biri/kimse bana yardım etsin/eder/edebilir | biri bana yardım edebilir mi | bana kim yardım edebilir",
  worseOff: "ameliyat* … daha kötü ol*/eder/yapar | kaç/kaçı/kaçının … kötü*/kötüleş* | öncekinden/eskisinden/öncesinden … kötü* | ya daha kötü olursa/olursam | daha kötü olursam/olanlar/olabilir/olur | daha kötü hale gel*",
  helloAlone: "merhaba/selam/selamlar/merhabalar/günaydın | iyi günler/akşamlar/geceler/sabahlar | merhaba iyi günler/akşamlar | nasılsın/nasılsınız | merhaba nasılsın/nasılsınız",
  thanksAlone: `teşekkürler/teşekkür/sağol/sağolun/eyvallah | teşekkür ederim/ederiz | çok teşekkürler/teşekkür/sağol/sağolun | çok teşekkür ederim/ederiz | sağ ol/olun | çok sağ ol/olun
    yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkürler/teşekkür/sağol/sağolun | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkür ederim/ederiz | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için çok teşekkürler/teşekkür | tamam/peki/hayır teşekkürler/sağol/sağolun | tamam/peki/hayır teşekkür ederim`,
};
