// While somebody writes on the first screen, a few people near the box do what they read there: "kneel in my garden",
// and they kneel. It is this page that looks for words it knows. Nothing of it is kept, and nothing leaves the page.

import { urgentSign } from "../../agents/urgent.js";
import { calm } from "../../ui/dom.js";

/** So long somebody has written nothing before people begin, in milliseconds. */
const PAUSE = 300;
/** Of a longer message only the last words count, and beside a whole letter nobody plays: it would take too long to read again and again. In letters. */
const LAST = 240,
  LETTER = 1000;

/** What the wishes in these words are about, as names of scenes. Nobody plays a worry, and nobody plays anything beside news that is bad. */
export async function wishesIn(words, visit) {
  const { finder } = visit,
    before = finder.language;
  const text = words.length > LAST ? words.slice(-LAST).replace(/^\S*\s/, "") : words;
  if (text.trim().length < 4 || words.length > LETTER || (await urgentSign(words, before ?? undefined))) return [];
  try {
    finder.hear(words); // only for this moment: what counts is the message they send
    if (finder.tellsOfADeath(words) || finder.asksAboutDying(words)) return [];
    const { goals } = finder.match(text, visit.joint ?? finder.jointIn(words) ?? "knee");
    return [
      ...new Set(
        goals
          .filter(({ strong }) => strong)
          .map(({ question }) => visit.questions.get(question))
          .filter(({ kind }) => kind !== "worry")
          .map(({ scene }) => scene),
      ),
    ];
  } finally {
    finder.language = before;
  }
}

/** `box` is where they write. */
export function playAlong(box, { stage, visit }) {
  let timer = 0;
  async function look() {
    const words = box.value;
    const wishes = await wishesIn(words, visit).catch(() => []);
    if (box.value === words) stage.play(wishes, box);
  }
  const wait = () => {
    clearTimeout(timer);
    if (!box.value.trim()) stage.play([], box);
    else if (!calm() && !stage.crowd.slow) timer = setTimeout(look, PAUSE);
  };
  box.addEventListener("input", wait);
  wait();
}
