// What the guide says in Turkish. See en.js. No suffix hangs on a reference, because it would
// have to fit the figure.

const JOINT = {
  knee: { word: "diz", inside: "dizinde", state: "dizinin", its: "dizi", from: "dizinden" },
  hip: { word: "kalça", inside: "kalçasında", state: "kalçasının", its: "kalçası", from: "kalçasından" },
};

const COULD = {
  kneel: () => "çok az zorlanarak ya da hiç zorlanmadan diz çöküp yeniden kalkabiliyordu",
  pain: ({ inside }) => `${inside} hiç ağrı duymuyordu ya da yalnızca çok hafif ağrı duyuyordu`,
  sudden: ({ inside }) => `${inside} ani ve keskin ağrı duymuyordu ya da dört haftada yalnızca bir iki gün duyuyordu`,
  night: ({ word }) => `geceleri yatakta ${word} ağrısı çekmiyordu ya da dört haftada yalnızca bir iki gece çekiyordu`,
  wash: ({ its }) => `${its} yüzünden çok az sorun yaşayarak ya da hiç sorun yaşamadan yıkanıp kurulanabiliyordu`,
  transport: ({ its }) => `${its} yüzünden çok az sorun yaşayarak ya da hiç sorun yaşamadan arabaya binip inebiliyor veya toplu taşıma kullanabiliyordu`,
  walk: () => "şiddetli ağrı duymadan çeyrek saatten uzun yürüyebiliyordu",
  stand: ({ inside }) => `yemekten sonra sandalyeden, ${inside} az ağrıyla ya da hiç ağrı duymadan kalkabiliyordu`,
  limp: ({ its }) => `${its} yüzünden topallamıyordu ya da yalnızca ara sıra topallıyordu`,
  work: () => "her zamanki işini ve ev işlerini ağrı yüzünden çok az aksatarak ya da hiç aksatmadan yapabiliyordu",
  giveway: () => "dizinin boşalabileceğini hissetmiyordu ya da yalnızca ara sıra hissediyordu",
  socks: () => "çoraplarını ya da külotlu çorabını çok az zorlanarak ya da hiç zorlanmadan kendisi giyebiliyordu",
  shop: () => "evin alışverişini çok az zorlanarak ya da hiç zorlanmadan kendi başına yapabiliyordu",
  stairs: ({ word }) => `çok az zorlanarak ya da hiç zorlanmadan bir kat merdiven ${word === JOINT.knee.word ? "inebiliyordu" : "çıkabiliyordu"}`,
  better: ({ state }) => `${state} eskisinden çok daha iyi olduğunu söyledi`,
  result: () => "sonucun iyi, çok iyi ya da mükemmel olduğunu söyledi",
  again: ({ from }) => `o zamana kadar aynı ${from} yeniden ameliyat olmuştu`,
  readmitted: () => "o zamana kadar yeniden hastaneye yatmıştı",
  wound: () => "yarayla ilgili sorun yaşadığını söyledi",
  urine: () => "idrarla ilgili sorun yaşadığını söyledi",
  bleeding: () => "kanama yaşadığını söyledi",
  allergy: () => "bir ilaca karşı alerjisi ya da reaksiyonu olduğunu söyledi",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["{n} kişi de yapabiliyordu, ama daha fazla zorlanarak", "{n} kişi yapamıyordu"];
const NOT_SO = ["{n} kişide bu olmadı"];
const NOT_SAID = ["{n} kişi böyle bir şey söylemedi"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["ayrıca {n} kişi hafif ağrı duyuyordu", "{n} kişi orta ya da şiddetli ağrı duyuyordu"],
  night: ["{n} kişi bazı geceler çekiyordu", "{n} kişi çoğu gece ya da her gece çekiyordu"],
  sudden: ["{n} kişi bazı günler duyuyordu", "{n} kişi çoğu gün ya da her gün duyuyordu"],
  walk: ["ayrıca {n} kişi 5 ile 15 dakika arası yürüyebiliyordu", "{n} kişi yalnızca evin içinde yürüyebiliyor ya da hiç yürüyemiyordu"],
  stand: ["{n} kişi de yapabiliyordu, ama orta şiddette ağrıyla", "{n} kişi çok şiddetli ağrı duyuyordu"],
  limp: ["{n} kişi sık sık topallıyordu", "{n} kişi çoğu zaman ya da her zaman topallıyordu"],
  work: ["{n} kişiyi ağrı orta derecede engelliyordu", "{n} kişiyi çok ya da tümüyle engelliyordu"],
  giveway: ["{n} kişi bunu sık sık hissediyordu", "{n} kişi bunu çoğu zaman ya da her zaman hissediyordu"],
  better: ["ayrıca {n} kişi “biraz daha iyi” dedi", "{n} kişi “aynı ya da daha kötü” dedi"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} kişi “orta” dedi", "{n} kişi “kötü” dedi"],
};

// How the age mattered, where it did.
const BY_AGE = { young: " ve 60 yaşın altında bu sayı biraz daha düşüktü", old: " ve 80 yaş ve üzerinde bu sayı biraz daha düşüktü", each: " ve bu sayfa bu sayıyı her yaş için ayrı ayrı sayabilir", none: "" };

export default {
  label: { knee: "Diz protezi", hip: "Kalça protezi" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ joint }) => `${JOINT[joint].word} protezinden yaklaşık altı ay sonra`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `Ameliyattan önce sizinle benzer durumda olan 100 kişiden ${n} kişi, ${when} ${could}.`, // not read yet
  everyone: (n, could, when) => `100 kişiden ${n} kişi, ${when} ${could}.`,
  there: (n, place, could, when) => `${place} hastanesinde ameliyat olan 100 kişiden ${n} kişi, ${when} ${could}.`,
  inEngland: (n, could) => `Tüm İngiltere'de 100 kişiden ${n} kişi ${could}.`,
  compared: (n, could, all) => `Ameliyattan önce sizinle benzer durumda olan 100 kişiden ${n} kişi ${could}. Herkese bakıldığında ise sonuç, 100 kişiden ${all} kişiydi.`, // not read yet

  between: [", ", ", ", "."],
  thanBefore: ["100 kişiden {n} kişide durum ameliyattan öncesine göre daha iyiydi", "{n} kişide aynıydı", "{n} kişide daha kötüydü", "100 kişiden {n} kişide durum ameliyattan önceki gibiydi", "kimsede daha kötü değildi"],
  worseFirst: (joint) => [`${JOINT[joint].word} sorunlarının eskisiyle aynı ya da daha kötü olduğunu söyledi`, "{n} kişi “çok daha iyi” dedi"],

  within: (usual, low, high) => `Böyle bir sayı yalnızca rastlantıyla da ortaya çıkabilir: ${usual}, bu kadar yanıt alan hastanelerin çoğunda ise sonuç rastlantıyla ${low} ile ${high} arasında çıkar.`, // not read yet
  outside: (usual, low, high) => `Olağan sonuçtan bu kadar uzak bir sayı yalnızca rastlantıyla sık çıkmaz: ${usual}, bu kadar yanıt alan hastanelerin çoğunda ise sonuç rastlantıyla ${low} ile ${high} arasında çıkar, ama hepsinde değil.`, // not read yet
  far: (usual, low, high) => `Tek başına rastlantı bu farkı açıklamaya yetmez: ${usual}, bu kadar yanıt alan hastanelerin çoğunda ise sonuç rastlantıyla ${low} ile ${high} arasında çıkar.`, // not read yet
  usual: (n, alike) => `${alike ? "ameliyattan önce benzer durumda olanlarda" : "tüm İngiltere'de"} olağan sonuç 100 kişiden ${n} kişidir`, // not read yet
  form: (usual) => `${usual}, ama fark formdan kaynaklanabilir: bu hastanenin birçok formu herhalde başka bir yolla toplanmış.`,
  noUsual: "Bu sayfa orada neyin olağan olacağını söyleyemez, bu yüzden sayı tek başına az şey anlatır.",
  everybodyThere: "Bu sayı, orada yanıt veren herkesi kapsıyor. Hiçbir hastanenin sayfası bunu yalnızca bir kısmı için vermez, çünkü birinin kim olduğu anlaşılabilir.",

  topics: { now: "ameliyattan önce nasıl olduğu", disability: "engelli olup olmamak", conditions: "başka hastalıklar", sex: "kadın ya da erkek olmak", long: "sorunun ne zamandır sürdüğü", anxious: "kaygılı ya da keyifsiz hissetmek" },
  sameAnswers: (n, topics) => `Bunlar, şu konularda sizinle aynı yanıtları veren ${n} kişi: ${topics}.`,
  everybody: (n, joint) => `Bunlar, yeni ${JOINT[joint].word} takılan ve bu soruyu yanıtlayan herkes: ${n} kişi.`,
  ages: ({ joint, byAge }) => `Yeni ${JOINT[joint].word} takılanların çoğu 60 ile 79 yaş arasındaydı${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when} 100 kişiden ${wound} kişi yarayla ilgili sorun, ${urine} kişi idrarla ilgili sorun, ${allergy} kişi bir ilaca tepki, ${bleeding} kişi kanama bildirdi; ${readmitted} kişi yeniden hastaneye yatmış, ${again} kişi aynı ${JOINT[joint].from} yeniden ameliyat olmuştu.`,
  withHips: (figures) => `Yeni kalçada bu sayılar ${figures} oldu ve kaç kişinin öldüğünü burada kimse saymadı.`,
  notCounted: "Kaç kişinin öldüğünü ve yanıt vermeyenlerde nasıl olduğunu burada kimse saymadı.",

  notAForecast: "Bu, başkalarında nasıl olduğunu gösterir, size ne olacağını söylemez.",
  tooFew: "Ameliyattan önce sizinle benzer durumda olanların sayısı güvenilir bir şey söylemek için çok az; bu yüzden bu sayı herkesi kapsıyor.", // not read yet
  tooFewThere: (place) => `${place} hastanesinde ameliyat olanlardan çok azı bunu yanıtladı, bu yüzden güvenilir bir şey söylenemez.`,
  notUsed: (place) => `${place} hastanesinde ameliyat olanların yanıtları burada kullanılmıyor, çünkü kaydedilirken bir şey ters gitti.`,
  unreadable: "O hastanenin sayıları şu anda okunamıyor. Lütfen biraz sonra yeniden deneyin.",
  noneReadable: "Şu anda hiçbir sayı okunamıyor. Lütfen biraz sonra yeniden deneyin.",
  missing: (regions) => `Burada ${regions} sayılmadı: oradaki sayılar şu anda kullanılamıyor.`,
  notSent: (site) => `Hiçbir şey gönderilmedi, bu yüzden o sitenin ne diyeceğini bilmiyorum. Bana yeniden sorabilir ya da sayfasını kendiniz açabilirsiniz: ${site}.`,
  noAnswer: (site) => `O site yanıt vermedi, bu yüzden ne diyeceğini bilmiyorum. Biraz sonra yeniden deneyin ya da sayfasını kendiniz açın: ${site}.`,
  tooMuch: (site) => `${site} yapay zekâyı tek bir soruya değmeyecek kadar çok kullanmak istedi, bu yüzden durdurdum. Sayfasını kendiniz açabilirsiniz.`,
  noHospital: "Hastane seçmediniz, bu yüzden kimseye sorulmadı. Bir hastane seçmek istediğinizde bana yeniden sorun.",
  takeToo: "O zaman bu kartı da alın.",
  notNeeded: "O zaman o karta ihtiyacınız yok.",

  desks: { evidence: "Araştırma danışması", recovery: "İyileşme danışması", hospital: (place) => `${place} danışması` },
  says: (site) => `${site} şöyle diyor:`,
  othersSay: (site) => `Bize ait olmayan ${site} sitesi şöyle diyor:`,
  nothingThere: (site) => `${site}: bu konuda bir bilgi yok.`,
  mayKnow: "Cerrahınız ya da fizyoterapistiniz biliyor olabilir.", // not read yet

  whenIsIt: "Ameliyat hangi ayda?",
  whichMonth: "Hangi ayı kastediyorsunuz?",
  byThen: (planned, then) => `Ameliyat ${planned} ayındaysa diz çökmek en erken ${then} ayında denenebilir.`,
  askSowClock: "Başka bir ekibin sitesi olan Sow Clock'ta neyin ne zaman ekilebileceğini gösteren bir liste var ve oraya yalnızca bu liste için istek gider. Sorayım mı?",
  isAskingSowClock: "Sow Clock'a soruyorum.",
  sown: (month, isBefore, plants) => `Sow Clock'un listesinde ${month} ayı için, son dondan ${isBefore ? "önce" : "sonra"}, ilk hasada kadar geçecek gün sayısıyla birlikte şunlar var: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (${from} ila ${to})`,
  plants: { "bush-bean": "fasulye", sunflower: "ayçiçeği", basil: "fesleğen", zucchini: "kabak", cucumber: "salatalık", pumpkin: "bal kabağı", "sweet-corn": "tatlı mısır", pea: "bezelye", carrot: "havuç", lettuce: "marul", radish: "turp", spinach: "ıspanak", kale: "karalahana" },

  whomToCall: "Göğüs ağrısı, nefes darlığı veya ciddi bir düşme durumunda 999'u arayın. Bekleyemeyecek başka bir durum varsa 111'i arayın.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Bu sayfa, İngiltere'de yeni bir kalça ya da diz takılan kişilerde sonucun nasıl olduğunu gösterir. Yeniden ne yapabilmek istediğinizi söyleyin ve ameliyattan önce sizinle benzer durumda olan 100 kişiden kaçının sonra bunu yapabildiğini görün.", // not read yet
  whereFrom: "İngiltere'de NHS, ilk kalça ya da diz protezinden önce ve yaklaşık altı ay sonra aynı soruları sordu. NHS England yanıtları isimsiz yayımlıyor, bu sayfa da onları sayıyor: Nisan 2022 ile Mart 2025 arasındaki ameliyatlar.",
  whoseIsIt: "Burası NHS değil: bağımsız bir sayfadır, hiçbir hastane onu yönetmiyor ya da denetlemedi. Hastaların NHS'ye verdiği yanıtları sayar ve hiçbir şey satmaz.",
  whoAmI: "Ben bir bilgisayar programıyım, bir yapay zekâyım, insan ya da doktor değilim. Başkalarında nasıl olduğunu gösterebilir ve cerrahınıza soracağınız soruları yazmanıza yardım edebilirim.",
  whoSees: "Yapay zekâ açıkken yazdıklarınızı ve listenizdeki hedefleri okur. Kendinizle ilgili yanıtlarınız bu sayfadan hiç çıkmaz ve başka bir siteye bir şey göndermeden önce size sorarım.",
  aboutDesks: "Her danışma, bir hastanede ameliyat olan kişiler adına konuşan küçük bir sitemizdir. Bir hedefe baktığınızda hepsi birlikte sayar.",
  whoRuns: (all) => `Henüz hiçbir hastane kendi danışmasını yürütmüyor. ${all ? `${all} danışmanın hepsini` : "Hepsini"} herkese açık bir listeden biz yaptık, bu yüzden her tabloda ne olduğunu biliyoruz. Hastaneler kendi danışmalarını yürüttüğünde bu tabloların tek birini bile kimse okuyamaz, biz de okuyamayız.`,
  neverCounts: "Yapay zekâ bir şeyler uydurabilir, bu yüzden burada sözcükleri bulur, hiçbir şey saymaz: insanların verdiği yanıtları sayfanın kendisi sayar.", // not read yet
  crossesOut: "Sayfa, yapay zekânın uydurduğu sayıları arar ve üstlerini çizer.", // not read yet
  withoutAi: "Yapay zekâyı kapatıp dokunarak devam edebilirsiniz: sayfa aynı şekilde sayar.", // not read yet
  hidesTables: "Her hastanenin sitesi tablosunu rastgele sayıların altına gizler ve yalnızca bütün bir bölgenin toplamı okunabilir.", // not read yet
  whatAgentsAre: "Ajan, tek bir işi olan bir yapay zekâdır: burada biri hedeflerinizi bulur, biri acil durumlara kulak verir, biri cerrahınız için sorular yazar, ben de rehber olarak başka sitelerin ajanlarına sorarım.", // not read yet
  othersCanAsk: "Başka bir sitenin ajanı da bize sorabilir: adresimizi bilmesi yeter, ajanımız orada, ziyaretçinin tarayıcısında yanıtlar. Nasıl yapılacağı ilk sayfamızdaki \"How to ask us\" bölümünde yazar.", // not read yet
  codeIsOpen: "Buradaki her şey açık: ilk sayfamızın en altındaki \"Source code\" koda götürür ve onu herkes Apache lisansıyla kullanabilir.", // not read yet
  assistants: "MCP sunucularını kullanabilen bir yapay zekâ asistanı da bize sorabilir; nasıl yapılacağı kaynak kodumuzda yazar. Bu, iki yapay zekâyla işe yaradı, ama henüz kimse ChatGPT veya Claude ile denemedi.", // not read yet
  whoToTalkTo: "Aile hekiminiz ve hastaneniz bunun için var: bir şey sizi endişelendirirse kimi arayacağınızı hastanenize sorun. Bekleyip bekleyemeyeceğinden emin değilseniz 111'i arayın.", // not read yet
  howToJoin: "Bir hastane, hastalarının yanıtlarını bizim setimizle sayar ve kendi küçük sitesini açar. Nasıl yapılacağını ilk sayfamızdaki \"Run a desk of your own\" gösterir.", // not read yet
  areReal: "Hastaneler gerçek, sayılar da hastaların NHS'e söylediklerinden geliyor. Hastanelerin küçük sitelerini biz yaptık, henüz hiçbir hastane kendi sitesini işletmiyor.", // not read yet
  checkIt: "Bunu kendiniz deneyebilirsiniz: ilk sayfamızdaki \"Check our work\" bölümünde bir sayıyı yeniden sayın ya da bir hastaneye yalan söyletin.", // not read yet
  falseTable: "Bir hastane yanlış bir tablo verirse, sayfa o hastanenin bölgesi diğerleriyle uyuşmuyorsa o bölgeyi dışarıda bırakır. Daha küçük bir yalan yine de geçer.", // not read yet
  sheetToSend: "Soru kâğıdınız sayfada. Okuyun, istediğinizi değiştirin, sonra metnini kopyalayın veya paylaşın.", // not read yet
  changeAnswers: "Sayının yanında doğru olmayan sözcüklere dokunun, sayfa yeniden sayar. Bir adım geri gitmek için tarayıcınızın geri düğmesini kullanın.", // not read yet
  howToStartAgain: "Yukarıdaki \"A Hundred Like You\" yazısına, sonra \"Start again\" düğmesine dokunun. Bu, söylediğiniz ve dokunduğunuz her şeyi siler.", // not read yet
  howToListen: "Sayının altındaki \"Read this aloud\" düğmesine dokunun. Sayfa İngilizce okunur.", // not read yet
  howToEnlarge: "Telefonda iki parmağınızı sayfanın üzerinde açın; bilgisayarda Ctrl ya da Cmd tuşunu basılı tutup artı tuşuna basın.", // not read yet
  anyLanguage: "Kendi dilinizde yazın, ben de o dilde yanıtlarım. İspanyolca ve Çincede sayfanın tamamı da değişir, Türkçede ise en önemli cümleler İngilizcelerinin altında durur.", // not read yet
  oneMoreGoal: "Yeniden yapmak istediğiniz başka ne varsa bana yazın, listenize ekleyeyim.", // not read yet
  thePicture: "Resimde yüz kişi var ve renkli olanlar, sayının gösterdiği kişilerdir. Daha zor yapabilenler daha soluk bir ışıkta, ötekiler gölgede durur.", // not read yet
  howAgentsTalk: "Bana ameliyattan sonra neyin iyi geldiğini sorun ve izleyin: daha çok bilen başka bir sitenin ajanına yazarım ve her sözcüğü gitmeden önce görürsünüz. Yanıt, kaynağıyla birlikte geri gelir.", // not read yet
  whyAHundred: "Yüz kişiyi gözünüzde canlandırmak bir yüzdeden daha kolaydır, bu yüzden sayfa kaçının yapabildiğini gösterir.", // not read yet
  leaveOneOut: "Tarayıcınızın geri düğmesiyle listenizi görene kadar geri gidin ve hedefin yanındaki \"Not this\" düğmesine dokunun.", // not read yet
  anyDevice: "Bu sayfa telefonun, tabletin ya da bilgisayarın tarayıcısında çalışır; kurulacak bir şey yoktur.", // not read yet
  otherSites: (all) => `${all ? `${all} hastanenin her biri` : "Her hastane"} için küçük bir site var, ayrıca biri araştırmalar, biri de iyileşme hakkında; hepsini biz yaptık. Evet derseniz başka ekiplerin üç sitesine de sorabilirim: çalışmaları CiteGuard'a, araştırma terimlerini Endpoint Primer'a, ekimi Sow Clock'a.`, // not read yet
  noCookies: "Burada hesap da çerez de yok, ziyaretinizi de saymıyoruz.", // not read yet
  slow: "Anahtar sözcüklere göre baktım, çünkü yapay zekâ şu anda yavaş.",
  noAi: "Yapay zekâ yok, bildiğim sözcüklere baktım.",
  needsAi: "Yapay zekâ olmadan bunu yanıtlayamam.",
  askLater: "Lütfen bana daha sonra yeniden sorun.",
  setOneUp: "Bir yapay zekâ ayarlayabilir ya da dokunarak devam edebilirsiniz.",
  inEnglish: "Bu metin İngilizce. Yapay zekâ olmadan onu çeviremem.",
  byWords: "Yazdıklarınızda anahtar sözcükler aradım.",
  check: "Lütfen kontrol edin.",
  leaveOut: "Uymayanları çıkarın, sonra devam edin.",
  nothingNew: "Yazdıklarınızda anahtar sözcükler aradım ve yeni bir şey bulamadım.",
  noGoal: "Bunda bir hedef bulamadım. Sizin için önemli olana dokunun ya da başka sözcüklerle söyleyin.",
  otherFigure: "Öteki sayının nasıl hesaplandığını buradan kimse söyleyemez.",
  onlyThen: "Ameliyattan sonra yalnızca bir kez, yaklaşık altı ay sonra soruldu, bu yüzden bu sayfa daha erken ya da daha geç nasıl olduğunu söyleyemez.",
  whateverHealth: "Bu sayılar şu ya da bu hastalıkla nasıl olduğunu söylemez. Cerrahınız sizin sağlık durumunuzdaki biri için daha fazlasını söyleyebilir.",
  ownWords: "Bunlar insanların kendi yanıtlarıdır, bir doktorun bulgusu değildir ve kimseye nedeni sorulmadı.",
  abroad: "Burada yalnızca İngiltere'de NHS'nin ödediği ameliyatlar sayılıyor, bu yüzden bu sayfa başka bir ülkede nasıl olduğunu söyleyemez.",
  partial: "Kayıtlar hangi diz protezlerinin kısmi olduğunu söylemiyor, bu yüzden burada kimse bunu sayamaz. Hangisinin söz konusu olduğunu cerrahınız bilir.",
  both: "Bu sayfa ameliyatları sayar, bu yüzden iki kez ameliyat olan biri burada iki kez yer alabilir. Kayıtlar bunların kim olduğunu söylemiyor.",
  otherJoint: "Kimseye başka bir ekleminin de ağrıyıp ağrımadığı sorulmadı. Rakamlar ameliyat edilen eklemle ilgilidir.",
  redone: "Burada yalnızca ilk ameliyatlar sayılıyor, bu yüzden bu sayfa bir protez yeniden değiştirildiğinde nasıl olduğunu söyleyemez.",
  paid: "Burada yalnızca NHS'nin ödediği ameliyatlar sayılıyor, nerede yapılmış olurlarsa olsunlar.",
  waiting: "Burada sayılan herkes ameliyat oldu, bu yüzden bu sayfa beklemenin ne getireceğini söyleyemez.",
  whoAnswered: "Yaklaşık her dört kişiden biri nasıl geçtiğini NHS'ye anlattı; burada yalnızca onlar sayılıyor, ötekilerin nasıl olduğunu kimse bilmiyor.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Onlarda durum, formda yardım gerekenlerdeki kadar daha kötü olsaydı, herkes arasında 100 kişiden ${everyone} değil, ${worse} kişi olurdu.`,
  howSure: "Bu sayfadaki \"How sure is this?\" bölümü daha fazlasını anlatır.",
  itsRange: "Bu sayının çevresindeki aralık ve onu nasıl hesapladığımız, bu sayfadaki \"How sure is this?\" bölümünde.", // not read yet
  nobodyCounted: "Bunu burada kimse saymadı. Sizin sağlık durumunuzdaki biri için riski cerrahınız söyleyebilir.",
  sorry: "Başınız sağ olsun.",
  lasts: "Yeni bir eklemin ne kadar dayandığı kimseye sorulmadı. Cerrahınız bu konuda bilinenleri söyleyebilir.",
  notOurs: "Buna siz ve cerrahınız karar verirsiniz. Bu sayfa yalnızca başkalarında nasıl olduğunu gösterir.",
  noRanking: "Bu sayfa tek tek cerrahlar hakkında bir şey bilmez ve hastaneleri sıralamaz. Hastanenizin hangisi olduğunu söylerseniz, orada ameliyat olanlar için nasıl geçtiğini sorabilirim.",
  noCoward: "Bir ameliyatı iyice düşünmek korkaklık değildir. Kimin haklı olduğunu söyleyemem, ama başkalarında nasıl olduğunu gösterebilir ya da cerrahınıza ne soracağınızı yazmanıza yardım edebilirim.",
  afraid: "Ameliyattan korkmak utanılacak bir şey değildir. Başkalarında nasıl olduğunu gösterebilir ya da cerrahınıza ne soracağınızı yazmanıza yardım edebilirim.",

  onTheCards: "Her kartta kaç kişinin incelendiği ve nelere dikkat etmek gerektiği yazar.",
  askCiteGuard: "Başka bir ekibin sitesi olan CiteGuard, bir çalışmanın geri çekilip çekilmediğine bakabilir ve oraya yalnızca çalışmaların numaraları gider. Sorayım mı?",
  isLooking: "CiteGuard bakıyor.",
  notWithdrawn: (n, name) => (n === 1 ? `Bu çalışma geri çekilmemiş: ${name}.` : `Bu ${n} çalışmanın hiçbiri geri çekilmemiş.`),
  withdrawn: (name) => `Bu çalışma geri çekilmiş: ${name}. Bu çalışmaya güvenmeyin.`,
  lookedOn: (day) => `Başka bir ekibin sitesi olan CiteGuard ${day} tarihinde baktı.`,
  citesWithdrawn: (name) => `${name}, geri çekilmiş bir araştırmayı kaynak gösteriyor ama bu tek başına, bir çalışmanın yanlış olduğu anlamına gelmez.`, // not read yet
  halfLooked: "Her zaman iki araştırma kaydına da bakamadı.", // not read yet
  noWordOn: (n) => (n === 1 ? "Bir çalışma için daha yanıt vermedi; bundan o çalışma hakkında bir sonuç çıkarılamaz." : `${n} çalışma için daha yanıt vermedi; bundan o çalışmalar hakkında bir sonuç çıkarılamaz.`), // not read yet
  noCiteGuard: "CiteGuard'a şu anda ulaşılamıyor; bundan çalışmalar hakkında bir sonuç çıkarılamaz.", // not read yet

  and: "ve",
  or: "veya",
  heard: (words) => `Şunu duydum: ${words}.`,
  heardBut: (words, others) => `Şunu duydum: ${words}, ama ${others} kimseye sorulmadı.`,
  nobodyAsked: (others) => `${others} kimseye sorulmadı.`,
  notAsked: "Bu kimseye sorulmadı.",
  onlyThere: { kneel: "diz çöküp çökemedikleri", giveway: "dizlerinin boşalıp boşalmadığı", sudden: "ani ve keskin ağrılarının olup olmadığı", socks: "çoraplarını kendilerinin giyip giyemediği" },
  notWith: (joint, topics) => `Yeni ${JOINT[joint].word} takılanlara ${topics} sorulmadı.`,
  whatElse: "Sizin için başka ne önemli?",
  closest: (question, could) => `En yakın soru: Kaç kişi ${could}?`,
  whichJoint: "Dizinizle mi, kalçanızla mı ilgili?",
  choice: "Ameliyat olup olmamaya siz ve cerrahınız karar verirsiniz.",
  ifRight: "Doğruysa devam edin.",
  onePerson: "Aynı anda yalnızca bir kişiye bakabilirim.", // not read yet
  forAnother: "Başka biri için lütfen yeniden başlayın ve yalnızca onun hakkında yazın.", // not read yet
  nothingHeard: "Bunda sayılacak bir şey bulamadım: yeniden ne yapabilmek istiyorsunuz?",
  ifHelpIsNeeded: "Şu anda birinin yardıma ihtiyacı varsa 999'u arayın. Bekleyemeyecek başka bir durum varsa 111'i arayın.", // not read yet
  thereAlready: "Bu zaten sayfada.",
  ofEveryone: "Bu, herkes içindir.",
  thenLikeYou: "Ameliyattan önce sizinle benzer durumda olanların sonuçlarını görmek için lütfen sayfadaki sizinle ilgili soruları dokunarak yanıtlayın.", // not read yet
  tapFirst: "Lütfen önce sayfadaki sizinle ilgili soruları dokunarak yanıtlayın. Bu yanıtlar sayfadan hiç çıkmaz.",
  sheetReady: "Soru kâğıdınız sayfada. Okuyun, istediğinizi değiştirin ve yazdırın.",
  whatAgain: "Yeniden ne yapabilmek istiyorsunuz?",
  whatNext: "Başka bir hedefe bakabilir, bana neyin işe yaradığını ya da hastanenizde nasıl geçtiğini sorabilir veya randevunuz için bir soru kâğıdı yazdırabilirsiniz.",

  askGoal: "Benim durumumda bunu daha olası ya da daha az olası yapan ne olabilir?",
  askHospital: "Burada ameliyat ettiğiniz, benim gibi kişilerde bu nasıl oldu?",
  askNever: (quote) => `Şunu söyledim: ${quote}. Bu benim için gerçekçi mi, ne zaman?`,
};
