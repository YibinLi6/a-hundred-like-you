// What the guide says in Turkish when it has counted a figure again for other people. See en.js.

// The hundred is in the middle of a name here: "engelli olan 100 kişiden", of 100 people with a disability.
const WHO = {
  disability: { yes: "engelli olan 100 kişiden", no: "engelli olmayan 100 kişiden" },
  conditions: { 0: "başka hastalığı olmayan 100 kişiden", 1: "başka bir hastalığı olan 100 kişiden", "2+": "başka iki ya da daha çok hastalığı olan 100 kişiden" },
  sex: { woman: "100 kadından", man: "100 erkekten" },
  long: { no: "ameliyattan önce sorunu en çok beş yıldır yaşayan 100 kişiden", yes: "ameliyattan önce sorunu altı yıldır ya da daha uzun süredir yaşayan 100 kişiden" },
  anxious: { no: "ameliyattan önce kaygılı ya da keyifsiz hissetmeyen 100 kişiden", yes: "ameliyattan önce kaygılı ya da keyifsiz hisseden 100 kişiden" },
  age: { "under 60": "60 yaşından küçük 100 kişiden", "60 to 69": "60 ile 69 yaş arasındaki 100 kişiden", "70 to 79": "70 ile 79 yaş arasındaki 100 kişiden", "80 or over": "80 yaşında ya da daha yaşlı 100 kişiden" },
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["en kötü", "kötü", "orta", "oldukça iyi", "iyi"];
const capital = (text) => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);

// not read yet
export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `ameliyattan önce durumu ${isTheirs ? "sizinki gibi" : BEFORE[value]} olan 100 kişiden` : WHO[fact][value]),

  of: (who, n, could) => `${capital(who)} ${n} kişi ${could}.`,
  was: (who, n) => `Bu, ${who} ${n} kişiydi.`,
  both: (who, n, could, others, m) => `${capital(who)} ${n} kişi ${could}, ${others} ise ${m} kişi.`,
  everyone: (all) => `Herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  ages: (could, a, b, c, d) => `60 yaşından küçük 100 kişiden ${a} kişi ${could}. Bu, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ${d} kişiydi.`,
  hardly: "Neredeyse hiç fark yok.",
  chance: "Bu fark yalnızca rastlantıdan da kaynaklanabilir.",

  bothLikeYou: (who, n, could, others, m) => `Bunun dışında sizinle benzer durumda başlayanlar arasında ${who} ${n} kişi ${could}, ${others} ise ${m} kişi.`,
  ofEveryone: (n, m) => `Herkes arasında bu, ${n} ve ${m} kişiydi.`,
  whoLikeYou: (age) => `sizinle benzer durumda başlayan ve ${WHO.age[age].replace("yaşından küçük", "yaşından küçük olan")}`,
  everyoneLikeYou: (all) => `Sizinle benzer durumda başlayan herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  agesLikeYou: (could, a, b, c, d) => `Sizinle benzer durumda başlayan ve 60 yaşından küçük olan 100 kişiden ${a} kişi ${could}. Bu, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ${d} kişiydi.`,

  noAges: "Şu anda yaşları karşılaştıramıyorum. Sayfadaki sayıda bir bölge eksik, her yaşın sayısı ise yalnızca bütün bölgeler birlikteyken var.",

  counted: (all) => `Sizinle tek bir ortak yanı olanlar için yeniden saydım. Sayfa, herkes arasındaki sayıdan, yani 100 kişiden ${all} kişiden, en çok neyin ayrıldığını gösteriyor. Nedenini kimse söyleyemez.`,
  largest: "Buradaki en büyük fark bu ve nedenini kimse söyleyemez.",
  equal: "Buradaki hiçbir fark bundan büyük değil ve nedenlerini kimse söyleyemez.",
  alone: "Nedenini kimse söyleyemez.",
  butOf: (who, n) => `Ama bu, ${who} ${n} kişiydi.`,
  butOfBoth: (who, n, others, m) => `Ama bu, ${who} ${n}, ${others} ${m} kişiydi.`,
  asEveryone: "Sizinle benzer durumda başlayanlarda sonuç neredeyse herkesinki gibiydi.",
  littleDifference: "Her seferinde tek bir şeye göre sayınca da sonuç neredeyse aynıydı.",
  untold: "Bunun için kendiniz hakkında bir şey söylemediniz, bu yüzden sayfadaki sayı herkes için.",
  onlyAges: (all) => `Bu soruda bu sayfa yalnızca yaşa göre sayıyor. Herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  oneForAll: (all) => `Bu soruda herkes için tek bir sayı var: 100 kişiden ${all}.`,

  notBy: (topic, topics) => `Bunu şuna göre karşılaştıramam: ${topic}. Şunlara göre karşılaştırabilirim: ${topics}.`,
  age: "yaş",
};
