// Which language somebody writes in, told from its script, its letters and its smallest words.
// It is for naming the language to a model: small ones answer in English unless they are told.
// A wrong guess would be worse than none, so in doubt there is no answer.

import { MORE } from "./language-more.js";
import { fold } from "./quotes.js";
import { remembering } from "./remember.js";

const SCRIPTS = [
  ["pa", "Punjabi", /\p{Script=Gurmukhi}/gu],
  ["bn", "Bengali", /\p{Script=Bengali}/gu],
  ["gu", "Gujarati", /\p{Script=Gujarati}/gu],
  ["ta", "Tamil", /\p{Script=Tamil}/gu],
  ["hi", "Hindi", /\p{Script=Devanagari}/gu],
  ["ja", "Japanese", /[\p{Script=Hiragana}\p{Script=Katakana}]/gu],
  ["ko", "Korean", /\p{Script=Hangul}/gu],
  ["zh", "Chinese", /\p{Script=Han}/gu],
  ["el", "Greek", /\p{Script=Greek}/gu],
];
// Languages that share a script are told apart by letters only one of them has.
const ARABIC = [
  ["ur", "Urdu", /[ٹڈڑںےہ]/u],
  ["fa", "Persian", /[پچژگی]/u],
  ["ar", "Arabic", /\p{Script=Arabic}/u],
];
const CYRILLIC = [
  ["uk", "Ukrainian", /[іїєґ]/iu],
  ["bg", "Bulgarian", /(?:^|\s)(?:съм|искам|да)(?=\s)/iu],
  ["ru", "Russian", /\p{Script=Cyrillic}/u],
];

const WORDS = [
  [
    "en",
    "English",
    "i a the and my can cant cannot want with her she he have had was would again this that get dont im its any id ive wants could about is are as good of to for what how after no now helps people they say need new me knee hip in on at it be do if you your so just but by when since not there been from mum dad hes shes before all won don up out will die an operation op am come once",
  ],
  [
    "es",
    "Spanish",
    "el la los las que de y a quiero puedo mi una un con sin me por para volver no es como esta del al muy mas mis le hay tengo personas cada despues rodilla cadera madre mama padre tia abuela se su sus lo ser estar puede poder he ha si porque cuando donde pero nos soy estoy desde quisiera gustaria vez ella mucho noche tiene anos operacion quien quienes cual cuanto cuantos cuantas quiere decir significa protesis operar operarme veces pienso morirme matarme suicidarme estos estas esto eso ese creo numeros cifras en marido mujer ir hacer subir andar dormir compras jardin nadar viajar muletas correr bicicleta levantar baston sangre cortado",
    /[¿¡ñ]|(?<!\p{L})(?:qué|cuál|cuándo|cuánt|cómo|dónde|quién|ir de compras)/iu,
  ],
  [
    "pt",
    "Portuguese",
    "o a os as que de e eu quero custa custam posso minha meu uma um com sem me para voltar nao como do da muito mais depois tenho pessoas esta dor joelho anca perna mae pai avo se no na nos nas ao ele ela mas ou vou ser ja sou estou tem foi isto isso queria gostava desde quando outra vez noite pela pelo das anos operacao ate conduzir deitar obrigada obrigado quem quais quantos quantas onde porque quer dizer significa protese operar em penso estes estas numeros sao acredito marido mulher ir fazer subir andar dormir compras jardim nadar viajar meus minhas muletas correr bicicleta levantar sangue",
    /[ãõ]|(?<!\p{L})há(?!\p{L})|(?<!\p{L})andar de (?:metr|auto|comb|carr|[oô]nib|trem|bici)/iu,
  ],
  [
    "fr",
    "French",
    "le la les que de et je veux coute coutent peux mon ma mes une un avec sans pour ne pas est comment du au tres plus qui ce apres jai personnes sur il elle ses dans sest eu ans cette genou hanche jambe mere pere tante oncle se ces nous vous lui mais ou si suis peut a voudrais depuis quand encore fait operation cest tout dois faire merci beaucoup quoi quel quelle quels quelles combien pourquoi veut dire signifie prothese sont ils elles chiffres crois en mari femme aller dormir jardin toute",
  ],
  [
    "it",
    "Italian",
    "il la gli che di e io voglio costa costano posso mio mia una un con senza mi per non come della del molto piu sono le cosa dopo fare ho ha a si da persone su alla dellanca mamma vorrei ginocchio anca gamba madre papa padre zia nonna al nel nella dal dalla dei delle ma se ci suo sua lei lui devo devono essere stato anche ancora quando operazione notte anni guidare grazie chi qual quale quali quanto quanti quante dove perche vuol dire significa protesi morire uccidermi suicidarmi penso questo questa questi queste numeri cifre credo marito moglie andare miei mie scale dormire sangue simili",
  ],
  [
    "de",
    "German",
    "der die das und ich will kann mein meine eine ein mit ohne nicht wieder zu ist wie im nach mochte auf fur den dem bitte mir beim meinem meinen was von menschen knie hufte bein mutter vater oma er es sich hat habe bin war seit wenn aber oder noch nur auch so dass zum zur bei um an soll uber operation nacht jahre wir wer diese dieser dieses darf wann danke warum wieso welche welcher welches wo bedeutet heisst prothese sind stimmen stimmt zahlen glaube frau mann gehen blut",
    /ß/,
  ],
  [
    "pl",
    "Polish",
    "ja chce moge moj moja moje kosztuje nie na do z i w sie jest jak bez po aby zeby znowu mam co prosze mi czy osob kolano biodro noga mama tata babcia ze tak juz ale lub od dla mnie jestem jestesmy ona on ma byc tylko bardzo przez kiedy operacja operacji kolana biodra chcialabym chcialbym lat warto dziekuje znaczy kto ile dlaczego gdzie jaki jaka jakie czym proteza zona maz krew krwi",
    /[łżźśćńąę]/i,
  ],
  [
    "ro",
    "Romanian",
    "vreau pot sa si nu mea meu costa cu fara din la este cum dupa mai o un pe ma mi imi ce a de se am are e mama tata oameni genunchi genunchiul sold soldul picior sunt sau dar ca pentru as fi putea cand foarte operatie operatia noaptea ani isi il ei lui cine unde cati cate inseamna proteza aceste acestea astea asta cred cifrele sotia sotul merg dorm bicicleta baston mamei sange",
    /[ășț]/i,
  ],
  [
    "tr",
    "Turkish",
    "ve bir istiyorum benim icin ile cok nasil sonra ama bu degil yapmak tekrar kisi kisiden diz dizim kalca bacak annem babam da mi gibi daha en ne ben var yok kadar gece ameliyat ameliyattan oldu olmak yeniden once beni su demek nedir neden kim nerede hangi kac protez karim esim kocam ameliyatta ameliyattan ameliyati ameliyat baston kan geldi diye sizinle benzeyen kisiler",
    /[ğıİ]/,
  ],
  ["nl", "Dutch", "de het een ik wil kan mijn en met zonder niet weer te is hoe na voor op"],
  ["cy", "Welsh", "y yr yn i fy dw eisiau gallu a ac ar o sut mae ddim eto"],
  [
    "so",
    "Somali",
    "waa waxa waxaan waxay wuxuu iyo ayaa ayay aan aad inaan hadda markii laakiin kadib rabaa doonayaa karaa kartaa hooyo hooyaday aabahay ayeeyo ayeeyaday lugta lugtayda jilib jilibka jilibkayga misigta misigtayda xanuun xanuunka xanuunaya xanuunayaa xanuunaysaa qalliin qalliinka socon socdo jaranjarada laabta neefta neefsan dhacay dhacday qof caawimo baahan haddii wac wuu uu igu ilaa saaka maanta caawa shalay aabbahay awoowe jilibkaygu sintayda dhiig dhiigga wareersan suuxday suuxay kici eegaysaa hadlayo hadlayso hadlin",
  ],
  [
    "vi",
    "Vietnamese",
    "toi khong muon duoc nguoi goi hong cua nhung truoc thuat khop thang vuon xuong phai ngay gio xin chuyen xem ngoai thoai bi nga kho ngat chay hom nay",
    /[ơưđ\u1ea0-\u1ef9]/i,
  ],
].map(([code, name, words, letters]) => ({ code, name, small: new Set(words.split(" ")), letters }));
const LETTERS_COUNT = 2; // a letter that only one of them has says as much as two small words

// What people want to do again and what they need for it. Many write nothing else: "subir escaleras", "einkaufen".
// None of these words is in two of the languages, nor in English, so each says as much as such a letter.
const DOINGS = Object.fromEntries(
  Object.entries({
    es: "bajar escaleras escalera caminar caminando levantarme sentarme agacharme acostarme comprar tiendas mandados cocinar limpiar ponerme calcetines zapatos bailar nietos nietas arrodillarme ducharme banarme vestirme trabajar iglesia misa jardineria conducir manejar dolor jugar pescar perro coser duermo duerme despierto despierta desvela duele duelen cuesta ojo suelo",
    pt: "descer escadas caminhar sentar bengala cozinhar calcar meias sapatos dancar netos netas ajoelhar trabalhar igreja missa feira jardinagem dores brincar cachorro",
    fr: "monter descendre escalier escaliers marcher asseoir magasin canne bequilles jardiner jardinage cuisiner chaussettes chaussures danser agenouiller habiller travailler eglise douleur douleurs jouer nager voyager velo promener pecher conduire petits nuit",
    it: "prendere salire scendere camminare alzarmi sedermi compere bastone stampelle giardino giardinaggio cucinare calzini scarpe ballare nipoti nipotini inginocchiarmi vestirmi lavorare chiesa dolore dolori nuotare viaggiare giocare spesa bicicletta",
    de: "laufen steigen treppen treppe durchschlafen schlafen aufstehen hinsetzen einkaufen garten gartenarbeit kochen fahren socken schuhe tanzen enkel enkeln enkelkinder enkelkindern knien hinknien spazieren spazierengehen arbeiten kirche schmerzen schmerzfrei anziehen schwimmen reisen spielen wandern fahrrad radfahren autofahren",
    pl: "isc chodzic wchodzic schodzic schody schodach schodow spac wstawac zakupy laski ogrod ogrodzie ogrodku gotowac prowadzic skarpetki buty tanczyc wnuki wnukami klekac kleczec uklekac pracowac kosciola bolu plywac podrozowac grac bawic spacerowac rowerze",
    ro: "mers urc cobor scari scarile ridic cumparaturi piata gradina gatesc conduc sosete sosetele pantofii dansez nepotii ingenunchez lucrez biserica durere dureri inot calatoresc joc plimb masina bastonul",
    tr: "gitmek etmek pazara carsiya yurumek cikmak inmek merdiven merdivenleri uyumak kalkmak oturmak alisveris bastonsuz bahcede bahcemde yemek pisirmek araba kullanmak corap corabimi ayakkabi torunlarimla torunlarima cokmek calismak camiye agrisiz giymek yuzmek oynamak binmek seyahat topallamadan namaz",
  }).map(([code, words]) => [code, new Set(words.split(" "))]),
);

// Letters that tell languages apart, and those of them that each of ours writes. A small word with another one of them
// speaks against it: a Pole writes no "ä", a Spaniard no "č". A name may be from anywhere, so capitals don't count.
// English takes in the words of all others, so nothing speaks against it.
const TELLING = "äöåøæěřůčšžőűýþðāēīūėįųģķļņľĺŕťďňđëłżźśćńąęășțşğışõ";
const WRITES = {
  es: "",
  pt: "õ",
  fr: "æë",
  it: "",
  de: "äöë",
  pl: "łżźśćńąę",
  ro: "ășțş",
  tr: "öğış",
  nl: "äöë",
  vi: "ăđý",
};
const HAS_TELLING = new RegExp(`[${TELLING}]`);
const SMALL_WORD = /(?<![\p{L}\p{M}·])\p{Ll}[\p{L}\p{M}·]*/gu;
const FOREIGN = Object.fromEntries(
  Object.entries(WRITES).map(([code, own]) => [
    code,
    new RegExp(`[${[...TELLING].filter((one) => !own.includes(one)).join("")}]`),
  ]),
);

// Ours have more words than stand in their lists. These are common in them, too, so that they alone say nothing of another.
const ALSO_OURS =
  "ab ad alle als ano anda ar az baie bo bol boli bom dan dat dia dit dobry han heup knie jako jej jen jos ki ktora ktore ktory li mano mire moze mu nei nem ni nic nog nou nova novo ny ont par pie sam samo sera seu sis sta sto ta tan te teraz tot tu u v vai voi ya za";
const OURS = new Set(
  [ALSO_OURS.split(" "), ...WORDS.map(({ small }) => small), ...Object.values(DOINGS)].flatMap((words) => [...words]),
);
// The languages that we only name: word > [which of them, how much the word says for it][].
const IN_MORE = new Map();
MORE.forEach(({ small, strong }, i) => {
  const words = new Map(small.split(" ").map((word) => [word, 1]));
  for (const word of strong.split(" ")) words.set(word, LETTERS_COUNT);
  for (const [word, weight] of words) IN_MORE.set(word, [...(IN_MORE.get(word) ?? []), [i, weight]]);
});

// Our page puts "New hip:" in front of what somebody wrote. That says nothing about their language.
const LABEL = /^new (?:hip|knee)(?:, [^:]*)?: /i;

// The languages with our letters, the likeliest first, with how much speaks for each in a text.
function byWords(typed, words = new Set(fold(typed).text.split(" "))) {
  const composed = typed.normalize("NFC"),
    telling = HAS_TELLING.test(composed)
      ? (composed.match(SMALL_WORD) ?? []).filter((one) => HAS_TELLING.test(one))
      : [];
  return WORDS.map(({ code, name, small, letters }) => {
    let hits = letters?.test(typed) ? LETTERS_COUNT : 0;
    for (const word of words) hits += small.has(word) ? 1 : DOINGS[code]?.has(word) ? LETTERS_COUNT : 0;
    const foreign = FOREIGN[code] ? telling.filter((one) => FOREIGN[code].test(one)).length : 0;
    return { code, name, hits: Math.max(0, hits - LETTERS_COUNT * foreign) };
  }).sort((one, other) => other.hits - one.hits);
}

// The languages that we only name and that a text may be in. One counts only where two small words or a letter speak for it
// that none of the others above has. Then what it shares with them speaks for it, too.
function byMoreWords(typed, words) {
  // Of their letters, too, only those in small words count: "Zoë" and "Jörg" are names in any language.
  const small = (typed.normalize("NFC").match(SMALL_WORD) ?? []).join(" "),
    hits = MORE.map(({ letters }) => (letters?.test(small) ? LETTERS_COUNT : 0)),
    own = [...hits];
  for (const word of words) {
    const those = IN_MORE.get(word) ?? [],
      isOurs = OURS.has(word);
    for (const [i, weight] of those) {
      hits[i] += isOurs || those.length > 1 ? 1 : weight; // a word that more have says less
      if (!isOurs) own[i] += weight;
    }
  }
  return MORE.flatMap(({ code, name }, i) => (own[i] >= 2 ? [{ code, name, hits: hits[i] }] : []));
}

// The languages a text may be in, the likeliest first, with how much speaks for each.
const ranking = remembering((text) => {
  const typed = text.replace(LABEL, "");
  const letters = (typed.match(/\p{L}/gu) || []).length;
  if (!letters) return [];
  const most = (pattern) => (typed.match(pattern) || []).length > letters / 3;
  for (const [code, name, pattern] of SCRIPTS) if (most(pattern)) return [{ code, name, hits: letters }];
  for (const [script, among] of [
    [/\p{Script=Arabic}/gu, ARABIC],
    [/\p{Script=Cyrillic}/gu, CYRILLIC],
  ]) {
    if (!most(script)) continue;
    const [code, name] = among.find(([, , letter]) => letter.test(typed));
    return [{ code, name, hits: letters }];
  }
  const words = new Set(fold(typed).text.split(" "));
  return [...byWords(typed, words), ...byMoreWords(typed, words)].sort((one, other) => other.hits - one.hits);
});

/** { code, name } such as { code: "es", name: "Spanish" }, or null when it is not clear. */
export function languageOf(text) {
  const [best, second, third] = ranking(String(text ?? ""));
  // Everyday Hindi and Urdu in Latin letters are much the same. Where nothing tells them apart, the AI is told Hindi.
  const next = best?.code === "hi-Latn" && second?.code === "ur-Latn" ? third : second;
  return best?.hits >= 2 && best.hits > (next?.hits ?? 0) ? { code: best.code, name: best.name } : null;
}

/** What the browser of somebody speaks who has not written anything yet: "de" for "de-AT". */
export const firstGuess = (browsers = globalThis.navigator?.language ?? "en") => browsers.slice(0, 2);

/** The codes of all languages it may well be. Empty when there is too little to go by. */
export function languagesOf(text) {
  const ranked = ranking(String(text ?? "")),
    most = ranked[0]?.hits,
    // One that we only name does not crowd out one of ours, whose words may be needed to help.
    ofOurs = ranked.find(({ code }) => !ONLY_NAMED.has(code))?.hits;
  const isNear = ({ code, hits }) => hits >= most - 1 || (!ONLY_NAMED.has(code) && ofOurs >= 2 && hits >= ofOurs - 1);
  return most >= 2 ? ranked.filter(isNear).map(({ code }) => code) : [];
}

/**
 * Only the likeliest language, or those between which it is a tie, however little speaks for it. This is for what is
 * too large to fetch it for all languages that a text may be in. Empty when it has none of the words above.
 */
export function likeliestOf(text) {
  const ranked = ranking(String(text ?? "")),
    most = ranked[0]?.hits;
  return most ? ranked.filter(({ hits }) => hits === most).map(({ code }) => code) : [];
}

const ONLY_NAMED = new Set(MORE.map(({ code }) => code));

/** Whether this is one of the languages that we only name: none of our words are in it. */
export const isOnlyNamed = (code) => ONLY_NAMED.has(code);

const SENTENCE_ENDS = /(?<=[.!?…])\s+|(?<=\p{L}{3}[.!?…]+)(?=\p{L})|[\n。！？]+/u;
const CLAUSE_ENDS = new RegExp(`${SENTENCE_ENDS.source}|[,;:()"“”„«»、，；：「」『』]+|\\s[-–—]+\\s|[–—]`, "u");
const IN_A_ROW = 5; // words
const inRows = (words) => words.slice(IN_A_ROW - 1).map((_, i) => words.slice(i, i + IN_A_ROW).join(" "));

/**
 * The codes of the languages that only a part of a text is in: ["es"] for "I want to walk again. My mum says: me duele el
 * pecho". A clause counts, or a few words in a row in it, where another language has more to say for itself than English and
 * the language of the whole. Another script counts however little there is of it.
 *
 * :param isStrange: (words, hits) => whether some words are hardly English, though another language has no more to say for
 *                   itself. hits: how much that is. Then they may be in any that has as much: "No reacciona", "Kanama durmuyor"
 */
export function languagesWithin(text, isStrange = () => false) {
  const own = ["en", languageOf(text)?.code],
    found = new Set();
  for (const clause of String(text ?? "")
    .replace(LABEL, "")
    .split(CLAUSE_ENDS)) {
    const [script] = SCRIPTS.find(([, , signs]) => clause.search(signs) >= 0) ?? [];
    const parts = [clause, ...inRows(clause.split(/\s+/).filter(Boolean))].map((part) => {
      const ranked = byWords(part),
        [{ hits: most }] = ranked,
        { hits: known } = ranked.find(({ code }) => own.includes(code));
      return { part, ranked, most, ahead: most - known };
    });
    const least = parts.reduce((one, other) => (other.ahead > one.ahead ? other : one)); // the least English of them
    const strange = least.ahead ? least : parts.find(({ part, most }) => isStrange(part, most));
    const may =
      strange?.ranked.filter(({ hits }) =>
        strange.ahead ? hits > 0 && hits >= strange.most - 1 : hits === strange.most,
      ) ?? [];
    for (const code of [script, ...may.map((one) => one.code)]) if (code && !own.includes(code)) found.add(code);
  }
  return [...found];
}

/**
 * All languages of a text: ["en", "es"] for "Shall I look it up? La mayoría puede volver a caminar." A sentence or a clause
 * adds its own where that is clear, or all it may be in when the whole is in none of them. This is stricter than
 * languagesWithin(), for what is read with thousands of phrases in each.
 */
export const languagesIn = remembering((text) => {
  const whole = languagesOf(text),
    parts = whole.length ? [SENTENCE_ENDS, CLAUSE_ENDS].flatMap((ends) => text.split(ends)) : [];
  return [
    ...new Set([
      ...whole,
      ...parts.flatMap((part) => {
        const clear = languageOf(part)?.code,
          may = languagesOf(part);
        return clear ?? (may.some((code) => whole.includes(code)) ? [] : may);
      }),
    ]),
  ];
});

const NAMES = new Map(
  [...SCRIPTS, ...ARABIC, ...CYRILLIC, ...[...WORDS, ...MORE].map(({ code, name }) => [code, name])].map(
    ([code, name]) => [code, { code, name }],
  ),
);
/** The language with this code, as languageOf() returns it, or null when we don't know it. */
export const languageNamed = (code) => NAMES.get(code) ?? null;

export const isEnglish = (text) => languageOf(text)?.code === "en";
