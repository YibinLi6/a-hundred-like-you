// Whether to have the operation, and how it will go for somebody, is no guide's to say and no
// desk's. The words that tell it are fetched with the first message, so that a page opens fast.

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
