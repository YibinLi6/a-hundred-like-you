// Scene 3: a few taps about the visitor. After each one the people who gave the same answer step
// out of the crowd, and the next question is there at once.

import { NEW_JOINT, saySame } from "../../count/sentences.js";
import { el, fill, label } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { SPACE, t, together } from "../../ui/translate.js";
import { hasBeenDone } from "../life.js";
import { since } from "../since.js";
import { hers } from "./hers.js";
import { noteBelow } from "./notes.js";
import { HER } from "./whose.js";
import { widestWord } from "./widest.js";
import { forWhom, inTwo, SAY, smooth } from "./wording.js";

/** How close the letters of a question stand, in em. See .t-say in ui.css. */
const CLOSE = 0.03;
/** So long the tapped answer stands there chosen before the next question comes, in milliseconds. Those who said the same step forward meanwhile. */
const STEP = 140;

/** Why these questions and no others. How they were chosen, and what age would add, is in research/README.md. */
const REASON = t`We ask what changes the number most. Age changes it less.`;
const MORE = t`We tried several things people tell the NHS before the operation, and kept what changed the number most: three for each goal at most. Age is not one of them. Below each answer you see what it was at four ages.`;

export function about(page) {
  const { visit, stage } = page;
  const section = document.getElementById("about");
  const count = el("p", { class: "nth" });
  // "Answer for your mum." The question itself stays as people were asked it.
  const whom = el("b");
  const itsMe = el(
    "button",
    {
      class: "words",
      type: "button",
      onClick: () => {
        page.itIsFor(null);
        drawWhom();
        say();
        title.focus();
      },
    },
    t`It's for me`,
  );
  const theirs = el("p", { class: "theirs" }, whom, " ", itsMe);
  const title = el("h1", { class: "t-say", id: "about-title", tabindex: "-1" });
  const more = el("div", { class: "more", id: "about-more" });
  const ballot = el("div", {
    class: "ballot",
    role: "group",
    "aria-describedby": more.id,
    onPointermove: ({ movementX, movementY }) => {
      if (movementX || movementY) ballot.classList.remove("fresh");
    },
  });
  const ways = el("div", { class: "ways" }),
    way = (words, onClick) => el("button", { class: "words", type: "button", onClick }, words);
  const because = el("p", { class: "because", id: "because" }, MORE);
  const asksWhy = el(
    "button",
    { class: "words", type: "button", "aria-controls": because.id, onClick: () => unfold(because.hidden) },
    t`Why these?`,
  );
  const reason = el("span", {}, REASON, SPACE, asksWhy, " ");
  const same = el("p", { class: "same t-label" });
  const madeBy = el("span"); // who has put it into the visitor's language
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(
    section,
    el(
      "div",
      { class: "first" },
      count,
      theirs,
      title,
      more,
      ballot,
      ways,
      el("p", { class: "promise" }, reason, el("b", {}, SAY.stays), madeBy),
      because,
      same,
      stand,
    ),
  );

  function unfold(open) {
    because.hidden = !open;
    asksWhy.setAttribute("aria-expanded", String(open));
  }

  /** The question whose table can say how many people gave the same answer. */
  function questionFor(name) {
    const [trait, id] = name.split(":");
    if (id) return visit.questions.get(id);
    const asked = [page.places.now.question, ...page.goals.map((goal) => goal.question)].filter(Boolean);
    return asked.map((question) => visit.questions.get(question)).find((question) => question.traits.includes(trait));
  }

  let newest = null; // the question that was answered last

  /** Shows how many others said the same, and returns the sentence. Without the tables the taps still count, so nothing is said. */
  async function stepOut(name, { value, label: answer }) {
    const question = questionFor(name),
      trait = name.split(":")[0];
    newest = name;
    const isStill = since(() => [newest, visit.tapped(name), section.hidden]); // the tables for the question after it can be here first
    try {
      await visit.count.table(question.id, { onRegion: (region) => page.heardFrom(region), again: false });
      const spread = visit.count.spread(question.id, trait);
      if (!spread.people || !isStill()) return;
      const sentence = together(t`“${t(answer)}.”`, saySame(question, trait, value, spread));
      fill(same, sentence);
      stage.among({ like: spread.bins.find((bin) => bin.value === value).of100, sex: trait === "sex" ? value : null });
      return sentence;
    } catch {
      if (isStill()) fill(same);
    }
  }

  let tapped = false; // whether this question has its answer, until the next one comes

  async function tap(name, answer, button) {
    if (tapped) return;
    tapped = true;
    for (const one of ballot.children) one.setAttribute("aria-pressed", String(one === button)); // one sees what was chosen until the next question comes
    visit.tap(name, answer.value);
    const isStill = since(() => page.places.now),
      stepping = stepOut(name, answer);
    const seen = new Promise((resolve) => setTimeout(resolve, STEP));
    echo = await Promise.race([stepping, seen]);
    await seen;
    if (!echo)
      stepping.then((late) => {
        if (late) tell(late, () => !section.hidden);
      });
    // Not for somebody who has just gone back.
    if (isStill()) {
      page.nextAsk();
      tapped = false;
    }
    echo = null;
  }

  let echo = null; // what the tap showed that leads to the next question

  /**
   * The next title gets the focus, and then a screen reader stops in the middle of whatever it was saying. So for
   * those who listen the title begins with what their tap showed, and with where they are.
   */
  function say() {
    const { round, ask } = page.places.now,
      asks = page.rounds[round];
    const { ask: asked } = inTwo(asks[ask].ask);
    label(
      title,
      "aria-label",
      together(
        echo,
        t`Question ${ask + 1} of ${asks.length}.`,
        page.whose && smooth(t`Answer for your ${t(page.whose)}.`),
        asked,
      ),
    );
    label(ballot, "aria-label", asked);
  }

  function drawWhom() {
    fill(whom, page.whose && smooth(t`Answer for your ${t(page.whose)}.`));
    theirs.hidden = !page.whose;
    itsMe.hidden = page.whose === HER; // whoever wants to see their own begins with their own words
  }

  /**
   * The others were asked before their operation. Whoever writes "Day 20 after my new knee" would be counted with people who
   * had that much pain before it. The words can be about somebody else's operation, so it is put as a question.
   */
  const asBefore = (name) =>
    name !== "sex" &&
    hasBeenDone(visit.finder, visit.text) &&
    t`Already had the operation? Please answer as it was just before it.`;

  function draw(place) {
    drawWhom();
    const asks = page.rounds[place.round];
    const { name, ask, answers, list: conditions, note } = asks[place.ask];
    const before = visit.tapped(name);
    tapped = false;
    section.classList.toggle("begun", place.ask > 0);
    reason.hidden = place.ask > 0;
    unfold(false);
    fill(count, t`${place.ask + 1} of ${asks.length}`);
    say();
    const { ask: asked, rest } = inTwo(ask);
    title.style.setProperty("--widest", widestWord(asked, CLOSE));
    fill(title, asked);
    fill(madeBy, hers.madeBy());
    fill(
      more,
      hers.line("asked", asked),
      conditions &&
        el(
          "ul",
          { class: "conditions" },
          conditions.map((item) => el("li", {}, t(item), hers.line("", t(item)))),
        ),
      [asBefore(name), rest, noteBelow(name, note, page.whose)]
        .filter(Boolean)
        .map((text) => el("p", {}, text, hers.line("", text))),
    );
    ballot.classList.add("fresh");
    fill(
      ballot,
      answers.map((answer) =>
        el(
          "button",
          {
            type: "button",
            "aria-pressed": String(before === answer.value),
            onClick: ({ currentTarget }) => tap(name, answer, currentTarget),
          },
          el("span", { class: "whole-words" }, t(answer.label)),
          hers.line("", t(answer.label)),
        ),
      ),
    );
    // Each question has its own, so that a slow second tap on one of them doesn't leave out the next question, too (ui/once.js).
    fill(
      ways,
      way(t`Back`, () => history.back()),
      way(t`Skip this one`, () => {
        visit.skip(name);
        page.nextAsk();
      }),
    );
    // The tables are on their way while the visitor reads.
    visit.count
      .table(questionFor(name).id, { onRegion: (region) => page.heardFrom(region), again: false })
      .catch(() => {});
  }

  let inside = false; // the crowd stays as it is from question to question
  return {
    section,
    get title() {
      return forWhom(t`About you`, page.whose);
    },
    show(place) {
      // All questions are asked in the world of the first goal. The colours change with the answers.
      const goal = visit.questions.get(place.question ?? page.goals[0].question);
      if (!inside) {
        stage.worldOf(goal);
        // Somebody who comes back finds those who said the same still in front, and so does whoever had tapped just before
        // the page turned into another language.
        const last = page.rounds[place.round][place.ask - (tapped ? 0 : 1)],
          given = last?.answers.find(({ value }) => value === visit.tapped(last.name));
        fill(
          same,
          !given &&
            t`Here are a hundred people who had ${NEW_JOINT[goal.joint]}. Tap an answer, and those who gave it step forward.`,
        );
        if (given) stepOut(last.name, given);
      }
      inside = true;
      draw(place);
      stage.stand(stand);
    },
    leave() {
      inside = false;
    },
    news: () => [title, more, ...ballot.querySelectorAll("button > span")],
  };
}
