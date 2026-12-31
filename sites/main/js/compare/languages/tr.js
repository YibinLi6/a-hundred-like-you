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
  was: (who, n) => `Sonuç, ${who} ${n} kişiydi.`, // not read yet
  both: (who, n, could, others, m) => `${capital(who)} ${n} kişi ${could}, ${others} ise ${m} kişi.`,
  bothOfAll: (who, n, could, others, m) => `Herkese bakıldığında, ${who} ${n} kişi ${could}, ${others} ise ${m} kişi.`, // not read yet
  everyone: (all) => `Herkese bakıldığında ise sonuç, 100 kişiden ${all} kişiydi.`, // not read yet
  ages: (could, a, b, c, d) => `Dört yaş grubu, herkese bakıldığında, şöyle: 60 yaşın altındaki 100 kişiden ${a} kişi ${could}. Sonuç, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ise ${d} kişiydi.`, // not read yet
  hardly: "Neredeyse hiç fark yok.",
  chance: "Bu fark yalnızca rastlantıdan da kaynaklanabilir.",

  bothLikeYou: (who, n, could, others, m) => `Ameliyattan önce diğer bakımlardan sizinle benzer durumda olanlar arasında, ${who} ${n} kişi ${could}, ${others} ise ${m} kişi.`, // not read yet
  ofEveryone: (n, m) => `Herkese bakıldığında ise sonuç, 100 kişiden ${n} ve ${m} kişiydi.`, // not read yet
  whoLikeYou: (age) => `ameliyattan önce sizinle benzer durumda olan, ${WHO.age[age]}`, // not read yet
  everyoneLikeYou: (all) => `Ameliyattan önce sizinle benzer durumda olanların tümünde sonuç, 100 kişiden ${all} kişiydi.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Dört yaş grubunun hepsi şöyle: ameliyattan önce sizinle benzer durumda olan, 60 yaşın altındaki 100 kişiden ${a} kişi ${could}. Sonuç, 60 ile 69 yaş arasında ${b}, 70 ile 79 yaş arasında ${c}, 80 yaş ve üzerinde ise ${d} kişiydi.`, // not read yet

  noAges: "Şu anda yaşları karşılaştıramıyorum. Sayfadaki sayıda bir bölge eksik, her yaşın sayısı ise yalnızca bütün bölgeler birlikteyken var.",

  counted: (all) => `Bunu, sizinle tek bir ortak yanı olan herkes için yeniden saydım. Sayfa, genel sonuçtan (100 kişiden ${all}) en çok neyin ayrıldığını gösteriyor. Bunun nedenini kimse söyleyemez.`, // not read yet
  largest: "Buradaki en büyük fark bu ve nedenini kimse söyleyemez.",
  equal: "Buradaki hiçbir fark bundan büyük değil ve nedenlerini kimse söyleyemez.",
  alone: "Nedenini kimse söyleyemez.",
  butOf: (who, n) => `Ama sonuç, ${who} ${n} kişiydi.`, // not read yet
  butOfBoth: (who, n, others, m) => `Ama sonuç, ${who} ${n}, ${others} ise ${m} kişiydi.`, // not read yet
  asEveryone: "Ameliyattan önce sizinle benzer durumda olanlarda sonuç neredeyse herkesinki gibiydi.", // not read yet
  littleDifference: "Her seferinde tek bir şeye göre sayınca da sonuç neredeyse aynıydı.",
  untold: "Bu konuda kendinizle ilgili bir bilgi vermediniz, bu yüzden sayfadaki sayı herkesi kapsıyor.",
  onlyAges: (all) => `Bu soru için sayfada yalnızca yaşa göre hesaplama yapılıyor. Herkese bakıldığında sonuç, 100 kişiden ${all} kişiydi.`, // not read yet
  oneForAll: (all) => `Bu soruda herkes için tek bir sayı var: 100 kişiden ${all}.`,

  notBy: (topic, topics) => `Bunu ${topic} açısından karşılaştıramam, yalnızca ${topics} açısından karşılaştırabilirim.`,
  age: "yaş",
};
