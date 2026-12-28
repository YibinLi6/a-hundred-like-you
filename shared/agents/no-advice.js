// Whether to have the operation, how it will go for somebody, and whether a sign is harmless, is
// no guide's to say and no desk's. The words that tell it are fetched with the first message, so
// that a page opens fast.

// What the main page says, without its second sentence. Small models can't translate even this.
const NOT_OURS = {
  es: "Eso lo deciden usted y su cirujano.",
  fr: "C'est à vous et à votre chirurgien d'en décider.",
  de: "Das entscheiden Sie zusammen mit Ihrem Chirurgen.",
  it: "Questo lo decide lei con il suo chirurgo.",
  pt: "Isso decide-se entre si e o seu cirurgião.",
  pl: "O tym decyduje pacjent razem z chirurgiem.",
  ro: "Asta decideți dumneavoastră împreună cu chirurgul.",
  tr: "Buna siz ve cerrahınız karar verirsiniz.",
  zh: "这由您和您的外科医生决定。",
};

// Nobody here can tell whether a sign is harmless, so no agent may say that one is.
const NOT_HARMLESS = {
  en: "I can't tell whether that is harmless. Please call 111, day or night, or 999 if it is an emergency.",
  es: "No puedo saber si eso es inofensivo. Llame al 111, de día o de noche, o al 999 si es una emergencia.",
  fr: "Je ne peux pas savoir si c'est sans gravité. Appelez le 111, de jour comme de nuit, ou le 999 en cas d'urgence.",
  de: "Ob das harmlos ist, kann ich nicht beurteilen. Rufen Sie bitte 111 an, Tag und Nacht, oder im Notfall 999.",
  it: "Non posso sapere se è una cosa innocua. Chiami il 111, di giorno o di notte, o il 999 se è un'emergenza.",
  pt: "Não consigo saber se isso é inofensivo. Ligue para o 111, de dia ou de noite, ou para o 999 se for uma emergência.",
  pl: "Nie mogę ocenić, czy to niegroźne. Proszę zadzwonić pod numer 111, w dzień lub w nocy, a w nagłym wypadku pod numer 999.",
  ro: "Nu pot să știu dacă este ceva inofensiv. Sunați la 111, ziua sau noaptea, sau la 999 dacă este o urgență.",
  tr: "Bunun zararsız olup olmadığını bilemem. Lütfen gece gündüz 111'i, acil durumda 999'u arayın.",
  zh: "我无法判断这是否无害。请拨打 111（昼夜都可以），紧急情况请拨打 999。",
};

/** What any of our agents says instead of calling a sign harmless, in the language with this code. */
export const notHarmless = (code) => NOT_HARMLESS[code] ?? NOT_HARMLESS.en;

/** What a desk says instead of advice: its own sentence in English, or a ready one in the visitor's language. */
export const notOurs = (about, language) => NOT_OURS[language?.code] ?? about.notOurs;

let check = null;

/** Fetches the words for these languages. Agents does so with every message. */
export async function learnAdvice(codes) {
  check ??= await import("../guard/advice.js");
  await check.learnToRead(codes);
}

/** True when an answer is advice or a promise. options are those of advises() in guard/advice.js. */
export const isAdvice = (said, options) => check.advises(said, options);
