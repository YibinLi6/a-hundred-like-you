// Scene 3: a few taps about the visitor. After each one the people who gave the same answer step
// out of the crowd, and the next question is there at once.

import { saySame } from "../../count/say.js";
import { el, fill } from "../../ui/dom.js";
import { forWhom, inTwo, SAY } from "./wording.js";

/** So long the next question waits for people to step forward, in milliseconds. */
const STEP = 60;

/** Why these questions and no others. How they were chosen, and what age would add, is in research/README.md. */
const REASON = "We ask only what changes the number most.";
const MORE = "We tried several things people tell the NHS before the operation, and kept what changed the number most: three for each goal at most. Age is not one of them, because what somebody can do beforehand already says most of it. Where age still makes a difference, the answer says so.";

export function about(page) {
  const { visit, stage } = page;
  const section = document.getElementById("about");
  const count = el("p", { class: "nth" });
  // "Answer for your mum." The question itself stays as people were asked it.
  const whom = el("b");
  const theirs = el("p", { class: "theirs" }, whom, " ", el("button", { class: "words", type: "button", onClick: () => { page.itIsForMe(); drawWhom(); title.focus(); } }, "It's for me"));
  const title = el("h1", { class: "t-say", id: "about-title", tabindex: "-1" });
  const more = el("div", { class: "more" });
  const ballot = el("div", { class: "ballot", role: "group", "aria-labelledby": "about-title", onPointermove: ({ movementX, movementY }) => {
    if (movementX || movementY) ballot.classList.remove("fresh");
  } });
  const skip = el("button", { class: "words", type: "button" }, "Skip this one");
  const back = el("button", { class: "words", type: "button", onClick: () => history.back() }, "Back");
  const because = el("p", { class: "because", id: "because" }, MORE);
  const asksWhy = el("button", { class: "words", type: "button", "aria-controls": because.id, onClick: () => unfold(because.hidden) }, "Why these?");
  const reason = el("span", {}, REASON, " ", asksWhy, " ");
  const promise = el("b");
  const same = el("p", { class: "same t-label", role: "status" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "first" },
    count, theirs, title, more, ballot, el("div", { class: "ways" }, back, skip), el("p", { class: "promise" }, reason, promise), because, same, stand));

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

  /** Shows how many others said the same. Without the tables the taps still count, so nothing is said. */
  async function stepOut(name, { value, label }) {
    const question = questionFor(name), trait = name.split(":")[0];
    try {
      await visit.count.table(question.id, { onRegion: (region) => page.heardFrom(region) });
      const spread = visit.count.spread(question.id, trait);
      if (!spread.people || visit.tapped(name) !== value || section.hidden) return;
      same.textContent = `“${label}.” ${saySame(question, trait, value, spread)}`;
      stage.among({ like: spread.bins.find((bin) => bin.value === value).of100, sex: trait === "sex" ? value : null });
    } catch {
      same.textContent = "";
    }
  }

  let tapped = false; // whether this question has its answer

  async function tap(name, answer) {
    if (tapped) return;
    tapped = true;
    visit.tap(name, answer.value);
    await Promise.race([stepOut(name, answer), new Promise((resolve) => setTimeout(resolve, STEP))]);
    page.nextAsk();
  }

  function drawWhom() {
    whom.textContent = page.whose ? `Answer for your ${page.whose}.` : "";
    promise.textContent = page.whose ? SAY.promise.replace("yourself", `your ${page.whose}`) : SAY.promise;
    theirs.hidden = !page.whose;
  }

  function draw(place) {
    drawWhom();
    const asks = page.rounds[place.round];
    const { name, ask, answers, list: conditions, note } = asks[place.ask];
    const before = visit.tapped(name);
    tapped = false;
    section.classList.toggle("begun", place.ask > 0);
    reason.hidden = place.ask > 0;
    unfold(false);
    count.textContent = `${place.ask + 1} of ${asks.length}`;
    const { ask: asked, rest } = inTwo(ask);
    title.textContent = asked;
    fill(more,
      conditions && el("ul", { class: "conditions" }, conditions.map((item) => el("li", {}, item))),
      [rest, note].filter(Boolean).map((text) => el("p", {}, text)));
    ballot.classList.add("fresh");
    fill(ballot, answers.map((answer) => el("button", { type: "button", "aria-pressed": String(before === answer.value), onClick: () => tap(name, answer) }, answer.label)));
    skip.onclick = () => { visit.skip(name); page.nextAsk(); };
    // The tables are on their way while the visitor reads.
    visit.count.table(questionFor(name).id, { onRegion: (region) => page.heardFrom(region) }).catch(() => {});
  }

  let inside = false; // the crowd stays as it is from question to question
  return {
    section,
    get title() {
      return forWhom("About you", page.whose);
    },
    show(place) {
      // All questions are asked in the world of the first goal. The colours change with the answers.
      const goal = visit.questions.get(place.question ?? page.goals[0].question);
      if (!inside) {
        stage.worldOf(goal);
        // Somebody who comes back finds those who said the same still in front.
        const last = page.rounds[place.round][place.ask - 1], given = last?.answers.find(({ value }) => value === visit.tapped(last.name));
        same.textContent = given ? "" : `Here are a hundred people who had a new ${goal.joint}. When you tap, those who said the same step forward.`;
        if (given) stepOut(last.name, given);
      }
      inside = true;
      draw(place);
      stage.stand(stand);
    },
    leave() {
      inside = false;
    },
  };
}
