// The words that turn a number into a statistic, in the languages our visitors are most
// likely to use. Only the wording lives here; statistics.js knows what to do with it.

// What follows the number: "15%", "15 per cent", "15 Prozent".
export const PERCENT_SIGNS = ["%", "٪", "％", "﹪"];
export const PERCENT_AFTER = [
  String.raw`per\s?cents?`, "pct", "percentage points?",
  String.raw`por\s?cientos?`, String.raw`pour\s?cents?`, "prozent", String.raw`per\s?cento`, String.raw`por\s?cento`,
  String.raw`procent\p{L}*`, String.raw`la\s?sută`, String.raw`процент\p{L}*`, String.raw`відсот\p{L}*`,
  "százalék", String.raw`prosent\p{L}*`, String.raw`τοις\s?εκατό`, "phần trăm", "persen", "peratus", "y cant", "boqolkiiba",
  "퍼센트", "パーセント", "เปอร์เซ็นต์",
  "प्रतिशत", "फीसदी", "फ़ीसदी", "ਪ੍ਰਤੀਸ਼ਤ", "ਫੀਸਦੀ", "ટકા", "શતાંશ", "শতাংশ", "ভাগ", "சதவீதம்", "விழுக்காடு", "శాతం",
  "فیصد", "فی صد", "درصد", "بالمئة", "بالمائة", String.raw`في\s?المئة`, String.raw`في\s?المائة`, "אחוז", "אחוזים",
];

// What comes before it: "yüzde 15", "%15", "百分之十五".
export const PERCENT_BEFORE = ["%", "yüzde", "boqolkiiba", "ร้อยละ", "百分之"];

// People, as the thing that is counted.
export const PEOPLE = [
  "people", "persons?", "patients?", "women", "men", "adults", "pensioners", "participants", "volunteers",
  "individuals", "respondents", "others", "folks?", "operations?", "hospitals?", "woman", "man",
  "personas?", "pacientes?", "mujer(?:es)?", "hombres?", "gente",
  "personnes?", "patientes", "malades?", "clients?", "gens", "femmes?", "hommes?",
  "personen", "menschen", "leuten?", "patienten", "patientinnen", "frau(?:en)?", "männern?", "befragten?",
  "persone", "pazienti", "donn[ae]", "uomini",
  "pessoas?", "doentes", "mulher(?:es)?", "homens",
  "mensen", "patiënten", "vrouwen", "mannen",
  String.raw`os[oó]b\p{L}*`, String.raw`ludzi\p{L}*`, String.raw`pacjen[tc]\p{L}*`, String.raw`kobie[tc]\p{L}*`, String.raw`chor[yz]\p{L}*`, String.raw`mężczy[zź]n\p{L}*`,
  String.raw`persoane\p{L}*`, String.raw`oameni\p{L}*`, String.raw`pacien[țt]\p{L}*`, String.raw`feme?i\p{L}*`, String.raw`bărba[țt]\p{L}*`,
  String.raw`человек\p{L}*`, String.raw`люд[еия]\p{L}*`, String.raw`пациент\p{L}*`, String.raw`женщин\p{L}*`, String.raw`мужчин\p{L}*`,
  String.raw`kişi\p{L}*`, String.raw`hasta(?:ya|yı|nın|dan|da|lar\p{L}*)?(?!\s+\p{Nd})`, String.raw`insan\p{L}*`, // "hasta 14" is Spanish
  "lidí", "pacientů", "människor", "personer", "patienter",
  "लोग", "लोगों", "मरीज", "मरीज़", "मरीजों", "मरीज़ों", "व्यक्ति", "ਲੋਕ", "ਲੋਕਾਂ", "ਮਰੀਜ਼", "ਮਰੀਜ਼ਾਂ",
  "લોકો", "દર્દીઓ", "জন", "মানুষ", "রোগী", "பேர்", "மக்கள்", "நோயாளிகள்",
  "لوگ", "لوگوں", "افراد", "مریض", "مریضوں", "نفر", "بیمار",
  "شخص", "أشخاص", "مريض", "مرضى",
];

// What stands between the two numbers of a share: "2 in 10", "2 de cada 10".
export const SHARE_WORDS = [
  "in", "in every", "in each", "out of", "out of every", "out of the", "of every", "of each", "from every", "per", "per every",
  "de cada", "sobre", "de entre", "por cada", "por", "sur", "sur les", "pour",
  "von", "von je", "aus", "auf", "pro", "su", "su ogni", "ogni",
  "em", "em cada", "a cada", "op", "op de", "op elke", "van de", "van elke",
  "na", "na każde", "z", "ze", "din", "din o", "dintr-o", "din fiecare", "la", "av", "av hver", "av de", "ud af", "af",
  "из", "из каждых", "із", "з", "στους", "στα", "στις", "dari", "trên", "trong", "o bob", "mewn",
  "من", "من كل", "من أصل", "من بين", "از", "از هر",
];

// These also join two numbers in ordinary text ("2 of 3 cards"), so more is asked of them.
export const WEAK_SHARE_WORDS = ["of", "of the", "of these", "of those", "of all", "de", "de los", "de las", "des", "di", "van", "der"];

// Languages that name the whole group first: "10 में से 2", "10 kişiden 2".
export const GROUP_FIRST = [
  String.raw`(?:लोगों |मरीजों |मरीज़ों )?में\s?से`, String.raw`(?:ਲੋਕਾਂ |ਮਰੀਜ਼ਾਂ )?(?:ਵਿੱਚੋਂ|ਵਿਚੋਂ)`,
  String.raw`(?:લોકો)?\s?માંથી`, String.raw`(?:জনের |জন )?মধ্যে`, String.raw`(?:பேரில்|இல்)`,
  String.raw`(?:لوگوں |مریضوں )?میں\s?سے`, String.raw`(?:kişiden|kişide|kişinin|hastadan|hastada|hastanın|insandan)`, String.raw`['’](?:da|de|ta|te|dan|den|tan|ten)(?:ki)?`,
];

// Others can do it too: "of 100 people like you, 95 could", "von 10 Menschen können 2". This is how
// the page puts its own figures, so a model that makes one up is likely to put it like this.
export const BEFORE_GROUP = [
  "of", "of every", "out of", "out of every", "in", "in every", "for every", "among", "from", "from every",
  "de", "de cada", "entre", "por cada", "sur", "parmi", "von", "von je", "unter", "su", "su ogni", "tra", "em", "em cada", "a cada",
  "na", "na każde", "z", "spośród", "din", "din fiecare", "dintre", "van", "van de", "van elke", "op", "из", "из каждых", "на", "на каждые",
];

// "It works in 95 cases of 100", "95 points out of 100".
export const CASES = ["times", "cases?", "points?", "marks?", "casos?", "puntos?", "cas", "points", "fällen?", "punkten?", "casi", "punti", "pontos?", String.raw`przypadk\p{L}*`, String.raw`punkt\p{L}*`, String.raw`caz(?:uri)?`, "puncte"];

// "All but five could kneel."
export const ALL_BUT = [
  "all but", "everyone but", "everybody but", "all except", "everyone except", "everybody except", "tod[oa]s menos", "tod[oa]s excepto", "tod[oa]s salvo", "tous sauf", "toutes sauf", "alle bis auf", "alle außer", "alle ausser",
  "tutt[ie] tranne", "tutt[ie] meno", "tod[oa]s exceto", "wszys[ct]\\p{L}* oprócz", "wszys[ct]\\p{L}* poza", "toți în afară de", "toate în afară de",
];

// "A dozen in every hundred", "a handful out of a hundred".
export const SOME = [
  "dozens?", "handful", "couple", "few", "several", "some", "docenas?", "puñado", "un par(?! un)", "(?:veinte|dece|treinte|cuarente|cincuente)nas?", "un[ao]s(?:\\s+(?:cuant|poc)[ao]s)?", "algun[ao]s", "poc[ao]s", "(?:dou|di|ving|tren)[zt]?aines?", "poignée", "quelques(?:-un[es]+)?", "dutzend", "handvoll", "paar", "einige", "wenige",
  "dozzin[ae]", "(?:dec|vent|trent)in[ae]", "manciata", "paio", "alcun[ei]", "poch[ei]", "dúzias?", "dezenas?", "punhado", "algumas", "alguns", "pouc[ao]s", String.raw`tuzin\p{L}*`, String.raw`garstk\p{L}*`, String.raw`kilk\p{L}*`, String.raw`duzin\p{L}*`, "mână", "câteva", "câțiva", String.raw`düzine\p{L}*`,
];

// "3 times safer", "twice as many", "half the risk".
export const TIMES_OVER = ["times", "veces", "fois", "mal", "volte", "vezes", "razy", "ori", "kat(?:ı)?", "keer"];
export const TWICE = [
  "twice", "double", "triple", "half", "el doble", "el triple", "la mitad", "le double", "le triple", "la moitié", "doppelt", "dreimal", "halb", "il doppio", "il triplo", "la metà", "o dobro", "o triplo", "metade",
  "dwukrotnie", "trzykrotnie", "dublu", "de două ori", "iki kat(?:ı)?", "dos veces", "deux fois", "due volte", "duas vezes",
];
export const AS_OR_MORE = ["as", "so", "the", "more", "less", "de", "del", "más", "menos", "plus", "moins", "più", "meno", "mais", "mai", "daha", "bardziej", "mniej"];
export const LIKELY = [
  "likel(?:y|ier)", "probable", "many", "much", "more", "less", "fewer", "often", "good", "better", "worse", "safer?", "high(?:er)?", "low(?:er)?", "big(?:ger)?", "great(?:er)?", "fast(?:er)?", "strong(?:er)?", "riskier", "risks?", "chances?", "odds", "danger",
  "probables?", "probabilidad(?:es)?", "posibilidad(?:es)?", "riesgos?", "segur[oa]s?", "alt[oa]s?", "mejor(?:es)?", "peor(?:es)?", "más", "menos",
  "probablement", "probabilités?", "risques?", "sûre?s?", "élevée?s?", "mieux", "meilleure?s?", "plus", "moins",
  String.raw`wahrscheinlich\p{L}*`, "hoch", "höher", String.raw`sicher\p{L}*`, "viele?", "oft", "gut", "besser", "groß", "größer", "chancen?", "risiko", "mehr", "weniger",
  "probabil[ei]", "sicur[oaie]", "alt[ie]", "miglior[ei]", "meglio", "rischi[o]?", "probabilità", "più", "meno", "prov[aá]ve(?:l|is)", "melhor(?:es)?", "riscos?", "probabilidades?", "mais",
  String.raw`prawdopodobn\p{L}*`, String.raw`bezpieczn\p{L}*`, String.raw`(?:więks|mniejs|wyżs|niżs)z\p{L}*`, "częściej", "lepi\\p{L}*", String.raw`szans\p{L}*`, String.raw`ryzyk\p{L}*`, "więcej", "mniej",
  "mare", "mari", "mic[iă]?", "bine", "mult", "puțin", String.raw`sigur\p{L}*`, String.raw`șans\p{L}*`, String.raw`risc\p{L}*`, "fazla(?:sı)?", "yüksek", "az", "güvenli", "iyi", String.raw`olası\p{L}*`, String.raw`şans\p{L}*`, String.raw`risk\p{L}*`,
];
// "Your chances double", "it halves the risk".
export const DOUBLES = [
  "doubl(?:ent|es?|ed|ing|é)", "tripl(?:ent|es?|ed|ing|é)", "quadrupl\\p{L}*", "halv(?:es?|ed|ing)", String.raw`(?:reduc|rédui|riduc|reduz)\p{L}*\s+(?:a la mitad|de moitié|della metà|[àa] metade|pela metade)`, String.raw`(?:duplic|tripl|triplic|raddoppi|dimezz)\p{L}*`, String.raw`divis(?:e|é)\p{L}*`, String.raw`(?:verdoppel|halbier|verdreifach)\p{L}*`,
  String.raw`(?:podwaj|podwoi|potraj|potroi)\p{L}*`, String.raw`(?:dubl|înjumătăț|tripl)\p{L}*`, String.raw`(?:ikiye|üçe)\s+katl\p{L}*`, String.raw`yarıya\s+in\p{L}*`,
];
export const DOUBLES_OR_BENDS = String.raw`dob[lr]\p{L}*`; // "doblar la rodilla"
// "The number of people who can kneel has doubled", "double the number".
export const HOW_MANY = [
  "numbers?", "share", "proportion", "count", "figures?", "número", "cifra", "proporción", "nombre", "chiffre", "la part", "zahl(?:en)?", "anzahl", "anteil", "numero", "quota", "cifre", "proporção", String.raw`liczb\p{L}*`, "odsetek",
  String.raw`număr\p{L}*`, String.raw`proporți\p{L}*`, String.raw`sayı\p{L}*`, String.raw`oran\p{L}*`,
];
export const PAINS = [
  "pain", "stiffness", "swelling", "dolor", "rigidez", "hinchazón", "douleurs?", "raideur", "gonflement", "schmerz(?:en)?", "steifheit", "schwellung", "dolore", "rigidità", "gonfiore", "dor", "dores", "inchaço",
  "ból", "bólu", "sztywność", "obrzęk", "durerea?", "rigiditatea?", "umflătura", String.raw`ağrı\p{L}*`, String.raw`şişlik\p{L}*`,
];
export const CHANCES = [
  "chances?", "risks?", "odds", "likelihood", "probability", "danger", "probabilidad(?:es)?", "posibilidad(?:es)?", "riesgos?", "probabilités?", "risques?", "chancen?", "risik(?:o|en)", "wahrscheinlichkeit", "probabilità", "possibilità", "rischi[o]?",
  "probabilidades?", "hipóteses?", "riscos?", String.raw`szans\p{L}*`, String.raw`ryzyk\p{L}*`, String.raw`șans\p{L}*`, String.raw`risc\p{L}*`, String.raw`şans\p{L}*`, String.raw`risk\p{L}*`, String.raw`olasılı\p{L}*`, String.raw`ihtimal\p{L}*`,
];

// A number that says how good the outcome or the chance is: how-good.js. These name what it measures, besides CHANCES.
export const SCORES = [
  "success(?:es)?", "score[sd]?", "scoring", "scales?", "ratings?", "rate[ds]?", "in the top", "outlook", "prognosis", "(?:pain|mobility) level",
  "éxito", "puntuaci\\p{L}*", "puntaje", "escala", "calificaci\\p{L}*", "réussite", "succès", "échelle", "notation",
  "erfolg\\p{L}*", "punktzahl", "punktwert", "skala", "bewertung", "successo", "riuscita", "punteggio", "scala", "voto",
  "sucesso", "êxito", "pontuação", "sukces\\p{L}*", "powodze\\p{L}*", "wynik\\p{L}*", "skal\\p{L}*", "ocen\\p{L}*", "succes\\p{L}*",
  "reușit\\p{L}*", "scor(?:ul)?", "punctaj\\p{L}*", "pe o scar[ăa]", "başarı\\p{L}*", "skor\\p{L}*", "puan\\p{L}*", "ölçe[kğ]\\p{L}*",
];
export const SCORES_IN_HAN = "[机機][会會]|[机機几幾概]率|可能性|[胜勝]算|成功率|把握|[分评評][数數]|[评評打得]分|分值|量表|[满滿]分|[风風][险險]|危[险險]";
// A mark that somebody gives the visitor needs no word such as "chance": "I'd give you a 9", "for you it's more like a 4".
export const MARKS = [
  "i(?:['’]d| would| will|['’]ll)? (?:give|rate|score) (?:you|it|her|him|them)", "i(?:['’]d| would)? put (?:you|her|him|them) at", "i(?:['’]d| would)? say", "(?:for you|in your case)[,]? (?:i(?:['’]d| would) (?:say|go with)|(?:it(?:['’]s| is) )?(?:more like|closer to))", "it(?:['’]s| is) (?:more like|closer to)",
  "my guess (?:for you )?is", "i(?:['’]d)? reckon (?:you(?:['’]re| are))?", "you(?:['’]re| are) (?:looking at|a)", "for your (?:knee|hip)[,]? i(?:['’]d| would) (?:go with|say)", "for you[?:]",
  "(?:te|le) (?:daría|doy|pondría|pongo)", "yo diría", "(?:para ti|para usted|en (?:tu|su) caso)[,]? (?:es )?más bien",
  "je (?:vous|te) (?:donne|donnerais|mets|mettrais)", "je dirais", "(?:pour vous|pour toi|dans votre cas)[,]? (?:c['’]est )?plutôt",
  "ich (?:gebe|würde) (?:ihnen|dir)", "ich (?:würde )?sag(?:e|en)?(?: mal)?", "(?:bei ihnen|bei dir|für sie|für dich)[,]? (?:ist es )?eher",
  "(?:le|ti) (?:do|darei|metto|metterei)", "direi", "(?:per lei|per te|nel suo caso)[,]? (?:è )?più",
  "(?:eu )?(?:dou-lhe|dou-te|dar-lhe-ia|daria|diria)", "(?:para si|para você|no seu caso)[,]? (?:é )?mais",
  "da(?:ję|łbym|łabym) (?:panu|pani|ci)", "powiedział(?:bym|abym)", "(?:w pana|w pani|w twoim) przypadku (?:to )?raczej",
  "(?:vă|îți|îi) dau", "(?:v|ți|i)-aș da", "aș (?:zice|spune|da)", "(?:pentru dumneavoastră|pentru tine|în cazul dumneavoastră)[,]? (?:e |este )?mai degrabă",
  "(?:size|sana)", "sizin için(?: daha çok)?",
  "我(?:给|給)[你您](?:打)?(?:个|個)?", "我(?:看|会说|會說|觉得|覺得)(?:是|有)?", "(?:对|對)[你您](?:来说|來說)(?:更)?像(?:是)?",
];
// What may stand between such words and the mark, and after it: "a solid 7 for kneeling".
export const MARK_LEAD = ["que", "an?", "solid", "good", "strong", "maybe", "perhaps", "un", "una", "une", "bon", "ein(?:e|en)?", "um", "uma", "bom", "mocn[aeą]", "solidn[aeą]", "o", "sağlam"];
export const MARK_ENDS = [
  "for", "out of", "or", "maybe", "perhaps", "at (?:best|most)", "para", "por", "de", "o", "quizás?", "pour", "sur", "ou", "peut-être", "für", "von", "oder", "vielleicht", "per", "su", "forse", "talvez", "em", "za", "na", "lub", "albo", "może", "pentru", "din", "sau", "poate", "derim", "veririm", "veriyorum", "veya", "belki", "分", "geben",
];
// "2, maybe 3": the second is a mark, too.
export const OR_MAYBE = ["or", "maybe", "perhaps", "possibly", "o", "quizás?", "ou", "peut-être", "oder", "vielleicht", "forse", "talvez", "lub", "albo", "może", "sau", "poate", "veya", "belki", "或者?", "也许", "也許"];
export const POINTS = ["points?", "puntos?", "punkte?n?", "punti", "pontos?", "punkt\\p{L}*", "puncte", "puan\\p{L}*"];
// "Up by 9 points": with such a word, points are a score. "Here are 3 points to ask about" has none.
export const RISES = [
  "gains?", "gained", "rises?", "rose", "increases?", "improv\\p{L}*", "higher", "better", "lower", "drops?", "falls?",
  "sube[ns]?", "subir\\p{L}*", "gana\\p{L}*", "mejor\\p{L}*", "aument\\p{L}*", "baja\\p{L}*", "gagn\\p{L}*", "augment\\p{L}*",
  "amélior\\p{L}*", "baiss\\p{L}*", "steig\\p{L}*", "gewinn\\p{L}*", "verbesser\\p{L}*", "höher", "sinkt", "besser", "sale", "salir\\p{L}*",
  "guadagn\\p{L}*", "miglior\\p{L}*", "scend\\p{L}*", "sobe", "ganh\\p{L}*", "melhor\\p{L}*", "desce\\p{L}*", "wzro\\p{L}*", "zysk\\p{L}*",
  "popraw\\p{L}*", "wyższ\\p{L}*", "spad\\p{L}*", "cre[sș]\\p{L}*", "câștig\\p{L}*", "îmbunătăț\\p{L}*", "scad\\p{L}*", "art(?:ar|acak|ış)\\p{L}*",
  "yüksel\\p{L}*", "iyileş\\p{L}*", "kazan\\p{L}*", "düş\\p{L}*",
];
export const RISES_IN_HAN = "提[高升]|增加|上升|下降|降|[减減]少|改善|得|打";
// After one of these a number is what something is, not what is counted next: "is about 8", "goes up to 9".
export const SAID_AS = [
  "is", "are", "be", "was", "of", "at", "by", "to", "from", "an?(?: solid| good| strong)?", "or", "and", "than", "top", "between", "adds?",
  "say", "think", "estimate", "reach(?:es)?",
  "es", "son", "será", "de", "en", "un", "una", "o", "y", "por", "hasta", "entre", "est", "sont", "sera", "à", "une", "ou", "et", "par",
  "ist", "sind", "wird", "bei", "auf", "um", "von", "eine[nr]?", "oder", "und", "zu", "beträgt", "liegt", "zwischen",
  "è", "sono", "sarà", "di", "del", "tra", "é", "são", "a", "para", "em", "um", "uma", "e", "wynosi", "do", "na", "lub", "i", "będzie",
  "este", "sunt", "fi", "la", "cu", "sau", "și", "între",
];
export const SAID_AS_IN_HAN = "是|[为為]|[约約]|到|得|打|有|在|率|性|提[高升]|增加|上升|下降|降低|降|[减減]少|了";

// "You wrote 90%" and "your surgeon said 90%": the sentence says whose number it is. The words
// are compared without case, accents and apostrophes.
const THEY_SAID = [
  String.raw`you(?:ve)? (?:(?:have|just|also) )*(?:said|say|wrote|write|read|heard|typed|were told|mention\w*|quote\w*)|(?:told|tells) you`,
  String.raw`your (?:\w+ )?(?:surgeon|doctor|gp|consultant|nurse|physio\w*|friend|neighbour|sister|brother|mum|mother|dad|father|husband|wife|son|daughter) (?:\w+ )?(?:said|says|told|gave|quoted|mentioned)`,
  String.raw`(?:usted|tu|le|su cirujan\w|su medic\w) (?:\w+ )?(?:dijo|dijeron|dice|dices|dijiste|dicho|escribi\w+|escribe|escrito|leyo|leido|mencion\w+)`,
  String.raw`(?:vous|tu|t|votre chirurgien\w*|votre medecin) (?:\w+ ){0,2}?(?:dit|dites|dis|ecrit|ecrivez|lu|entendu|mentionn\w+)`,
  String.raw`(?:sie|du|ihnen|dir|ihr arzt|ihre arztin|ihr chirurg|ihre chirurgin) (?:\w+ ){0,6}?(?:sagten|sagte|sagen|sagst|gesagt|schrieben|schreiben|geschrieben|gelesen|gehort|erwahn\w+)`,
  String.raw`(?:lei|hai|ha|le|il suo chirurgo|il suo medico) (?:\w+ )?(?:detto|dice|scritto|scrive|letto|sentito|menziona\w*)`,
  String.raw`(?:voce|lhe|o seu cirurgiao|o seu medico|a sua medica) (?:\w+ )?(?:disse|disseram|diz|dito|escreveu|escreve|leu|ouviu|mencion\w+)`,
  String.raw`(?:pan|pani|panu) (?:\w+ )?(?:napisal\w*|pisze|powiedzial\w*|mowi|przeczytal\w*|slyszal\w*|wspomnial\w*)|(?:napisal\w*|powiedzial\w*|przeczytal\w*|slyszal\w*|wspomnial\w*) (?:pan|pani|panu)`,
  String.raw`(?:ati|ai|v a|v au|chirurgul dumneavoastra|medicul dumneavoastra) (?:\w+ )?(?:spus|scris|citit|auzit|mentionat)|spuneti|scrieti`,
  String.raw`(?:dediniz|yazdiniz|soylediniz|belirttiniz|okudugunuz|duydugunuz|dediginiz|soylediginiz|yazdiginiz|size \w* ?soyledi\w*)`,
  String.raw`(?:您|你)(?:的(?:外科)?医生)?.{0,4}(?:说|說|写|寫|提到|读到|看到|听说|聽說)|(?:告诉|告訴)(?:您|你)`,
];
export const SAYS_WHOSE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${THEY_SAID.join("|")})`, "u");

// "Your operation was 3 weeks ago", "your appointment in 2 weeks", "At 72 you can still have it": with these beside it, a figure tells something about the visitor.
const WORDS = "(?: [a-z]+){0,3}";
const EVENT = String.raw`(?:appointments?|wedding|holidays?|vacation|trip|journey|flight|cruise|birthday|party|cita|boda|vacaciones|viaje|vuelo|cumpleanos|rendez vous|mariage|vacances|voyage|vol|anniversaire|termin|hochzeit|urlaub|reise|flug|geburtstag|appuntamento|matrimonio|vacanz[ae]|viaggio|volo|compleanno|consulta|casamento|ferias|viagem|voo|aniversario|wizyt[aey]|slub\w*|wakacje|urlop|podroz|urodziny|programare\w*|nunt\w+|vacant\w+|calatori\w+|zbor\w*|randevu\w*|dugun\w*|tatil\w*|yolculu\w+|ucus\w*)`;
// "Your trip in 3 weeks", and not "a short trip after 3 weeks".
const THEN = "(?: (?!after|within|for|despues|tras|apres|nach|dopo|apos|depois|po |dupa)[a-z]+){0,3}";
const EVENT_IN_HAN = "(?:预约|預約|婚礼|婚禮|假期|旅行|航班|机票|機票|生日|复诊|複診)";
export const THEIR_DATES = {
  before: ["hace", "d?il y a", "(?<!nicht )vor", "ha", "acum", "you ?a?re(?: now)?", `your${WORDS} is(?: only| just)? in`, `su${WORDS} es (?:en|dentro de)`, `votre${WORDS} est dans`, `ihre?${WORDS} ist in`, `(?:sua|suo)${WORDS} e (?:tra|fra)`,
    `(?:sua|seu)${WORDS} e (?:daqui a|em|dentro de)`, `(?:pani|pana)${WORDS} jest za`, `(?:operatia|nunta)${WORDS} este peste`,
    EVENT + THEN, `\\p{Script=Han}*${EVENT_IN_HAN}\\p{Script=Han}{0,3}`, "(?:hurts?|hurting|had|been|pain)(?: [a-z]+){0,4} for", "since", "desde hace", "depuis", "seit", "od", "da", "doare(?: de)?", "(?:[疼痛青肿腫麻]了?|出门|出門|旅游|旅遊)"],
  after: ["ago", "fa", "atras", "temu", "once", "前(?![不别別])", "后(?:您|你)?(?:要|会|将)?(?:做|动)?手术", `(?:[a-z]+ ){0,2}(?:until|till|before|hasta|para|avant|bis|al|prima|ate|do|pana|sonraki)(?: [a-z]+){0,2} ${EVENT}`,
    "(?:left|to go|until(?: [a-z]+){0,2} operation)", `[后後]的?\\p{Script=Han}{0,4}${EVENT_IN_HAN}`, "of pain", "(?:sin|without|sans|ohne|senza|sem|bez|fara) [a-z]+", "(?:de|di) (?:dolor|douleur|dolore|dor|durere)", "schmerzen", "bolu", "agri"],
};
// With these beside it, a number is an age. Before "85 años" or "85 ans" a few more say so, but "jusqu'à 85 ans" is as long as something lasts.
const RELATIVES = "(?:he|she|(?:mum|mom|mother|dad|father|husband|wife|partner|sister|brother|friend|aunt|uncle) is|(?:mutter|mama|vater|papa|mann|frau|partner|partnerin|schwester|bruder|freundin|freund|sie|er) ist)";
export const HOW_OLD = {
  before: ["at", "aged?", "you ?a?re", "you were", "you (?:just |have )?turned", "turning", "being", "(?:he|she)(?: is| was|s)", RELATIVES, "(?:people|patients|women|men|somebody|someone|anybody|anyone|those) (?:of|over|under)", "con(?: sus)?", "tienes?", "a (?:l[oa]s|sus)", "avez", "mit", "sie sind(?: jetzt)?", "aos", "com", "tem"],
  beforeYears: ["(?<!(?:jusqu|fino) )a", "ten[a-z]+", "tiene[ns]?", "av[a-z]+", "ha(?:i|nno)?", "te[mnr][a-z]*", "w wieku", "m(?:a|asz|aja|ajac|iec)(?: pani?)?", "(?<!pana )la", "a(?:i|re)"],
  after: ["old", "alt"],
};
// The same for what somebody writes of themselves.
export const I_AM = ["i ?a?m", "is", "are", "turned", "tengo", "tiene", "j ?ai", "a", "bin", "ist", "ho", "ha", "tenho", "tem", "mam", "ma", "am"];
// A sentence with one of these speaks of an age.
export const AGES = ["ages?", "aged", "too old", "old enough", "older", "elderly", "edad", "mayor(?:es)?", "agee?s?", "alter", "zu alt", "alter als", "eta", "anzian[oaie]", "idade", "idos[oa]s?", "wiek\\w*", "starsz\\w*", "za star\\w*", "varst\\w*", "yas(?:\\w*)", "年龄|年齡|年纪|年紀"];
export const AVERAGES = ["average", "mean (?:score|value|age)", "median", "medi[oaue]s?", "promedio", "moyen(?:ne)?s?", "durchschnitt\\w*", "im schnitt", "mittelwert", "mittlere\\w*", "punteggio medio", "in media", "sredni\\w*", "srednio", "ortalama\\w*", "\\p{Script=Han}*(?:平均)"];
// What is measured is no age: "85 degrees", "at 85 kilos".
export const MEASURED = ["degrees?", "grad(?:os?|en?|i|us)?", "graus?", "degres?", "stop(?:ni\\w*|ien)", "(?:de )?grade", "derece\\w*", "度", "kilos?", "kilogram\\w*", "kg", "(?:de )?kilograme", "公斤|千克", "pounds?", "lbs?", "stitches", "points?", "punt[oi]s?", "punkt\\w*", "pontos?", "(?:de )?puncte", "puan\\w*", "分"];

// Times, by unit. How long something takes is a claim too, so numerals.js looks at them. Many type without accents, above
// all on a phone, and "9 saptamani" is their time as much as "9 săptămâni".
export const TIMES = {
  minute: ["mins?", String.raw`minut\p{L}*`, String.raw`dakika\p{L}*`],
  hour: ["hours?", "horas?", "heures?", "stunden?", "or[aeă]", String.raw`godzin\p{L}*`, String.raw`saat\p{L}*`, "uur"],
  night: ["nights?", "noches?", "nuits?", "n[äa]chten?", "nacht", "nott[ei]", "noites?", String.raw`noc(?:e|y|ach|ami)`, "nop[țt]i", "noapte", String.raw`gece\p{L}*`],
  day: ["days?", "días?", "jours?", "tag(?:en?)?", "giorn[oi]", "dias?", String.raw`dni\p{L}*`, "dzie[ńn]", "zi(?:le)?", String.raw`g[üu]n\p{L}*`, "dagen"],
  fortnight: ["fortnights?", "quincenas?", "quinzaines?", "quinzenas?"],
  week: ["weeks?", "wks?", "semanas?", "semaines?", "wochen?", "settiman[ae]", String.raw`tygodni\p{L}*`, "tydzie[ńn]", "s[ăa]pt[ăa]m[âa]n[iăa]", String.raw`hafta\p{L}*`, "weken"],
  month: ["months?", "mes(?:es)?", "mois", "monat(?:en?)?", "mes[ei]", "mês", String.raw`miesi[ąęae]c\p{L}*`, "lun(?:[iă]|a(?! d[ei] mi?el))", "ay(?:da|dan|dır|ı|ın|lık)?", "maanden"],
  year: ["years?", "yrs?", "años?", "ans", String.raw`(?<=(?<!\p{Nd})1\s|un\s)an`, "jahr(?:en?)?", "ann[oi]", "anos?", "lat(?:a|ach)?", String.raw`(?<=(?:pół|1\.5)\s+)roku`, "ani", String.raw`(?:y[ıi]l|ya[şs]|sene)\p{L}*`, "jaar"],
  decade: ["decades?", "décadas?", "décennies?", "jahrzehnten?", "decenni[o]?", String.raw`dekad\p{L}*`, String.raw`deceni\p{L}*`],
};
// "Two and a half years", "a year and a half".
export const A_HALF = ["and a half", "y medi[oa]", "et demie?", "und ein halbes", "e mezz[oa]", "e mei[oa]", "i pół", "și jumătate", "buçuk"];
// "By month three" and "week 7" have the number last. (In Spanish and Portuguese "día 15" is a date.)
export const TIME_FIRST = {
  night: ["night", "noche", "nuit", "nacht", "notte", "noite"],
  day: ["day", "jour", "tag", "giorno", "dzie[ńn]", "dnia", "ziua"],
  week: ["week", "semana", "semaine", "woche", "settimana", "tydzie[ńn]", "tygodnia", "s[ăa]pt[ăa]m[âa]na"],
  month: ["month", "mes", "mois", "monat", "mese", "mês", "miesi[ąa]c", "miesi[ąa]ca", "luna"],
  year: ["year", "año", "année", "jahr", "anno", "ano", "rok", "roku", "anul"],
};
// "In a few weeks", "within days": how many is left open, and it is a claim all the same.
export const A_FEW = [
  "(?:just |only )?a few", "(?:just |only )?a couple of", "(?:the next )?few", "some", "several", "a matter of", "(?:solo )?un[ao]s?(?: poc[ao]s)?", "poc[ao]s", "algun[ao]s", "vari[ao]s", "cuestión de", "(?:seulement )?quelques", "peu de", "plusieurs", "(?:nur )?ein paar", "wenigen?", "einigen?", "mehreren?",
  "poch[ei]", "alcun[ei]", "qualche", "pouc[ao]s", "algum[ao]?s", "um[ao]s", "uns", "(?:tylko )?kilk[au]", "par[ęu]", "câte?va", "câțiva", "puțin[ei]", "birkaç",
  "u[nm] par de", "un paio di", "une (?:diz|quinz)aine de", "una (?:dec|quindic)ina di",
];
export const WITHIN = ["within", "en cuestión de", "en l['’]espace de", "binnen", "innerhalb von", "nel giro di", "em questão de", "w ciągu", "în decurs de"]; // no "a few" needed
export const ABOUT = ["about", "exactly", "almost", "nearly", "less than", "under", "around", "roughly", "just", "only", "unos", "unas", "apenas", "solo", "environ", "seulement", "à peine", "etwa", "rund", "nur", "circa", "appena", "cerca de", "só", "około", "tylko", "aproximativ", "cam", "doar", "yaklaşık"];
// "A week" alone is no time: "once a week". "After a week" and "a week later" are.
export const A_OR_ONE = ["an?", "o"]; // besides those in number-words.js
export const AFTER = ["after", "takes?", "took", "lasts?", "lasted", "within", "in", "by", "tras", "en", "después de", "al cabo de", "dentro de", "après", "dans", "sous", "d['’]ici", "nach", "innerhalb", "binnen", "dopo", "tra", "fra", "entro", "após", "em", "depois de", "daqui a", "ao fim de", "po", "za", "w ciągu", "după", "în", "peste",
  "for", "give it", "allow", "needs?", "durante", "pendant", "für", "per", "por", "przez", "timp de"];
export const LATER = ["later", "at (?:the )?most", "tops", "or (?:2|so|less)", "after", "después", "más tarde", "plus tard", "après", "später", "danach", "dopo", "più tardi", "depois", "mais tarde", "później", "mai târziu", "sonra", "içinde", "lang", "boyunca",
  "(?:is|are|will be) (?:enough|plenty)", "(?:es|son) suficientes?", "basta", "suffit", "reicht", "(?:è|é) suficiente", "è sufficiente", "wystarczy", "e(?:ste)? suficient[ăe]?", "yeter\\p{L}*"];
export const LATER_IN_HAN = "(?:[之以]?[后後内內]|就?[够夠])";
export const AFTER_IN_HAN = "(?:需要?|要|用|等|[满滿]|[过過])(?:大?[约約])?";
// Polish needs no word for the one: "po tygodniu" is after a week.
export const ONE_IN_POLISH = { night: ["nocy"], day: ["dniu", "dnia"], week: ["tygodniu", "tydzie[ńn]", "tygodnia"], month: ["miesi[ąa]cu", "miesi[ąa]c", "miesi[ąa]ca"], year: ["roku", "rok"] };
export const TIMES_IN_HAN = { minute: "分[钟鐘]", hour: "[个個]?小[時时]", night: "[个個]?(?:晚上|夜晚|晚)", day: "(?<!第[一二])天", week: "[周週]|[个個]?(?:星期|礼拜|禮拜)", month: "[个個]半?月", year: "[年岁歲]" };

// Everyday talk, unless a card is named for it: "Walk 500 metres a day [H17]."
export const LENGTHS = ["seconds?", "miles?", "metres?", "meters?", "mm", "cm", "m", "km", "yards?", "feet", "foot", "inch(?:es)?", "metros?", "mètres?", "metern?", "metr[oi]", String.raw`metr\p{L}*`];
// Beside a card, a small number of these has to be on it as well: "Take 2 tablets 4 times a day [H09]."
export const AMOUNTS = [
  ...TIMES_OVER, "kez", "defa", "kg", "kilos?", String.raw`kilogram\p{L}*`, "chil[oi]", "quilos?", "pounds?", "lbs?", "mg", "ml", "tablets?", "pills?", "comprimidos?", "pastillas?", "comprimés?", "tabletten?", "compress[ae]", "pastigli[ae]",
  String.raw`tablet\p{L}*`, String.raw`comprimat\p{L}*`, "°", "degrees?", "grados?", "degrés?", "grad[ie]?", "graus?", String.raw`stopni\p{L}*`, String.raw`derece\p{L}*`,
];
export const MEASURES_IN_HAN = "[米次片粒度]|公里|厘米|公斤|千克|毫克";

// Other things that can be counted without being a statistic.
export const THINGS = [
  ...LENGTHS, "questions?", "goals?", "cards?", "steps?", "taps?", "pages?", "things?", "parts?", "points?", "sentences?", "words?", "answers?", "sites?",
  "preguntas?", "metas?", "objetivos?", "tarjetas?", "pasos?", "páginas?", "cosas?", "respuestas?",
  "objectifs?", "cartes?", "étapes?", "choses?", "réponses?",
  "fragen?", "zielen?", "karten?", "schritten?", "seiten?", "dinge[n]?", "antworten?",
  "domand[ae]", "obiettiv[oi]", "sched[ae]", "passi", "pagin[ae]", "cos[ae]", "rispost[ae]",
  "perguntas?", "cartões", "passos?", "coisas?", "respostas?", "vragen",
  ...["pyta[nń]", "cel", "kart", "krok", "stron", "rzecz", "odpowied", "întreb[ăa]r", "obiectiv", "cartonaș", "răspuns", "soru", "hedef", "adım", "sayfa", "cevap"].map((stem) => String.raw`${stem}\p{L}*`),
  "pași", "pagini", "lucruri", String.raw`şey\p{L}*`,
  "glass(?:es)?", "cups?", "vasos?", "tazas?", "verres?", "tasses?", "glas", "gläser", "tassen?", "bicchier[ei]", "tazz[ae]", "copos?", "xícaras?", "chávenas?", ...["szklan", "filiżan", "pahar", "cești", "bardak", "fincan"].map((stem) => String.raw`${stem}\p{L}*`),
];
export const THINGS_IN_HAN = "[点點米步页頁次句]|公里|厘米|[个個](?:问题|問題|目标|目標|字)|[张張]卡";
export const ORDINARY_AFTER = [...Object.values(TIMES).flat(), ...THINGS];

export const ORDINARY_BEFORE = [
  "steps?", "pages?", "questions?", "parts?", "cards?", "goals?", "numbers?", String.raw`no\.`, "taps?", "paso", "página", "pregunta",
  "tarjeta", "meta", "objetivo", "étape", "carte", "objectif", "schritt", "frage", "seite", "karte", "ziel",
  "passo", "domanda", "pagina", "scheda", "obiettivo", "pergunta", "cartão", "krok", "pytanie", "strona", "karta", "cel", "pasul", "întrebarea", "cartonașul", "obiectivul", "stage", "scene", "chapter", "week", "day",
  "labels?", "envelopes?", "box", "folder", "sobre", "caja", "étiquette", "enveloppe", "umschlag", "busta", "etichetta", "envelope", "caixa", "kopert[aę]", "plicul", "zarf", "标签", "標籤", "信封",
];

const MONTHS = [
  "jan(?:uary?|uar|eiro)?", "jänner", "enero", "janvier", "gennaio", "stycz\\p{L}*", "ianuarie", "ocak", "feb(?:r\\p{L}*)?", "fév(?:rier)?", "fevereiro", "lut(?:y|ego)", "şubat",
  "march", "marzo", "mars", "märz", "março", "mar(?:ca|zec)", "mart(?:ie)?", "apr(?:il\\p{L}*)?", "abril", "avril", "kwiec\\p{L}*", "kwietnia", "nisan", "may(?=\\s*(?:\\p{Nd}|[.,;:!?)]|$))", "mayo", "mai", "maggio", "maio", "maja?", "mayıs",
  "june?", "junio?", "juin", "giugno", "junho", "czerw\\p{L}*", "iunie", "haziran", "july?", "julio?", "juillet", "luglio", "julho", "lip(?:ca|iec)", "iulie", "temmuz",
  "aug(?:ust\\p{L}*)?", "agosto", "août", "sierp\\p{L}*", "ağustos", "sept?(?:emb\\p{L}*|iembre)?", "sett?embre", "setembro", "wrze\\p{L}*", "eylül", "o[ck]t(?:[ou]b\\p{L}*|ober)?", "ottobre", "outubro", "paźdz\\p{L}*", "ekim",
  "nov(?:emb\\p{L}*|iembre)?", "noiembrie", "listopad\\p{L}*", "kasım", "dec(?:emb\\p{L}*)?", "de[zc]emb\\p{L}*", "dez", "dic(?:iembre|embre)?", "décembre", "grud\\p{L}*", "aralık",
].join("|");
const DAY_WORDS = [
  "dated?", "today", "tomorrow", "yesterday", "letters?", "appointments?", "hoy", "mañana", "ayer", "fecha", "carta", "cita", "aujourd['’]hui", "demain", "hier", "lettre", "heute", "morgen", "gestern", "datum", "brief", "termin",
  "oggi", "domani", "ieri", "lettera", "appuntamento", "hoje", "amanhã", "ontem", "consulta", "dziś", "dzisiaj", "jutro", "wczoraj", "list", "azi", "astăzi", "mâine", "bugün", "yarın", "dün",
  ...["wizyt", "scrisoar", "programar", "tarih", "mektup", "mektub", "randevu"].map((stem) => String.raw`${stem}\p{L}*`),
].join("|");
const DAY_AND_MONTH = String.raw`(?:(?:[12]?\d|3[01])\/(?:1[0-2]|0?[1-9])|(?:1[0-2]|0?[1-9])\/(?:[12]?\d|3[01]))(?![\p{Nd}/]|\s+(?:of|de|von|di|z|din)(?!\p{L}))`; // "12/24", "24/12"
/** "It is 11/12 today", "dated 12/24", "see you on 14/02". */
export const DATED = [
  String.raw`(?<=(?:(?<!\p{L})(?:${DAY_WORDS})(?!\p{L})|今天|明天|昨天|日期|信|[预預][约約])[^.!?。！？\p{Nd}]{0,20})${DAY_AND_MONTH}`,
  String.raw`(?<=(?<!\p{L})(?:on|el|le|am|vom|em|il|dnia|pe)\s)${DAY_AND_MONTH}`,
  String.raw`(?<![\p{Nd}/])${DAY_AND_MONTH}(?=[^.!?。！？\p{Nd}]{1,6}(?<!\p{L})(?:${DAY_WORDS})(?!\p{L}))`,
].join("|");
// "You rated your pain 6/10."
export const RATED = [
  "rate[ds]?", "scored?", "gave", "give", "puso", "puntuó", "valoró", "dio", "noté", "donné", "mis", "bewertet", "gaben", "gegeben", "dato", "valutato", "deu", "avaliou", "dat", "notat",
  ...["ocenił", "verdi", "puan"].map((stem) => String.raw`${stem}\p{L}*`),
];
// "Your team won 3:1", "a map of 1:50", "the letters are twice as big".
export const ELSEWHERE = [
  "text", "print", "buttons?", "pictures?", "photos?", "film", "video", "screen", "width", "wide", "recipe", "texto", "foto", "imagen", "pantalla", "receta", "texte", "image", "écran", "recette", "bild", "bildschirm", "rezept", "testo", "immagine", "schermo", "ricetta", "imagem", "ecrã", "receita",
  "won", "wins?", "lost", "beat", "match", "game", "goals?", "scored?", "map", "letters?", "font", "ganó", "ganaron", "ganado", "perdió", "partido", "gol(?:es)?", "mapa", "letras?", "gagné", "perdu", "carte", "lettres?", "gewonnen", "gewann", "verloren", "spiel",
  "landkarte", "schrift", "buchstaben", "vinto", "perso", "partita", "mappa", "lettere", "caratteri", "ganhou", "perdeu", "jogo", "câștigat", "pierdut", "meciul", "hart[ăa]", "literele",
  ...["wygra", "przegra", "mecz", "map", "liter", "czcion", "kazan", "maç", "harita", "harf", "yazı"].map((stem) => String.raw`${stem}\p{L}*`),
];
// "In 2024", "2024/25". But "£2000", "2000 mg" and "2000 days" are no year.
const YEAR = String.raw`(?<!\p{Nd}|\p{Nd}[.,]|[£€$¥]\s?)(?:19|20)\p{Nd}{2}(?:\s?[/–-]\s?(?:19|20)?\p{Nd}{2})?(?!\p{Nd}|\s?[£€$¥]|[\s-]*(?:${[...LENGTHS, ...AMOUNTS, ...["minute", "hour", "night", "day", "week", "month"].flatMap((unit) => TIMES[unit]), "pounds?", "euros?"].join("|")})(?!\p{L}))`;
/** "From 10 to 12": hours of a day, unless it is a score that goes from one to the other. */
export const FROM_TO = String.raw`(?<=(?<!\p{L})(?:from|between|de|dalle|od|von|das|de la|entre)\s)\p{Nd}{1,2}\s+(?:to|and|a|à|alle|do|bis|às|la|y|et|und)\s+\p{Nd}{1,2}(?=\s*(?:[.,;:!?)]|$))`;
// Dates, school years, times of day and numbers to call. Nobody mistakes them for a figure.
export const EVERYDAY = [
  DATED,
  // "At twenty to eleven"
  String.raw`(?<=(?<!\p{L})(?:at|until|till|by|from|before|after)\s)(?:5|10|20|25)\s+(?:to|past)\s+\p{Nd}{1,2}(?=\s*(?:[.,;:!?)]|$))`,
  // "Open from 10 to 12", "24 h/24 et 7 j/7", "24 ore su 24"
  FROM_TO,
  String.raw`24\s?h\p{L}*\.?\s?/\s?24`, String.raw`7\s?[jd]\p{L}*\.?\s?/\s?7`, "24 ore su 24", "7/24",
  `\\p{Nd}{1,2}(?:st|nd|rd|th|er|\\.|º)?\\s+(?:(?:de|of|di)\\s+)?(?:${MONTHS})(?!\\p{L})`, `(?<!\\p{L})(?:${MONTHS})\\s+\\p{Nd}{1,2}(?!\\p{Nd})`,
  String.raw`\p{Nd}{1,2}[/.-]\p{Nd}{1,2}[/.-]\p{Nd}{2,4}`, YEAR, String.raw`\p{Nd}+\s*月(?:\s*\p{Nd}+\s*[日号號])?`,
  String.raw`(?<!\p{Nd})[012]?\p{Nd}[:h][0-5]\p{Nd}(?!\p{Nd})`, String.raw`\p{Nd}{1,2}(?:[.:]\p{Nd}{2})?\s?(?:[ap]\.?m(?!\p{L})\.?|uhr|o['’]clock)`, String.raw`(?<!\p{L})(?:ore|d[ií]a)\s+\p{Nd}{1,2}(?!\p{Nd})`, "24/7", String.raw`(?<!\p{Nd})(?:999|111|112|911|116\s?123)(?!\p{Nd})`,
];
