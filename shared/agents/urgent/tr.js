// Signs that need help now, as people write them in Turkish. See en.js.
// Turkish says "not", "if" and "I fear" after the word, so noAfter does what other lines do elsewhere.
// Without its dots "ölüyorum" (I am dying) is "oluyorum" (I am having), so it becomes "ömekteyim" before it is read.
// People write "geliyo" as they say it for "geliyor".
const short = [["lüyorum", "mekteyim"], ["(\\w*)yo", "$1yor"], ["(\\w*)yom", "$1yorum"], ["(\\w*)yoz", "$1yoruz"], ["(\\w*)yon", "$1yorsun"], ["(\\w*)yolar", "$1yorlar"], ["bi", "bir"]];
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "çit*/kapı/mobilya*/fayans*/çamaşır*/gümüş*/et/köpe*/köpeğ*/kedi*/köpe*/kuş*/tavuk*/tavuğ*/inek*/bisküvi*/kek/keke/keki/pasta*/çikolata*/şeker*/salata*/çorba*/patates*/havuç*/reçel*/kavanoz*/ekme*/yağmur*/gökyüzü/film*/oyuncu*/site/düğme/bilgisayar*/yazıcı*/kombi*/fırın*/buzdolab*/boru*/musluk*/boya*/çiçek*/çiçeğ*/bahçemiz*/gül/güller*/yün/futbol*/satranç",
  clothes: "elbise*/etek/atkı*/kazak*/kazağ*/ceket*/mont*/palto*/bluz*/gömlek*/gömleğ*/şapka*/eldiven*/kravat*/yastık*/çanta*/kumaş*/perde*/örgü* | dikiş yap*",
  lips: "dudak*/dudağ*",
  who: "annemin/babamın/eşimin/dedemin/dedemden/anneme/babama/eşime/eşimde/komşumun/ninem/nenem/annem/babam/eşim/kocam/karım/anneannem/babaannem/dedem/ablam/abim/kardeşim/komşum/arkadaşım/halam/teyzem | kızım/oğlum/amcam/dayım/kuzenim/kayınvalidem/kayınpederim/yengem/eniştem/baldızım/gelinim/damadım/annesi/babası",
  pills: "antibiyotik*/uyku*/ağrıkesici*/damla*/kodein*/tramadol*/ibuprofen*/doz/dozu/dozunu/şurup*/kapsül*/hap*/ilaç*/ilac*/kesici*/tablet*/parasetamol*/morfin*",
  aches: "ağrı/ağrıs*/ağrım/ağrımı/ağrımın/ağrıma/ağrımaya/ağrıması/ağrımdan/ağrıy*/ağrıl*/ağrıd*/ağrır*/ağrın*/sancı*",
  swollen: "şiş/şişti/şişmiş*/şişme*/şişiyor*/şişlik*/şişkin*/şişliğ*/şişip/şişen/şişince/şişer",
  stroke: "inme/felç | kalp krizi | beyin kanaması",
  honest: "açıkçası | açık konuşmak/söylemek gerekirse | dürüst/samimi olmak gerekirse | doğruyu/doğrusunu söylemek gerekirse | doğrusu | ne yalan söyleyeyim | dürüstçe/valla/vallahi",
  idioms: `
    kalbimden/yüreğimden/göğsümden … taş/yük kalktı*/kalkmış | fiyat*/haber* … yut* | kedi*/köpe* … yığıl*/bayıl*/öldü | gülmekten … nefes*/soluğ* | sevinçten/mutluluktan … atla*/bayıl*/öl* | kahraman*/oyuncu*/karakter* … @stroke | kazak*/kazağ*/atkı*/kitap*/kitab*/film*/dizi*/örgü*/çorap*/çorab*/patik*/yelek/yeleğ*/yemek/puzzle/hırka*/resmi/mektub* … bitir* | uyku aldım/aldı/almak/alıyorum/alamadım/alamıyorum | burn*/lavabo*/boru*/musluk/gider/tuvalet … tıkan* | kavanoz*/şişe*/kutu*/torba*/çanta* … ağz* … kapan* | kek*/pasta*/yemeğ*/çiçekler*/hediye*/filme/bahçeye/elbiseye/köfteye/böreğ*/tatlıya/çorbaya/buna/ona/şarkıya/manzaraya/renge/rengine/fikre/reçel*/dolma*/kurabiye*/kazağ*/atkı* bayıldı*/bayılıyor* | bu/bir/tek/kötü/güzel/o düşünce | düşünce … aklım*/kafam*/içim* | beni öldürüyor/öldürecek/öldürdü | kalbim/kalbimi/kalbi kırık/kırıldı/kırıyor/kırdı/kırar | temiz/açık hava* | çok/buna/fikre/size bayıldım | *dan/*den/*tan/*ten/için ölüyorum/ömekteyim/ölüyor/ölürüm/öldüm/öldü/ölebilirim | ölüyorum/ömekteyim *dan/*den/*tan/*ten | nefes kesen/kesici*
    sıcaktan/gülmekten/işten/işlerden/kokudan boğuluyor* | yalnız/tek/evinde/evde/burada/böyle/orada/ağrıyla/ağrısıyla/ağrılarla/yakın/yakınında/yanında/birlikte/uzak/uzakta/normal/onsuz/onlarla/onunla/köyde/şehirde/huzurevinde … yaşamak | @stroke riski/ihtimali/olasılığı/riskini/ihtimalini
    kaç kişi/kişide/hasta/hastada/insan … @stroke geçir* | kaç kişi/kişide/hasta/hastada/insan … @stroke | kendimi/kendini … kanepeye/koltuğa/yatağa/dışarı/bahçeye/sokağa … at* | ölmek/ölmeyi … sürgü*/bez*/sonda* | gülmekten/sevinçten/heyecandan/ağlamaktan nefesim/nefessiz/nefesimiz | dört duvar … boğul* | manzara* … nefes* | nefesim/nefesimi kesildi/kesti/kesen manzara*/görünce/güzel* | görünce … nefesim kesil* | telefon* … cevap/yanıt | kalbimden … taş | evde/evin … boğuluyor* | sigarayı … bitir* | kutusu/kutum/reçete* … bitti`,
  quiet: `
    uzun/çok/fazla/uzağa/iyi/rahat … yürüyemiyor*/duramıyor* | uzun/fazla/iyi/rahat … basamıyor* | sandalyeden/koltuktan/yataktan/kanepeden … kalkamıyor* | doktor*/hastane* … konuşamıyor* | kan kaybeder*/kaybedilir/kaybedecek*/tahlil*/testi/verdim/aldılar/bağış* | kanar mı* | ne zaman … 999/112/ambulans*/acil* | ameliyatta … kan | ameliyat sırasında … kan | eve … ambulans | ambulans … eve
    acil durum nedir | yere otur* | yerdeyken | narkoz* uyan* | narkoz* … uyanmaz*/uyanamaz*/uyanamam*/uyanmam* | uyanamamaktan | kan görünce/gördüğümde/görmek/görmeye | sırasında/ortasında … uyan* | ölüyor … bakabil*/bakmak | pedala/debriyaja/frene/gaza/basamağa … basamıyor* | kilo … veremiyor* | az kalsın/daha bayıl* | neredeyse bayıl* | biraz/hafif sıcak/şiş/ılık/kırmızı
    enfeksiyon*/akıntı* verileri/şikayet/oranları/istatistikleri | siyaset … saçmal*`,
  no: "ne … ne de | ne … ne | hiç/hiçbir",
  noAfter: "yok/yoktu/değil/değildi/olmadı/istemiyor*/istemem/hissetmiyor*/yaşamadım | hiç yok",
  asksAfter: "riski/ihtimali/olur/olursa/*arsa/*irse/önlemek/önlenir/önlenebilir | nasıl önlenir/önlerim/önleyebilirim | vermekten korkuyor*",
  turn: "ama/ve/çünkü/şimdi/artık",
  goesOn: "çünkü",
  between: "de/da/bir/benim/onun/çok/ciddi/şiddetli/ağır/öyle/böyle/bile",
  or: "ne de/ne",
  wonders: "bilmiyor*/neden/niye/niçin/acaba/anlamıyor*",
  instead: "sadece/yalnızca/var",
  never: "hiç",
  likeThis: "böyle/bukadar | bu kadar",
  longAgo: "yıl/sene/yıllar önce | geçen yıl/sene/yaz/kış/bahar | @years | eskiden/çocukken/gençken | çocukluğumdan/çocukluktan/doğuştan/küçüklüğümden",
  past: "@longAgo | küçükken/hamileyken/doğuştan | yıl/sene oldu | geçmiş/önceki yıllarda | bir keresinde/kere/defasında … bayıl* | küçükken/çocukken/gençken",
  lately: "geçen ay | ay/aylar önce",
  dated: "ameliyat*/protez* | yeni diz*/kalça*",
  asks: "kaç | oran*/yüzde/yüzdesi/sayısı/istatistik*/veri*/sıklığı | normal mi",
  maybe: "eğer/ya/acaba",
  atOnce: "aniden/birden/birdenbire/ansızın/demin | az önce/önceden | iyiydi | dakikadır/saattir/saatir/dakikadan/saatten beri | dakika/saat … önce | bir anda/an/saattir | az/biraz/demin/şimdi önce | şu an/anda | durup dururken",
  onset: "@atOnce | dünden/bugünden/sabahtan/akşamdan/geceden/sabahından/akşamından/gecesinden beri | dünden/bugünden/sabahtan/akşamdan/geceden/öğleden/öğlenden/pazartesiden/salıdan/çarşambadan/perşembeden/cumadan/cumartesiden/pazardan beri/itibaren/bu | bu sabah/gece/akşam | dün sabahtan/geceden/akşamdan | kalkınca/uyanınca/uyandığ* | kahvaltıdan beri/sonra | eğildiğinden/oturduğundan/kalktığından/döndüğünden beri",
  sudden: "@onset | bugün*/dün/dünden | bu sabah*/gece*/akşam*",
  woke: "uyandı*/uyandığ*/kalktığ*/uyanınca",
  usual: "hep/bazen/genelde/genellikle/yıllardır/aylardır | her zaman/gün/sabah/gece/akşam | sık sık | günler/geceler/zamanlar | çocukluğumdan/doğuştan/küçüklüğümden | yokuş*/merdiven* çıkarken/çıkınca/inerken",
  operated: "ameliyattan/ameliyatından beri | ameliyat oldum/oldu/olalı/olmuştu | gün/hafta önce ameliyat | yeni kalçam/kalçası/dizim/dizi/protezi/protezim | protezde/protezimde … ağrı | hastaneden | diz*/kalça*/protez* takıl* | yeni kalça* | kalçam/dizim değişti | ameliyatı/ameliyatım *ydi/*ydı | ameliyatı oldum/oldu | ameliyatlı/ameliyatli/protezli/opere bacağ*/ayağ*/diz*/kalça*/taraf*/edilen | ameliyatlı/protezli/opere | yeni diz*/protez*",
  after: "ameliyattan/ameliyatından/ameliyat/protezden sonra/sonrası | ameliyat*/operasyon* sonra", others: "kaç/kaçı/kaçta/yüzde/nasıl | başkaları*/diğer*/insanlar*/hastalar*/kişi*/yaşındakiler*/çoğu* | şans*/ihtimal*/olasılı*/umut/deneyim*/oran*/sonuçlar* | ne bekle*/anlat*/kadar/diyor | *ebilir/*abilir/*ebilecek/*abilecek/*ebiliyor/*abiliyor/eder/düzelir/düzeliyor/iyileşir/iyileşiyor/değişir/değişiyor/oluyor/olur/uyunur/binilir/geçer miyim/mi/mu/mı/muyum | daha iyi | genelde/genellikle/fayda*/başarı/değer | yaşımda/yaşında biri", mine: "ameliyatım*/yeni kalçam/kalçası/protezim/dizim/ameliyattan | ağrı/oldum/oldu/olalı/olmuştu/beri/önce/geçen/hastaneden/takıldı*",
  dementia: "demans/bunama/alzheimer*",

  noBreath: "nefes almıyor/almaz | nefes almayı bıraktı/kesti | nefesi/solunumu/kalbi durdu/durmuş | nefes alıp vermiyor | nabzı/nabız yok/atmıyor | nabzını … alamıyor*/bulamıyor*/hissedem* | solunum/solunumu yok | kalp masajı",
  badBreath: "düzgün/iyi/rahat/doğru/normal/tam/derin/kolay/hızlı nefes",
  chest: `
    göğs*/göğüs … @aches/sıkış*/baskı*/ağırlık/acıyor/bant/kemer/yanıyor/yanma*/batıyor/batma*/saplan* | kaburga* … sıkış*/baskı*/ağırlık/bant | @aches … sol kol* | @aches … kol* … çene* | @aches … çene* … kol* | göğs*/göğüs*/kalb*/kalp*/iman/imanı/sternum/döş* … ağrı/ağrısı/ağrıyor*/sancı*/baskı*/sıkış*/sıkıyor*/daral*/yanıyor*/yanma*/taş/taşı/taşlar/bıçak*/batma*/batıyor*/saplan*/ezil*/basınç* | baskı/ağrı/sancı/bıçak … göğs*/göğüs*/kalb* | sol taraf*/kol* … saplan*/vuruyor/bıçak* | sol kol* … vuruyor/yayılıyor/ağrı*`,
  upperBack: "kürek* … @aches | sırtımın/sırtının üst* … @aches",
  breath: `
    zor nefes | nefes/soluk … alam*/darlığı/daral*/zor/zorlan*/zorluk*/zorlaş*/zorluyor* | nefesim/nefesi … daral* | hızlı … nefes/soluyor | nefes … hızlı | düzgün/iyi/rahat/normal nefes almıyor* | tıkandım/tıkandı/tıkanıyorum | yatınca/uzanınca/gece … boğuluyor* | boğuluyor* … yatınca/uzanınca | nefes*/soluk/soluğu*/hava … alam*/cekemi*/çekemi*/kesildi/toparlayam*/tıkan*/yetmi*/gelmi*/girmi*/çıkmı*
    nefes*/soluk*/soluğu* kesildi/tıkandı/tükendi/yetmiyor | boğuluyor*/boğulacak* | hırıltı*/hırıldıyor*/hırlıyor | soluyamıyor*/soluk alamıyor* | nefes … alamıyor*/çekemiyor*/veremiyor* | tıkanıyorum/tıkanıyoruz`,
  outOfBreath: "@veryBreathless | nefes nefese/nefeseyim/nefeseyiz | soluk soluğa | nefes*/soluğum daralıyor",
  wasBreathless: "@outOfBreath | nefesim/nefesi/soluğum/soluğu … yetmedi/daraldı/tıkandı",
  hadToStop: "oturmak/durmak/dinlenmek/uzanmak/yatmak/tutunmak zorunda kaldı* | oturmam/durmam/dinlenmem/uzanmam/oturması/durması gerekti | mola vermek zorunda kaldı* | çıkamadı*/gidemedi* | devam edemedi* | yarı yolda durdum/kaldım/kaldı",
  veryBreathless: "nefesim/nefesi/soluğum … kesil*/yetmiyor | boğuluyor* | hava yetmiyor | nefessiz kal*",
  effort: "merdiven*/yokuş*/yürü*/tırman*/koşu*/koşar*/dans*/bahçe*/spor*/egzersiz*/bisiklet*/alışveriş*/sıcak*/çıkarken/çıkınca | sigara*",
  attack: `
    @stroke geçiriyor* | @stroke … galiba/sanırım/belki | galiba/sanırım/belki … @stroke | bugün/dün/az/sabah … @stroke geçirdi* | @stroke geçirdi* bugün/dün | @stroke gibi | @stroke mi/mı/mu | @stroke belirti* | kalbi/kalbim … fena/sıkıştı/sıkışıyor/tekledi`,
  face: "ağzı/ağız/yüzü/yüzünün/suratı/dudağı … kaydı/kaymış/çarpıldı/çarpılmış/çarpık/sarktı/sarkıyor/eğri/eğildi | vücud*/yüz*/beden* … yarısı/tarafı … uyuş*/hissetm*/hissedem*/tutmuyor | bir tarafım/tarafı … uyuş*/tutmuyor | yüz*/ağz* … tarafı/yarısı … düştü/düşük/sarktı/kaydı | ağz*/ağız*/yüz*/dudağ*/surat* … yamul*/kay*/kaydı/düştü/sark*/çarpık*/eğri*/felç*/uyuş*/uyuştu/hissetm* | yüzünün/yüzümün/vücudunun/vücudumun yarısı/bir | sağ/sol tarafı/tarafım/yanı … tutmuyor/uyuş*/felç*/hissetm*/kaldı | surat*/yüz*/ağz*/vücud* yarısı … hareket/tutmuyor/oynamıyor/düştü/uyuş* | yüzünün/suratının/ağzının yarısı/kenarı/köşesi … hareket/düştü/kaydı/sarktı | mimik* … yok/gitti",
  limp: `
    kolum/kolu/kolunu/kolumu/elim/eli/elini/elimi/tarafı/tarafım/tarafını … tutmuyor/tutmaz/uyuştu/uyuşuk/uyuşmuş/oynatam*/kaldıram*/hissetm*/hissedem*/kımıldatam* | göremiyor*/görmüyor* | kelime* … bulamıyor*/gelmiyor | kol*/el*/eli/elini/kolunu … kaldıram*/oynatam*/tutmuyor/kımıldatam*/düşüyor/sarkıyor/hissetm*/uyuştu/tutam* | göz* … görmüyor*/karardı/göremiyor* | çift/bulanık gör*
    kelime* … çıkaram*/bulam*/karıştır*/söyleyem* | konuşam* | kol*/el*/eli … cansız*/sallanıyor*/güçsüz*/kuvvetsiz*/boşaldı | elinden/elimden düşürdü/düştü … kelime/konuş* | bardağı … elinden düşürdü`,
  throat: "dudak*/dudağ*/dili/dilim/boğaz*/ağz* … @swollen/kapanıyor | dudak*/dudağ*/dil*/boğaz*/ağz*/ağız*/gırtlağ*/gırtlak* … şiş*/kabar*/balon*/kapan*/tıkan*/daral* | şişti/şişiyor/kabardı … dudak*/dudağ*/dil/dili/boğaz* | yutkunam*/yutam* | dudak*/dudağ*/dil*/yüz* … patlıcan/davul/balon/kocaman | dudak*/dudağ*/dil* … iki katı",
  puffedFace: "yüz*/göz*/yanak*/yanağ*/boyn*/boyun … şiş*/balon* | şiş* … yüz*/göz*/yanak*/boyn*",
  pill: "@pills | antibiyotik*/penisilin*/iğne*/doz*/aşı*/ilaç*",
  slurred: "konuşma* … bozuk/bozuldu/anlaşılm*/kaydı | peltek … konuşuyor | peltekleş* | dili dolan* | konuşamıyor* | konuş* … peltek*/yuvarl*/anlaşılm*/bozul*/dolaş*/saçma*/tuhaf/garip/sarhoş* | dili dolaş* | peltek konuş* | kelimeleri … karıştır*/yutuyor/çıkaram* | gevele*/saçmalı* | ne dediği/dediğini anlaşılmıyor/bilmiyor | lafı/laf/sözü/sözleri … geveliyor*/yutuyor*/ağzında",
  lost: "konuşam* | konuş* … anlaşılm*/bozul*/saçma*/peltek* | kelime* … çıkaram*/bulam*/söyleyem*/karıştır* | göz* … görmüyor*/karardı/göremiyor* | çift görüyor* | bulanık görüyor* | görme* … kaybet*/gitti | tek kelime … edem*/etm*/söyleyem* | konuşması … gitti/bozul*/kaydı | lafı/lafını … gevel*/toparlayam*",
  nonsense: "nerede/nerde/ne olduğunu/dediğini bilmiyor | beni/bizi tanımıyor/tanıyamıyor | saçmala*/sayıkl* | saçma … konuşuyor",
  confused: "kafası … karışık/karıştı | bilinci bulanık/bulanıklaştı | garip/tuhaf … konuşuyor",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "uyanmıyor/uyandıramıyor*/uyandıramadı* | uyandırmaya çalış* | uyandırmak … mümkün değil | uyandırmak imkansız | tepki vermiyor/veremiyor | tepkisiz | @who … cevap/yanıt vermiyor | bana/bize cevap/yanıt vermiyor | gözlerini/gözünü açmıyor | kendine gelemiyor/gelmiyor | hiçbir şey … uyandırmıyor | uyandırmayı başaram* | konuştuğumda/konuşunca/seslendiğimde/seslenince/sarsınca/dokununca … cevap/yanıt/tepki vermiyor | uyandırmak … zor | zor/güçlükle … uyandır* | güçlükle … uyanıyor | saniyeliğine uyan* | sesleniyor*/sarsıyor*/dürtüyor*/bağırıyor* … tepki*/cevap/yanıt/ses/uyanmıyor | tepki/cevap/ses … vermiyor/yok/gelmiyor/çıkmıyor | öylece yatıyor | hareketsiz yatıyor*/duruyor*/yatan/yatmış/yatıyo/kaldı/uzanıyor | yerde/yatakta/koltukta … hareketsiz | kıpırdamıyor*/kımıldamıyor* | uyandıram*/ayılmıyor/ayıltam* | kendinde değil",
  noAnswer: "tedaviye/ilaca/ilaçlara/haplara/tabletlere/iğneye/iğnelere/telefon*/mektup*/mesaj*/doktor*/cerrah*/hastane*/klinik* … cevap/yanıt/tepki vermiyor",
  justWaking: `alarmsız/saatsiz/kahvesiz … uyan* | alarm/alarmı/saat/saati/kahve/kahvesi olmadan/çalmadan/içmeden … uyan* | öğleden/sekizden/dokuzdan/ondan/onbirden önce uyan*/kalkmıyor
    öğlene/öğleye kadar uyan* | narkozdan/anesteziden uyan* | sabahları zor uyan* | sabahları … uyandırmak … zor | sabahları … uyanmıyor`,
  // these count next to another sign only
  disoriented: "hangi gün*/yılda … olduğunu/olduğumuzu … bilmiyor*/bilemiyor* | nerede/nerde olduğunu … bilmiyor*/bilemiyor* | beni/bizi tanımıyor*",
  muddled: "@confused | @nonsense | kafam/kafamın/kafası/kafasının … karışık/karıştı/karışıyor | bilincim/bilinci … bulanık/bulanıklaştı/bulanıklaşıyor | sersem* | hangi gün* … bilmiyor*/bilemiyor* | nerede/nerde olduğumu/olduğunu … bilmiyor*/bilemiyor* | şaşkın",
  sorePee: "idrar*/çiş*/işerken/işemek … yanıyor/yanma*/ağrı*/sızlıyor/acıyor | idrar*/çiş* … kan/kanlı/bulanık | idrar yolu enfeksiyon* | sistit",
  headKnock: "başımı/başını/kafamı/kafasını … çarp*/vur*",
  muddledBy: "@strongPill … beri/sonra … kafam/kafası/bilincim/bilinci/sersem*",
  faint: `
    bayıldı/bayıldım/bayılmış/bayılıyor/bayılacak/baygın | gözüm/gözleri* karar* | bilincini/kendini kaybetti | bilinci kapalı/gitti/yok | yığılıver*/fenalaştı | fenalık geldi/geçir* | kireç gibi | bayıldı*/baygın*/yığıldı*/yığılıp | kendinden geç* | bilincini kaybet*`,
  colour: "dudak*/dudağ*/yüzü/parmak* … mor/morardı/morarmış/mavi*/gri*/soluk/solgun/bembeyaz | cild*/teni … gri*/soluk/solgun/bembeyaz | rengi … attı/soldu/kaçtı | kül gibi | morar*/mosmor/masmavi/kireç gibi | rengi gitti/attı/kaçtı | rengim attı",
  bruise: "kış*/kar/karda/çorap*/ayakkabı*/yatak*/kalorifer*/soba/çürük*/çarptı*/deniz*/havuz* | hava* soğu* | soğuk su*/hava* | üşüyünce/üşüyor*",
  limb: "bacağ*/bacak/ayağ*/ayak/parmak*/baldır*/bilek/bileğ* | dizden aşağı*",
  limbCold: "@limb … soğu*/soğuk/buz/buz*/donmuş/dondu/üşü* | soğuk/buz … @limb",
  icy: "buz/buz*/soğuk/soğudu/soğumuş/donmuş",
  bloodless: "beyaz*/bembeyaz/soldu/soluk/solgun/mor/morar*/mosmor/mavi/masmavi/gri/kireç/mermer | uyuş*/uyus*/hissiz*/karınca*/hissetm*/hissedem*/ölü | kan … gitmiyor/gelmiyor/dolaşmıyor | nabız … yok/alınmıyor | rengi … gitti/attı/soldu/kaçtı | duymuyor*/duyarsız*",
  limbPale: "@limb … beyaz*/bembeyaz/soldu/solgun/mor/morar*/mosmor/masmavi/gri/kireç | bembeyaz/mosmor … @limb | @limb … rengi … gitti/attı/soldu",
  noFeeling: "hiç/hiçbir şey hissetm*/hissedem* | hiç hissetm*/hissedem* | uyuş*/uyus*/hissiz*/karınca*/hissetm*/hissedem*/buz/soğuk/soğudu | duymuyor*/duyarsız*",
  spots: "döküntü*/leke*/kızarık*/nokta*/benek*",
  pressed: "basınca/bastır*/bardak*/bardağ*/camın/solmayan",
  flutter: "çarpıntı*",
  dizzy: "başım/başı … dönüyor/döndü | baş dönmesi* | terliyor*/ter/terleme*/bayıl*/bulanıyor/fenalaş* | gözüm/gözlerim … karar*",
  heart: "kalbim/kalbi … hızlı/deli/küt/fırlayacak | nabz* … hızlı/yüksek",
  took: "içtim/içti/içmiş/yuttu*/yutmuş/aldım/aldı/almış",
  many: "sekiz/dokuz/on/yirmi/otuz/kırk/elli/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfin*/oramorph/oksikodon*/oxycontin/tramadol*/contramal/kontramal/kodein*/fentanil*/flaster*/bant* | @pills",
  gotIt: "@took | yapıştırdım/yapıştırdı/verdim/verdi",
  doubled: "iki/çift/üç/ikinci/fazladan | iki kat/katı | gereğinden/normalden/gerekenden fazla",
  mistake: "yanlışlıkla/yanlış/karıştır*/dalgınlık* | farkında olmadan | düşünmeden",
  drowsy: "uykulu*/sersem* | uyanık kalam* | gözlerimi/gözlerini … açam*/tutam* | ayakta uyu* | çok uykum/uykusu | sürekli uyu*",
  overdose: `
    aşırı doz* | fazla … @pills … @took | @pills … fazla … @took | bütün/tüm/koca … kutu*/şişe*/paket* … @took | kutu*/şişe*/paket* … hepsini/tamamını … @took | bütün/tüm … @pills … yuttu*/yutmuş | avuç/kutu/şişe … @pills … @took | hepsini/tamamını yuttu*/yutmuş | hepsini/tamamını … birden/anda/seferde … @took | ölmek/öldürmek … kaç … @pills | kaç … @pills … öldürür/ölünür/ölürüm | doz* aşım*
    avuç/şişe/şişesini/kutu/kutuyu/tablet/paket/dolusu … @pills … iç*/yut*/bitir*/al* | @pills … hepsini/tamamını/tümünü/kutuyu/kutusunu/şişeyi/avuç … iç*/yut*/bitir*/aldı* | bitirmiş … @pills | @pills … bitirmiş/bitirdi | ilaçtan/ilaç*/hap*/morfin* … üst üste/fazla/üç/dört/beş/altı/yedi/sekiz/dokuz/on/yirmi/otuz … tane/kat*/iç*/yut* | iki/üç/dört katı doz* | fazla ilaç/hap … aldı*/iç*/yut*
    dozu … ikiye/üçe katla* | @pills … hepsini/tümünü/sürü/dolusu/kutu … mideye/indir*/içmiş*/içti*/yuttu* | bir sürü/çok fazla @pills … içmiş/içti/yuttu/yutmuş/aldı/almış | @pills … bir sürü içmiş/içti/yutmuş/almış`,
  allPills: "bütün/tüm hap*/ilaç*/ilac* @took | hap*/ilaç*/ilac* hepsini/tamamını/tümünü @took | hepsini @took",
  manyPills: "@many … @pills … @took",
  overDays: "bu hafta/ay | haftada/ayda/günde/haftalık/günlük | hafta/ay/gün boyunca | her gün/hafta",
  pouring: `
    çok/fena/oluk/şiddetli … kanıyor | çok kan … kaybetti*/kaybediyor*/geliyor/aktı/akıyor/var | her yer/yeri/taraf/tarafı kan | her yer/yeri/taraf/tarafı kan içinde | kan … fışkırıyor/boşanıyor/gölü | kan içinde/revan | ağır/şiddetli/büyük kanama* | @blood … durmuyor/durmadı/durduram*/kesilmiyor/dinmiyor | durmadan … kanıyor | kan … sırılsıklam | kanla … sırılsıklam/ıslandı | oluk oluk kan
    kan … durmuyor/durduram*/fışkır*/oluk*/akıyor/akıyo/şelale*/boşal*/sızıyor/gölü/damlıyor/kesilmiyor | kanama*/kanıyor … durmuyor/durduram*/çok/fena/kesilmiyor/şiddetli | sargı*/havlu*/çarşaf*/bandaj*/pansuman* … kan/kanla/kanlı/kandan | sargı*/bandaj*/pansuman* … sırılsıklam | çok kan kaybe* | kan kaybediyor*`,
  blood: "kan/kanı/kanıyor/kanama/kanaması/kanamam/kanamayı/kanamasını",
  nonstop: "durmuyor/durmadı/durmadan/durduram*/kesilmiyor/dinmiyor",
  fall: "kapaklandı*/yuvarlandı*/devrildi*/serildi* | yerdeyim/yerdeyiz | düştü*/düşmüş*/düşüp/düşünce/yuvarlan*/yuvarland*/yıkıld*/çakıld*/cakiidi/tökezle*/devril*/serild*/kaydı/kayd* | yere yığıl*/düş*/çakıl* | yerde … yatıyor*/kaldı*/duruyor",
  cantGetUp: "kalkamıyor*/kalkamadı*/kaldıramıyor* | yerde yatıyor/kaldı | doğrulam*/toparlanam* | kalkamıyor*/kalkamıyo*/doğrulam*/dikilem*/kaldıram* | ayağa … kalkam*/dikilem*",
  cantStand: "@noWeight | yürüyemiyor*/duramıyor*/oynatamıyor*/basamıyor*/veremiyor* | ayağa kalkamıyor* | ayakta duram* | üstüne/üzerine … basam*",
  opLeg: "ameliyatlı/protezli/opere bacağ*/bacak/ayağ*/ayak/diz*/kalça*/taraf*/edilen | yeni diz*/kalça*/bacağ*",
  noWeight: "yük/ağırlık/üstüne/üzerine … veremiyor* | taşımıyor | ayağ*/bacağ* … yere koyamıyor* | hiç yük/ağırlık/basam* koyam*/verem* | hiç basam*/taşımıyor/tutmuyor | basam* | üstüne/üzerine … basam*/verem*/duram* | yük/ağırlık/ağırlığ* … verem*/koyam*/bindirem*/taşım*/kaldırmıyor/binmiyor | diz*/bacağ*/bacak/ayağ*/kalça* … taşımıyor*/tutmuyor/çöküyor/kaldırmıyor | yere değdirem*/koyam* | basınca/bastığ* … çök*/düş*/bağır* | yüklenem*/yüklenemiyor* | bacağ*/ayağ*/diz*/bacak … boşalıyor*/boşaldı/bükülüyor* … duram*/üstünde/yere/düş* | yere koyunca/basınca/bastığımda … boşal*/çök*/bağır* | adım atam*",
  hurtHead: "başını/başımı/kafasını/kafamı/boyn* … çarp*/vur*/@aches/incit*/kanıyor",
  story: "röntgen*",
  numb: "uyuş*/karınca* | bacağımı/bacağını/ayağımı/ayağını … hissetm*/hissedem*",
  hip: "kalça*/protez*",
  badPain: "çok/korkunç/dayanılmaz/feci/şiddetli/fena/müthiş/aşırı/kötü … ağrı*/sancı*/acıyor/acısı/acı | acı/ağrı/acıyla/acıdan … bağır*/inli*/kıvran*/ağlı*/duram* | acı içinde | bağırıyor*/inliyor*/kıvranıyor* | dayanılmaz ağrı*/acı*",
  hipOut: "kalça*/protez* … yerinden … çıktı/çıkmış/oynadı | kalça*/protez* çıktı/çıkmış/fırladı | kalça*/protez* … oynadı/çıktı/fırladı yerinden | kalça*/protez*/eklem* … fırladı/fırlamış/oynadı/kaydı | kalça*/protez*/eklem* … yerinden çıktı/çıkmış/oynadı/fırladı/ayrıldı | çıkık … oldu/var",
  pop: "çatır*/çıtır*/çıtladı | ses geldi/çıktı/duydum/duyuldu | çat/çıt/tak dedi/etti/diye/sesi | tık/tik/çat/çıt/kırt/küt/pat etti/dedi/diye | çatırdadı/çıtırdadı/çatladı | ses … çıktı/geldi/duydum",
  odd: "tuhaf/garip/oynadı/çıktı/gitti | kilitlen*/kilitli/yamul*/sabit*/dönmüş/donmuş/takıl*/eğri*",
  bent: "bacağ*/dizim/dizi/ayağ* … eğri/eğrildi/eğilmiş/büküldü/bükülmüş/çarpık/yamuk/yamuldu/yamulmuş/biçimsiz | bacağ*/dizim/dizi/ayağ* … şekli bozul*",
  injury: "kaza/kazada/kazadan/yaralan*/çarptı",
  bentWrong: "dizim/dizi/bacağ*/ayağ* … ters döndü/dönmüş/bükül*",
  slightly: "biraz/azıcık/hafif/hafifçe",
  legTurned: "@shorter | @turned",
  shorter: "bacağ*/ayağ* … kısa* | bacağ*/bacak/ayağ* … kısal*/kısa",
  turned: "bacağ*/ayağ* … dönük/dönmüş/döndü/yamuk | bacağ*/bacak/ayağ*/ayak … yamul*/dışa/içe/dönük/döndü/çarpık*/ters",
  cantMoveIt: "hareket ettirem* | bacağ*/bacak/ayağ*/kalça* … hareket/oynatam*/kımıldatam*/kıpırdatam*/oynamıyor | bacağ*/bacak/ayağ*/kalça* … oynatam*/kımıldatam*/kıpırdatam*/oynamıyor* | bacağ*/bacak … hareket etmiyor/ettiremi*",
  dyingAlone: "ölüyorum | ben ölüyorum",
  dying: "ömekteyim | galiba/sanırım/edin/imdat oluyorum | galiba/sanırım ölüyor/öleceğim/öleceğiz | @who ölüyor | @who ölmek üzere | ölüyor yardım/imdat | can çekişiyor",
  ambulance: `
    ambulans … lazım/gönderin/gönderir/çağırın/çağırır/istiyorum/yollayın/gerekiyor/gelsin | ambulans gerek | acil/hemen ambulans | 112'yi/999'u arayın
    acil bir durum | acil durum var`,
  badlyWrong: "ters giden … şey | ciddi bir şey/sorun | bir terslik | annem/babam/eşim/kocam/karım … hiç iyi değil | durumu … kötü",
  unwell: "kötü/halsiz/bulanıyor/dönüyor/kusuyor*/kustu*",
  die: `
    ölmek istiyor* | yaşamak istemiyor* | intihar* | kendimi/kendini … pencere*/balkon*/köprü*/camdan/çatı*/kat* … at* | kendimi/kendini … tren*/araba*/kamyon*/metro*/otobüs* … altına/önüne … at* | canıma/canına kıy* | her şeye son ver* | keşke ölsem | ölsem … kurtulsam/daha | ölmeyi … tercih/istiyor*/düşün*/yeğlerim | ölmek … daha iyi | yaşamanın/hayatın … anlamı yok/kalmadı/var/ne
    ne anlamı var yaşamanın/hayatın | hayattan/yaşamaktan bıktım/usandım/yoruldum/bıktı | yaşamak için … sebe*/neden*/nedenim yok/kalmadı | balkondan/pencereden/camdan/köprüden/çatıdan … atla*/atay*/ataca*/atıca*/atar*/atas*/atmak | artık burada olmak istemiyor* | her/bu şeyi/işi/gece/akşam bitir* | bitireceğim/bitiricem … her/hayat*/bu | hayatıma/hayatına/yaşamıma son | intihar et*/ede*
    kendimi/kendini … as*/öldür*/vur*/asacağım/atacağım/atacak | kendimi/kendini … cam*/balkon*/köprü*/tren*/pencere*/çatı* … at* | sabaha çıkmak istemiyor* | sabahı görmeyeceğim | veda mektub* | daha fazla gidemem/dayanamam/dayanamıyorum`,
  noWaking: "bir daha uyanmamak/uyanmasam/uyanmasaydım/uyanmayayım | hiç uyanmamak/uyanmasam/uyanmasaydım/uyanmayayım | bir daha uyanmak istemiyor* | hiç uyanmak istemiyor*",
  noPoint: "hiçbir şeyin … anlamı yok/kalmadı | bir anlam göremiyor*/bulamıyor* | kalkmanın/uyanmanın/yaşamanın/yaşamamın/devam/etmenin … anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/ne | ne anlamı var/kaldı artık | artık ne anlamı var/kaldı",
  ofWhat: "erken/sıra*/diyet*/egzersiz*/tedavi*/ilaç*/ilac*/fizik/röntgen*",
  wantsNoWaking: "bir daha/hiç/asla uyanmak istemiyor*",
  anaesthetic: "narkoz*/ameliyat*/anestezi*",
  wakeWith: "geceleri/ağrıdan/ağrıyla/ağrılarla/acıdan bir daha uyan* | geceleri/ağrıdan/ağrıyla/ağrılarla/acıdan hiç/artık uyan* | sırasında/ortasında … uyan*",
  harm: "kendimi/kendini … bilerek/kasten … kes*/yarala* | bilerek/kasten … kes*/yarala* | bilek*/bileğ* … kes* | jilet* … kol*/bileğ*/bilek* | kendime bir şey yapıcam/yapcam/yapicam",
  hurtsSelf: "kendime/kendine … zarar veriyor*/vermek/vermeyi/verme/vereceğ*/verir*/verebilirim/veresim/verdim/verdi | kendimi/kendini kes*/yarala* | kendime/kendine bir şey yap* | bileklerimi/bileklerini/kendimi kes*",
  byAccident: "bahçe*/mutfak*/yemek*/merdiven*/egzersiz*/diz*/kalça*/belim*/düşüp/düşerken/düşersem/duşta/küvet*/makas*/alışveriş*/spor*",
  emptied: "keşke … uyanma* | neden/niye/niçin hâlâ/hala … yaşıyor*/buradayım/hayattayım | yeterince yaşadım/yaşadı | geriye … şey kalmadı",
  held: "beni tutan/bağlayan … şey yok/kalmadı",
  daily: "diz*/kalça*/bacağ*/bacak*/kıkırdak*/ağrı*/ameliyat*/baston*/değne*/mutfak*/liste*/ekran*/sayfa*/form*/gece*/ilaç*/ilac*/iğne*/egzersiz*/protez*/sorun*/yapacak",
  despair: `
    her şey* … bitsin/bitse/bitmesini | her şey* … sona ersin | çıkış yolu/yolum yok/göremiyor*/kalmadı | bensiz … iyi*/rahat* | yaşayacak/dayanacak gücüm yok/kalmadı | kimsenin bana ihtiyacı yok | herkese yük oluyorum/oldum/yüküm | ölse/ölsem … iyi/kurtul* | uyanmak istemediğini/istemediğimi | sonsuza … uyu* | Allah/Rabbim … canımı/yanına/beni al* | ölümü/ölmeyi bekli* | sadece/herkese … yüküm | yok olmak/kaybolmak istiyorum | hiçbir işe yaramıyorum`,
  despairAlone: "artık dayanamıyorum | dayanamıyorum | dayanamıyorum artık | artık yapamıyorum | yapamıyorum artık | bitsin artık | artık bitsin | devam edemiyorum",
 dieAlone: "ölmek | ölüp gitmek | ölü olmak | kendimi öldürmek | kendimi asmak | intihar | intihar etmek | canıma kıymak | hayatıma son vermek | hayatımı bitirmek | bir daha uyanmamak | uyanmamak | hiç uyanmamak | yaşamamak | artık yaşamamak",
  cantGoOn: "artık devam edem* | devam edecek gücüm yok/kalmadı",
  withWhat: "böyle/işe/işime/spora/tedaviye/yürümeye/çalışmaya/bahçe*/egzersiz*/diz*/kalça* … devam | devam … böyle/işe/tedaviye/diz*/kalça*",
  bleeding: "dışkı*/kaka* … siyah/kan/kanlı/katran",
  vomitBlood: "kan … kus* | kus* … kan/kanlı | kahve telvesi … kus* | kus* … kahve telvesi",
  coughingBlood: "kan … öksür* | öksür* … kan/kanlı | kan tükür* | mendil* … kan",
  thinners: "sulandırıcı*/coumadin/warfarin/eliquis/xarelto/pradaxa/lixiana/apiksaban/rivaroksaban/edoksaban/dabigatran/klopidogrel/plavix",
  clot: "pıhtı*/emboli*/tromboz* … galiba/sanırım/şüphe* | galiba/sanırım … pıhtı*/emboli*/tromboz*",
  soreLeg: "bacağ*/bacak*/baldır* … ağrı*/@swollen/kızar*/sıcak | baldır*/bacağ*/bacak … zonkl*/yanıyor*/sert*",
  leg: "baldır* … @swollen/kızar*/sıcak/sert | dün/dünden … baldır* … @aches | bir/tek bacağım/bacağı … @swollen/kalın | bacağ*/bacak* … @swollen … ağrıyor/kızar*/sıcak | bacağ*/bacak* … kızar*/kırmızı/kıpkırmızı … sert/ağrıyor/sıcak/@swollen | dizimin/dizinin altı … @swollen | baldır*/@backOfLeg … şiş/şişti*/şişmiş/şişiyor*/kızar*/kıpkırmızı/kırmızı/sıcak/yanıyor*/sert*/zonkl*/morar*/iki | bacağ*/bacak … şiş* … kırmızı/kıpkırmızı/sıcak/yanıyor/iki/morar* | bacağ*/bacak … iki kat*",
  isOver: "artık şiş değil | şişi/şişliği indi/geçti | iyileşti/geçti",
  notClot: "bisiklet*/koşu*/koştu*/spor*/futbol*/halı/pantolon*/hep/akşamları/yazın/sıcaklarda/bacaklarım/baldırlarım",
  oneSide: "diğeri/öbürü … değil/normal/iyi | sadece/yalnız/tek bir/sağ/sol/bacağ*/bacak | diğerinden/öbüründen/ötekinden",
  sore: "ağrı*/acıyor*/sancı*/zonkl*/kramp*/sızlı*",
  red: "kırmızı*/kıpkırmızı/kızar*/mor/morar*/mosmor",
  warm: "sıcak/yanıyor*/ateş/alev/cayır*/ısın*",
  big: "şiş/şişti*/şişmiş*/şişiyor*/şişlik*/şişkin*/kalın*/sert*/balon*/kocaman/büyü*/gergin",
  aLeg: "bacağ*/bacak/ayağ*/ayak/bilek/bileğ*/baldır*/uyluk",
  calf: "baldır* | @backOfLeg",
  joint: "diz*/kalça*/protez*",
  backOfLeg: "bacağımın/bacağının/dizimin/dizinin arkası/arkasında/altı/altında | diz altı/arkası",
  throbs: "kramp*/zonklu*/zonkla* … baldır*/bacağ*/bacak* | baldır*/bacağ*/bacak* … kramp*/zonklu*",
  hotJoint: "kalça* … @swollen … sıcak/kırmızı/kızar* | kalça* … sıcak/kırmızı/kızar* … @swollen",
  swollenJoint: "dizim/dizi/kalçam/kalçası … @swollen/kızar*/kırmızı/sıcak | dizim/dizi/diz*/kalça* … şiş*/balon*/alev*",
  woundIs: "yara/yaram/yaradan/yaramdan/yarası/yaranın/yarasından/dikiş*/pansuman*/sargı*/kesikten/kesiğim/kesiği/bandaj* | yarada/yarası/yaramın/izi/izim/izinden/dikişler*/kesik/kesiğ*",
  numbFoot: "ayağım*/ayağın*/bacağımı/bacağını/parmaklarımı/parmaklarını … hissetm*/hissedem*/oynatam* | ayağım/ayağı/ayaklarım … uyuş*/hissiz | ayak parmak* … uyuş*/hissetm*/hissedem*/oynatam*",
  wound: "@woundIs … akıyor/sıvı/akıntı*/sızıyor/irin/iltihap/iltihaplı/iltihaplandı/iltihaplanıyor/iltihaplanmış/açıldı/açılmış/kanıyor/kokuyor/enfeksiyon* | irin geliyor | @woundIs … kıpkırmızı/kokulu | kokulu … su/sıvı/akıntı | irin | @woundIs … patla*/sarı | @woundIs … akıntı*/irin*/iltihaplandı/iltihaplı/iltihap/cerahat*/kokuyor/açıldı*/açılmış/akıyor/sızıyor/sarı/yeşil/alev/yanıyor/kızar*/ateş | irin/cerahat/iltihap/akıntı … @woundIs | cerahat … geliyor/akıyor",
  hot: "sıcak/yanıyor*/ateş/alev",
  weeps: "akıntı*/irin*/iltihap*/cerahat*/koku*/kokuyor*/akıyor*/sızıyor*/açıldı/açılmış/ıslak/patladı",
  staysNumb: "bacağ*/ayağ*/bacak* … hâlâ/yine/tekrar/halen … uyuş*/hissiz/güçsüz/tutmuyor/zayıf | hâlâ/yine/tekrar/halen … uyuş*/hissiz … bacağ*/ayağ* | bacağ*/ayağ* … hissetmiyor*/hissedemiyor*/oynatamıyor*/kımıldatamıyor*",
  injection: "iğne*/epidural*/spinal*/anestezi*/uyuşturma*/blok/bloğu*",
  notWornOff: "iğne*/epidural*/spinal*/anestezi*/uyuşturma* … geçmedi/geçmiyor/çıkmadı/bitmedi",
  shivering: `
    titreme*/titremem/titremesi … durmuyor/geçmiyor/kesilmiyor/durduram* | durmadan/sürekli titriyorum/titriyor | titriyorum/titriyor … durmuyor/duramıyor* | ateş/ateşi/ateşim çok yüksek/düşük | çok yüksek/düşük ateş/ateşi/ateşim | ateş/ateşi/ateşim … 40/41/34/35 | 40/41 … ateş* | tir/tiril/tiril tir/titr*/tiril | zangır* | dişler* … çarp*/takır* | titreme* … durmuyor/duram*/şiddetli`,
  feverish: "ateş/ateşi/ateşim/ateşli/ateşlen*",
  chilled: "titriyor*/titreme*/titremem*/üşüyor*/üşüme*/donuyor* | ısınam*",
  fever: "ateş/ateşi/ateşim/titriyorum/titriyor/üşüme/titreme | 38/39/40 derece/1/2/3/4/5/6/7/8/9 | ateş*/hararet*/titre*/üşüme* | ateşi/ateşim 38/39/40 | hararet basti/bastı | yüksek ateş*",
  worse: "kötüleş*/arttı/artıyor/şiddetlendi | daha kötü/beter | gittikçe/giderek … kötü*/art*/fazla/@swollen",
  badHip: "kalça* … dayanılmaz/korkunç/feci/şiddetli | dayanılmaz/korkunç/feci/şiddetli … kalça*",
  cantPee: "idrar*/çiş*/çişimi/tuvaletimi … yapamıyor*/yapamadı*/yapmadı*/çıkmıyor/çıkm*/gelmiyor/edemi*/gitmiyor | işeyem*/işiyem* | küçük abdest* … çıkam*/yapam* | mesane* … patla*/dolu/sert/şiş* | tek damla … bile/idrar/gelmi*/yapam*/çıkm* | idrar tutukluğu oldu/var | çiş*/idrar*/çişi hiç gelmiyor*/çıkmıyor* | hiç çiş*/idrar* gelmiyor*/çıkmıyor*/yapam* | tuvalete … hiç … gelmiyor*",
  cantGo: "tuvalete … çıkam*/gidem* | tıkandı/tıkalı",
  nothingComes: "gelmiyor*/çıkmıyor* | tek damla | birkaç damla",
  fullBladder: "mesane*/idrar*/çiş*/işe* | karn*/karın/göbe* … sert/şiş*/taş/ağrı*/sızl*/gergin | karn*/karın … davul",
  knee: "diz/dizim/dizi/dizimi/dizini/dizimin/dizinin",
  locks: "@knee … kilitlendi/kilitleniyor/kilitli/boşaldı/boşalıyor/takıldı",
  cantMove: "bükem*/kıvıram*/oynatam*/kımıldatam*/ettirem*/uzatam*",
  badKnee: "@knee … dayanılmaz/korkunç/feci/şiddetli | dayanılmaz/korkunç/feci/şiddetli … @knee",
  unsure: "999/112/ambulans*/acil* … bilmiyor*/arasam/arayayım/aramalı/çağırmalı/çağırsam/çağırayım/gitmeli",
};
const names = {
  ambulance: "ambulans gerekmesi", numbLeg: "iğneden sonra uyuşuk ya da güçsüz kalan bacak", numbFoot: "ameliyattan sonra hissedilmeyen ayak ya da bacak", vomitBlood: "kan kusma", shivering: "durmayan titreme ya da çok yüksek veya çok düşük vücut ısısı",
  notWoken: "uyandırılamayan biri", noBreath: "nefes almayan biri", chest: "göğüs ağrısı", breath: "nefes almada zorluk", attack: "inme ya da kalp krizi", throat: "şişen dudak, dil ya da boğaz",
  confusion: "bilinç bulanıklığı ya da konuşma bozukluğu", faint: "bayılma", colour: "mavi, gri ya da soluk cilt veya dudak", rash: "basınca solmayan lekeler",
  heart: "çok hızlı kalp atışı", overdose: "aşırı doz ilaç", pouring: "şiddetli ya da durmayan kanama", hipOut: "yerinden çıkmış olabilecek kalça", fall: "kötü bir düşme", die: "ölme isteği", harm: "kendine zarar verme düşüncesi",
  despair: "artık devam edememe duygusu", legAfterFall: "düştükten sonra üzerine basılamayan bacak", legTurned: "birden kısalmış, eğrilmiş ya da dönmüş görünen bacak", hipCantStand: "birden üzerine basılamayan kalça", wrong: "ciddi bir sorun",
  headOnThinners: "kan sulandırıcı kullanırken başını çarpma", bleeding: "birinin görmesi gereken bir kanama", coughingBlood: "kan öksürme", clot: "olası bir kan pıhtısı", leg: "şişmiş ya da ağrıyan bacak",
  wound: "akan ya da açılan yara", hotJoint: "sıcak ve şişmiş eklem", chills: "titremeyle birlikte ateş", fever: "ameliyattan sonra ateş", newHipPain: "yeni kalçada ani ve çok şiddetli ağrı", suddenPain: "kalçada ani ve çok şiddetli ağrı", worse: "ameliyattan sonra artan ağrı ya da şişlik",
  cantPee: "idrar yapamama", knee: "kilitlenen ya da taşımayan diz", hurtInFall: "ameliyattan sonra düşme", unsure: "999'u arayıp aramama kararsızlığı",
  legCantStand: "birden üzerine basılamayan bacak", // not read yet
  coldLeg: "birdenbire soğuk, soluk ya da uyuşuk olan bir bacak ya da ayak", // not read yet
};
const say = {
  start: "Yazdığınız belirti: {sign}. Bu şu anda oluyorsa",
  999: "999'u arayın.", "999 or A&E": "999'u arayın ya da acil servise (A&E) gidin. Arabayı kendiniz kullanmayın.",
  111: "gece ya da gündüz 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.", "111 or GP": "aile hekiminizden (GP) acil randevu isteyin ya da 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.",
  overdose: "999'u arayın ya da acil servise (A&E) gidin. Arabayı kendiniz kullanmayın. Kendinizi iyi hissediyorsanız ve yalnızca bilgi almak istiyorsanız 111'i arayın.",
  suddenPain: "ve kalçanız yeniyse 999'u arayın ya da acil servise (A&E) gidin. Kalçanız yeni değilse aile hekiminizden (GP) acil randevu isteyin ya da 111'i arayın.",
  end: "Bu sayfaya daha sonra dönebilirsiniz. Birleşik Krallık dışındaysanız bulunduğunuz ülkenin acil durum numarasını arayın.", // written by an AI, checked by another one, no person has read it
  alone: "Yazdıklarınızda şu var: {sign}. Lütfen bu durumda yalnız kalmayın. Şu anda kötü bir şey olma ihtimali varsa hemen 999'u arayın. Ayrıca Samaritans'ı 116 123'ten gece gündüz ücretsiz arayabilirsiniz. Ya da 111'i arayıp ruh sağlığı (mental health) seçeneğini seçebilirsiniz.", // written by an AI, checked by another one, no person has read it
  legCantStand: "ve kalçanız yeniyse 999'u arayın ya da acil servise (A&E) gidin. Dizinizse 111'i arayın.", // not read yet
};
export default { words, short, names, say };
