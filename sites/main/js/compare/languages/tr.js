// What the guide says in Turkish when it has counted a figure again for other people. See en.js.

// The hundred is in the middle of a name here: "engelli olan 100 kişiden", of 100 people with a disability.
const WHO = {
  disability: { yes: "engelli olan 100 kişiden", no: "engelli olmayan 100 kişiden" },
  conditions: { 0: "başka hastalığı olmayan 100 kişiden", 1: "başka bir hastalığı olan 100 kişiden", "2+": "başka iki ya da daha çok hastalığı olan 100 kişiden" },
  sex: { woman: "100 kadından", man: "100 erkekten" },
  long: { no: "ameliyattan önce sorunu en çok beş yıldır yaşayan 100 kişiden", yes: "ameliyattan önce sorunu altı yıldır ya da daha uzun süredir yaşayan 100 kişiden" },
  anxious: { no: "ameliyattan önce kaygılı ya da keyifsiz hissetmeyen 100 kişiden", yes: "ameliyattan önce kaygılı ya da keyifsiz hisseden 100 kişiden" },
  age: { "under 60": "60 yaşın altındaki 100 kişiden", "60 to 69": "60 ile 69 yaş arasındaki 100 kişiden", "70 to 79": "70 ile 79 yaş arasındaki 100 kişiden", "80 or over": "80 yaş ve üzerindeki 100 kişiden" },
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["en kötü", "kötü", "orta", "oldukça iyi", "iyi"];
const capital = (text) => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `ameliyattan önce durumu ${isTheirs ? "sizinki gibi" : BEFORE[value]} olan 100 kişiden` : WHO[fact][value]),

  of: (who, n, could) => `${capital(who)} ${n} kişi ${could}.`,
  was: (who, n) => `Bu, ${who} ${n} kişiydi.`,
  both: (who, n, could, others, m) => `${capital(who)} ${n} kişi ${could}, ${others} ise ${m} kişi.`,
  everyone: (all) => `Herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  ages: (could, a, b, c, d) => `60 yaşın altındaki 100 kişiden ${a} kişi ${could}. Bu, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ${d} kişiydi.`,
  hardly: "Neredeyse hiç fark yok.",
  chance: "Bu fark yalnızca rastlantıdan da kaynaklanabilir.",

  bothLikeYou: (who, n, could, others, m) => `Bunun dışında sizinle benzer durumda olanlar arasında ${who} ${n} kişi ${could}, ${others} ise ${m} kişi.`,
  ofEveryone: (n, m) => `Herkes arasında bunlar, 100 kişiden ${n} ve 100 kişiden ${m} kişiydi.`,
  whoLikeYou: (age) => `sizinle benzer durumda olan ve ${WHO.age[age]}`,
  everyoneLikeYou: (all) => `Sizinle benzer durumda olan herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  agesLikeYou: (could, a, b, c, d) => `Sizinle benzer durumda olan ve 60 yaşın altındaki 100 kişiden ${a} kişi ${could}. Bu, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ${d} kişiydi.`,

  noAges: "Şu anda yaşları karşılaştıramıyorum. Sayfadaki sayıda bir bölge eksik, her yaşın sayısı ise yalnızca bütün bölgeler birlikteyken var.",

  counted: (all) => `Sizinle tek bir ortak yanı olanlar için yeniden saydım. Sayfa, herkes arasındaki sayıdan (100 kişiden ${all}) en çok neyin farklılaştığını gösteriyor. Nedenini kimse söyleyemez.`,
  largest: "Buradaki en büyük fark bu ve nedenini kimse söyleyemez.",
  equal: "Buradaki hiçbir fark bundan büyük değil ve nedenlerini kimse söyleyemez.",
  alone: "Nedenini kimse söyleyemez.",
  butOf: (who, n) => `Ama bu, ${who} ${n} kişiydi.`,
  butOfBoth: (who, n, others, m) => `Ama ${who} ${n}, ${others} ise ${m} kişiydi.`,
  asEveryone: "Sizinle benzer durumda olanlarda sonuç neredeyse herkesinki gibiydi.",
  littleDifference: "Her seferinde tek bir şeye göre sayınca da sonuç neredeyse aynıydı.",
  untold: "Bu konuda kendinizle ilgili bir bilgi vermediniz, bu yüzden sayfadaki sayı herkesi kapsıyor.",
  onlyAges: (all) => `Bu soruda sayfada yalnızca yaşa göre hesaplama yapılıyor. Herkes arasında bu, 100 kişiden ${all} kişiydi.`,
  oneForAll: (all) => `Bu soruda herkes için tek bir sayı var: 100 kişiden ${all}.`,

  notBy: (topic, topics) => `Bunu ${topic} açısından karşılaştıramam, yalnızca ${topics} açısından karşılaştırabilirim.`,
  age: "yaş",
};
