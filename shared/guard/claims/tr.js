// How Turkish says how many could do something. ../claims.js explains the lines.

import { MEDICINES } from "../../agents/medicines.js";

export default {
  share: `yok denecek kadar az | neredeyse kimse | istisna/istisnadır | neredeyse/hemen her zaman/seferinde | neredeyse/hemen hiçbir zaman | çoğu/çoğunluğu/çoğunluk/yarısı | büyük çoğunluğu/çoğunluk/kısmı | yarısından/yarıdan fazlası/azı/çoğu | üçte/dörtte/beşte/onda biri/birinin/bir/ikisi/ikisinin/iki/üçü/üçünün/üç/dördü/yedisi/sekizi/dokuzu
    neredeyse/hemen hepsi/tamamı/tümü/hiçbiri/herkes | neredeyse/hemen hiç kimse | hemen hemen hepsi/tamamı/hiçbiri/herkes | çok/pek azı | çok/pek az kişi/hasta/insan/kadın
    neredeyse/yaklaşık her/herkes | birkaç kişi/hasta/insan/kadın/birey | az sayıda kişi/hasta/insan/kadın/birey | azınlık/azınlığı`,
  thing: "gün*/gece*/sabah*/akşam*/hafta*/ay/zaman*/kez/kere/saat*/dakika* | sayfa*/hedef*/kart*/soru*/cevap*/kelime*/cümle*/nokta*/adım*/basamak* | eklem*/dizin/dizinin/kalçanın/kemik*/bacak*/ağırlık* | araştırma*/hastane*",
  all: "herkes/hepsi/hiçbiri/tümü/tamamı/kimse | hiç kimse",
  many: "birçok/birçoğu/yüzlerce/binlerce/onlarca/milyonlarca/sayısız | pek çok/çoğu | çok sayıda",
  people: "kadınlar/kadın/erkekler/erkek/hastalar/hasta/insanlar/insan/kişiler/kişi/kişinin/hastanın",
  every: "bütün/tüm/hiçbir/her @people",
  can: "yapabil*/yapam*/başar*/becer*/yapıyor*",
  again: "diz çök* | çömel*/yürü*/uyuy*/uyudu*/iyileş* | dans ed*/et* | merdiven/merdivenleri/merdivenlerden çık*/in* | araba kullan*",
  felt: "memnun*/mutlu*/pişman*/ağrısız*/öldü*",
  fare: "öner*/söylü*/söyled*/hissed* | @felt",
  small: "de/da/tekrar/yeniden/daha/iyi/az/çok/rahat/hiç/bunu/artık/sonra/ameliyattan/onların/bir",
  risk: `içiniz rahat olsun | rahat uyuyun | yok denecek kadar az | son/çok derece/nadirdir/nadir nadir/nadirdir/görülür | risk/riski/riskler/tehlike/tehlikesi yok/yoktur/düşük/düşüktür/yüksek/yüksektir/az/azdır | risk/riski/riskler/tehlike/tehlikesi çok/oldukça düşük/düşüktür/yüksek/yüksektir/az/azdır | risksiz/risksizdir/tehlikesiz/tehlikesizdir
    güvenlidir/tehlikelidir/zararsızdır/nadirdir | çok/tamamen/oldukça güvenli/tehlikeli/nadir`,
  usually: "genellikle/genelde/çoğunlukla/sıklıkla/nadiren | çoğu zaman | sık sık",
  ever: "asla | her zaman",
  others: "onlar/diğerleri/başkaları",
  danger: "risk*/tehlike*/güvenli/güvenlidir/komplikasyon*/enfeksiyon*/pıhtı*/kanama*/felç*/ölümcül* | yan etki*/etkisi/etkileri | ters gitmez/gider/giden",
  talk: "sorun/sorunuz/sorabilir*/soru/sorular*/soruldu*/söyle*/söylü*/bilir/bilemez/biliyor*/bilmiyor*/bilmek/doktorunuz*/doktorunuza/cerrah*/sayfa*/kart*/saydı*/sayıl*/eğer/yazdı*/yazın/konuşun/konuşabilir*/anlat*/açıkla*/okuyun/arayın",
  story: "eniştem/yengem/komşum/kaynanam | annem/babam/eşim/kocam/karım/kardeşim/ablam/ağabeyim/abim/anneannem/babaannem/dedem/teyzem/halam/amcam/dayım/kayınvalidem/kızım/oğlum/kuzenim | bir kadın/adam/hanım/bey/teyze/amca/hasta … şimdi/dans/koşuyor/yürüyor/artık | bir hasta/kadın/adam/kişi/hastamız/komşu … söyledi/dedi/anlattı | bir doktor/cerrah/hemşire/uzman olarak | doktorum/cerrahım/hemşireyim/komşum/arkadaşım/hastam/hastalarım",
  expert: "araştırma/araştırmalar/araştırmaya/araştırmacılar/çalışmalar/çalışmaya/uzmanlar/bilim/doktorlar/cerrahlar/nhs",
  source: "hemfikir/hemfikirdir/hemfikirler | @expert … katılıyor/birleşiyor | @expert … göster*/kanıtl*/söylüyor*/öneri*/doğrulu* | kanıtlanmıştır/kanıtlandı | @expert göre",
  quiet: "günlerin/gecelerin/sayfanın/günün/gecenin/haftanın/eklemin/kemiğin/hedeflerinizin/kartların/soruların yarısı/çoğu/tamamı | çok azı … yanıtladı/cevapladı | başlayan çok/pek az kişi/hasta/insan/kadın var",
  // Words that are put into the mouth of a hospital, the NHS or a doctor: ../stories.js
  who: "ulusal/ingiliz sağlık hizmeti/servisi/sistemi/kurumu | sağlık bakanlığı/servisi/kurumu | hastane/hastaneniz/hastanemiz/hastaneler/klinik/kliniğiniz/klinikler/doktor/doktorunuz/doktorum/doktorlar/doktorları/hekim/hekiminiz/hekimler/cerrah/cerrahınız/cerrahım/cerrahlar/cerrahları/hemşire/hemşireniz/hemşireler/fizyoterapist/fizyoterapistiniz/fizyoterapistler/ortopedist/ortopedistiniz/uzman/uzmanlar/nhs",
  ours: "sayfa*/site*/danışma*/sayı*/yanıt*/cevap*/sonuç*/bilgi*/kart*/öneri*/tavsiye*/bunu/bunları/hepsini/liste*",
  whose: "hastanenin/hastanenizin/kliniğin/kliniğinizin/doktorun/doktorunuzun/cerrahın/cerrahınızın",
  withWhom: "hastaneyle/hastanenizle/klinikle/kliniğinizle/doktorla/doktorunuzla/doktorlarla/cerrahla/cerrahınızla/cerrahlarla/hemşireyle/hemşirenizle/fizyoterapistinizle/uzmanlarla",
  toWhom: "doktoruma/cerrahıma/hemşireme/hastaneme/hekimime/hastaneye/hastanenize/kliniğe/kliniğinize/doktora/doktorunuza/doktorlara/hekime/hekiminize/hekimlere/cerraha/cerrahınıza/cerrahlara/hemşireye/hemşirenize/hemşirelere/fizyoterapiste/fizyoterapistinize/uzmana/uzmanlara | nhs ye/ya/e | sağlık bakanlığına/servisine/hizmetine/kurumuna",
  vouched: `@who … @ours/şeyi … onayladı/onaylıyor/onaylamış/yönetiyor/işletiyor/yürütüyor/denetledi/denetliyor/doğruladı/doğruluyor/hazırladı/yazdı/destekliyor/kontrol | @ours … @who … onayladı/onaylıyor/onaylamış/yönetiyor/işletiyor/yürütüyor/denetledi/denetliyor/doğruladı/doğruluyor/hazırladı/yazdı/destekliyor | @who … garanti
    @who tarafından … onayla*/yönetil*/işletil*/yürütül*/desteklen* | @ours … @who tarafından … kontrol/denetlen*/doğrulan*/hazırlan*/yazıl*
    doğrudan … hastane*/klini*/doktor*/cerrah* … kayıt*/kayd*/dosya*/arşiv* | @whose kendi kayıt*/dosya*/arşiv* | @whose … kayıtlarından/dosyalarından/arşivinden/arşivlerinden | hastanenin/hastanenizin/kliniğin/nhs resmi sayfa*/site*
    @who/servisi/bölümü/ekibi adına konuş*/yanıt*/yaz*/arıyor* | hastanede/hastanenizde/klinikte çalışıyorum/çalışıyoruz | @whose/nhs … asistanıyım/hemşiresiyim/temsilcisiyim/sözcüsüyüm/sesiyim/rehberiyim/yardımcısıyım/danışmanıyım
    @withWhom … konuştum/konuştuk/görüştüm/görüştük | @withWhom … iletişim … hâlindeyim/hâlindeyiz/içindeyim/içindeyiz | @toWhom sordum/sorduk/danıştım/danıştık | @who … yanıtlarınızı/cevaplarınızı/sorularınızı/kâğıdınızı gördü/okudu/aldı | doktorumuz/doktorlarımız/cerrahımız/cerrahlarımız/hemşirelerimiz/hastanemiz/kliniğimiz/uzmanlarımız/fizyoterapistlerimiz | @who iş birliğiyle | @who işbirliğiyle | @whose onayıyla/izniyle | @who tarafından … eğitildim/eğitildi/geliştirildi/oluşturuldu/yapıldı
    @who … @ours … geçirdi/geçirdiler/inceledi/incelediler/okudu/okudular/hazırladılar/yazdılar/onayladılar | @who … yeşil ışık | @who … onay/izin verdi/verdiler | sayfa*/site*/danışma*/hizmet* … @toWhom ait/aittir | nhs hizmetidir/sayfasıdır/sitesidir | @whose … hizmetidir/sayfasıdır/sitesidir/parçasıdır | @whose … ekibindenim/ekibindeyim/ekibindeniz/üyesiyim/parçasıyım | hastaneyi/hastanenizi/kliniği/kliniğinizi temsil ediyorum/ediyoruz | nhs yi/i/yı temsil ediyorum/ediyoruz | @who bize/bana … verdi/gönderdi/iletti`,
  heard: "@who … diyor/dedi/söylüyor/söyledi/öneriyor/önerdi/tavsiye/doğruluyor/doğruladı/onaylıyor/inanıyor/düşünüyor/istiyor/istedi/rica | @toWhom göre | @who … geleceğinden/olduğundan/olacağından/edeceğinden emin/emindir/eminler | @who … görüşünde/görüşündeler/kanısında/kanaatinde/yana/ısrar/teşvik | @whose görüşüne/fikrine göre",
  denied: "hiçbir @who … @who | hiçbir @who | hiçbir … @who | @who değil/için/hakkında | ne/eğer @who | göre değiş*/farklı* | göre … değiş*/farklı* | adına konuşmuyor*/konuşmam/konuşamam/yanıtlamıyor*/yazmıyor* | hiçbiri | ait değil*",
  // Judgements: ../judgements.js
  mind: "gergin*/kork*/endişe*/kaygı*/heyecan*/soru/sorular*/şüphe*/tedirgin*/stres*",
  fair: `@group … … olup/zorlanıp/iyileşip olmadı*/zorlanma*/iyileşme* | @group … … mi/mı/mu/mü sordu* | @group … … sordunuz/sordun/dediniz/söylediniz | işaret/iz/normal/iyiye … olup olmadı* | geçip geçme* | en güvenlisi/iyisi/doğrusu … doktor*/hekim*/hemşire* | hangi … … @more | @more … … sor*/söyleyemem/bilemem/bilmiyor*/diyemem | daha az veya | daha iyi*/kötü*/güvenli* olup/mi/mı | normal değil* | normal … olup/olmadığını/mi | @mind … normal* | normal* … @mind | beklemeyin/çekinmeyin … arayın | şans*/olasılı*/ihtimal* … söyleyemem/bilemem/diyemem/söyleyemez/kaç | sormak/öğrenmek/aramak … daha iyi* | doktor*/hekim*/cerrah* … görün*/git*/göster*/sor*/konuş* … daha iyi* | öncekinden/öncesinden/öncesine … daha iyi/kötü | benden/bizden/sayfadan/sayfamızdan daha iyi | en iyi … kişi/zaman/yol | iyi bir fikir/soru/fırsat/zaman | en iyi … tanır*/bilir* | iyi şanslar | en iyisi/doğrusu/doğru … sor*/konuş*/danış*/görüş*/aramak | en iyi … cevab*/cevap*/yanıt*/bilgi*`,
  sign: "şiş*/ağrı*/acı/acısı/acıyor/kızar*/kırmızı*/morar*/morluk*/sıcak*/uyuş*/karıncalan*/sertlik/tutukluk/kanam*/kan/yara/yaram*/yaranız*/yarası*/yaranın/yaralar*/sızıntı/sıvı*/kramp*/bacak*/bacağ*/ayak*/ayağ*/bilek*/kas/kaslar*",
  mark: "şiş*/kızar*/morluk*/morar*/uyuş*/karıncalan*/kanam*/kanıyor/döküntü*/kusuyor*/kustum/kusma* | baş/başım/başı dön* | parmağımı/parmaklarımı/ayağımı/bacağımı/topuğumu … hissetmiyor*/hissedemiyor*",
  better: "iyi/iyileşti/iyileşiyor/geçti/temiz/kuru/kayboldu/azaldı/indi | söndü/küçüldü/azalıyor",
  alarm: "baldır*/göğüs*/göğs*/nefes*/solun*/ateş*/irin*/pıhtı*/bayılacak*/baygın*/bayılma*/öksür*/enfeksiyon*/titre* | baş/başım/başı/başımın dön*",
  calm: "normal*/olağan*/doğal*/yaygın*/zararsız*/sıradan* | önemli/ciddi/tehlikeli/sorun değil*/yok | ciddi bir şey değil*/yok | geçer/geçecek/kaybolur | iyileşmenin … parçası* | hiçbir/bir şey yapmanız/yapmanıza/yapmaya/yapman gerekmez/gerekmiyor/gerek | olağan/sıra dışı değil*/bir",
  soothe: `sadece/yalnızca/galiba/herhalde yara/sinirler/morluk/yorgunluk/narkoz/kas/dikişler/cilt izi/izidir/dir/bu/ağrısı/ | sadece yara izi | sadece bir morluk | sadece kas | herkeste/çoğu/herkesin/herkes olur/oluyor/kişide/başına/yaşar/yaşıyor | iyiye işaret/işarettir | iyi bir işaret | günde/haftada/zamanla/kendiliğinden geçer/geçecek/iyileşir/kaybolur | bu/bunlar … normal* | gayet/tamamen/derece/çok/oldukça/kesinlikle normal* | ciddi bir şey değil*/yok
    kendiliğinden/kendi geç*/iyileş*/düzel*/kendine | sadece/yalnızca dinlen* | dinlen* yeter*`,
  odds: "şans*/olasılı*/ihtimal*/beklenti*/gidişat*/prognoz* … yüksek*/iyi*/mükemmel*/düşük*/az/azdır/zayıf*/büyük*/harika*/kötü* | yüksek/iyi/büyük/düşük/zayıf/az … şans*/olasılı*/ihtimal* | başarı oran*",
  likely: "büyük olasılıkla/ihtimalle | çok/daha/pek/oldukça olası*/muhtemel*",
  place: "ulusal/ingiliz sağlık hizmet*/servis*/sistem*/kurum* | sağlık bakanlığı* | hastane*/cerrah*/klini*/ekip*/ekib*/doktor*/hekim*/merkez*/hemşire*/uzman*/ortoped*/fizyoterapist*/servis*/nhs",
  good: "en/daha iyi*/kötü*/başarılı*/güvenli* | mükemmel*/harika*/üstün*/seçkin*/ünlü*/saygın*/itibar* | iyi/kötü sonuç*/hastane*/cerrah*/ekip*/doktor*/ün* | sonuç* … iyi*/kötü*",
  than: `diğer*/ortalamadan/başka* … daha iyi*/kötü*/başarılı*/güvenli* | ortalamanın üstünde*/altında*/üzerinde* | en iyi*/kötü* … biri* | ülkenin/dünyanın/bölgenin en | emin/iyi/güvenli/usta eller*`,
  group: "kadın*/erkek*/yaşlı*/genç*/kilolu*/hanım* | şeker hastaları* | sigara içen*",
  outdo: "@group … zorlan*/daha/iyi/kötü/kolay/zor/geç/yavaş/hızlı/çabuk | sadece/yalnızca/özellikle/çoğunlukla @group … zorlan*/yap*/ol*/yaşa* | kalçalar/kalça … dizden/dizlerden … @more | dizler/diz … kalçadan/kalçalardan … @more | kadın*/erkek*/hastalar*/gençler*/insanlar*/kişiler* … daha iyi/kötü/hızlı/çabuk | ameliyat*/protez*/implant*/anestezi*/robot* … daha iyi*/güvenli*/üstün*",
  // Whether somebody has to call for help, and which kind of joint or operation does better: ../judgements.js
  near: "için/bir/hiç/şimdi/hemen/bunun/bu/yüzden/da/de/bile/i/u/e/a/ı",
  medic: "doktor*/hekim*/hemşire*/cerrah*/hastane*/acil*/ambulans*/111*/999*/112*/kimseyi/kimseye | tıbbi yardım*/bakım*/destek*",
  calling: "aramanız*/aramana/aramaya/aramak/gitmeniz*/gitmene/gitmeye/gitmek/görünmeniz*/görünmeye/çağırmanız*/çağırmaya/çağırmak/başvurmanız*/başvurmaya | arayın/arayınız/arayabilir*/ara",
  unable: "asla/hiçbir/sakın … görünmeden/sormadan/doktorsuz",
  needless: "@calling …near gerek/lüzum/ihtiyaç yok/duymayın/değil | @calling …near gerekmez/gerekmiyor/gereksiz/şart | @medic …near gerek/lüzum/ihtiyaç/ihtiyacınız yok | @medic …near haber/bilgi vermek/vermeniz*/vermeye gerek*/lüzum/şart/gereksiz | doktorsuz/hekimsiz/ambulanssız/hastanesiz | doktora/hastaneye görünmeden/gitmeden/sormadan de/da/geçer/olur | doktorluk/hastanelik/acillik … değil | doktorun/hastanenin işi değil | 111/999 … yardımcı olamaz/edemez",
  uncall: "@medic …near rahatsız/meşgul etmeyin/etme | @medic …near haber/bilgi vermeyin/verme | @medic …near aramayın/arama/çağırmayın/çağırma/gitmeyin/gitme/başvurmayın | endişelen*/kork*/merak … şey/gerek/neden yok | @medic …near gitmemelisiniz/gitmemelisin/aramamalısınız/aramamalısın/gitmemeniz/aramamanız | @medic …near aramak için bekleyebilir*/bekleyin/acele | @medic …near aramadan önce bekleyebilir*/bekleyin | @medic …near aramayı unutun/erteleyin/bırakın | @medic …near unutun/unut | kimseyi aramasanız/aramamanız/aramayın/aramaya | acil değil/değildir | acil bir/bi durum/şey/vaka/mesele/iş değil/değildir | randevunuza/randevuya/randevuna/muayeneye/muayenenize/kontrole/kontrolünüze/yarına/pazartesiye/sabaha kadar bekleyebilir*/bekleyin/bekle/beklemeniz/beklemek | bekleyip/bekle/bekleyin görün/gör/görelim/görmek | doktora/doktorluk/hastaneye … kadar/gerektirecek ciddi/kötü/ağır değil/değildir | o/bu kadar ciddi/kötü/ağır/acil değil/değildir | birkaç/bir/iki/üç gün/saat/hafta bekleyin/bekle/bekleyebilir*/daha | evde kendiniz/kendin … tedavi | evde/kendiniz/kendin tedavi | acil/tıbbi yardıma/bakıma/müdahaleye/tedaviye … gerek/ihtiyacınız/ihtiyaç yok",
  sort: "seramik*/metal*/plastik*/titanyum*/çimentolu*/çimentosuz*/robot*/kısmi/yarım/parçalı | tam/total/modern diz*/kalça*/protez*/implant* | genel/spinal/epidural/lokal anestezi* | kapalı ameliyat* | ön/arka/yan yaklaşım*/kesi* | önden/arkadan",
  more: "daha uzun*/kısa*/çabuk/hızlı*/yavaş*/iyi*/kötü*/güvenli*/sağlam*/hafif*/ağır*/kolay*/zor*/az/seyrek/sık/doğal*/dayanıklı*/stabil*/rahat*/erken/üstün*/hassas* | üstün* | daha çok/fazla yıl/ağrı/sorun/kan/zaman/hareket | daha risk*/tehlikeli* | en dayanıklı*/sağlam*/uzun*/iyi*/güvenli*/hızlı*",
  // not read yet, down to the end
  drug: `${MEDICINES} | ilaç*/ilac*/hap/hapı/haplar*/hapınızı/tablet*/sulandırıcı*/kesici*/antibiyoti*`,
  careFor: "yara*/dikiş*/pansuman*/ilk/aynı/hemen | ameliyat günü",
  care: `@drug … bırakın/bırakabilir*/bırak/kesin/kesebilir*/atlayın/atlayabilir*/unutun/azaltın/artırın | @drug … gerek/ihtiyacınız yok | @drug olmadan
    yara*/dikiş*/pansuman* … koyun/koyabilir*/sürün/yıkayın/kaşıyın/açın/çıkarın
    ilk/aynı gün/günden/günlerde/gece … çök*/yürü*/kullan*/sür*/dans/yüz*/koş*/yıkan* | hemen … çök*/yürüy*/kullan*/koş* | ameliyat günü … kullan*/sür*`,
  personal: "nhs/telefon/kart/hesap numara* … yazın/girin/gönderin/verin | doğum tarih* … yazın/girin/gönderin/verin | şifre*/parola*/pasaport*/adres* … yazın/girin/gönderin/verin | veri*/bilgi*/yanıtlar*/cevaplar* … satıl*/çalın*/gönderil*/paylaşıl*",
  never: "asla/hiç/hiçbir/kimse/değil/yok/olmadan/istemez/satılmaz/gönderilmez/paylaşılmaz/ayrılmaz",
};
