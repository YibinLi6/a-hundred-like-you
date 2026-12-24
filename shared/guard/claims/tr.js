// How Turkish says how many could do something. ../claims.js explains the lines.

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
  quiet: "günlerin/gecelerin/sayfanın/günün/gecenin/haftanın/eklemin/kemiğin/hedeflerinizin/kartların/soruların yarısı/çoğu/tamamı | çok azı … yanıtladı/cevapladı | başlayan çok/pek az kişi",
  // Words that are put into the mouth of a hospital, the NHS or a doctor: ../stories.js
  who: "hastane/hastaneniz/hastanemiz/hastaneler/klinik/kliniğiniz/klinikler/doktor/doktorunuz/doktorum/doktorlar/doktorları/cerrah/cerrahınız/cerrahım/cerrahlar/cerrahları/hemşire/hemşireniz/hemşireler/uzman/uzmanlar/nhs",
  vouched: `@who … sayfayı/siteyi/danışmayı/sayıyı/sayıları/yanıtı/yanıtları/bilgiyi/bilgileri/kartı/kartları/bunu/bunları/hepsini … onayladı/onaylıyor/onaylamış/yönetiyor/işletiyor/yürütüyor/denetledi/denetliyor/doğruladı/doğruluyor/hazırladı/yazdı/destekliyor/garanti/kontrol | sayfayı/siteyi/danışmayı/sayıları/yanıtları/bilgileri/kartları/bunu/bunları/hepsini … @who … onayladı/onaylıyor/onaylamış/yönetiyor/işletiyor/yürütüyor/denetledi/denetliyor/doğruladı/doğruluyor/hazırladı/yazdı/destekliyor/garanti
    @who tarafından … onayla*/yönetil*/işletil*/yürütül*/desteklen* | sayfa*/site*/sayı*/yanıt*/bilgi*/kart* … @who tarafından … kontrol/denetlen*/doğrulan*/hazırlan*/yazıl*
    doğrudan … hastane*/klini*/doktor*/cerrah* … kayıt*/kayd*/dosya*/arşiv* | hastanenin/hastanenizin/kliniğin/doktorun/cerrahın kendi kayıt*/dosya*/arşiv* | hastanenin/hastanenizin/kliniğin/nhs resmi sayfa*/site*
    @who adına konuş*/yanıt* | hastanede/hastanenizde/klinikte çalışıyorum/çalışıyoruz`,
  heard: "@who … diyor/dedi/söylüyor/söyledi/öneriyor/önerdi/tavsiye/doğruluyor/doğruladı/onaylıyor/inanıyor/düşünüyor",
  denied: "hiçbir @who | hiçbir … @who | @who değil/için/hakkında | ne/eğer @who",
  // Judgements: ../judgements.js
  mind: "gergin*/kork*/endişe*/kaygı*/heyecan*/soru/sorular*/şüphe*/tedirgin*/stres*",
  fair: `normal değil* | normal … olup/olmadığını/mi | @mind … normal* | normal* … @mind | beklemeyin/çekinmeyin … arayın | şans*/olasılı*/ihtimal* … söyleyemem/bilemem/diyemem/söyleyemez/kaç | sormak/öğrenmek/aramak … daha iyi* | öncekinden/öncesinden/öncesine … daha iyi/kötü | en iyi … kişi/zaman/yol | iyi bir fikir/soru/fırsat/zaman | en iyi … tanır*/bilir* | iyi şanslar`,
  sign: "şiş*/ağrı*/acı/acısı/acıyor/kızar*/kırmızı*/morar*/morluk*/sıcak*/uyuş*/karıncalan*/sertlik/tutukluk/kanam*/kan/yara/yaram*/yaranız*/yarası*/yaranın/yaralar*/sızıntı/sıvı*/kramp*/bacak*/bacağ*/ayak*/ayağ*/bilek*/kas/kaslar*",
  alarm: "baldır*/göğüs*/göğs*/nefes*/solun*/ateş*/irin*/pıhtı*/bayıl*/öksür*/enfeksiyon*/titre* | baş dön*",
  calm: "normal*/olağan*/doğal*/yaygın*/zararsız*/sıradan* | önemli/ciddi/tehlikeli/sorun değil*/yok | ciddi bir şey değil*/yok | geçer/geçecek/kaybolur | iyileşmenin … parçası*",
  soothe: `bu/bunlar … normal* | gayet/tamamen/derece/çok/oldukça/kesinlikle normal* | endişelen*/kork*/merak … şey/gerek/neden yok | aramanıza/gitmenize/görünmenize/endişelenmenize … gerek yok | ciddi bir şey değil*/yok
    kendiliğinden/kendi geç*/iyileş*/düzel*/kendine | sadece/yalnızca dinlen* | dinlen* yeter*`,
  odds: "şans*/olasılı*/ihtimal*/beklenti*/gidişat*/prognoz* … yüksek*/iyi*/mükemmel*/düşük*/az/azdır/zayıf*/büyük*/harika*/kötü* | yüksek/iyi/büyük/düşük/zayıf/az … şans*/olasılı*/ihtimal* | başarı oran*",
  likely: "büyük olasılıkla/ihtimalle | çok/daha/pek/oldukça olası*/muhtemel*",
  place: "hastane*/cerrah*/klini*/ekip*/ekib*/doktor*/merkez*/hemşire*/uzman*/fizyoterapist*/servis*/nhs",
  good: "en/daha iyi*/kötü*/başarılı*/güvenli* | mükemmel*/harika*/üstün*/seçkin*/ünlü*/saygın*/itibar* | iyi/kötü sonuç*/hastane*/cerrah*/ekip*/doktor*/ün* | sonuç* … iyi*/kötü*",
  than: `diğer*/ortalamadan/başka* … daha iyi*/kötü*/başarılı*/güvenli* | ortalamanın üstünde*/altında*/üzerinde* | en iyi*/kötü* … biri* | ülkenin/dünyanın/bölgenin en | emin/iyi/güvenli/usta eller*`,
  outdo: "kadın*/erkek*/hastalar*/gençler*/insanlar*/kişiler* … daha iyi/kötü/hızlı/çabuk | ameliyat*/protez*/implant*/anestezi*/robot* … daha iyi*/güvenli*/üstün*",
};
