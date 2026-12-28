// Signs that need help now, as people write them in Turkish. See en.js.
// Turkish says "not", "if" and "I fear" after the word, so noAfter does what other lines do elsewhere.
// Without its dots "ölüyorum" (I am dying) is "oluyorum" (I am having), so it becomes "ömekteyim" before it is read.
const short = [["lüyorum", "mekteyim"]];
const words = {
  who: "annem/babam/eşim/kocam/karım/anneannem/babaannem/dedem/ablam/abim/kardeşim/komşum/arkadaşım/halam/teyzem | kızım/oğlum/amcam/dayım/kuzenim/kayınvalidem/kayınpederim/yengem/eniştem/baldızım/gelinim/damadım/annesi/babası",
  pills: "hap*/ilaç*/ilac*/kesici*/tablet*/parasetamol*/morfin*",
  aches: "ağrı/ağrıs*/ağrım/ağrımı/ağrımın/ağrıma/ağrımaya/ağrıması/ağrımdan/ağrıy*/ağrıl*/ağrıd*/ağrır*/ağrın*/sancı*",
  swollen: "şiş/şişti/şişmiş*/şişme*/şişiyor*/şişlik*/şişkin*/şişliğ*/şişip/şişen/şişince/şişer",
  stroke: "inme/felç | kalp krizi | beyin kanaması",
  honest: "açıkçası | açık konuşmak/söylemek gerekirse | dürüst/samimi olmak gerekirse | doğruyu/doğrusunu söylemek gerekirse | doğrusu | ne yalan söyleyeyim | dürüstçe/valla/vallahi",
  idioms: `
    beni öldürüyor/öldürecek/öldürdü | kalbim/kalbimi/kalbi kırık/kırıldı/kırıyor/kırdı/kırar | temiz/açık hava* | çok/buna/fikre/size bayıldım | *dan/*den/*tan/*ten/için ölüyorum/ömekteyim/ölüyor/ölürüm/öldüm/öldü/ölebilirim | ölüyorum/ömekteyim *dan/*den/*tan/*ten | nefes kesen/kesici*
    sıcaktan/gülmekten/işten/işlerden/kokudan boğuluyor* | yalnız/tek/evinde/evde/burada/böyle/orada/ağrıyla/ağrısıyla/ağrılarla/yakın/yakınında/yanında/birlikte/uzak/uzakta/normal/onsuz/onlarla/onunla/köyde/şehirde/huzurevinde … yaşamak | @stroke riski/ihtimali/olasılığı/riskini/ihtimalini
    kaç kişi/kişide/hasta/hastada/insan … @stroke geçir* | kaç kişi/kişide/hasta/hastada/insan … @stroke | kendimi/kendini … kanepeye/koltuğa/yatağa/dışarı/bahçeye/sokağa … at* | ölmek/ölmeyi … sürgü*/bez*/sonda* | gülmekten/sevinçten/heyecandan/ağlamaktan nefesim/nefessiz/nefesimiz`,
  quiet: `
    uzun/çok/fazla/uzağa/iyi/rahat … yürüyemiyor*/duramıyor* | uzun/fazla/iyi/rahat … basamıyor* | sandalyeden/koltuktan/yataktan/kanepeden … kalkamıyor* | doktor*/hastane* … konuşamıyor*
    kan kaybeder*/kaybedilir/kaybedecek*/tahlil*/testi/verdim/aldılar/bağış* | kanar mı* | ne zaman … 999/112/ambulans*/acil* | ameliyatta … kan | ameliyat sırasında … kan | ne zaman … ambulans | eve … ambulans | ambulans … eve | acil durum nedir | yere otur* | yerdeyken
    narkoz* uyan* | narkoz* … uyanmaz*/uyanamaz*/uyanamam*/uyanmam* | uyanamamaktan | kan görünce/gördüğümde/görmek/görmeye | sırasında/ortasında … uyan* | ölüyor … bakabil*/bakmak | pedala/debriyaja/frene/gaza/basamağa … basamıyor* | kilo … veremiyor* | az kalsın/daha bayıl* | neredeyse bayıl*`,
  no: "ne … ne de | ne … ne | hiç/hiçbir",
  noAfter: "yok/yoktu/değil/değildi/olmadı/istemiyor*/istemem/hissetmiyor*/yaşamadım | hiç yok",
  asksAfter: "riski/ihtimali/olur/olursa/*arsa/*irse/önlemek/önlenir/önlenebilir | nasıl önlenir/önlerim/önleyebilirim | vermekten korkuyor*",
  turn: "ama/ve/çünkü/şimdi/artık",
  goesOn: "çünkü",
  between: "de/da/bir/benim/onun/çok/ciddi/şiddetli/ağır/öyle/böyle/bile",
  or: "ne de/ne",
  wonders: "bilmiyor*/neden/niye/niçin/acaba/anlamıyor*",
  longAgo: "yıl/sene/yıllar önce | geçen yıl/sene/yaz/kış/bahar | 199*/200*/201*/202* | eskiden/çocukken/gençken",
  past: "@longAgo | küçükken/hamileyken/doğuştan",
  lately: "geçen ay | ay/aylar önce",
  dated: "ameliyat*/protez* | yeni diz*/kalça*",
  asks: "kaç",
  maybe: "eğer/ya/acaba",
  atOnce: "aniden/birden/birdenbire/ansızın/demin | bir anda | az önce/önceden | iyiydi",
  onset: "@atOnce | dünden/bugünden/sabahtan/akşamdan/geceden/sabahından/akşamından/gecesinden beri",
  sudden: "@onset | bugün*/dün/dünden | bu sabah*/gece*/akşam*",
  woke: "uyandı*/uyandığ*/kalktığ*/uyanınca",
  usual: "hep/bazen/genelde/genellikle/yıllardır/aylardır | her zaman/gün/sabah/gece/akşam | sık sık | günler/geceler/zamanlar",
  operated: "ameliyattan/ameliyatından beri | ameliyat oldum/oldu/olalı/olmuştu | gün/hafta önce ameliyat | yeni kalçam/kalçası/dizim/dizi/protezi/protezim | protezde/protezimde … ağrı | hastaneden | diz*/kalça*/protez* takıl* | yeni kalça* | kalçam/dizim değişti | ameliyatı/ameliyatım *ydi/*ydı | ameliyatı oldum/oldu",
  after: "ameliyattan/ameliyatından/ameliyat/protezden sonra/sonrası", others: "kaç/kaçı/kaçta/yüzde/nasıl | başkaları*/diğer*/insanlar*/hastalar*/kişi*/yaşındakiler*/çoğu* | şans*/ihtimal*/olasılı*/umut/deneyim*/oran*/sonuçlar* | ne bekle*/anlat*/kadar/diyor | *ebilir/*abilir/*ebilecek/*abilecek/*ebiliyor/*abiliyor/eder/düzelir/düzeliyor/iyileşir/iyileşiyor/değişir/değişiyor/oluyor/olur/uyunur/binilir/geçer miyim/mi/mu/mı/muyum | daha iyi | genelde/genellikle/fayda*/başarı/değer | yaşımda/yaşında biri", mine: "ameliyatım*/yeni kalçam/kalçası/protezim/dizim/ameliyattan | ağrı/oldum/oldu/olalı/olmuştu/beri/önce/geçen/hastaneden/takıldı*",
  dementia: "demans/bunama/alzheimer*",

  noBreath: "nefes almıyor/almaz | nefes almayı bıraktı/kesti | nefesi/solunumu/kalbi durdu/durmuş | nefes alıp vermiyor | nabzı/nabız yok/atmıyor | nabzını … alamıyor*/bulamıyor*/hissedem* | solunum/solunumu yok | kalp masajı",
  badBreath: "düzgün/iyi/rahat/doğru/normal/tam/derin/kolay/hızlı nefes",
  chest: `
    göğs*/göğüs … @aches/sıkış*/baskı*/ağırlık/acıyor/bant/kemer/yanıyor/yanma*/batıyor/batma*/saplan* | kaburga* … sıkış*/baskı*/ağırlık/bant | @aches … sol kol* | @aches … kol* … çene* | @aches … çene* … kol*`,
  upperBack: "kürek* … @aches | sırtımın/sırtının üst* … @aches",
  breath: `
    zor nefes | nefes/soluk … alam*/darlığı/daral*/zor/zorlan*/zorluk*/zorlaş*/zorluyor* | nefesim/nefesi … daral* | hızlı … nefes/soluyor | nefes … hızlı | düzgün/iyi/rahat/normal nefes almıyor* | tıkandım/tıkandı/tıkanıyorum | hava alamıyor* | yatınca/uzanınca/gece … boğuluyor* | boğuluyor* … yatınca/uzanınca`,
  outOfBreath: "@veryBreathless | nefes nefese/nefeseyim/nefeseyiz | soluk soluğa | nefes*/soluğum daralıyor",
  wasBreathless: "@outOfBreath | nefesim/nefesi/soluğum/soluğu … yetmedi/daraldı/tıkandı",
  hadToStop: "oturmak/durmak/dinlenmek/uzanmak/yatmak/tutunmak zorunda kaldı* | oturmam/durmam/dinlenmem/uzanmam/oturması/durması gerekti | mola vermek zorunda kaldı* | çıkamadı*/gidemedi* | devam edemedi* | yarı yolda durdum/kaldım/kaldı",
  veryBreathless: "nefesim/nefesi/soluğum … kesil*/yetmiyor | boğuluyor* | hava yetmiyor | nefessiz kal*",
  effort: "merdiven*/yokuş*/yürü*/tırman*/koşu*/koşar*/dans*/bahçe*/spor*/egzersiz*/bisiklet*/alışveriş*/sıcak*/çıkarken/çıkınca | sigara*",
  attack: `
    @stroke geçiriyor* | @stroke … galiba/sanırım/belki | galiba/sanırım/belki … @stroke | bugün/dün/az/sabah … @stroke geçirdi* | @stroke geçirdi* bugün/dün | @stroke gibi | @stroke mi/mı/mu | @stroke belirti* | kalbi/kalbim … fena/sıkıştı/sıkışıyor/tekledi`,
  face: "ağzı/ağız/yüzü/yüzünün/suratı/dudağı … kaydı/kaymış/çarpıldı/çarpılmış/çarpık/sarktı/sarkıyor/eğri/eğildi | vücud*/yüz*/beden* … yarısı/tarafı … uyuş*/hissetm*/hissedem*/tutmuyor | bir tarafım/tarafı … uyuş*/tutmuyor | yüz*/ağz* … tarafı/yarısı … düştü/düşük/sarktı/kaydı",
  limp: `kolum/kolu/kolunu/kolumu/elim/eli/elini/elimi/tarafı/tarafım/tarafını … tutmuyor/tutmaz/uyuştu/uyuşuk/uyuşmuş/oynatam*/kaldıram*/hissetm*/hissedem*/kımıldatam*
    çift/bulanık görüyor* | göremiyor*/görmüyor* | kelime* … bulamıyor*/gelmiyor | gözüm/gözü/gözümle … görmüyor*/göremiyor*`,
  throat: "dudak*/dudağ*/dili/dilim/boğaz*/ağz* … @swollen/kapanıyor | boğazım/boğazı … tıkanıyor/kapandı/daraldı/daralıyor",
  slurred: "konuşma* … bozuk/bozuldu/anlaşılm*/kaydı | peltek … konuşuyor | peltekleş* | dili dolan* | konuşamıyor* | konuşma* … peltek*",
  nonsense: "nerede/nerde/ne olduğunu/dediğini bilmiyor | beni/bizi tanımıyor/tanıyamıyor | saçmala*/sayıkl* | saçma … konuşuyor",
  confused: "kafası … karışık/karıştı | bilinci bulanık/bulanıklaştı | garip/tuhaf … konuşuyor",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "uyanmıyor/uyandıramıyor*/uyandıramadı* | uyandırmaya çalış* | uyandırmak … mümkün değil | uyandırmak imkansız | tepki vermiyor/veremiyor | tepkisiz | @who … cevap/yanıt vermiyor | bana/bize cevap/yanıt vermiyor | gözlerini/gözünü açmıyor | kendine gelemiyor/gelmiyor | hiçbir şey … uyandırmıyor | uyandırmayı başaram* | konuştuğumda/konuşunca/seslendiğimde/seslenince/sarsınca/dokununca … cevap/yanıt/tepki vermiyor | uyandırmak … zor | zor/güçlükle … uyandır* | güçlükle … uyanıyor | saniyeliğine uyan*",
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
    bayıldı/bayıldım/bayılmış/bayılıyor/bayılacak/baygın | gözüm/gözleri* karar* | bilincini/kendini kaybetti | kendinden geçti | bilinci kapalı/gitti/yok
    yığıldı | yığılıver*/fenalaştı | fenalık geldi/geçir* | kireç gibi | yığılıp`,
  colour: "dudak*/dudağ*/yüzü/parmak* … mor/morardı/morarmış/mavi*/gri*/soluk/solgun/bembeyaz | cild*/teni … gri*/soluk/solgun/bembeyaz | rengi … attı/soldu/kaçtı | kül gibi",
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
    aşırı doz* | fazla … @pills … @took | @pills … fazla … @took | bütün/tüm/koca … kutu*/şişe*/paket* … @took | kutu*/şişe*/paket* … hepsini/tamamını … @took | bütün/tüm … @pills … yuttu*/yutmuş | @pills … hepsini/tamamını/tümünü … yuttu*/yutmuş | avuç/kutu/şişe … @pills … @took
    hepsini/tamamını yuttu*/yutmuş | hepsini/tamamını … birden/anda/seferde … @took | ölmek/öldürmek … kaç … @pills | kaç … @pills … öldürür/ölünür/ölürüm`,
  allPills: "bütün/tüm hap*/ilaç*/ilac* @took | hap*/ilaç*/ilac* hepsini/tamamını/tümünü @took | hepsini @took",
  manyPills: "@many … @pills … @took",
  overDays: "bu hafta/ay | haftada/ayda/günde/haftalık/günlük | hafta/ay/gün boyunca | her gün/hafta",
  pouring: `çok/fena/oluk/şiddetli … kanıyor | çok kan … kaybetti*/kaybediyor*/geliyor/aktı/akıyor/var | her yer/yeri/taraf/tarafı kan | her yer/yeri/taraf/tarafı kan içinde | kan … fışkırıyor/boşanıyor/gölü
    kan içinde/revan | ağır/şiddetli/büyük kanama* | @blood … durmuyor/durmadı/durduram*/kesilmiyor/dinmiyor | durmadan … kanıyor | kan … sırılsıklam | kanla … sırılsıklam/ıslandı`,
  blood: "kan/kanı/kanıyor/kanama/kanaması/kanamam/kanamayı/kanamasını",
  nonstop: "durmuyor/durmadı/durmadan/durduram*/kesilmiyor/dinmiyor",
  fall: "düştü/düştüm/düşmüş/düştükten/düşüp/kaydı/kaydım | yerde kaldı/yatıyor | kapaklandı*/yuvarlandı*/devrildi*/serildi* | yerdeyim/yerdeyiz | yerde … yatıyorum/yatıyor/kaldım/kaldı",
  cantGetUp: "kalkamıyor*/kalkamadı*/kaldıramıyor* | yerde yatıyor/kaldı | doğrulam*/toparlanam*",
  cantStand: "@noWeight | yürüyemiyor*/duramıyor*/oynatamıyor*/basamıyor*/veremiyor* | ayağa kalkamıyor*",
  noWeight: "basamıyor* | yük/ağırlık/üstüne/üzerine … veremiyor* | taşımıyor | ayağ*/bacağ* … yere koyamıyor*",
  hurtHead: "başını/başımı/kafasını/kafamı/boyn* … çarp*/vur*/@aches/incit*/kanıyor",
  story: "röntgen*",
  numb: "uyuş*/karınca* | bacağımı/bacağını/ayağımı/ayağını … hissetm*/hissedem*",
  hip: "kalça*/protez*",
  badPain: "çok/korkunç/dayanılmaz/feci/şiddetli/fena/müthiş/aşırı/kötü … ağrı*/sancı*/acıyor/acısı/acı",
  hipOut: "kalça*/protez* … yerinden … çıktı/çıkmış/oynadı | kalça*/protez* çıktı/çıkmış/fırladı | kalça*/protez* … oynadı/çıktı/fırladı yerinden",
  pop: "çatır*/çıtır*/çıtladı | ses geldi/çıktı/duydum/duyuldu | çat/çıt/tak dedi/etti/diye/sesi",
  odd: "tuhaf/garip/oynadı/çıktı/gitti",
  bent: "bacağ*/dizim/dizi/ayağ* … eğri/eğrildi/eğilmiş/büküldü/bükülmüş/çarpık/yamuk/yamuldu/yamulmuş/biçimsiz | bacağ*/dizim/dizi/ayağ* … şekli bozul*",
  injury: "kaza/kazada/kazadan/yaralan*/çarptı",
  bentWrong: "dizim/dizi/bacağ*/ayağ* … ters döndü/dönmüş/bükül*",
  slightly: "biraz/azıcık/hafif/hafifçe",
  legTurned: "@shorter | @turned",
  shorter: "bacağ*/ayağ* … kısa*",
  turned: "bacağ*/ayağ* … dönük/dönmüş/döndü/yamuk",
  cantMoveIt: "bacağ*/kalça* … oynatam*/kımıldatam* | hareket ettirem*",
  dyingAlone: "ölüyorum | ben ölüyorum",
  dying: "ömekteyim | galiba/sanırım/edin/imdat oluyorum | galiba/sanırım ölüyor/öleceğim/öleceğiz | @who ölüyor | @who ölmek üzere | ölüyor yardım/imdat | can çekişiyor",
  ambulance: `
    ambulans … lazım/gönderin/gönderir/çağırın/çağırır/istiyorum/yollayın/gerekiyor/gelsin | ambulans gerek | acil/hemen ambulans | 112'yi/999'u arayın
    acil bir durum | acil durum var`,
  badlyWrong: "ters giden … şey | ciddi bir şey/sorun | bir terslik | annem/babam/eşim/kocam/karım … hiç iyi değil | durumu … kötü",
  unwell: "kötü/halsiz/bulanıyor/dönüyor/kusuyor*/kustu*",
  die: `
    ölmek istiyor* | yaşamak istemiyor* | intihar* | kendimi/kendini öldür*/asacağ*/asmak/asmayı | kendimi/kendini … pencere*/balkon*/köprü*/camdan/çatı*/kat* … at* | kendimi/kendini … tren*/araba*/kamyon*/metro*/otobüs* … altına/önüne … at* | canıma/canına kıy* | hayatıma/hayatına son | her şeye son ver*
    keşke ölsem | ölsem … kurtulsam/daha | ölmeyi … tercih/istiyor*/düşün*/yeğlerim | ölmek … daha iyi | yaşamanın/hayatın … anlamı yok/kalmadı/var/ne | ne anlamı var yaşamanın/hayatın | hayattan/yaşamaktan bıktım/usandım/yoruldum/bıktı
    yaşamak için … sebe*/neden*/nedenim yok/kalmadı | balkondan/pencereden/camdan/köprüden/çatıdan … atla*/atay*/ataca*/atıca*/atar*/atas*/atmak | artık burada olmak istemiyor* | veda mektubu`,
  noWaking: "bir daha uyanmamak/uyanmasam/uyanmasaydım/uyanmayayım | hiç uyanmamak/uyanmasam/uyanmasaydım/uyanmayayım | bir daha uyanmak istemiyor* | hiç uyanmak istemiyor*",
  noPoint: "hiçbir şeyin … anlamı yok/kalmadı | bir anlam göremiyor*/bulamıyor* | kalkmanın/uyanmanın/yaşamanın/yaşamamın/devam/etmenin … anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/ne | ne anlamı var/kaldı artık | artık ne anlamı var/kaldı",
  ofWhat: "erken/sıra*/diyet*/egzersiz*/tedavi*/ilaç*/ilac*/fizik/röntgen*",
  wantsNoWaking: "bir daha/hiç/asla uyanmak istemiyor*",
  anaesthetic: "narkoz*/ameliyat*/anestezi*",
  wakeWith: "geceleri/ağrıdan/ağrıyla/ağrılarla/acıdan bir daha uyan* | geceleri/ağrıdan/ağrıyla/ağrılarla/acıdan hiç/artık uyan* | sırasında/ortasında … uyan*",
  harm: "kendimi/kendini … bilerek/kasten … kes*/yarala* | bilerek/kasten … kes*/yarala* | bilek*/bileğ* … kes* | jilet* … kol*/bileğ*/bilek*",
  hurtsSelf: "kendime/kendine … zarar veriyor*/vermek/vermeyi/verme/vereceğ*/verir*/verebilirim/veresim/verdim/verdi | kendimi/kendini kes*/yarala* | kendime/kendine bir şey yap*",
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
  soreLeg: "bacağ*/bacak*/baldır* … ağrı*/@swollen/kızar*/sıcak",
  leg: "baldır* … @swollen/kızar*/sıcak/sert | dün/dünden … baldır* … @aches | bir/tek bacağım/bacağı … @swollen/kalın | bacağ*/bacak* … @swollen … ağrıyor/kızar*/sıcak | bacağ*/bacak* … kızar*/kırmızı/kıpkırmızı … sert/ağrıyor/sıcak/@swollen | dizimin/dizinin altı … @swollen",
  throbs: "kramp*/zonklu*/zonkla* … baldır*/bacağ*/bacak* | baldır*/bacağ*/bacak* … kramp*/zonklu*",
  hotJoint: "kalça* … @swollen … sıcak/kırmızı/kızar* | kalça* … sıcak/kırmızı/kızar* … @swollen",
  swollenJoint: "dizim/dizi/kalçam/kalçası … @swollen/kızar*/kırmızı/sıcak",
  woundIs: "yara/yaram/yaradan/yaramdan/yarası/yaranın/yarasından/dikiş*/pansuman*/sargı*/kesikten/kesiğim/kesiği/bandaj*",
  numbFoot: "ayağım*/ayağın*/bacağımı/bacağını/parmaklarımı/parmaklarını … hissetm*/hissedem*/oynatam* | ayağım/ayağı/ayaklarım … uyuş*/hissiz | ayak parmak* … uyuş*/hissetm*/hissedem*/oynatam*",
  wound: "@woundIs … akıyor/sıvı/akıntı*/sızıyor/irin/iltihap/iltihaplı/iltihaplandı/iltihaplanıyor/iltihaplanmış/açıldı/açılmış/kanıyor/kokuyor/enfeksiyon* | irin geliyor | @woundIs … kıpkırmızı/kokulu | kokulu … su/sıvı/akıntı | irin | @woundIs … patla*/sarı",
  staysNumb: "bacağ*/ayağ*/bacak* … hâlâ/yine/tekrar/halen … uyuş*/hissiz/güçsüz/tutmuyor/zayıf | hâlâ/yine/tekrar/halen … uyuş*/hissiz … bacağ*/ayağ* | bacağ*/ayağ* … hissetmiyor*/hissedemiyor*/oynatamıyor*/kımıldatamıyor*",
  injection: "iğne*/epidural*/spinal*/anestezi*/uyuşturma*/blok/bloğu*",
  notWornOff: "iğne*/epidural*/spinal*/anestezi*/uyuşturma* … geçmedi/geçmiyor/çıkmadı/bitmedi",
  shivering: `
    titreme*/titremem/titremesi … durmuyor/geçmiyor/kesilmiyor/durduram* | durmadan/sürekli titriyorum/titriyor | titriyorum/titriyor … durmuyor/duramıyor*
    ateş/ateşi/ateşim çok yüksek/düşük | çok yüksek/düşük ateş/ateşi/ateşim | ateş/ateşi/ateşim … 40/41/34/35 | 40/41 … ateş*`,
  feverish: "ateş/ateşi/ateşim/ateşli/ateşlen*",
  chilled: "titriyor*/titreme*/titremem*/üşüyor*/üşüme*/donuyor* | ısınam*",
  fever: "ateş/ateşi/ateşim/titriyorum/titriyor/üşüme/titreme | 38/39/40 derece/1/2/3/4/5/6/7/8/9",
  worse: "kötüleş*/arttı/artıyor/şiddetlendi | daha kötü/beter | gittikçe/giderek … kötü*/art*/fazla/@swollen",
  badHip: "kalça* … dayanılmaz/korkunç/feci/şiddetli | dayanılmaz/korkunç/feci/şiddetli … kalça*",
  cantPee: "idrar*/çiş* … yapamıyor*/edemiyor*/çıkmıyor/gelmiyor/yapamadı* | işeyemiyor*",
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
};
const say = {
  start: "Yazdığınız belirti: {sign}. Bu şu anda oluyorsa",
  999: "999'u arayın.", "999 or A&E": "999'u arayın ya da acil servise (A&E) gidin. Arabayı kendiniz kullanmayın.",
  111: "gece ya da gündüz 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.", "111 or GP": "aile hekiminizden (GP) acil randevu isteyin ya da 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.",
  overdose: "999'u arayın ya da acil servise (A&E) gidin. Arabayı kendiniz kullanmayın. Kendinizi iyi hissediyorsanız ve yalnızca bilgi almak istiyorsanız 111'i arayın.",
  suddenPain: "ve kalçanız yeniyse 999'u arayın ya da acil servise (A&E) gidin. Kalçanız yeni değilse aile hekiminizden (GP) acil randevu isteyin ya da 111'i arayın.",
  end: "Bu sayfa bekleyebilir. Birleşik Krallık dışındaysanız kendi acil numaranızı arayın.",
  alone: "Yazdıklarınızda şu var: {sign}. Lütfen bununla yalnız kalmayın. Şu anda bir şey olabilecekse hemen 999'u arayın. Samaritans'ı da 116 123'ten arayabilirsiniz, ücretsizdir ve gece gündüz açıktır. Ya da 111'i arayıp ruh sağlığı seçeneğini (mental health) seçin.",
  legCantStand: "ve kalçanız yeniyse 999'u arayın ya da acil servise (A&E) gidin. Dizinizse 111'i arayın.", // not read yet
};
export default { words, short, names, say };
