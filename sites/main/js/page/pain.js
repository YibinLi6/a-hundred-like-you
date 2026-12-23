// "And the pain?" Almost everybody has the operation because it hurts, whatever else they hope for. So
// every other goal has one line about it, and one tap turns the hundred to it. It is everyone's figure
// until the visitor says how bad their own pain is. That is one more tap, and no duty.

import { sayAnswer, sayChange } from "../../count/say.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { aloud } from "./aloud.js";
import { headline, inPicture } from "./headline.js";
import { nameOf, toldBy, whom } from "./whom.js";
import { forWhom, lower, SAY, short } from "./wording.js";

/** "88 of 100 had less pain than before the operation. For 10 it was the same, and 2 had more pain." */
const CHANGE = /^(.+?) of 100 (had less pain[^.]*)\.\s*(.*)$/;

const painOf = (visit, { joint }) => visit.questions.get(`${joint}-pain`);

/** What became of the pain, for people like the visitor as far as this page knows them. Its tables have to be here. */
function told({ visit, whose }, pain) {
  const about = toldBy(visit, pain);
  const answer = visit.count.answer(pain.id, about), change = visit.count.change(pain.id, about);
  const [, less, did, rest] = CHANGE.exec(sayChange(pain, change)) ?? [];
  return { answer, change, less, did, rest, said: forWhom(sayAnswer(pain, answer), whose), likeYou: answer.chosen !== "everyone" };
}

/** One line for the first look at another answer. A tap on it leads to the hundred. */
export function painLine(page) {
  const { visit } = page;
  const words = el("button", { type: "button", onClick: () => page.places.go({ scene: "answer", view: "pain", question: page.places.now.question }) });
  const element = el("p", { class: "pain" }, words);
  const tables = new Map(); // question id > whether its tables are here

  /** The tables for pain are asked for once the answer itself is there, and come while the visitor reads it. */
  async function load(id) {
    tables.set(id, false);
    await visit.count.table(id);
    tables.set(id, true);
    const { question, view } = page.places.now;
    if (question && !view) draw(visit.questions.get(question));
  }

  function draw(question) {
    const pain = painOf(visit, question);
    // Pain has an answer of its own, a worry is about something else, and some have no pain to lose.
    element.hidden = question.id === pain.id || question.kind === "worry" || visit.tapped(nameOf(pain, "now")) === pain.levels.at(-1);
    if (element.hidden) return;
    if (!tables.has(pain.id)) load(pain.id);
    const { less = "0" } = tables.get(pain.id) ? told(page, pain) : {};
    element.classList.toggle("later", less === "0"); // without a number there is no line, but its room is kept
    fill(words, el("i", { class: "roomy" }, "And the pain? "), el("i", { class: "tight" }, "Pain? "), el("span", {}, el("b", {}, `${lower(less)} of 100`), " had less than before."));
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
  const back = el("button", { class: "btn", type: "button", onClick: () => history.back() });
  const counted = whom(page, { id: "pain", onTry: tell });
  const everyone = el("p");
  const listen = el("p", { class: "down" });
  const heard = el("p", { class: "ears", role: "status" });
  const reader = aloud();
  fill(section, el("div", { class: "first" },
    el("div", { class: "look" }, title.element, question, stand, el("div", { class: "go" }, el("div", { class: "next" }, back))),
    el("div", { class: "info" }, counted.element, everyone, listen)), heard);
  let run = 0;

  /** How bad the visitor's own pain is. The answer behind this view takes it in, too. */
  async function tell(name, value) {
    const goal = page.places.now.question;
    visit.tap(name, value);
    await visit.answer(goal);
    draw();
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" }); // on a phone the number is above the question
    (section.querySelector('[data-trait="now"]') ?? degrees.querySelector('[aria-pressed="true"]')).focus({ preventScroll: true });
  }

  function draw() {
    const goal = visit.questions.get(page.places.now.question), about = painOf(visit, goal), name = nameOf(about, "now");
    const { answer, change, less, did, rest, said, likeYou } = told(page, about);
    fill(back, `Back to ${short(goal)}`);
    if (!answer.everyone.people) {
      title.write({ number: "0", of: "desks can be reached", what: said.regions });
      question.hidden = true;
      return;
    }
    // Somebody without pain can't have less of it. Then the sentence says how it stayed.
    const both = less
      ? { number: less, what: `${did}, ${said.when}.`, more: [rest, `${said.number} ${said.did}.`].filter(Boolean) }
      : { number: said.number, what: `${said.did}, ${said.when}.`, more: said.others.map(({ text }) => text).filter(Boolean) };
    title.write({ ...both, of: said.of });
    const sentence = [both.number, said.of, both.what, ...both.more].join(" ");
    heard.textContent = sentence;

    // Once the picture shows people with the same pain, the sentence that says so has the other answers behind it.
    question.hidden = likeYou && said.fromParts.some(({ trait }) => trait === "now");
    fill(ask, about.nowQuestion);
    fill(then, forWhom(`Then these are people who started out like you. ${SAY.promise}`, page.whose));
    fill(degrees, about.answers.map((label, i) => {
      const level = about.levels[i];
      return el("button", { class: "btn small line", type: "button", "aria-pressed": String(visit.tapped(name) === level), onClick: () => tell(name, level) }, label);
    }));
    const nobody = Object.keys(toldBy(visit, about)).length === 0;
    counted.draw(about, nobody ? { from: `Counted from ${number(change.people)} people who said before and after how bad the pain was.` } : said);
    fill(everyone, likeYou && `Everyone: ${sayChange(about, visit.count.change(about.id)).split(".")[0]}.`);
    fill(listen, reader.button(sentence));
    stage.show({ counted: inPicture(both.number), sex: null });
    page.voice.stands();
  }

  return {
    section,
    title: "And the pain?",
    async show({ question: goal }) {
      const mine = ++run, about = painOf(visit, visit.questions.get(goal));
      stage.worldOf(about);
      stage.stand(stand);
      await visit.count.table(about.id, { onRegion: (region) => page.heardFrom(region) });
      if (mine === run && !section.hidden) draw();
    },
    leave() {
      run += 1;
      counted.close();
      reader.stop();
    },
  };
}
