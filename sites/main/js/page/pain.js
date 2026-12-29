// "And the pain?" Almost everybody has the operation because it hurts, whatever else they hope for. So
// every other goal has one line about it, and one tap turns the hundred to it. It is everyone's figure
// until the visitor says how bad their own pain is. That is one more tap, and no duty.

import { sayAmong, sayAnswer, sayChange, sayFigure } from "../../count/sentences.js";
import { ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill } from "../../ui/dom.js";
import { SPACE, t, together } from "../../ui/translate.js";
import { since } from "../since.js";
import { aloud } from "./aloud.js";
import { headline } from "./headline.js";
import { heights } from "./heights.js";
import { nameOf, toldBy, whom } from "./whom.js";
import { forWhom, SAY, short } from "./wording.js";

const painOf = (visit, { joint }) => visit.questions.get(`${joint}-pain`);
const tables = new Map(); // question id > whether its tables are here

/** What became of the pain, for people like the visitor as far as this page knows them. Its tables have to be here. */
function told({ visit, whose }, pain) {
  const about = toldBy(visit, pain);
  const answer = visit.count.answer(pain.id, about),
    change = visit.count.change(pain.id, about);
  const less = change.better > 0 ? { share: change.better / change.people } : null; // those who had less pain than before
  return { answer, change, less, said: forWhom(sayAnswer(pain, answer), whose), likeYou: answer.chosen !== "everyone" };
}

/** One line for the first look at another answer. A tap on it leads to the hundred. */
export function painLine(page) {
  const { visit } = page;
  const words = el("button", {
    type: "button",
    onClick: () => page.places.go({ scene: "answer", view: "pain", question: page.places.now.question }),
  });
  const element = el("p", { class: "pain" }, words);

  /** The tables for pain are asked for once the answer itself is there, and come while the visitor reads it. */
  async function load(id) {
    tables.set(id, false);
    await visit.count.table(id, { again: false });
    tables.set(id, true);
    const { question, view } = page.places.now;
    if (question && !view) draw(visit.questions.get(question));
  }

  function draw(question) {
    const pain = painOf(visit, question),
      isPain = question.id === pain.id || question.kind === "worry";
    if (!isPain && !tables.has(pain.id)) load(pain.id); // whatever they have tapped, or a request less would tell it
    // Pain has an answer of its own, a worry is about something else, and some have no pain to lose.
    element.hidden = isPain || visit.tapped(nameOf(pain, "now")) === pain.levels.at(-1);
    if (element.hidden) return;
    const { less = null, likeYou } = tables.get(pain.id) ? told(page, pain) : {};
    element.classList.toggle("later", !less); // without a number there is no line, but its room is kept
    // The big number above it may count others, and the switch turns only that one. So the line says whom it counts.
    const figure = { text: less ? sayFigure(less) : t`${0} of 100` };
    const some = forWhom(
      likeYou ? t`${figure} people like you had less than before.` : t`Of everyone, ${figure} had less than before.`,
      page.whose,
    );
    fill(
      words,
      el("i", { class: "roomy" }, t`And the pain?`, SPACE),
      el("i", { class: "tight" }, question.joint === "knee" ? t`Knee pain?` : t`Hip pain?`, SPACE),
      el(
        "span",
        {},
        some.with(({ text }) => el("b", {}, text)),
      ),
    );
  }

  return { element, draw };
}

/** The view behind that line: how many had less pain, how many the same or more, and how bad it still was. */
export function pain(page) {
  const { visit, stage } = page;
  const section = document.getElementById("pain");
  const title = headline("pain-title");
  const ask = el("p", { class: "t-label", id: "how-bad" });
  const degrees = el("div", { class: "degrees", role: "group", "aria-labelledby": "how-bad" });
  const then = el("p");
  const question = el("div", { class: "sides" }, ask, degrees, then);
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  const back = el("button", { class: "btn", type: "button", onClick: () => history.back() }),
    next = el("div", { class: "next" }, back);
  const counted = whom(page, { id: "pain", onTry: tell });
  const everyone = el("p");
  const listen = el("p", { class: "down" });
  const reader = aloud();
  const look = el("div", { class: "look" }, title.element, question, stand, el("div", { class: "go" }, next));
  fill(section, el("div", { class: "first" }, look, el("div", { class: "info" }, counted.element, everyone, listen)));
  const high = heights({ look, stand, next, answers: degrees, words: [title.element, question] });
  let run = 0;

  /** How bad the visitor's own pain is. The answer behind this view takes it in, too. After a reload its tables are on their way. */
  async function tell(name, value) {
    const isStill = since(() => page.places.now);
    visit.tap(name, value);
    await visit.answer(page.places.now.question);
    if (!isStill()) return;
    draw();
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" }); // on a phone the number is above the question
    (section.querySelector('[data-trait="now"]') ?? degrees.querySelector('[aria-pressed="true"]')).focus({
      preventScroll: true,
    });
  }

  function draw() {
    const goal = visit.questions.get(page.places.now.question),
      about = painOf(visit, goal),
      name = nameOf(about, "now");
    const { answer, change, less, said, likeYou } = told(page, about);
    fill(back, t`Back to ${short(goal)}`);
    if (!answer.everyone.people) {
      title.write({ share: null, of: t`hospitals can be counted`, what: said.regions });
      title.tell(together(t`${0} hospitals can be counted.`, said.regions));
      question.hidden = true;
      return;
    }
    // Somebody without pain can't have less of it. Then the sentence says how it stayed.
    const group = answer.steps[answer.chosen] ?? answer.everyone,
      share = ofHundred((less ?? group).share);
    const of = forWhom(sayAmong(less ?? group, likeYou), page.whose);
    const [, others] = sayChange(about, change);
    const both = less
      ? {
          what: t`${t`had less pain than before the operation`}, ${said.when}.`,
          more: [others, t`${{ text: said.number }} ${said.did}.`].filter(Boolean),
        }
      : { what: t`${said.did}, ${said.when}.`, more: said.others.map(({ text }) => text).filter(Boolean) };
    title.write({ share, of, ...both });
    const sentence = together(of, both.what, ...both.more);
    title.tell(sentence);

    // Once the picture shows people with the same pain, the sentence that says so has the other answers behind it.
    question.hidden = likeYou && group.traits.includes("now");
    fill(ask, t(about.nowQuestion));
    fill(then, forWhom(together(t`Then these are people who started out like you.`, SAY.stays), page.whose));
    fill(
      degrees,
      about.answers.map((label, i) => {
        const level = about.levels[i];
        return el(
          "button",
          {
            class: "btn small line",
            type: "button",
            "aria-pressed": String(visit.tapped(name) === level),
            onClick: () => tell(name, level),
          },
          t(label),
        );
      }),
    );
    const nobody = Object.keys(toldBy(visit, about)).length === 0;
    counted.draw(
      about,
      nobody ? { from: t`Counted from ${change.people} people who said before and after how bad the pain was.` } : said,
    );
    fill(everyone, likeYou && t`Everyone: ${sayChange(about, visit.count.change(about.id))[0]}`);
    fill(listen, reader.button(sentence));
    high.tell();
    stage.show({ counted: share, sex: null });
    page.voice.stands();
  }

  return {
    section,
    title: t`And the pain?`,
    async show({ question: goal }) {
      const mine = ++run,
        about = painOf(visit, visit.questions.get(goal));
      stage.worldOf(about);
      stage.stand(stand);
      // Mostly they came while the visitor read the answer. Then the title is there before it gets the focus.
      if (tables.get(about.id)) draw();
      else title.wait(visit.count.regions.reduce((all, { desks }) => all + desks, 0));
      await visit.count.table(about.id, { onRegion: (region) => page.heardFrom(region), again: false });
      if (mine === run && !section.hidden) draw();
    },
    leave() {
      run += 1;
      counted.close();
      reader.stop();
    },
  };
}
