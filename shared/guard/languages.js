// The words that turn a number into a statistic, in the languages our visitors are most
// likely to use. Only the wording lives here; statistics.js knows what to do with it.

// Number words, by value. Enough to read "two in ten" or "three quarters".
export const NUMBER_WORDS = {
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1000000,
  // Spanish
  uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60,
  setenta: 70, ochenta: 80, noventa: 90, cien: 100, mil: 1000,
  // French
  une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10,
  quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, mille: 1000,
  // German
  ein: 1, eine: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7,
  acht: 8, neun: 9, zehn: 10, "fünfzehn": 15, zwanzig: 20, "dreißig": 30, vierzig: 40,
  "fünfzig": 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90, hundert: 100, tausend: 1000,
  // Italian
  due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10,
  quindici: 15, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, cento: 100,
  // Portuguese
  um: 1, uma: 1, dois: 2, duas: 2, "três": 3, quatro: 4, sete: 7, oito: 8, dez: 10,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cem: 100,
  // Dutch
  een: 1, "één": 1, twee: 2, drie: 3, vijf: 5, zes: 6, zeven: 7, negen: 9, tien: 10,
  twintig: 20, vijftig: 50, honderd: 100,
  // Polish
  jeden: 1, jedna: 1, dwa: 2, dwie: 2, "dwóch": 2, trzy: 3, cztery: 4, "pięć": 5, "sześć": 6,
  siedem: 7, osiem: 8, "dziewięć": 9, "dziesięć": 10, "dziesięciu": 10, sto: 100, "tysiąc": 1000,
  // Romanian
  unu: 1, doi: 2, "două": 2, trei: 3, patru: 4, "șase": 6, "șapte": 7, opt: 8, "nouă": 9, zece: 10,
  // Russian
  "один": 1, "два": 2, "двое": 2, "три": 3, "четыре": 4, "пять": 5, "шесть": 6, "семь": 7,
  "восемь": 8, "девять": 9, "десять": 10, "десяти": 10, "сто": 100, "ста": 100,
  // Turkish
  bir: 1, iki: 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, "yüz": 100,
  // Hindi, Punjabi, Urdu
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "सौ": 100,
  "ਇੱਕ": 1, "ਦੋ": 2, "ਤਿੰਨ": 3, "ਪੰਜ": 5, "ਦਸ": 10, "ਸੌ": 100,
  "ایک": 1, "دو": 2, "تین": 3, "پانچ": 5, "دس": 10, "سو": 100,
  // Arabic
  "واحد": 1, "اثنان": 2, "اثنين": 2, "ثلاثة": 3, "خمسة": 5, "عشرة": 10, "مائة": 100, "مئة": 100,
};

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
  "individuals", "respondents", "others", "folks?", "operations?", "hospitals?",
  "personas?", "pacientes?", "mujeres", "hombres", "gente",
  "personnes?", "patientes", "gens", "femmes", "hommes",
  "personen", "menschen", "leuten?", "patienten", "patientinnen", "frauen", "männern?", "befragten?",
  "persone", "pazienti", "donne", "uomini",
  "pessoas?", "doentes", "mulheres", "homens",
  "mensen", "patiënten", "vrouwen", "mannen",
  String.raw`os[oó]b\p{L}*`, String.raw`ludzi\p{L}*`, String.raw`pacjen[tc]\p{L}*`, String.raw`kobie[tc]\p{L}*`, String.raw`mężczy[zź]n\p{L}*`,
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
  "in", "in every", "in each", "out of", "out of every", "of every", "of each", "from every",
  "de cada", "sobre", "de entre", "por cada", "sur", "sur les",
  "von", "von je", "aus", "auf", "su", "su ogni", "ogni",
  "em", "em cada", "a cada", "op", "op de", "op elke", "van de", "van elke",
  "na", "na każde", "z", "ze", "din", "din fiecare", "av", "av hver", "av de", "ud af", "af",
  "из", "из каждых", "із", "з", "στους", "στα", "στις", "dari", "trên", "trong", "o bob", "mewn",
  "من", "من كل", "من أصل", "من بين", "از", "از هر",
];

// These also join two numbers in ordinary text ("2 of 3 cards"), so more is asked of them.
export const WEAK_SHARE_WORDS = ["of", "of the", "of these", "of those", "of all", "de", "de los", "de las", "des", "di", "van", "der"];

// Languages that name the whole group first: "10 में से 2", "10 kişiden 2".
export const GROUP_FIRST = [
  String.raw`(?:लोगों |मरीजों |मरीज़ों )?में\s?से`, String.raw`(?:ਲੋਕਾਂ |ਮਰੀਜ਼ਾਂ )?(?:ਵਿੱਚੋਂ|ਵਿਚੋਂ)`,
  String.raw`(?:લોકો)?\s?માંથી`, String.raw`(?:জনের |জন )?মধ্যে`, String.raw`(?:பேரில்|இல்)`,
  String.raw`(?:لوگوں |مریضوں )?میں\s?سے`, String.raw`(?:kişiden|kişide|kişinin|hastadan|hastada|hastanın|insandan)`, String.raw`['’](?:da|de|ta|te|dan|den|tan|ten)`,
];

// Others can do it too: "out of 10 people, 2 can", "von 10 Menschen können 2".
export const GROUP_AFTER = [
  "of", "out of", "of every", "out of every", "in every", "de", "de cada", "sur", "sur les", "von", "von je", "su", "su ogni", "em cada", "na", "na każde", "z", "din", "din fiecare", "van", "van de", "op",
];

// These are numbers only right after a comma: "De cada 10 personas, una puede". Elsewhere they
// say "a" ("podían bajar un tramo de escaleras"), "you are" or "new".
export const ALSO_ARTICLES = ["un", "una", "une", "um", "uma", "ein", "eine", "einer", "einem", "een", "bir", "sei", "neuf"];
// English and Dutch use this one all the time. Only in Turkish it is ten.
export const NEVER_COUNTED = ["on"];

// Shares said in words. Each only counts as one when it is about people.
export const SHARES_IN_WORDS = [
  String.raw`(?:about |nearly |almost |over |more than |less than |around |roughly |at least )?(?:one |a )?half(?: of)?`,
  String.raw`(?:a|one|two|three|four|nearly a|about a|over a)[ -](?:thirds?|quarters?|fifths?|sixths?|tenths?)(?: of)?`,
  "most", "most of", "the majority of", "the vast majority of", "a majority of", "a minority of", "nearly all", "almost all", "virtually all",
  "very few", "hardly any", "almost no", "nearly no", "the bulk of", "a large share of", "a large proportion of", "a small proportion of",
  "la mitad de", String.raw`(?:un tercio|dos tercios|una cuarta parte|tres cuartas partes) de`, "la mayoría de", "la mayor parte de", "casi todas?", "casi todos",
  "la moitié", String.raw`(?:un tiers|deux tiers|un quart|trois quarts)`, "la plupart", "la majorité", "presque toutes?", "presque tous",
  "die hälfte", String.raw`(?:ein drittel|zwei drittel|ein viertel|drei viertel|dreiviertel)`, "die meisten", "die mehrheit", "der großteil", "fast alle",
  "la metà", String.raw`(?:un terzo|due terzi|un quarto|tre quarti)`, "la maggior parte", "la maggioranza", "quasi tutte?", "quasi tutti",
  "metade", String.raw`(?:um terço|dois terços|um quarto|três quartos)`, "a maioria", "a maior parte", "quase todas?", "quase todos",
  "de helft", String.raw`(?:een derde|twee derde|een kwart|driekwart)`, "de meeste", "bijna alle",
  "połowa", String.raw`(?:jedna trzecia|dwie trzecie|jedna czwarta|trzy czwarte)`, "większość", "prawie wszyscy",
  "jumătate", String.raw`(?:o treime|două treimi|un sfert|trei sferturi)`, "majoritatea", "cei mai mulți", "aproape toți",
  "половина", "большинство", "треть", "почти все",
];

// Small words that may stand between a share in words and the people it is about.
export const SHARE_FILLERS = [
  "of", "the", "all", "these", "those", "our", "other", "older", "such", "similar",
  "de", "las", "los", "des", "les", "du", "der", "von", "allen?", "delle", "dei", "degli", "das", "dos", "van", "dintre",
];

// Everyone and no one, with a hedge: a share as well.
export const EVERYONE_WORDS = [
  "almost everyone", "nearly everyone", "almost everybody", "nearly everybody", "almost no one", "almost nobody",
  "nearly nobody", "hardly anyone", "hardly anybody", "casi todo el mundo", "casi nadie",
  "presque tout le monde", "presque personne", "fast jeder", "fast niemand", "quasi nessuno",
];

// "You wrote 90%" and "your surgeon said 90%": the sentence says whose number it is. The words
// are compared without case, accents and apostrophes.
export const THEY_SAID = [
  String.raw`you (?:(?:have|ve|just|also) )*(?:said|say|wrote|write|read|heard|typed|were told|mention\w*|quote\w*)|(?:told|tells) you`,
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

// Things that can be counted in a share-like way without being a statistic.
export const ORDINARY_AFTER = [
  "hours?", "minutes?", "mins?", "days?", "weeks?", "months?", "years?", "miles?", "metres?", "meters?", "km", "yards?",
  "questions?", "goals?", "cards?", "steps?", "taps?", "pages?", "things?", "parts?", "points?", "sentences?", "words?",
  "horas?", "días?", "semanas?", "meses", "años?", "preguntas?", "pasos?",
  "heures?", "jours?", "semaines?", "mois", "ans?", "étapes?", "stunden?", "tagen?", "wochen?", "monaten?", "jahren?", "fragen", "schritten?",
  "ore", "giorni", "settimane", "mesi", "anni", "domande", "dias?", "anos?", "perguntas?", "dagen", "weken", "maanden", "jaar", "vragen",
  "godzin", "dni", "tygodni", "miesięcy", "lat", "pytań",
];

export const ORDINARY_BEFORE = [
  "steps?", "pages?", "questions?", "parts?", "cards?", "goals?", "numbers?", String.raw`no\.`, "taps?", "paso", "página", "pregunta",
  "étape", "schritt", "frage", "seite", "passo", "domanda", "krok", "pytanie", "stage", "scene", "chapter", "week", "day",
];
