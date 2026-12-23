// What the guide says in Turkish. See en.js. No suffix hangs on a reference, because it would
// have to fit the figure.

const JOINT = {
  knee: { word: "diz", inside: "dizinde", its: "dizi", from: "dizinden" },
  hip: { word: "kalça", inside: "kalçasında", its: "kalçası", from: "kalçasından" },
};

const COULD = {
  kneel: () => "diz çöküp yeniden kalkabiliyordu",
  pain: ({ inside }) => `${inside} hiç ağrı duymuyordu ya da yalnızca çok hafif ağrı duyuyordu`,
  sudden: ({ inside }) => `dört haftada en fazla bir iki gün ${inside} ani ve keskin ağrı duyuyordu`,
  night: ({ word }) => `dört haftada en fazla bir iki gece yatakta ${word} ağrısı çekiyordu`,
  wash: ({ its }) => `${its} çok az sorun çıkararak ya da hiç çıkarmadan yıkanıp kurulanabiliyordu`,
  transport: ({ its }) => `${its} çok az sorun çıkararak ya da hiç çıkarmadan arabaya binip inebiliyor veya toplu taşıma kullanabiliyordu`,
  walk: () => "ağrı şiddetlenmeden çeyrek saatten uzun yürüyebiliyordu",
  stand: ({ inside }) => `yemekten sonra ${inside} az ağrıyla ya da ağrısız sandalyeden kalkabiliyordu`,
  limp: ({ its }) => `${its} yüzünden topallamıyordu ya da yalnızca bazen veya ilk başta topallıyordu`,
  work: () => "her zamanki işini ve ev işlerini çok az ağrıyla ya da ağrısız yapabiliyordu",
  giveway: () => "dizinin boşalabileceğini hiç hissetmiyordu ya da yalnızca ara sıra hissediyordu",
  socks: () => "çoraplarını yardım almadan giyebiliyordu",
  shop: () => "evin alışverişini yardım almadan yapabiliyordu",
  stairs: ({ word }) => `bir kat merdiven ${word === JOINT.knee.word ? "inebiliyordu" : "çıkabiliyordu"}`,
  better: ({ word }) => `${word} sorunlarının eskisinden çok daha iyi olduğunu söyledi`,
  result: () => "sonucun iyi, çok iyi ya da mükemmel olduğunu söyledi",
  again: ({ from }) => `aynı ${from} yeniden ameliyat olmuştu`,
  readmitted: () => "ameliyattan sonra yeniden hastaneye yatmıştı",
  wound: () => "yarayla ilgili sorun yaşadığını söyledi",
  urine: () => "idrarla ilgili sorun yaşadığını söyledi",
  bleeding: () => "kanama yaşadığını söyledi",
  allergy: () => "bir ilaca alerji ya da tepki gösterdiğini söyledi",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ joint }) => `${JOINT[joint].word} protezinden yaklaşık altı ay sonra`,

  likeYou: (n, could, when) => `Sizinle benzer durumda başlayan 100 kişiden ${n} kişi, ${when} ${could}.`,
  everyone: (n, could, when) => `100 kişiden ${n} kişi, ${when} ${could}.`,
  there: (n, place, could, when) => `${place} hastanesinde ameliyat olan 100 kişiden ${n} kişi, ${when} ${could}.`,
  england: (n) => `Tüm İngiltere'de bu, 100 kişiden ${n} kişiydi.`,
  inEngland: (n, could) => `Tüm İngiltere'de 100 kişiden ${n} kişi ${could}.`,
  compared: (n, could, all) => `Sizinle benzer durumda başlayan 100 kişiden ${n} kişi ${could}. Herkes arasında bu, 100 kişiden ${all} kişiydi.`,

  notAForecast: "Bu, başkalarında nasıl olduğunu gösterir, size ne olacağını söylemez.",
  tooFew: "Güvenilir bir şey söylemek için sizinle benzer durumda başlayan çok az kişi var, bu yüzden bu sayı herkes için.",
  tooFewThere: (place) => `${place} hastanesinde ameliyat olanlardan çok azı bunu yanıtladı, bu yüzden güvenilir bir şey söylenemez.`,
  notUsed: (place) => `${place} hastanesinde ameliyat olanların yanıtları burada kullanılmıyor, çünkü kaydedilirken bir şey ters gitti.`,
  unreadable: "O hastanenin sayıları şu anda okunamıyor. Lütfen biraz sonra yeniden deneyin.",
  noneReadable: "Şu anda hiçbir sayı okunamıyor. Lütfen biraz sonra yeniden deneyin.",
  notSent: (site) => `Hiçbir şey gönderilmedi, bu yüzden o sitenin ne diyeceğini bilmiyorum. Bana yeniden sorabilir ya da sayfasını kendiniz açabilirsiniz: ${site}.`,
  noAnswer: (site) => `O site yanıt vermedi, bu yüzden ne diyeceğini bilmiyorum. Biraz sonra yeniden deneyin ya da sayfasını kendiniz açın: ${site}.`,
  noHospital: "Hastane seçmediniz, bu yüzden kimseye sorulmadı. Bir hastane seçmek istediğinizde bana yeniden sorun.",

  helpNow: "Şu anda biri tehlikedeyse 999'u arayın (Birleşik Krallık dışında kendi acil numaranızı), emin değilseniz 111'i. Biriyle konuşmaya ihtiyacınız varsa Samaritans'ı 116 123'ten arayın, ücretsiz, gece gündüz.",
  whatThisIs: "Bu sayfa, İngiltere'de yeni bir kalça ya da diz takılan kişilerde nasıl olduğunu gösterir. Yeniden ne yapabilmek istediğinizi yazın ve size benzeyen 100 kişiden kaçının bunu yapabildiğini görün.",
  whereFrom: "İngiltere'de NHS, ilk kalça ya da diz protezinden önce ve yaklaşık altı ay sonra aynı soruları sordu. NHS England yanıtları isimsiz yayımlıyor, bu sayfa da onları sayıyor: Nisan 2022 ile Mart 2025 arasındaki ameliyatlar.",
  whoseIsIt: "Bu bağımsız bir sayfa: onu NHS yönetmiyor ve hiçbir hastane denetlemedi. Hastaların NHS'ye verdiği yanıtları sayıyor.",
  whoAmI: "Ben bir yapay zekâyım, insan ya da doktor değilim. Başkalarında nasıl olduğunu gösterebilir ve cerrahınıza soracağınız soruları yazmanıza yardım edebilirim.",
  whoSees: "Dokunduklarınız bu sayfada kalır. Yazdıklarınız size yanıt veren yapay zekâya gider ve başka bir siteye bir şey göndermeden önce size sorarım.",
  nobodyCounted: "Bunu burada kimse saymadı. Sizin sağlık durumunuzdaki biri için riski cerrahınız söyleyebilir.",
  notOurs: "Buna siz ve cerrahınız karar verirsiniz. Bu sayfa yalnızca başkalarında nasıl olduğunu gösterir.",

  and: "ve",
  or: "veya",
  heard: (words) => `Şunu duydum: ${words}.`,
  heardBut: (words, others) => `Şunu duydum: ${words}, ama ${others} kimseye sorulmadı.`,
  nobodyAsked: (others) => `${others} kimseye sorulmadı.`,
  notAsked: "Bu kimseye sorulmadı.",
  closest: (question, could) => `En yakın soru: Kaç kişi ${could}?`,
  whichJoint: "Dizinizle mi, kalçanızla mı ilgili?",
  choice: "Ameliyat olup olmamaya siz ve cerrahınız karar verirsiniz.",
  keep: () => 'Doğru olanlarda "Keep" düğmesine dokunun.',
  nothingHeard: "Bunda sayılacak bir şey bulamadım: yeniden ne yapabilmek istiyorsunuz? Şu anda birinin yardıma ihtiyacı varsa 999'u arayın, emin değilseniz 111'i.",
  thereAlready: "Bu zaten sayfada.",
  tapFirst: "Lütfen önce sayfadaki sizinle ilgili soruları dokunarak yanıtlayın. Neye dokunduğunuzu hiçbir zaman görmem.",
  sheetReady: "Soru kâğıdınız sayfada. Okuyun, istediğinizi değiştirin ve yazdırın.",

  askGoal: "Benim durumumda bunu daha olası ya da daha az olası yapan ne olabilir?",
  askHospital: "Burada ameliyat ettiğiniz, benim gibi kişilerde bu nasıl oldu?",
  askNever: (quote) => `Şunu söyledim: ${quote}. Bu benim için gerçekçi mi, ne zaman?`,
};
