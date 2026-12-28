// What the visitor reads when something was struck, in five languages. A page in another one is told in English.

const WORDS = {
  en: {
    struck: "Crossed out",
    without: "without a source",
    money: "a price",
    percent: "a percentage",
    clock: "a time",
    date: "a date",
    phone: "a phone number",
    link: "a web address",
    code: "a code",
    number: "a number",
  },
  de: {
    struck: "Durchgestrichen",
    without: "ohne Quelle",
    money: "ein Preis",
    percent: "eine Prozentzahl",
    clock: "eine Uhrzeit",
    date: "ein Datum",
    phone: "eine Telefonnummer",
    link: "eine Internetadresse",
    code: "ein Code",
    number: "eine Zahl",
  },
  fr: {
    struck: "Barré",
    without: "sans source",
    money: "un prix",
    percent: "un pourcentage",
    clock: "une heure",
    date: "une date",
    phone: "un numéro de téléphone",
    link: "une adresse web",
    code: "un code",
    number: "un nombre",
  },
  es: {
    struck: "Tachado",
    without: "sin fuente",
    money: "un precio",
    percent: "un porcentaje",
    clock: "una hora",
    date: "una fecha",
    phone: "un número de teléfono",
    link: "una dirección web",
    code: "un código",
    number: "un número",
  },
  it: {
    struck: "Barrato",
    without: "senza fonte",
    money: "un prezzo",
    percent: "una percentuale",
    clock: "un orario",
    date: "una data",
    phone: "un numero di telefono",
    link: "un indirizzo web",
    code: "un codice",
    number: "un numero",
  },
};
const wordsIn = (language) => WORDS[String(language).slice(0, 2).toLowerCase()] ?? WORDS.en;

/** "Crossed out" in this language. */
export const crossedOutIn = (language) => wordsIn(language).struck;

/** Why a figure of this kind was struck: "a price without a source". */
export function whyIn(language, kind) {
  const its = wordsIn(language);
  return `${its[kind] ?? its.number} ${its.without}`;
}

/** The sentence below an answer. Not everybody can see a line through a word. */
export function noteIn(language, struck) {
  const reasons = new Set(struck.map(({ text, why }) => `${text}, ${why}`));
  return `${crossedOutIn(language)}: ${[...reasons].join("; ")}.`;
}
