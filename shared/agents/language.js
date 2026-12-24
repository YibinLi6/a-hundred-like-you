// Which language somebody writes in, told from its script, its letters and its smallest words.
// It is for naming the language to a model: small ones answer in English unless they are told.
// A wrong guess would be worse than none, so in doubt there is no answer.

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
const ARABIC = [["ur", "Urdu", /[ٹڈڑںےہ]/u], ["fa", "Persian", /[پچژگی]/u], ["ar", "Arabic", /\p{Script=Arabic}/u]];
const CYRILLIC = [["uk", "Ukrainian", /[іїєґ]/iu], ["bg", "Bulgarian", /(?:^|\s)(?:съм|искам|да)(?=\s)/iu], ["ru", "Russian", /\p{Script=Cyrillic}/u]];

const WORDS = [
  ["en", "English", "i a the and my can cant cannot want with her she he have had was would again this that get dont im its any id ive wants could about is are as good of to for what how after no now helps people they say need new me knee hip in on at it be do if you your so just but by when since not there been from mum dad hes shes before all won don up out will die"],
  ["es", "Spanish", "el la los las que de y a quiero puedo mi una un con sin me por para volver no es como esta del al muy mas mis le hay tengo personas cada despues rodilla cadera madre mama padre tia abuela se su sus lo ser estar puede poder he ha si porque cuando donde pero nos soy estoy desde quisiera gustaria vez ella mucho noche tiene anos operacion quien quienes cual cuanto cuantos cuantas quiere decir significa protesis operar operarme veces pienso morirme matarme suicidarme estos estas esto eso ese creo numeros cifras en marido mujer", /[¿¡ñ]|(?<!\p{L})(?:qué|cuál|cuándo|cuánt|cómo|dónde|quién)/iu],
  ["pt", "Portuguese", "o a os as que de e eu quero posso minha meu uma um com sem me para voltar nao como do da muito mais depois tenho pessoas esta dor joelho anca perna mae pai avo se no na nos nas ao ele ela mas ou vou ser ja sou estou tem foi isto isso queria gostava desde quando outra vez noite pela pelo das anos operacao ate conduzir deitar obrigada obrigado quem quais quantos quantas onde porque quer dizer significa protese operar em penso estes estas numeros sao acredito marido mulher", /[ãõ]/i],
  ["fr", "French", "le la les que de et je veux peux mon ma mes une un avec sans pour ne pas est comment du au tres plus qui ce apres jai personnes sur il elle ses dans sest eu ans cette genou hanche jambe mere pere tante oncle se ces nous vous lui mais ou si suis peut a voudrais depuis quand encore fait operation cest tout dois faire merci beaucoup quoi quel quelle quels quelles combien pourquoi veut dire signifie prothese sont ils elles chiffres crois en mari femme"],
  ["it", "Italian", "il la gli che di e io voglio posso mio mia una un con senza mi per non come della del molto piu sono le cosa dopo fare ho ha a si da persone su alla dellanca mamma vorrei ginocchio anca gamba madre papa padre zia nonna al nel nella dal dalla dei delle ma se ci suo sua lei lui devo devono essere stato anche ancora quando operazione notte anni guidare grazie chi qual quale quali quanto quanti quante dove perche vuol dire significa protesi morire uccidermi suicidarmi penso questo questa questi queste numeri cifre credo marito moglie"],
  ["de", "German", "der die das und ich will kann mein meine eine ein mit ohne nicht wieder zu ist wie im nach mochte auf fur den dem bitte mir beim meinem meinen was von menschen knie hufte bein mutter vater oma er es sich hat habe bin war seit wenn aber oder noch nur auch so dass zum zur bei um an soll uber operation nacht jahre wir wer diese dieser dieses darf wann danke warum wieso welche welcher welches wo bedeutet heisst prothese sind stimmen stimmt zahlen glaube frau mann", /ß/],
  ["pl", "Polish", "ja chce moge moj moja moje nie na do z i w sie jest jak bez po aby zeby znowu mam co prosze mi czy osob kolano biodro noga mama tata babcia ze tak juz ale lub od dla mnie jestem jestesmy ona on ma byc tylko bardzo przez kiedy operacja operacji kolana biodra chcialabym chcialbym lat warto dziekuje znaczy kto ile dlaczego gdzie jaki jaka jakie czym proteza zona maz", /[łżźśćńąę]/i],
  ["ro", "Romanian", "vreau pot sa si nu mea meu cu fara din la este cum dupa mai o un pe ma mi imi ce a de se am are e mama tata oameni genunchi genunchiul sold soldul picior sunt sau dar ca pentru as fi putea cand foarte operatie operatia noaptea ani isi il ei lui cine unde cati cate inseamna proteza aceste acestea astea asta cred cifrele sotia sotul", /[ășț]/i],
  ["tr", "Turkish", "ve bir istiyorum benim icin ile cok nasil sonra ama bu degil yapmak tekrar kisi kisiden diz dizim kalca bacak annem babam da mi gibi daha en ne ben var yok kadar gece ameliyat ameliyattan oldu olmak yeniden once beni su demek nedir neden kim nerede hangi kac protez karim esim kocam ameliyatta ameliyattan ameliyati ameliyat", /[ğıİ]/],
  ["nl", "Dutch", "de het een ik wil kan mijn en met zonder niet weer te is hoe na voor op"],
  ["cy", "Welsh", "y yr yn i fy dw eisiau gallu a ac ar o sut mae ddim eto"],
].map(([code, name, words, letters]) => ({ code, name, small: new Set(words.split(" ")), letters }));
const LETTERS_COUNT = 2; // a letter that only one of them has says as much as two small words

// Our page puts "New hip:" in front of what somebody wrote. That says nothing about their language.
const LABEL = /^new (?:hip|knee)(?:, [^:]*)?: /i;

// The languages a text may be in, the likeliest first, with how much speaks for each.
const ranking = remembering((text) => {
  const typed = text.replace(LABEL, "");
  const letters = (typed.match(/\p{L}/gu) || []).length;
  if (!letters) return [];
  const most = (pattern) => (typed.match(pattern) || []).length > letters / 3;
  for (const [code, name, pattern] of SCRIPTS) if (most(pattern)) return [{ code, name, hits: letters }];
  for (const [script, among] of [[/\p{Script=Arabic}/gu, ARABIC], [/\p{Script=Cyrillic}/gu, CYRILLIC]]) {
    if (!most(script)) continue;
    const [code, name] = among.find(([, , letter]) => letter.test(typed));
    return [{ code, name, hits: letters }];
  }
  const words = new Set(fold(typed).text.split(" "));
  return WORDS
    .map(({ code, name, small, letters }) => ({ code, name, hits: [...words].filter((word) => small.has(word)).length + (letters?.test(typed) ? LETTERS_COUNT : 0) }))
    .sort((one, other) => other.hits - one.hits);
});

/** { code, name } such as { code: "es", name: "Spanish" }, or null when it is not clear. */
export function languageOf(text) {
  const [best, next] = ranking(String(text ?? ""));
  return best?.hits >= 2 && best.hits > (next?.hits ?? 0) ? { code: best.code, name: best.name } : null;
}

/** What the browser of somebody speaks who has not written anything yet: "de" for "de-AT". */
export const firstGuess = (browsers = globalThis.navigator?.language ?? "en") => browsers.slice(0, 2);

/** The codes of all languages it may well be. Empty when there is too little to go by. */
export function languagesOf(text) {
  const ranked = ranking(String(text ?? ""));
  return ranked[0]?.hits >= 2 ? ranked.filter(({ hits }) => hits >= ranked[0].hits - 1).map(({ code }) => code) : [];
}

/**
 * Only the likeliest language, or those between which it is a tie, however little speaks for it. This is for what is
 * too large to fetch it for all languages that a text may be in. Empty when it has none of the words above.
 */
export function likeliestOf(text) {
  const ranked = ranking(String(text ?? "")), most = ranked[0]?.hits;
  return most ? ranked.filter(({ hits }) => hits === most).map(({ code }) => code) : [];
}

const NAMES = new Map([...SCRIPTS, ...ARABIC, ...CYRILLIC, ...WORDS.map(({ code, name }) => [code, name])].map(([code, name]) => [code, { code, name }]));
/** The language with this code, as languageOf() returns it, or null when we don't know it. */
export const languageNamed = (code) => NAMES.get(code) ?? null;

export const isEnglish = (text) => languageOf(text)?.code === "en";
