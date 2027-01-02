// The page: a question in the visitor's own words, and the answer as a number, a sentence and a hundred
// people. The AI only finds the question. Without it, the visitor taps one.

import { countFor, NONE, URGENT } from "./count.js";
import { listen } from "./site-actions.js";

const figures = await (await fetch("figures.json")).json();
const find = (selector) => document.querySelector(selector);
const form = find("form"),
  field = find("#wish"),
  status = find("#status"),
  answer = find("#answer"),
  choices = find("#choices"),
  ownKey = find("#own-key");

/** A new element with text and attributes, for the parts that depend on what was asked. */
function make(tag, text = "", attributes = {}) {
  const element = document.createElement(tag);
  element.textContent = text;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

const button = (text, tap, attributes) => {
  const element = make("button", text, { type: "button", ...attributes });
  element.addEventListener("click", tap);
  return element;
};

const questionButtons = () => figures.questions.map(({ id, name }) => button(name, () => choose(id)));

/** One person, as a small drawing. As many of a hundred are bright as the number says. */
const SVG = "http://www.w3.org/2000/svg";
const DRAWN = document.querySelectorAll(".drawings symbol").length;
function person(isBright, i) {
  const drawing = document.createElementNS(SVG, "svg"),
    use = document.createElementNS(SVG, "use");
  drawing.setAttribute("viewBox", "0 0 42 89");
  if (isBright) drawing.setAttribute("class", "bright");
  // Everybody in turn, and another one first in each row of seven: the same mix every time.
  use.setAttribute("href", `#person-${(i * 3 + Math.floor(i / DRAWN)) % DRAWN}`);
  drawing.append(use);
  return drawing;
}

/** Puts something in the place of the answer, and brings it into view and to a screen reader. */
function put(...parts) {
  answer.replaceChildren(...parts);
  answer.hidden = false;
  status.textContent = "";
  answer.scrollIntoView({ block: "start" });
  answer.querySelector("h2").focus({ preventScroll: true });
}

function show(asked) {
  const { question, of100, bright, sentence, everybody, counted } = countFor(figures, asked);
  const number = make("p", of100, { class: `number${of100.length > 2 ? " words" : ""}` });
  const people = make("div", "", {
    class: "people",
    role: "img",
    "aria-label": `${of100} of 100 small figures are bright.`,
  });
  people.append(...Array.from({ length: 100 }, (_, i) => person(i < bright, i)));
  const figure = make("div", "", { class: "figure" });
  const beside = make("div", "", { class: "beside" });
  beside.append(make("p", sentence, { class: "sentence" }));
  if (everybody) beside.append(make("p", everybody, { class: "everybody" }));
  figure.append(number, beside);
  put(
    make("h2", question.name, { tabindex: "-1" }),
    figure,
    people,
    make("p", counted, { class: "counted" }),
    make("p", `${figures.source} This is no promise and no advice.`, { class: "counted" }),
  );
}

/** The words left open how it is now. The catalogue's own answers are the buttons. */
function askNow(asked, now) {
  const { question } = countFor(figures, asked);
  const buttons = make("div", "", { class: "taps" });
  buttons.append(
    ...figures.traits[now].bins.map((bin) =>
      button(question.answers[bin] ?? bin, () => show({ ...asked, [now]: bin })),
    ),
    button("Show it for everybody", () => show(asked), { class: "plain" }),
  );
  put(make("h2", `${question.name}: how is it for you now?`, { tabindex: "-1" }), buttons);
}

/** A question that was found or tapped. */
function choose(question, asked = { question }) {
  const now = figures.questions.find(({ id }) => id === question).traits.find((name) => figures.traits[name].before);
  if (now && !figures.traits[now].bins.includes(asked[now])) askNow(asked, now);
  else show(asked);
}

function offerAll(title) {
  const buttons = make("div", "", { class: "taps" });
  buttons.append(...questionButtons());
  put(make("h2", title, { tabindex: "-1" }), make("p", "This is what people were asked about:"), buttons);
}

let engine;
/** Loads the assistant when somebody first needs it, so that the page itself is there at once. */
async function assistant() {
  const key = ownKey?.value.trim() ?? "";
  if (!engine || engine.byokKey !== key) {
    const { Engine } = await import("./runtime/engine.js");
    const here = new URL("./", import.meta.url).href;
    const loaded = new Engine({
      originUrl: here,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", here).href,
      byokKey: key,
    });
    await loaded.loadTop();
    engine = loaded;
  }
  return engine;
}

// The assistant goes on for a moment after it has looked something up, and a new question need not wait for that.
let latest = 0,
  isAsking = false;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const words = field.value.trim();
  if (!words || isAsking) return;
  if (ownKey && !ownKey.value.trim()) {
    offerAll("To read your own words, the page needs an AI");
    return;
  }
  const turn = ++latest;
  isAsking = true;
  answer.hidden = true;
  status.textContent = "Reading your words…";
  let found = false;
  listen((asked) => {
    found = true;
    isAsking = false;
    if (asked.question === URGENT)
      put(
        make("h2", "This may be urgent", { tabindex: "-1" }),
        make("p", "This page can't help with that. Ring a doctor now, or your emergency number."),
      );
    else if (asked.question === NONE) offerAll("Nobody was asked about that");
    else choose(asked.question, asked);
  });
  try {
    const ai = await assistant();
    ai.resetHistory();
    await ai.runTurn(words);
    if (!found && turn === latest) offerAll("The AI gave no answer");
  } catch (error) {
    console.error(error);
    if (!found && turn === latest) offerAll("The AI gave no answer");
  } finally {
    if (turn === latest) {
      isAsking = false;
      if (status.textContent === "Reading your words…") status.textContent = "";
    }
  }
});

// Enter asks, as in a field of one line.
field.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  form.requestSubmit();
});

for (const tap of choices.querySelectorAll("[data-question]")) {
  tap.disabled = false;
  tap.addEventListener("click", () => choose(tap.dataset.question));
}
