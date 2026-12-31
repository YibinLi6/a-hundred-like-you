// What people tell about their life beside their goals, in Turkish. ../life.js says what the lines are for.
export default {
  quiet: `bahçe*/ev*/köpe*/kedi*/çiçek*/torun* … bak* | işimi gör* | işime yara* | tek başıma yürü* | yalnız yürü* | gece/geceleri/her … araba/araç kullanmıyor*
    emekli değil*/olaca*/olunca/olmadı*`,
  who: "kızım/kızlarım/oğlum/oğullarım/eşim/karım/kocam/kardeşim/ablam/abim/annem/gelinim/damadım/torunum/komşum/arkadaşım/ailem/çocuklarım/birisi",
  month: ["ocak*", "şubat*", "mart*", "nisan*", "mayıs*", "haziran*", "temmuz*", "ağustos*", "eylül*", "ekim*", "kasım*", "aralık*"],
  notMonth: "ekim yap*/zaman*/iş*/alan*/dikim | ocak başı*",
  now: "şimdi*/bugün*/bugünlerde | şu an/anda/sıralar/aralar | bu/gelecek/önümüzdeki hafta* | bu ay/ayda | ameliyat* önce",
  nextMonth: "gelecek/önümüzdeki ay/ayda",
  operation: "ameliyat*/operasyon*/protez*",
  joint: "diz/dizi*/dizler*/kalça*/iyileş* | diz çök*",

  alone: "yalnız/başıma/başına yaşı*/yaşa*/oturuyor*/kalıyor*/kaldım | yalnızım/dulum/dul | evde yalnız*/kimse/kimsem | evde … yalnızım/kimse yok | kimsem yok | yardım edecek kimse*/kim*/biri yok | yardım edecek kimse*",
  caring: "eşime/karıma/kocama/anneme/babama/ona/onlara/kardeşime/ablama/oğluma/kızıma/kayınvalideme/hastaya … bak*/ilgilen* | eşimin/annemin/babamın/kocamın/karımın … bakımı*/bakıcı* | bakıcısıyım | bana muhtaç/bağlı/bağımlı",
  helped: "@who … yardım/bakacak/kalacak/gelecek/yanımda/ilgilenecek",
  upstairs: "yatak odam*/yatağım/banyo*/tuvalet* … yukarı*/üst*/kat/katta/katında/merdiven* | üst katta/katında | birinci/ikinci/üçüncü/dördüncü/beşinci/altıncı/son/1/2/3/4/5/6 kat* | asansör/asansörü/asansörümüz yok/bozuk/olmayan | asansörsüz | evde/evimde/evimizde … merdiven* | yukarıda uyuyor*/yatıyor*",
  noStairs: "giriş/zemin/bahçe kat* … oturuyor*/yaşıyor* | evim/evimiz/dairem/dairemiz … giriş/zemin/bahçe kat* | tek katlı | evde/evimde/evimizde/bizde … merdiven yok | merdivenim/merdivenimiz yok",
  drives: "araba/arabamı/araç kullan*/sürüyor*/sürmem/sürmek | işe … araba*/arabayla | tekrar/yine araba/araç | direksiyon* | arabaya/arabama … ihtiyac*/mecbur* | arabasız | her gün araba*/araç",
  noDriver: `araba/arabayı/araç … kullanmıyor*/kullanmadım/sürmüyor*/sürmedim | araba/araç kullanmayı/sürmeyi … bilmiyor*/bilmem/öğrenmedim/bıraktım | arabam/arabamız/aracım/ehliyetim yok | arabaya/araca ihtiyacım yok | arabamı/arabayı sattım/sattık | arabasız yaşıyor*/yaşarım`,
  works: `işim/işime/işimi/işyerim/patronum/patron/müdürüm/mesaim/vardiyam | bütün/tüm gün ayakta*/ayaktayım | hâlâ/hala/halen çalışıyor* | olarak çalışıyor* | fabrikada/markette/okulda/hastanede/dükkânda/ofiste/restoranda/lokantada/mağazada/inşaatta/belediyede çalışıyor* | işe dön*/başla*
    raporluyum | dükkânım/dükkanım | hemşireyim/öğretmenim/garsonum/aşçıyım/şoförüm/kuaförüm/çiftçiyim/ustayım/temizlikçiyim/postacıyım/kasiyerim/satıcıyım/terziyim/marangozum`,
  noJob: "emekli*/işsizim",
  wantsJob: "işe dön* | tekrar/yine çalış*",
  worked: "@noJob | eskiden/çalışıyordum/idim",
  done: `ameliyat*/operasyon* oldum/oldu/olmuştum/olmuş/olduk/olalı/geçirdim/geçirdi/sonrası/sonrasında/bitti | ameliyat* … oldum/geçirdim/olalı | ameliyatım/ameliyatı/ameliyatımın/ameliyatının/ameliyattan … gün/günü/hafta/haftası/ay/ayı/yıl/sonra/beri/önce/oldu/geçti | gün/hafta/ay/yıl önce … ameliyat*/protez*/değiş* | protez*/dizim*/kalçam* … takıldı/değişti/değiştirildi/taktılar/değiştirdiler/takılalı | ameliyatlı/ameliyatlıyım | gündür/haftadır/aydır/yıldır yeni/protez* | yeni dizim*/kalçam* … gün/hafta/ay/yıl/günlük/haftalık/aylık/yıllık/günü/haftası/oldu/geçti | yeni dizim/kalçam var`,
  notDone: `komşum/komşumuz/arkadaşım/arkadaşlarım/kuzenim/teyzem/halam/amcam/dayım/iş/insanlar/biri/birisi/başkaları | olursam/olsam/olmadan/olmadım/olmadı/olana/eğer/keşke/neredeyse/iptal/ertelendi | katarakt/kalp/fıtık/bel/omuz | ameliyattan/ameliyat sonra/sonrası … istiyorum/isterim/isterdim/miyim | bekliyorum/bekliyor/lazım/gerekiyor/gerektiğini/istiyorum/takılacak/olacağım/olacak/önerdi/önerdiler/önerildi/tavsiye`,
  toCome: `diğer/öbür/ikinci diz*/kalça*/bacak*/ameliyat*/taraf* | sıra diğer*/öbür*/ikinci* | yeniden/tekrar ameliyat*`,
  waits: "bekleme liste*/sıra* | aylardır/yıllardır/haftalardır … bekl* | aydır/yıldır/haftadır … bekl* | sıra bekl* | bekliyorum … aydır/yıldır/aylardır/yıllardır | hâlâ/hala bekliyor* | erteliyor*/ertelendi/erteleniyor*/ertelediler/iptal",
  planned: "ameliyat* … @month/planlandı/gelecek/haftaya/önümüzdeki | @month … ameliyat* | ameliyat … tarih*/gün* | haftaya/önümüzdeki/gelecek … ameliyat* | protez* … planlandı | yeni diz*/kalça* … planlandı/planlanıyor",
  tablets: "alerjim/alerjisi/alerjik/alerji | kullanamıyorum/içemiyorum … ilaç*/morfin*/ağrı | morfin*/kodein*/narkoz*/anestezi*/anestetik*/ilaç*/ağrı kesici* … kötü/kustur*/kustu*/dokun*/kullanam*/içem* | morfin*/kodein*/narkoz*/anestezi*/anestetik* … kötü/kustur*/kustu*/dokun*",
};
