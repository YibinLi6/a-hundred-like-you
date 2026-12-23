// The guide has noticed something in what the visitor wrote and offers to ask a website that knows about
// it. The offer stands where the guide speaks: the exact words, held out to the one who would get them.
// One tap sends just these words, so nobody is asked a second time. They stay in sight until the answer.

import { el, fill } from "../../ui/dom.js";
import { giver, taker } from "../../ui/handover.js";
import { offerOf } from "./asking.js";

/** So long the first number stands on the stage before the guide offers anything, in milliseconds. */
const FIRST = 3000;
/** A tap so soon after an offer has come up was meant for what stood there before, in milliseconds. */
const FRESH = 700;
/** Where an offer may stand: beside a number, and beside the sheet that the answers go to. */
const isPlaceFor = ({ scene, view }) => (scene === "answer" && (!view || view === "pain")) || (scene === "sheet" && !view);
/** With less room than this for the people, in pixels, the slips wait for a tap. */
const ENOUGH = 100;
/** Those who reach for a slip, one of our hundred behind each desk. */
const TAKERS = [26, 41];

/**
 * agents   the agents of the visit, with what they offer
 * stage    the stage above the bar, where people should stay in sight
 * ask      (ids) => sends these offers. The promise settles when there is an answer, or none will come
 * write    () => opens the message box
 * read     (text) => says it to a screen reader
 */
export function offers({ agents, stage, ask, write, read }) {
  const title = el("p", { class: "sub", id: "offer-title" });
  const slips = el("ul");
  const button = (name, look, act) => el("button", { class: look, type: "button", onClick: () => { if (performance.now() - since > FRESH) act(); } }, name);
  const what = button("What exactly?", "btn small what", () => {
    isWhole = true;
    since = performance.now();
    fit();
    element.parentElement.focus({ preventScroll: true });
  });
  const yes = button("", "btn small yes", send);
  const no = button("No", "btn small line", () => agents.decline(drawn));
  const other = button("Something else", "words", () => {
    isLater = true;
    draw();
    write();
  });
  const element = el("div", { class: "offer", role: "group", "aria-labelledby": title.id, hidden: true },
    el("div", {}, title, el("div", { class: "row" }, what, yes, no, other)), el("div", { class: "slips" }, giver(), slips));

  let isPlace = false, isTime = false;
  let isLater = false; // she would rather write something now
  let isWhole = false; // she wants to see the slips, whatever they cover
  let isGoing = false; // they were sent, and nobody has answered yet
  let timer = 0;
  let drawn = []; // the ids of the offers that can be read there. No tap sends any other
  let since = Infinity; // when they came up

  function draw() {
    const all = agents.mode === "none" ? [] : agents.offers ?? [], hidden = !(isPlace && (isGoing || (isTime && !isLater && all.length)));
    if ((hidden || isGoing) && element.contains(document.activeElement)) element.parentElement.focus({ preventScroll: true });
    element.hidden = hidden;
    element.parentElement?.classList.toggle("handing", isGoing && !hidden);
    const ids = all.map(({ id }) => id);
    if (hidden || isGoing || String(ids) === String(drawn)) return;
    drawn = ids;
    isWhole = false;
    const { say, to } = offerOf(all);
    fill(title, say.map((sentence, i) => [i > 0 && " ", el("span", {}, sentence)]));
    fill(yes, all.length > 1 ? "Ask both" : "Ask");
    fill(slips, all.map(({ request, site }, i) => {
      const [name, whose] = to(site);
      return el("li", {}, el("blockquote", { dir: "auto" }, el("b", {}, `${name}: `), el("q", {}, request)), taker({ who: TAKERS[i] }), el("p", {}, el("b", {}, name), el("i", {}, ","), " ", whose));
    }));
    if (since < Infinity) comesUp();
  }

  // The guide's bar keeps its height, and with it the hundred theirs, until there is an answer.
  async function send() {
    const bar = element.parentElement;
    bar.style.setProperty("--kept", `${bar.offsetHeight}px`);
    isGoing = true;
    const answered = ask(drawn);
    draw();
    await answered;
    isGoing = false;
    draw();
  }

  function comesUp() {
    since = performance.now();
    fit();
    read([title, ...slips.querySelectorAll("blockquote")].map((part) => part.textContent).join(" "));
  }

  /** In a low window the slips would cover the people. There they come with one more tap, and "Ask" with them. In a very low one the quote does, too. */
  function fit() {
    if (!element.offsetHeight || isGoing) return;
    element.classList.remove("brief", "briefest");
    element.classList.toggle("brief", !isWhole && stage.room < ENOUGH);
    element.classList.toggle("briefest", !isWhole && stage.room < ENOUGH);
  }
  addEventListener("resize", fit);

  function stands() {
    fit(); // these words may leave people another place
    if (!isTime) timer ||= setTimeout(() => { isTime = true; draw(); }, FIRST);
  }

  // The bar shows it as soon as nothing else is said or written there. Then it has a size.
  new ResizeObserver(() => {
    if (!element.offsetHeight) since = Infinity;
    else if (since === Infinity) comesUp();
  }).observe(element);
  for (const event of ["offers", "change"]) agents.on(event, draw);

  return {
    element,
    /** A number stands on the stage. */
    stands,
    /** The page went to another place. */
    moved(place) {
      timer = clearTimeout(timer);
      isPlace = isPlaceFor(place);
      isLater = isWhole = false;
      if (isPlace && place.scene === "sheet") stands(); // whoever is here has seen the numbers
      draw();
    },
  };
}
