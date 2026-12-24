// What people ask in Turkish. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "yeni diz*/kalça* … işe/yarar/yardım* | ameliyat … işe/yarar/yardım*/düzel*",
  training: "egzersiz*/fizik/fizyoterapi*/rehabilitasyon*/antrenman*/ders/dersi/dersler/jimnastik/denge/ağırlık*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  verdict: "normal/olağan/sık/tehlikeli/ciddi/kötü/sorun/problem/endişe*/merak/doğru/geçer/geçecek/geçiyor/kalıcı/sürer/sürecek/döner/neden/sebep/risk/mümkün/serbest/mi/mı/mu/mü/bu",
  pointing: "bu/bunu/buna/bunun/bundan/şu/onu/ona/onun/böyle/öyle",
  fillers: "ve/peki/tamam/lütfen/ama/ya/ee/evet/hayır/merhaba/şimdi/yani/acaba/pardon/tam | o zaman | yardım edin/et | bana yardım edin/et | herkese",
  openings: `affedersiniz/affedersin/ayrıca/önce/bakın/söyleyin/söyle/şey/ah/oh/hım | bu arada | özür dilerim | kusura bakmayın/bakma | @canTell | bana @canTell | biliyor musunuz/musun | merak ediyorum | sormak istiyorum/istedim/isterim | emin olmak için
    bir şey/soru | bir şey/soru daha | başka/son/küçük/kısa bir şey/soru | bir sorum var/daha | bir sorum daha var | başka/son/küçük/kısa bir sorum var/daha | sorum var/şu`,
  smallTalk: `@helloAlone | @thanksAlone | anladım/anlaşıldı/harika/güzel/iyi/mükemmel/süper/ilginç/elbette/tabii/tabi/doğru/aynen/gerçekten/cidden/sahi/efendim/bekleyin/bekle/bravo/mantıklı/bilmiyordum | çok iyi/güzel/ilginç/faydalı/yararlı/mantıklı | ne güzel/ilginç/iyi/yazık/hoş
    gerçekten/cidden/öyle/sahi mi | bu ilginç/iyi/güzel/faydalı/mantıklı | bunu bilmiyordum | bir dakika/saniye | sorabilir miyim | bunu sorabilir miyim | bir şey/soru sorabilir miyim | bir şey/soru daha sorabilir miyim | başka/size/sana/son bir şey/soru sorabilir miyim
    size/sana bir şey/soru daha sorabilir miyim | size/sana başka bir şey/soru sorabilir miyim`,
  canTell: "söyler/söyleyebilir misiniz/misin",
  and: "ve/veya | ya da",
  bare: `ne/neler/nesi/hangi/hangisi/kim/nasıl/nerede/neden/niçin/kaç/bir/şey/şeyler/başka/her/yol/yolu | yardım*/yara*/fayda*/işe/iyi/gelir/daha/en/yapabilir*/yapmalı*/yapayım/yaparım/yapılır/mümkün/dene*/başla*/gerek*/lazım/bil*/olur/olabilir | ilk/zaman/önce/sonra/şimdi/erken/çabuk/hızlı/çok
    gerçekten/hâlâ/artık/sık/sürer/kadar/gün/günler/kez/kere | insan*/kişi*/biri/kimse | araştırma*/çalışma*/kanıt*/bilim*/mı/mi/mu/mü/ben/bana/benim | hayat*/günlük
    | bu/şu/o/var/yok/öneri*/önerir*/tavsiye*/fikir/fikri/siz/size`,
  wish: "istiyor*/isterim/ister/isterdi*/umuyor*/özledim/özledi/özlüyor*/hayal*/yeniden/tekrar/yine",

  sheet: "randevu* … soru* | soru* … yaz*/hazırla* | ne sormalı*/sorma*/sormam/sorsam/sorabilir*/sorayım | neler sormalı*/sorabilir*/sorayım | doktora ne/neler | doktor*/cerrah* … ne/neler/neyi söyle*/anlat*/demeliyim",
  hospital: "hastanem*/hastanemiz* | benim/bizim hastane*",

  science: "kanıt*/kanıtlan*/araştırma*/çalışmalar*/bilimsel*",
  without: "ameliyat olmazsam/olmazsa/olmazsak/olmasam/olmasa/olmadan/yerine | ameliyatsız | ameliyattan kaçın*/kurtul* | alternatif* | hiçbir şey yapma* | ertele* | böyle devam/kalırsam/bırakırsam/kalsa/yaşasam | beklersem/beklersek/beklesem/beklersek | daha beklesem/bekleyeyim",
  evidence: `ne/neler/hangi … yardımcı/iyi/yarar/yarıyor/faydalı | iyi gelir/geliyor | işe yarar/yarıyor/yarıyor | @training … işe/faydalı/faydası/yararlı/yarar/değer/yardımcı/gerekli | faydası/faydalı/yararlı/yararı var/mı/mi | @science | @without | doğru mu | daha iyi … yoksa/mi/mı | hangisi daha
    daha hızlı/çabuk | nasıl daha/öğren*/geliştir*/güçlen* … | bekleme listesi*/süresi* | ne kadar bekle* | hastane* … seç*/değiştir* | başka hastane*/bir | kaç/çoğu/çok/başka/diğer kişi/insan/insanlar*/hasta/hastalar* | insanların/hastaların/kişilerin çoğu/kaçı/yüzde* | iyileşme*/iyileşmeyi hızlandır* | hızlandır* | farklı ne/yap* | neyi farklı | nasıl öğren*/başar* | nasıl … öğren*/başar* | püf noktası | bir yolu/yöntemi var | forma gir*`,
  may: `ne zaman | ne kadar sür*/zaman/süre/sonra/kalır*/kalacağ* | kaç gün/hafta/ay/gece | güvenli/tehlikeli/normal/sakıncalı/zararlı/yasak/serbest mi/mı/midir | sakıncası/zararı/tehlikesi var/olur | izin var/verir*/veriliyor | caiz mi | @can … hemen/artık/şimdi | çok erken | olursa/yaparsam ne | ne olur | kimi aramalı*/arayayım/ara* | aramalı/arasam mıyım/mı/iyi
    şimdi/artık/hemen … miyim/mıyım/muyum/müyüm | yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir miyim/mıyım | zarar ver*/verir*/görür/verebilir* … mi/mı/mu/mü | protez*/diz*/kalça*/eklem* … zarar*/bozul*/boz*/aşın* | tuvalete/büyük çıkamıyorum/gidemiyorum/çıkamadım/gidemedim/abdestimi | alerjim/alerjisi/alerjiğim`,
  can: "yapabilir/kullanabilir/yatabilir/çökebilir/binebilir/uyuyabilir/içebilir/yürüyebilir/çıkabilir",
  howTo: `nasıl yap*/in*/çık*/bin*/yat*/uyu*/giy*/yıkan*/bak*/kalk*/otur*/hazırlan*/yardım* | ne/neler yapmalı*/almalı*/gerek*/lazım*/hazırla*/getir*/yapayım/yapacağım/yapmam | neye/nelere ihtiyac*/dikkat | ihtiyacım/ihtiyacı var/olur/olacak | gerekir/gerekiyor/gerek/lazım/şart mı/mi/var | yapmalı/kullanmalı/almalı/yatmalı/aramalı mıyım/mı
    hangi bacak*/ayak*/ayağ*/taraf*/pozisyon*/ayakkab* | kim bakacak/yardım/bakar | başa/başımın çık*/çare* | idare ede*`,

  went: "nasıl geçti/gitti/oldu/olmuş/geçmiş | sonuçlar*/sonuçları | peki ya | insan*/kişi*/hasta*/başkala* … daha iyi*",
  able: "*ebilecek/*abilecek/*ebilir/*abilir … miyim/mıyım/mi/mı/miyiz/mıyız | ihtimal/ihtimali/olasılık/olasılığı/şans/şansım",
  leave: "bu/böyle … olur mu/uygun mu/doğru mu/güvenli mi/erken mi/sakıncalı mı | olur mu/uygun mu/güvenli mi/sakıncası var | çok erken | beklemeli miyim",
  worse: "daha kötü/iyi | kötü mü | iyi mi",
  compare: "çok/az/normal/fazla mu/mı/mi | normal/olağan mi/mı | ortalama* üstünde/altında/göre",
  meaning: "ne demek | ne anlama/demektir | anlamıyorum/anlamadım/anlayamadım | açıkla*",
  wrong: "ne/neler … ters/kötü/yanlış | ters/kötü giderse/gidebilir/gider | komplikasyon* | riskleri/risk/riski/riskler/tehlikeleri ne/neler/nedir/var/nelerdir | ameliyat* … riskli/tehlikeli | en kötü",
  wrongAlone: "ya ters/kötü/yanlış giderse | ya bir şey/şeyler ters/kötü/yanlış giderse | ters/kötü giderse ne olur | bir şey/şeyler ters/kötü giderse ne olur",
  safe: "benim/onun/annem/babam için … güvenli/tehlikeli/riskli | bu/benim yaşımda/yaşta/yaşında | daha riskli/tehlikeli | daha fazla/yüksek/büyük risk*",
  safeAlone: "güvenli/tehlikeli/riskli mi | bu/ameliyat/o/burası güvenli/tehlikeli/riskli mi | bu ameliyat güvenli/tehlikeli/riskli mi | ne kadar güvenli/tehlikeli/riskli | bu/ameliyat ne kadar güvenli/tehlikeli/riskli",
  ill: "kalp/kalbim/kalbimle/kalbi/şeker/şekerim/şekeri/diyabet*/tansiyon*/astım*/koah/kanser*/böbrek*/karaciğer*/inme/felç/pil/pilim/epilepsi/sara/kilolu*/kilolar*/obez*/sigara/demans/parkinson/kansızlık/kolesterol | kemik erimesi",
  doctor: `@ill … ameliyat ol*/edil*/güvenli/tehlikeli/riskli/uygun | ameliyat … @ill … mi/mı/mu/mü/olur/güvenli/riskli/tehlikeli | çok kilolu/şişman/zayıf … ameliyat/için | ameliyat … güvenli/tehlikeli/riskli | yaşında/yaşımda/yaşta … güvenli/tehlikeli/riskli
    ilaç*/ilac*/hap/haplar*/aspirin*/insülin* … bırak*/kes*/ara | @ill … ilac*/ilaç* … al*/iç*/kullan* | aspirin*/ibuprofen … @ill`,
  food: "ne/neler/neyi/hangi/kaç/nasıl/şey … yemeli*/yiyebil*/yiyece*/yemem/yememem/yesem/yiyeyim/içebil*/içmeli*/içeyim | yemek/yiyebil*/içebil*/yiyecek*/içecek*/kahve/alkol/şarap/bira … mi/mı/mu/mü/miyim/mıyım/muyum/müyüm/zaman | ne zaman yemek/yiyebil*/içebil*/alkol | aç karnına | diyet*/perhiz*/vitamin*/beslen*/alkol*/greyfurt",
  behind: `sadece/yalnızca/ancak/topu @n | @n … yapamıyor/yapamamış/yapamadı/çökememiş/çökemiyor | hepsi bu/o | diğer*/gerisi/kalan*/geri kalan*/ötekiler* | çoğu/çoğunluğu … | iyi mi kötü | kötü mü iyi | az mı çok | çok mu az | çok/pek/bayağı/ne az | az değil | çok değil | daha iyi*/fazla* … bekl*/umu*/san*
    hayal kırıklığı* | üzücü/moral*/umutsuz*/umut* | ameliyattan önce* | öncesi*/öncesine/öncekinden | neden/niye bu/böyle/az`,
  alike: `kaç yaş* | yaşları/yaşı ne/kaç/kaçtı | benim yaşım*/yaşıt* | benden yaşlı/genç/büyük/küçük | benim gibi*/bana benz* | ne/hangi bakımdan/açıdan/yönden | bu/bunlar/onlar/o … kim/kimler/kimdi/kimlerdi/kimdir | kadın mı erkek | erkek mi kadın | nasıl seç* | ortak* | ne/neye göre | kaç kişi*/insan*/hasta* … sordu*/soruldu*/cevap*/yanıt* | annem/babam/eşim gibi*`,
  whether: `benim/onun/bizim/annem/babam/eşim/senin/sizin için/icin uygun*/doğru/iyi/ideal/gerekli mu/mı/mi/mudur/midir/olur | bana/ona/bize/anneme/babama/eşime uygun/göre mu/mi/mudur/midir/olur | iyi/kötü/doğru bir/karar fikir/karar/seçim/olur/mı/mi | iyi/doğru fikir/karar/seçim/zaman/zamanı | mantıklı/akıllıca/makul mı/mi/mıdır/olur
    ameliyat olayım/olsam/olmalı/olmalıyım/şart/gerekli/doğru/olsun/mu/mı | yaptırmalı/yaptırmalıyım/yaptırayım/yaptırsam/yaptırsın`,
  opinion: "siz/sen olsanız/olsaydınız/olsan | benim/onun yerimde/yerinde | ne tavsiye/önerir*/öneriyor* | ne düşünüyorsunuz/düşünürsünüz/dersiniz/derdiniz/yapardınız/yapardın | fikriniz ne",
  coward: "korkak*/ödlek*/aptal*/saçma*/bencil*/gülünç* | abartıyorum/abartıyor | büyütüyorum",
  afraid: "korkuyorum/korkuyor/korkuyoruz/korkum/korkutuyor/korkutucu/korktum | çok kork* | dehşet*/panik*/ürküyorum/endişeleniyorum",

  owner: `nhs … mi/mı/mu/nin/ye | bunu/sayfayı/siteyi/bu kim/kimler yaptı/hazırladı/yönetiyor/işletiyor/yapıyor | kim/kimler … bunu/sayfayı/siteyi | size/sana kim … ödüyor | satıyor*/satmaya/satmak/satacak*
    dolandırıcılık/resmi/reklam/güvenilir mi/mı/mu/site* | hastaneden/hastanenin misiniz/mi/sitesi`,
  theAi: "yapay zeka* | ai",
  ai: `kim ödüyor/finanse/karşılıyor bunu/ediyor/bu | bunu/bunun … kim ödüyor/öder/karşılıyor/finanse | @theAi … kim ödüyor/öder/karşılıyor/finanse/yaptı/geliştirdi | sayfa*/site* … kim ödüyor/öder/karşılıyor/finanse | bu/burası/hepsi/sayfa/site ücretsiz/bedava/ücretli/paralı mı/mi | @theAi … ücretsiz/bedava/ücretli/paralı mı/mi | kaç para/lira bu
    hangi model/modeli/modelle bu/mi/kullan*/yanıt*/cevap*/çalış* | bu hangi model | hangi @theAi | ne tür @theAi | modeli/modelin ne/nedir/hangisi | chatgpt/gpt/gemini/claude/openai mi/mı/mu/musun/misin/mısın/musunuz/misiniz/mısınız/kullan* | açık kaynak*/model*/kod* | model* … açık mı
    @theAi … nerede … çalış*/barın* | sayfa/site/model/bu nerede çalış*/barın* | nerede çalışıyor bu/@theAi | size kaça/ne mal/kadara/kadar | size maliyeti | size … mal oluyor | ziyaret*/sohbet*/konuşma* … mal oldu/oluyor | ziyaret*/sohbet*/konuşma* … kaç/ne para/lira/kadar tuttu | token*/jeton*`,
  aiAlone: "ücretli/ücretsiz/bedava/paralı mı/mi | ücretli/ücretsiz/bedava/paralı mı/mi bu | bu ücretli/ücretsiz/bedava/paralı mı/mi | kaç para | bu kaç para | para ödeyecek miyim | ödeme yapmam gerekiyor mu | para ödemem gerekiyor mu | kim ödüyor | hangi model",
  source: `nereden geliyor*/gelir/alındı*/aldı*/biliyor*/çıktı* | kaynağ* ne/nedir/nereden | kaynak* ne/nedir/neler | bu/doğru … doğru/olamaz | olamaz | emin mi* | kim … hesapladı/saydı/hesaplıyor/sayıyor | gerçek insan*/hasta*/kişi* | ne zaman … sorul*/sordunuz/topland* | hangi yıl*
    | rakam*/sayılar/sayıları/veriler/verileri/istatistik* … doğru/gerçek/güvenilir/uydurma/yalan | rakam*/sayılara/verilere/istatistik* … inanmıyor*/inanamıyor*/güvenmiyor*`,
  sourceAlone: "kaynak/kaynağı/kaynaklar/kaynağınız | kaynağı/kaynağınız ne/nedir | kim diyor/söylüyor | bunu kim diyor/söylüyor/söyledi | kanıt/kanıtı | kanıtı/kanıtınız ne/nedir",
  guide: `insan/kişi/robot/doktor/hemşire/makine/zeka/bilgisayar/yapay/gerçek … mısın/misin/musun/müsün/mısınız/misiniz/musunuz/müsünüz | insan/robot/makine/bilgisayar/zeka mı/mi/mu | kimsin/kimsiniz | sen/siz kim* | kiminle konuş*/yaz*/görüş* | insanla/biriyle/doktorla konuş*/görüş* | orada/burada kimse/biri var | sana/size güven*/inan*`,
  guideAlone: "ya sen/siz",
  page: "nasıl çalışıyor/çalışır/kullanılır | ne işe yarar/yarıyor | burada ne/neler yapabilirim/yapılır/yapabiliriz | bu sayfa/site ne/nedir/niye | benim için ne/neler yapabilir*",
  pageAlone: "bu/burası ne/nedir | bu/burası sayfa/site ne/nedir | ne yapabilirsin/yapabilirsiniz/yapabilir | neler yapabilirsin/yapabilirsiniz | peki bu ne/nedir | ne sorabilirim | neler sorabilirim | sana/size ne/neler sorabilirim | burada ne/neler sorabilirim",
  privacy: "kim/kimler gör*/oku*/bil* | kim … görüyor/görebilir/okuyor/okuyabilir/görür | gizli*/mahrem*/anonim* | saklıyor*/kaydediyor*/paylaşıyor*/satıyor* … | nereye gidiyor/gider | doktorum*/cerrahım*/hastane*/ailem*/patronum* … gör*/oku*/öğren* … mü/mu/mi/mı | bunu/bunları/yazdıklarımı/yazdığımı … doktorum*/cerrahım*/hastane*/ailem*/kim* | doktoruma/doktora/hastaneye/aileme söyl*/bildir*/gönder* | kaydedil*/saklan* mı/mi/mu/mü | bir yere/yerde kaydedil*/saklan* | nerede … sakla*/kayded*/tut* | başka biri/biri/kimse … gör*/oku* | adımı/ismimi/adresimi | üye ol* | şifre/parola",
  elsewhere: "katarakt*/omuz*/omzum*/omzu/omzun*/dirsek*/dirseğ*/fıtık*/fıtığ*/apandis*/bademcik*/prostat*/bypass/omurga* | ayak/el bileğ*/bilek* | kalp/göz/sırt/boyun/el/beyin ameliyat*",
  works: "ameliyat*/protez* … işe yaramıyor/yaramaz/yaramıyorsa | ameliyat*/protez* … boşuna/faydasız/gereksiz | işe yaramıyor/yaramaz | zaman/para/vakit kaybı | başarı oranı* | herkes*/herkese … iyi*/yarıyor/yarar | ne sıklıkla … başarı*/işe | başarısız* | işe yaramazsa/yaramadıysa | fayda etmezse/etmiyor | kaç kişi*/kaçı … pişman*/memnun* | şans*/olasılık*/ihtimal* … başar*/iyi | başarılı mı/oluyor/olur",
  worksAlone: "işe yarıyor/yarar mu/mı | gerçekten işe yarıyor/yarar mu/mı | bu işe yarıyor/yarar mu/mı | bu gerçekten işe yarıyor/yarar mu/mı | boşuna mı | faydasız mı | ~ mu/mı/mi | ~ yarıyor/yarar/yaradı/ediyor/eder/etti mu/mı/mi | ~ gerçekten yarıyor/yarar/ediyor/eder mu/mı/mi",
  chancesAlone: "şansım/şansımız/ihtimalim ne/nedir/var | şansım/şansımız ne kadar/kadardır | şansım/şansımız var mı | şansım/şansımız ne kadar yüksek | bir/hiç şansım var mı | benim şansım ne/nedir | benim şansım ne kadar",
  died: "eşim/karım/kocam/annem/babam/oğlum/kızım/kardeşim/ablam/ağabeyim/abim/arkadaşım/komşum/anneannem/dedem … öldü/vefat/ölmüş | eşimi/karımı/kocamı/annemi/babamı/oğlumu/kızımı/kardeşimi/ablamı/ağabeyimi/arkadaşımı … kaybettim/kaybettik",
  ranking: "en iyi/kötü hastane*/cerrah*/doktor*/klinik* | hangi hastane*/cerrah*/doktor*/klinik* … iyi/en/öner*/gitmeli*/gideyim/daha | hastane*/cerrah*/klinik* … en iyi* | öner* … hastane*/cerrah*/klinik* | hangi hastaneye git* | hastane*/cerrah* öner* | sıralama* | hangi … hastane*/cerrah*/klinik* … seç*/tercih*",
  tooOld: "çok/fazla yaşlı/genç/geç mı/mi/mıyım/miyim/mıyız/mıdır | yaş sınırı* | için … yaşlı/geç mı/mi | en fazla kaç yaş* | @n yaşında/yaşındayım … geç/çok/delilik | @n yaşında/yaşındaki … ameliyat ed*/eder*/yap* | 60/65/70/75/80/85/90/95 yaş/yaşın üstü/üzeri/üstünde/üzerinde",
  desks: "danışmalar/desks/masalar … ne/nedir/kim/kimdir/yapar/yapıyor | bu/bütün danışmalar/desks | neden … çok/kadar danışma/desk | kaç danışma/desk",
  lostAlone: "… ne yapacağımı bilmiyorum/bilemiyorum | … ne yapmam gerektiğini bilmiyorum | ne yapmalıyım/yapayım/yapsam | … karar veremiyorum | kararsızım | çok kararsızım | kafam karışık/karıştı | kafam çok karışık/karıştı | karar vermeme yardım et/edin/eder | bana ne yapacağımı söyle/söyleyin | nereden başlayayım/başlamalıyım/başlayacağım/başlasam | … nereden başlayacağımı bilmiyorum | … hiçbir fikrim yok | … en iyisi ne/hangisi | … ne yapmam gerektiğini söyleyin | siz karar verin",
  nextAlone: "şimdi ne | peki şimdi | peki şimdi ne | şimdi ne olacak/yapacağım/yapayım/yapmalıyım/yapabilirim | peki şimdi ne olacak/yapacağım/yapayım/yapmalıyım | ya şimdi | sonra | sonra ne | peki sonra | ee | peki ya sonra | başka ne sorabilirim/yapabilirim | başka | ve | başka bir şey | başka bir şey var mı | başka ne var | neye/nereye basayım/basacağım/basmalıyım/tıklayayım/dokunayım | başka ne yapabilirim/görebilirim/sorabilirim",
  helpAlone: "yardım/imdat | yardım edin/et | lütfen yardım edin/et | bana yardım edin/et | yardım lütfen | yardıma ihtiyacım var | yardım eder misiniz/misin | bana yardım eder misiniz/misin | yardımcı olur musunuz/musun | biri/kimse bana yardım etsin/eder/edebilir | biri bana yardım edebilir mi | bana kim yardım edebilir",
  worseOff: "ameliyat* … daha kötü ol*/eder/yapar | kaç/kaçı/kaçının … kötü*/kötüleş* | öncekinden/eskisinden/öncesinden … kötü* | ya daha kötü olursa/olursam | daha kötü olursam/olanlar/olabilir/olur | daha kötü hale gel* | tekerlekli sandalye* | sandalye* mahkum | yatalak | şanssız*",
  helloAlone: "merhaba/selam/selamlar/merhabalar/günaydın | iyi günler/akşamlar/geceler/sabahlar | merhaba iyi günler/akşamlar | nasılsın/nasılsınız | merhaba nasılsın/nasılsınız",
  thanksAlone: `teşekkürler/teşekkür/sağol/sağolun/eyvallah | teşekkür ederim/ederiz | çok teşekkürler/teşekkür/sağol/sağolun | çok teşekkür ederim/ederiz | sağ ol/olun | çok sağ ol/olun
    yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkürler/teşekkür/sağol/sağolun | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için teşekkür ederim/ederiz | yardım/yardımın/yardımınız/cevap/cevabın/cevabınız için çok teşekkürler/teşekkür | tamam/peki/hayır teşekkürler/sağol/sağolun | tamam/peki/hayır teşekkür ederim`,
  study: "çalışma/çalışmalar/çalışmanın/çalışmaların/çalışmaya/çalışmalara/çalışmayı/çalışmaları/çalışmadan/çalışmalardan/araştırma*/makale*/kart/kartlar/kartın/kartların/karta/kartlara",
  stands: `@study … geri çekil*/alın* | geri çekil*/alın* … @study | @study … çürütül*/geçersiz*/yalanlan*/eskimiş/eskidi | bu/şu/o @study … hâlâ/hala/halen … geçerli*/doğru*/güncel* | hâlâ/hala/halen … geçerli*/güncel* … @study | bu/şu/o @study … geçerli/güncel mi/mı/mu`,
  standsAlone: `geri çekildi/çekildiler/çekilmiş/alındı/alınmış mi/mı | bu/bunlar/onlar/o/şu/biri/bazıları geri çekildi/çekildiler/çekilmiş/alındı/alınmış mi/mı | geri çekilen/çekilmiş/alınan var/olan mı/mi/var
    hâlâ/hala/halen geçerliler/günceller mi/mı/mu | bunlar/onlar hâlâ/hala/halen geçerli/geçerliler/doğru/güncel mi/mı/mu`,
  sound: `@study … güven*/inan* | bu/şu/o/bunlar/onlar @study iyi/ciddi/sağlam/sahte/uydurma/kaliteli/gerçek/doğru mi/mı/mu | @study ne kadar iyi/ciddi/sağlam/kaliteli/doğru | bunlar/onlar/bu iyi/ciddi/sağlam/gerçek/sahte @study mi/mı | bu iyi/ciddi/sağlam/gerçek bir @study mi/mı | @study … kalite*`,
  soundAlone: `onlara/bunlara güvenebilir/inanabilir/güvenmeli/inanmalı miyim/miyiz/mıyım/mıyız | onlara/bunlara güvenilir/inanılır mi/mı | bunlar/onlar güvenilir/güvenilirler/inandırıcı mi/mı | bunlar/onlar ne kadar güvenilir`,
};
