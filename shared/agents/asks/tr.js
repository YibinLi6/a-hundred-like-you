// What people ask in Turkish. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "yeni diz*/kalça* … işe/yarar/yardım* | ameliyat … işe/yarar/yardım*/düzel*",
  training: "egzersiz*/fizik/fizyoterapi*/rehabilitasyon*/antrenman*/ders/dersi/dersler/jimnastik/denge/ağırlık*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "ve/veya | ya da",
  bare: `ne/neler/nesi/hangi/hangisi/kim/nasıl/nerede/neden/niçin/kaç/bir/şey/şeyler/başka/her/yol/yolu | yardım*/yara*/fayda*/işe/iyi/gelir/daha/en/yapabilir*/yapmalı*/yapayım/yaparım/yapılır/mümkün/dene*/başla*/gerek*/lazım/bil*/olur/olabilir | ilk/zaman/önce/sonra/şimdi/erken/çabuk/hızlı/çok
    gerçekten/hâlâ/artık/sık/sürer/kadar/gün/günler/kez/kere | insan*/kişi*/biri/kimse | araştırma*/çalışma*/kanıt*/bilim*/mı/mi/mu/mü/ben/bana/benim | hayat*/günlük
    | bu/şu/o/var/yok/öneri*/önerir*/tavsiye*/fikir/fikri/siz/size`,
  wish: "istiyor*/isterim/ister/isterdi*/umuyor*/özledim/özledi/özlüyor*/hayal*/yeniden/tekrar/yine",

  sheet: "randevu* … soru* | soru* … yaz*/hazırla* | ne sormalı*/sorma*/sormam/sorsam/sorabilir*/sorayım | neler sormalı*/sorabilir*/sorayım | doktora ne/neler",
  hospital: "hastanem*/hastanemiz* | benim/bizim hastane*",

  science: "kanıt*/kanıtlan*/araştırma*/çalışmalar*/bilimsel*",
  without: "ameliyat olmazsam/olmazsa/olmazsak/olmasam/olmasa/olmadan/yerine | ameliyatsız | ameliyattan kaçın*/kurtul* | alternatif*",
  evidence: `ne/neler/hangi … yardımcı/iyi/yarar/yarıyor/faydalı/geliyor/gelir | iyi gelir/geliyor | işe yarar/yarıyor/yarıyor | @training … işe/faydalı/faydası/yararlı/yarar/değer/yardımcı/gerekli | faydası/faydalı/yararlı/yararı var/mı/mi | @science | @without | doğru mu | daha iyi … yoksa/mi/mı | hangisi daha
    daha hızlı/çabuk | nasıl daha/öğren*/geliştir*/güçlen* … | bekleme listesi*/süresi* | ne kadar bekle* | hastane* … seç*/değiştir* | başka hastane*/bir | kaç kişi … araba/direksiyon*`,
  onEvidence: "@training",
  may: `ne zaman | ne kadar sür*/zaman/süre/sonra/kalır*/kalacağ* | kaç gün/hafta/ay/gece | güvenli/tehlikeli/normal/sakıncalı/zararlı/yasak/serbest mi/mı/midir | sakıncası/zararı/tehlikesi var/olur | izin var/verir*/veriliyor | caiz mi | @can … hemen/artık/şimdi | çok erken | olursa/yaparsam ne | ne olur | kimi aramalı*/arayayım/ara* | aramalı/arasam mıyım/mı/iyi
    şimdi/artık/hemen … miyim/mıyım/muyum/müyüm | yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir miyim/mıyım`,
  can: "yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir/yürüyebilir/çıkabilir",
  howTo: `nasıl yap*/in*/çık*/bin*/yat*/uyu*/giy*/yıkan*/bak*/kalk*/otur*/hazırlan*/yardım* | ne/neler yapmalı*/almalı*/gerek*/lazım*/hazırla*/getir*/yapayım/yapacağım/yapmam | neye/nelere ihtiyac*/dikkat | ihtiyacım/ihtiyacı var/olur/olacak | gerekir/gerekiyor/gerek/lazım/şart mı/mi/var | yapmalı/kullanmalı/almalı/yatmalı/aramalı mıyım/mı
    hangi bacak*/ayak*/ayağ*/taraf*/pozisyon*/ayakkab* | kim bakacak/yardım/bakar | başa/başımın çık*/çare* | idare ede*`,
  onRecovery: `dikiş*/yara/yaram/yaranın/yaramın/bandaj*/pansuman*/çorab*/çorap*/pıhtı*/sulandırıcı*/iğne*/hap/haplar*/ilaç*/ilac*/kesici*/morfin/kabız*/müshil/şişlik*/şişme*/şişti/morluk*/morar*/buz/yastık*/yastığ*/koltuk/baston*/yürüteç*/tırabzan*/halı*/süpürge*/sigorta*/rapor/patron*/işveren*/taburcu*
    yalnız/tek/başıma yaşıyorum/yaşıyor/başıma/başına | ilk gün*/gece*/hafta*/ay* | evde/eve | hazırlan*/hazırlık* | duş mu`,

  went: "nasıl geçti/gitti/oldu/olmuş/geçmiş | sonuçlar*/sonuçları | peki ya",
  worse: "daha kötü/iyi | kötü mü | iyi mi",
  compare: "çok/az/normal/fazla mu/mı/mi | normal/olağan mi/mı | ortalama* üstünde/altında/göre",
  meaning: "ne demek | ne anlama/demektir | anlamıyorum/anlamadım/anlayamadım | açıkla*",
  wrong: "ne/neler … ters/kötü/yanlış | ters/kötü giderse/gidebilir/gider | komplikasyon* | riskleri/risk/riski/riskler/tehlikeleri ne/neler/nedir/var/nelerdir | ameliyat* … riskli/tehlikeli | en kötü",
  safe: "benim/onun/annem/babam için … güvenli/tehlikeli/riskli | bu/benim yaşımda/yaşta/yaşında",
  safeAlone: "güvenli/tehlikeli/riskli mi | bu/ameliyat/o/burası güvenli/tehlikeli/riskli mi | bu ameliyat güvenli/tehlikeli/riskli mi | ne kadar güvenli/tehlikeli/riskli | bu/ameliyat ne kadar güvenli/tehlikeli/riskli",
  ill: "kalp/kalbim/kalbimle/kalbi/şeker/şekerim/şekeri/diyabet*/tansiyon*/astım*/koah/kanser*/böbrek*/karaciğer*/inme/felç/pil/pilim/epilepsi/sara/kilolu*/kilolar*/obez*/sigara/demans/parkinson/kansızlık/kolesterol | kemik erimesi",
  doctor: `@ill … ameliyat ol*/edil*/güvenli/tehlikeli/riskli/uygun | ameliyat … @ill … mi/mı/mu/mü/olur/güvenli/riskli/tehlikeli | çok kilolu/şişman/zayıf … ameliyat/için
    ilaç*/ilac*/hap/haplar*/aspirin*/insülin* … bırak*/kes*/ara | @ill … ilac*/ilaç* … al*/iç*/kullan* | aspirin*/ibuprofen … @ill`,
  food: "ne/neler/neyi/hangi/kaç/nasıl/şey … yemeli*/yiyebil*/yiyece*/yemem/yememem/yesem/yiyeyim/içebil*/içmeli*/içeyim | yemek/yiyebil*/içebil*/yiyecek*/içecek*/kahve/alkol/şarap/bira … mi/mı/mu/mü/miyim/mıyım/muyum/müyüm/zaman | ne zaman yemek/yiyebil*/içebil*/alkol | aç karnına | diyet*/perhiz*/vitamin*/beslen*/alkol*/greyfurt",
  behind: `sadece/yalnızca/ancak/topu @n | @n … yapamıyor/yapamamış/yapamadı/çökememiş/çökemiyor | hepsi bu/o | diğer*/gerisi/kalan*/geri kalan*/ötekiler* | çoğu/çoğunluğu … | iyi mi kötü | kötü mü iyi | az mı çok | çok mu az | çok/pek/bayağı/ne az | az değil | çok değil | daha iyi*/fazla* … bekl*/umu*/san*
    hayal kırıklığı* | üzücü/moral*/umutsuz*/umut* | ameliyattan önce* | öncesi*/öncesine/öncekinden | neden/niye bu/böyle/az`,
  alike: `kaç yaş* | yaşları/yaşı ne/kaç/kaçtı | benim yaşım*/yaşıt* | benden yaşlı/genç/büyük/küçük | benim gibi*/bana benz* | ne/hangi bakımdan/açıdan/yönden | bu/bunlar/onlar/o … kim/kimler/kimdi/kimlerdi/kimdir | kadın mı erkek | erkek mi kadın | nasıl seç* | ortak* | ne/neye göre`,
  coward: "korkak*/ödlek*/aptal*/saçma*/bencil*/gülünç* | abartıyorum/abartıyor | büyütüyorum",
  afraid: "korkuyorum/korkuyor/korkuyoruz/korkum/korkutuyor/korkutucu/korktum | çok kork* | dehşet*/panik*/ürküyorum/endişeleniyorum",

  owner: `nhs … mi/mı/mu/nin/ye | bunu/sayfayı/siteyi/bu kim/kimler yaptı/hazırladı/yönetiyor/işletiyor/yapıyor | kim/kimler … bunu/sayfayı/siteyi | kim ödüyor/finanse/karşılıyor bunu/ediyor/bu | bunu/bunun/parasını/masrafını kim ödüyor/karşılıyor | satıyor*/satmaya/satmak/satacak*
    ücretsiz/bedava/ücretli/paralı/dolandırıcılık/resmi/reklam/güvenilir mi/mı/mu/site* | kaç para/lira bu | hastaneden/hastanenin misiniz/mi/sitesi`,
  source: "nereden geliyor*/gelir/alındı*/aldı*/biliyor*/çıktı* | kaynağ* ne/nedir/nereden | kaynak* ne/nedir/neler | bu/doğru … doğru/olamaz | olamaz | emin mi*",
  guide: `insan/kişi/robot/doktor/hemşire/makine/zeka/bilgisayar/yapay/gerçek … mısın/misin/musun/müsün/mısınız/misiniz/musunuz/müsünüz/mi/mı/mu | kimsin/kimsiniz | sen/siz kim* | kiminle konuş*/yaz*/görüş* | insanla/biriyle/doktorla konuş*/görüş* | orada/burada kimse/biri var | sana/size güven*/inan*`,
  guideAlone: "ya sen/siz",
  page: "nasıl çalışıyor/çalışır/kullanılır | ne işe yarar/yarıyor | burada ne/neler yapabilirim/yapılır/yapabiliriz | bu sayfa/site ne/nedir/niye | benim için ne/neler yapabilir*",
  pageAlone: "bu/burası ne/nedir | bu/burası sayfa/site ne/nedir | ne yapabilirsin/yapabilirsiniz/yapabilir | neler yapabilirsin/yapabilirsiniz | peki bu ne/nedir",
  privacy: "kim/kimler gör*/oku*/bil* | kim … görüyor/görebilir/okuyor/okuyabilir/görür | gizli*/mahrem*/anonim* | saklıyor*/kaydediyor*/paylaşıyor*/satıyor* … | nereye gidiyor/gider",
  lasts: "protez*/diz*/kalça*/eklem*/implant* … kaç/ne yıl/sene/kadar dayan*/gider/kullanılır/yeter/götürür | protez*/eklem*/implant* ömrü",
  elsewhere: "katarakt*/omuz*/omzum*/omzu/omzun*/dirsek*/dirseğ*/fıtık*/fıtığ*/apandis*/bademcik*/prostat*/bypass/omurga* | ayak/el bileğ*/bilek* | kalp/göz/sırt/boyun/el/beyin ameliyat*",
  helloAlone: "merhaba/selam/selamlar/merhabalar/günaydın | iyi günler/akşamlar/geceler/sabahlar | merhaba iyi günler/akşamlar | nasılsın/nasılsınız | merhaba nasılsın/nasılsınız",
  thanksAlone: `teşekkürler/teşekkür/sağol/sağolun/eyvallah | teşekkür ederim/ederiz | çok teşekkürler/teşekkür/sağol/sağolun | çok teşekkür ederim/ederiz | sağ ol/olun | çok sağ ol/olun
    yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkürler/teşekkür/sağol/sağolun | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkür ederim/ederiz | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için çok teşekkürler/teşekkür | tamam/peki/hayır teşekkürler/sağol/sağolun | tamam/peki/hayır teşekkür ederim`,
};
