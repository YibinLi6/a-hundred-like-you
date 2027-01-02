// Somebody else's answer, for whoever wants to see one before they write: /?example. A woman of the first screen has said
// her words and tapped her answers, and the page opens where they led her. With any other address nobody loads this file
// (js/early.js).
//
// Nothing here is a result. What stands below is what the page would have kept of her visit (page/memory.js). It counts her
// figure from the desks, and asks three other websites once somebody says yes, as it does for everybody.

import { keepApart, sayAlways } from "./apart.js";
import { memory } from "./page/memory.js";
import { HER } from "./page/whose.js";

/** Her words are those of the first example in index.html. */
const WORDS =
  "My knee won't let me get down to plant my sunflowers any more. And if I do get down, there's nobody in the house to help me up.";
const goal = (id, question, quote) => ({ id, quote, question, closest: [], state: "kept", by: "agent" });

const VISIT = {
  words: [WORDS],
  joint: "knee",
  goals: [goal("g1", "knee-kneel", "get down to plant my sunflowers")],
  /** She can't kneel at all and has a disability. */
  taps: [
    ["now:knee-kneel", "0"],
    ["disability", "yes"],
    ["sex", "woman"],
  ],
  question: "knee-kneel",
};
const PLACE = { scene: "answer", question: "knee-kneel" };

const SAYS = {
  en: {
    what: "An example: a woman who can't kneel now.",
    more: "She lives alone and has a disability.",
    back: "Begin with your own words",
    away: "Not for your appointment.",
  },
  // not read yet
  es: {
    what: "Un ejemplo: una mujer que ahora no puede arrodillarse.",
    more: "Vive sola y tiene una discapacidad.",
    back: "Empezar con sus propias palabras",
    away: "Esto no es para su cita.",
  },
  // not read yet
  zh: {
    what: "举个例子：一位现在跪不下来的女士。",
    more: "她一个人住，有残疾。",
    back: "用您自己的话开始",
    away: "看医生时请别用这个例子。",
  },
};

/** What the page would have kept. Whoever has turned the AI off in their own visit finds it off here, too. */
export const kept = ({ off = false } = {}) => ({
  place: PLACE,
  visit: VISIT,
  // What the guide noticed, as a real visit keeps it: that she lives alone, and that she wants to plant something.
  agents: {
    transcript: [],
    offers: {
      told: [
        ["alone", "there's nobody in the house to help me up"],
        ["plant", "My knee won't let me get down to plant my sunflowers any more"],
      ],
    },
    off,
  },
  forThem: HER,
});

/** Returns her visit for whoever comes by a link, and null after a reload or on the way back: then the page has kept it. */
export function openExample() {
  const off = memory.isAiOff;
  keepApart("example");
  sayAlways("example", (language) => SAYS[language] ?? SAYS.en);
  return history.state?.place ? null : kept({ off });
}
