// "What was it at my age?" is what people ask first. Nobody has to say how old they are: the group on stage stands
// here once more at each of four ages, and everybody finds themselves.
//
// The desks' tables don't hold age. So these figures come from a file of their own (tools/ages.mjs), and the part
// says so. The file is fetched when somebody comes near, on a phone when they unfold the line that it waits behind.
// It is the same one for every visitor and every goal.

import { inFigures, NEW_JOINT, sayPeople } from "../../count/sentences.js";
import { ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { el, fill } from "../../ui/dom.js";
import { t, together } from "../../ui/translate.js";
import { NARROW } from "./narrow.js";
import { fromMe } from "./wording.js";

/** In the order of AGES in count/ages.js. */
const NAMES = [t`Under 60`, t`60 to 69`, t`70 to 79`, t`80 or over`];

/** "10 of 100", with the number large. "Fewer than 1" has words in it, and they stay small. */
const figure = ({ share }) => t`${inFigures(ofHundred(share))} of 100`.with(({ of100, text }) => el("b", { class: of100 % 100 === 0 && "wordy" }, text));

/** One age: its name, and what is known about it so far. */
const column = (name, ...about) => el("div", {}, el("dt", {}, name), about);

export function ages(page) {
  const title = el("span");
  const four = el("dl", { class: "ages" });
  const from = el("p");
  const element = el("div", { id: "ages" });
  let line = null; // what it waits behind on a phone
  let group = null; // whose figures belong here: { question, match }
  let near = false, due = false; // whether somebody is here or nearly, and whether there is something new to say

  /** What stands below the four: who counted them, and of how many nobody knows the age. */
  const sayFrom = ({ joint }, unknown) => fill(from, together(
    four.hidden ? t`At each age there are fewer than ${ENOUGH_PEOPLE} such people. That is too few for a fair figure.` : t`These four are counted from NHS England's files, not by the desks.`,
    t`For ${unknown} of 100 people with ${NEW_JOINT[joint]}, the files don't tell the age.`));

  async function show() {
    const wanted = group, { question, match } = wanted;
    const told = await page.visit.count.ages(question.id, match).catch(() => null);
    if (wanted !== group) return;
    four.removeAttribute("aria-busy");
    four.hidden = !told?.ages.some(({ people }) => people);
    if (!told) {
      fill(from, t`These figures can't be loaded right now. Check your connection.`, " ", el("button", { class: "words", type: "button", onClick: show }, t`Try again`));
      return;
    }
    fill(four, told.ages.map(({ people, share }, i) => column(NAMES[i], people
      ? [el("dd", {}, figure({ share })), el("dd", { class: "t-small" }, sayPeople({ people }))]
      : el("dd", { class: "few" }, t`Fewer than ${ENOUGH_PEOPLE} people`))));
    sayFrom(question, told.unknown);
  }

  function look() {
    if (!near || !due || line?.open === false) return;
    due = false;
    show();
  }

  function fold() {
    line = NARROW.matches ? el("details", { onToggle: look }, el("summary", { class: "words" }, title), four, from) : null;
    fill(element, line ?? [el("h3", { class: "t-sub" }, title), four, from]);
    look();
  }
  NARROW.addEventListener("change", fold);
  fold();

  // While the desks are added up nothing below the stage is there, so this waits for the answer, too.
  new IntersectionObserver(([{ isIntersecting }]) => { near = isIntersecting; look(); }, { rootMargin: "50%" }).observe(element);
  return {
    element,
    draw({ question, counted: { match } }) {
      fill(title, fromMe(t`What was it at my age?`, page.whose));
      if (group?.question === question && JSON.stringify(group.match) === JSON.stringify(match)) return;
      if (!group) { // the room for all of it, out of sight. Otherwise what stands below would move when the figures come
        fill(four, NAMES.map((name) => column(name)));
        sayFrom(question, "00");
      }
      group = { question, match };
      four.setAttribute("aria-busy", "true");
      due = true;
      look();
    },
  };
}
