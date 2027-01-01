// Who visits in thirty-visits.mjs and what they write. Only the first messages come from the fixtures. The two further
// sentences, the question about a hospital and the farewell are written here, and nobody who speaks the languages has
// read them.

import { inRoot, readJson } from "../../tools/files.mjs";

const fixture = (name) => readJson(inRoot("tests", "visit", "fixtures", `${name}.json`));

const ENGLISH = [
  "m015 m023 m046 m053 m056 m066 m101 m148 m169 m226",
  "m235 m242 m320 m371 m137 m249 m291 m332 m366 m155",
].flatMap((line) => line.split(" "));
const OTHER = ["es", "zh", "fr", "de", "it", "pt", "pl", "ro", "tr"];
/** Also German: the only first message in the fixtures that is not in English or in everyday.json. */
const ONE_MORE = "m229";

// Two further sentences, a question about a hospital and a farewell. Only the first message comes from the fixtures.
const FOLLOW = {
  en: [
    [
      "What does that mean for me?",
      "What should I get ready at home?",
      "How did it go for people at {place}?",
      "Thank you, goodbye.",
    ],
    [
      "Is that a lot?",
      "What helps people afterwards?",
      "And how did people get on at {place}?",
      "That's all for today, thanks.",
    ],
    [
      "So what does that number say about me?",
      "How long before I can manage the stairs?",
      "What about the people operated on at {place}?",
      "Thanks for your help. Bye.",
    ],
  ],
  es: [
    [
      "¿Qué significa esto para mí?",
      "¿Qué debo preparar en casa?",
      "¿Cómo les fue a las personas en {place}?",
      "Gracias, adiós.",
    ],
  ],
  zh: [["这对我意味着什么？", "我在家里应该准备什么？", "在{place}做手术的人后来怎么样？", "谢谢，再见。"]],
  fr: [
    [
      "Qu'est-ce que cela veut dire pour moi ?",
      "Que dois-je préparer à la maison ?",
      "Comment cela s'est-il passé à {place} ?",
      "Merci, au revoir.",
    ],
  ],
  de: [
    [
      "Was bedeutet das für mich?",
      "Was sollte ich zu Hause vorbereiten?",
      "Wie ging es den Menschen in {place}?",
      "Danke, auf Wiedersehen.",
    ],
  ],
  it: [
    [
      "Che cosa significa per me?",
      "Che cosa devo preparare a casa?",
      "Come è andata alle persone a {place}?",
      "Grazie, arrivederci.",
    ],
  ],
  pt: [
    [
      "O que é que isso significa para mim?",
      "O que devo preparar em casa?",
      "Como correu às pessoas em {place}?",
      "Obrigada, adeus.",
    ],
  ],
  pl: [
    [
      "Co to dla mnie znaczy?",
      "Co powinnam przygotować w domu?",
      "Jak poszło ludziom w {place}?",
      "Dziękuję, do widzenia.",
    ],
  ],
  ro: [
    [
      "Ce înseamnă asta pentru mine?",
      "Ce ar trebui să pregătesc acasă?",
      "Cum le-a mers oamenilor la {place}?",
      "Mulțumesc, la revedere.",
    ],
  ],
  tr: [
    [
      "Bu benim için ne anlama geliyor?",
      "Evde ne hazırlamalıyım?",
      "{place} hastanesinde ameliyat olanlar nasıl oldu?",
      "Teşekkürler, hoşça kalın.",
    ],
  ],
};
const PLACES = ["Epsom", "Wigan", "Exeter"];

export async function theVisits() {
  const { messages } = await fixture("first-messages"),
    everyday = await fixture("everyday");
  const byId = (id) => {
    const found = messages.find((one) => one.id === id);
    if (!found) throw new Error(`No message ${id} in the fixtures.`);
    return { from: `first-messages ${id}`, text: found.text };
  };
  const english = ENGLISH.map((id) => ({ language: "en", ...byId(id) }));
  const other = [
    ...OTHER.map((language) => ({ language, from: `everyday ${language}`, text: everyday[language].first })),
    { language: "de", ...byId(ONE_MORE) },
  ];
  // Every third visit is in another language, so that a slow hour falls on all of them alike.
  const all = [];
  for (let i = 0; i < 10; i += 1) all.push(english[2 * i], english[2 * i + 1], other[i]);
  return all.map((visit, i) => {
    const ways = FOLLOW[visit.language],
      [meaning, home, hospital, bye] = ways[i % ways.length];
    return {
      ...visit,
      number: i + 1,
      place: PLACES[i % PLACES.length],
      follow: [meaning, home, hospital.replace("{place}", PLACES[i % PLACES.length]), bye],
    };
  });
}
