// Signs that need help now, as people write them in Turkish. See en.js.
// Turkish says "not", "if" and "I fear" after the word, so noAfter does what other lines do elsewhere.
const words = {
  quiet: `gülmekten öldüm/ölüyorum | beni öldürüyor | kalbim kırık/kırıldı | temiz/açık hava* | çok/buna/fikre/size bayıldım | yalnız/tek/evinde/evde/burada/böyle/orada/ağrıyla … yaşamak
    uzun/çok/fazla/uzağa/iyi/rahat … yürüyemiyor*/duramıyor*/basamıyor* | sandalyeden/koltuktan/yataktan … kalkamıyor* | merdiven* … nefes*`,
  no: "hiç/hiçbir",
  noAfter: "yok/yoktu/değil/olmadı/riski/ihtimali/olur/olursa/*arsa/*irse | hiç yok | vermekten korkuyor*",
  turn: "ama/ve/çünkü/şimdi/artık",
  past: "yıl/sene/ay/yıllar önce | geçen yıl/sene/yaz/kış/ay | 199*/200*/201*/202* | eskiden/çocukken/gençken/doğuştan",
  asks: "kaç",
  maybe: "eğer/ya/acaba",
  sudden: "aniden/birden/birdenbire/ansızın | bir anda | bugün*/dün/dünden | bu sabah*/gece*/akşam* | sabahtan beri | az önce",
  operated: "ameliyattan/ameliyatından beri | ameliyat oldum/oldu/olalı/olmuştu | gün/hafta önce ameliyat | yeni kalçam/kalçası/dizim/dizi/protezi/protezim | protezde/protezimde … ağrı | hastaneden",
  after: "ameliyattan/ameliyatından/ameliyat/protezden sonra/sonrası",
  chest: "göğs*/göğüs … ağrı*/sıkış*/baskı*/ağırlık/acıyor/bant/kemer",
  breath: "zor nefes | nefes … alam*/darlığı/daral*/zor* | nefesim/nefesi … kesil*/daral*/yetmiyor | boğuluyor* | hızlı … nefes/soluyor | nefes … hızlı",
  attack: "inme/felç/krizi geçiriyor* | inme/felç/krizi … galiba/sanırım",
  throat: "dudak*/dudağ*/dili/dilim/boğaz*/ağz* … şiş*/kapanıyor",
  slurred: "konuşma* … bozuk/bozuldu/anlaşılm* | peltek … konuşuyor | nerede/nerde/ne olduğunu/dediğini bilmiyor | dili dolan* | beni/bizi tanımıyor/tanıyamıyor",
  confused: "kafası … karışık/karıştı | bilinci bulanık/bulanıklaştı | garip/tuhaf/saçma … konuşuyor | saçmala*",
  faint: "bayıldı/bayıldım/bayılmış/bayılıyor/bayılacak/baygın | gözüm/gözleri* karar* | bilincini/kendini kaybetti | kendinden geçti | bilinci kapalı/gitti | uyanmıyor/uyandıramıyor*",
  colour: "dudak*/yüzü/parmak* … mor/morardı/morarmış/mavi*/gri*/soluk/solgun/bembeyaz | cild*/teni … gri*/soluk/solgun/bembeyaz | rengi … attı/soldu/kaçtı | kül gibi",
  spots: "döküntü*/leke*/kızarık*/nokta*/benek*",
  pressed: "basınca/bastır*/bardak*/bardağ*/camın/solmayan",
  heart: "kalbim/kalbi … hızlı/deli | nabz* … hızlı/yüksek",
  overdose: "aşırı doz* | bütün/tüm/fazla … hap*/ilaç*/ilacı … içtim/içti/yuttu*/aldı*",
  hipOut: "kalça*/protez* … yerinden … çıktı/çıkmış/oynadı | kalça*/protez* çıktı/çıkmış/fırladı",
  fall: "düştü/düştüm/düşmüş/düştükten/kaydı/kaydım | yerde kaldı",
  cantGetUp: "kalkamıyor*/kalkamadı*/kaldıramıyor* | yerde yatıyor/kaldı",
  cantStand: "basamıyor*/yürüyemiyor*/duramıyor*/veremiyor*/oynatamıyor* | ayağa kalkamıyor*",
  hurtHead: "başını/başımı/kafasını/kafamı/boyn* … çarp*/vur*/ağrıyor/incit*/kanıyor",
  legTurned: "bacağ*/ayağ* … kısa*/dönük/dönmüş/döndü",
  hip: "kalça*/protez*",
  wrong: "ters giden … şey | ciddi bir şey/sorun | bir terslik | annem/babam/eşim/kocam/karım … hiç iyi değil | durumu … kötü",
  die: `ölmek istiyor* | yaşamak istemiyor* | intihar* | kendimi/kendini öldür* | canıma/canına kıy* | hayatıma/hayatına son | keşke ölsem | ölsem … kurtulsam
    yaşamanın … anlamı yok/kalmadı`,
  harm: "kendime/kendine zarar | kendimi/kendini kes*/yarala*",
  leg: "baldır* … şiş*/kızar*/sıcak | dün/dünden … baldır* … ağrı* | bir/tek bacağım/bacağı … şiş*/kalın | bacağ*/bacak* … şiş* … ağrıyor/kızar*/sıcak",
  swollenJoint: "dizim/dizi/kalçam/kalçası … şiş*/kızar*/kırmızı/sıcak",
  coughingBlood: "kan … öksür* | öksür* … kan/kanlı",
  wound: "yara/yaram/yaradan/yaramdan/yarası/yaranın/dikiş* … akıyor/sıvı/akıntı*/sızıyor/irin/iltihap/açıldı/kanıyor/kokuyor | irin geliyor | kanama* … durmuyor",
  fever: "ateş/ateşi/ateşim/titriyorum/titriyor/üşüme/titreme | 38/39 derece",
  cantPee: "idrar*/çiş* … yapamıyor*/edemiyor*/çıkmıyor/gelmiyor/yapamadı* | işeyemiyor*",
};
const names = {
  chest: "göğüs ağrısı", breath: "nefes almada zorluk", attack: "inme ya da kalp krizi", throat: "şişen dudak, dil ya da boğaz",
  confusion: "bilinç bulanıklığı ya da konuşma bozukluğu", faint: "bayılma", colour: "mavi, gri ya da soluk cilt veya dudak", rash: "basınca solmayan lekeler",
  heart: "çok hızlı kalp atışı", overdose: "aşırı doz ilaç", hipOut: "yerinden çıkmış olabilecek kalça", fall: "kötü bir düşme", die: "ölme isteği", harm: "kendine zarar verme düşüncesi",
  legAfterFall: "düştükten sonra üzerine basılamayan bacak", legTurned: "kısalmış ya da dönmüş görünen bacak", hipCantStand: "birden üzerine basılamayan kalça", wrong: "ciddi bir sorun",
  leg: "şişmiş bacak", coughingBlood: "kan öksürme", hotJoint: "ateşle birlikte şişmiş eklem", wound: "akan ya da açılan yara", fever: "ameliyattan sonra ateş", cantPee: "idrar yapamama",
};
const say = {
  start: "Yazdığınız belirti: {sign}. Bu şu anda oluyorsa",
  999: "999'u arayın.", "999 or A&E": "999'u arayın ya da acil servise (A&E) gidin. Arabayı kendiniz kullanmayın.",
  111: "gece ya da gündüz 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.", "111 or GP": "aile hekiminizden (GP) acil randevu isteyin ya da 111'i arayın. Kendinizi çok kötü hissederseniz 999'u arayın.",
  end: "Bu sayfa bekleyebilir. Birleşik Krallık dışındaysanız kendi acil numaranızı arayın.",
  alone: "Yazdıklarınızda şu var: {sign}. Lütfen bununla yalnız kalmayın. Şu anda bir şey olabilecekse hemen 999'u arayın. Samaritans'ı da 116 123'ten arayabilirsiniz, ücretsizdir ve gece gündüz açıktır. Ya da 111'i arayıp ruh sağlığı seçeneğini (mental health) seçin.",
};
export default { words, names, say };
