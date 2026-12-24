// What the visitor reads when something was struck, in five languages. A page in another one is told in English.

const KINDS = ["money", "percent", "number", "rating", "size", "time", "clock", "date", "weekday", "phone", "link", "code", "address"];
const WORDS = {
  en: ["Crossed out", "without a source", "a price", "a percentage", "a number", "a rating", "a measure", "a time", "a time", "a date", "a day", "a phone number", "a web address", "a code", "an address"],
  de: ["Durchgestrichen", "ohne Quelle", "ein Preis", "eine Prozentzahl", "eine Zahl", "eine Bewertung", "ein Maß", "eine Zeitangabe", "eine Uhrzeit", "ein Datum", "ein Wochentag", "eine Telefonnummer", "eine Internetadresse", "ein Code", "eine Adresse"],
  fr: ["Barré", "sans source", "un prix", "un pourcentage", "un nombre", "une note", "une mesure", "une durée", "une heure", "une date", "un jour", "un numéro de téléphone", "une adresse web", "un code", "une adresse"],
  es: ["Tachado", "sin fuente", "un precio", "un porcentaje", "un número", "una valoración", "una medida", "una duración", "una hora", "una fecha", "un día", "un número de teléfono", "una dirección web", "un código", "una dirección"],
  it: ["Barrato", "senza fonte", "un prezzo", "una percentuale", "un numero", "una valutazione", "una misura", "una durata", "un orario", "una data", "un giorno", "un numero di telefono", "un indirizzo web", "un codice", "un indirizzo"],
};
const wordsIn = (language) => WORDS[String(language).slice(0, 2).toLowerCase()] ?? WORDS.en;

/** "Crossed out" in this language. */
export const crossedOutIn = (language) => wordsIn(language)[0];

/** Why a figure of this kind was struck: "a price without a source". */
export function whyIn(language, kind) {
  const [, without, ...names] = wordsIn(language);
  return `${names[KINDS.includes(kind) ? KINDS.indexOf(kind) : KINDS.indexOf("number")]} ${without}`;
}

/** The sentence below an answer. Not everybody can see a line through a word. */
export const noteIn = (language, struck) => `${crossedOutIn(language)}: ${[...new Set(struck.map(({ text, why }) => `${text}, ${why}`))].join("; ")}.`;
