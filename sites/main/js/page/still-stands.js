// Whether the studies behind our cards still stand. CiteGuard can look that up (citeguard.js): beside the page
// for the appointment for all the questions there are for it, below the cards that the evidence desk has just sent and on each
// of its cards, and where the guide offers it. Only a tap on one of these asks it.

import { isStudy, studiesBehind } from "../../agents/studies.js";
import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { SPACE, t, together } from "../../ui/translate.js";
import { CARD, QUESTIONS, sayStudies, source, THESE, whoFound } from "./studies-words.js";

const outOfReach = (n) =>
  together(
    t`CiteGuard can't be reached right now.`,
    n === 1 ? t`That says nothing about the study.` : t`That says nothing about the studies.`,
  );
const NOT_WRONG = t`That alone does not make a study wrong.`;
const GONE = t`This study has been withdrawn. Don't rely on it.`;

const offer = (n) =>
  n === 1
    ? t`CiteGuard, another team's website, can look it up. We send it only the number of the study.`
    : t`CiteGuard, another team's website, can look it up. We send it only the numbers of the studies.`;
const askRest = (n) => (n === 1 ? t`Ask about the other one` : t`Ask about the other ${n}`);
const noRest = (n) =>
  n === 1
    ? t`It gave no answer about the other one. That says nothing about it.`
    : t`It gave no answer about the other ${n}. That says nothing about them.`;
const howFar = ({ done, studies }) => t`CiteGuard has looked up ${done}\u00A0of\u00A0${studies.length}.`;

/**
 * Asks about some studies. `box` has the button in it. From now on it stays at least as high as it is, because whoever
 * taps twice must not hit what comes up from below. The button is gone at once, so what is said there gets the focus.
 *
 * :param says: () => the element with the words
 */
async function ask({ citeGuard, places }, studies, box, says) {
  const at = places.now;
  box.style.minHeight = `${box.offsetHeight}px`;
  const asking = citeGuard.ask(studies);
  says().focus({ preventScroll: true });
  tell(t`CiteGuard is looking.`, () => citeGuard.now !== null);
  await asking;
  const words = says(),
    lines = words.querySelectorAll("p");
  tell(
    [...(lines.length > 0 ? lines : [words])].map((one) => one.textContent).join(" "),
    () => places.now === at && !words.closest("[hidden]"),
  ); // they may have gone on to another scene
}

/** For the page for the appointment. For each study there is a small sheet, which gets its tick or its cross. */
export function stillStands(page) {
  const { visit, citeGuard } = page;
  let cards = []; // those with a question for the paper, those that wait below it, too
  const sheets = el("div", { class: "sheets", "aria-hidden": "true" }),
    says = el("div", { id: "still-stands", tabindex: "-1" });
  const button = el("button", {
    class: "btn line",
    type: "button",
    "aria-describedby": says.id,
    dataset: { careful: "" },
    onClick: () => {
      page.story.press(button.textContent);
      ask(page, sayStudies(visit, cards).open, element, () => says);
    },
  });
  const element = el("section", { class: "still-stands" }, sheets, says, button);
  let width = innerWidth;
  /** The place where the button was stays empty after the answer, too: until they come here anew, or the window gets another width. */
  const giveBack = () => {
    element.style.minHeight = "";
  };
  addEventListener("resize", () => {
    if (innerWidth !== width) giveBack();
    width = innerWidth;
  });

  /** What came from a withdrawn study is off the page. That comes first, and it says why. */
  const sayGone = (gone) => [
    el(
      "p",
      { class: "t-label gone" },
      gone.length === 1 ? GONE : t`These studies have been withdrawn. Don't rely on them.`,
    ),
    gone.map((study) => el("p", {}, source(study))),
    el(
      "p",
      {},
      gone.length === 1
        ? t`Its question is not on the page any more.`
        : t`Their questions are not on the page any more.`,
    ),
  ];

  function draw() {
    const { now } = citeGuard,
      gone = visit.withdrawnBehind(visit.takenOff),
      { studies, open, says: main, who, more, citesBad } = sayStudies(visit, cards),
      isSilent = citeGuard.isSilentOn(open);
    element.hidden = studies.length + gone.length === 0;
    fill(
      sheets,
      [...gone, ...studies].map(({ url }) => {
        const said = visit.saidOf(url) ?? now?.said.get(url);
        return el("span", { class: said && (said.isWithdrawn ? "gone" : "stands") });
      }),
    );
    fill(
      says,
      gone.length > 0 && sayGone(gone),
      now
        ? [el("p", { class: "t-label" }, howFar(now)), el("p", {}, now.doi)]
        : main
          ? [
              el("p", { class: "t-label" }, main),
              el("p", {}, together(who, ...more, citesBad ? NOT_WRONG : "", t`The page says so, too.`)),
              isSilent && el("p", {}, noRest(open.length)),
            ]
          : studies.length > 0 && [
              el("p", { class: "t-label" }, QUESTIONS.ask(studies.length)),
              el("p", {}, isSilent ? outOfReach(studies.length) : offer(studies.length)),
            ],
    );
    button.hidden = now !== null || open.length === 0;
    fill(button, main ? askRest(open.length) : t`Ask CiteGuard`);
  }
  citeGuard.onChange(draw);

  return {
    element,
    /** Draws it for the cards that have a question for the paper. */
    draw(some) {
      cards = some;
      draw();
    },
    giveBack,
  };
}

let cardsSoFar = 0; // so that the words of each one have an id of their own

/**
 * Below the cards that the evidence desk has just sent: one link that has another team's tool check all their studies, and
 * beside it, small, what goes to whom. Null when there is no study behind them. The cards then say what it has found.
 */
export function belowDesk(page, cards) {
  const { visit, citeGuard } = page,
    studies = studiesBehind(cards);
  if (studies.length === 0) return null;
  const note = el("span", { class: "t-small", id: `studies-${(cardsSoFar += 1)}` }),
    says = el("p", { tabindex: "-1" });
  const button = el("button", {
    class: "words",
    type: "button",
    "aria-describedby": note.id,
    dataset: { careful: "" },
    onClick: () => {
      page.story.press(button.textContent);
      ask(page, sayStudies(visit, cards).open, element, () => says);
    },
  });
  const offered = el("p", {}, button, SPACE, note),
    element = el("div", { class: "check-studies" }, offered, says);

  function draw() {
    const { now } = citeGuard,
      { open, says: found, who } = sayStudies(visit, cards, THESE),
      isLooking = Boolean(now?.studies.some(({ url }) => studies.some((one) => one.url === url)));
    offered.hidden = isLooking || open.length === 0;
    fill(
      button,
      studies.length === 1
        ? t`Have another team's tool check this study`
        : t`Have another team's tool check these studies`,
    );
    fill(note, offer(open.length));
    fill(
      says,
      isLooking
        ? t`CiteGuard is looking.`
        : found
          ? together(found, who) // whose word it is stands beside it
          : citeGuard.isSilentOn(open) && outOfReach(studies.length),
    );
    says.hidden = !says.textContent;
    // A card whose studies have all been withdrawn says so itself, and needs no link.
    element.hidden = offered.hidden && says.hidden;
  }
  const off = citeGuard.onChange(() => (element.isConnected ? draw() : off()));
  draw();
  return element;
}

/**
 * For a card with studies behind it: { first, last }, and nothing for one without. A card of the recovery desk only has the first. `last` belongs below its
 * source, with one quiet button and then what CiteGuard has found. `first` belongs above everything else. It has words in it once a study has been withdrawn.
 *
 * :param question: the element with what the card says to ask, if there is one. Nobody should ask what comes from a withdrawn study
 * :param isOfferedBelow: one link below the cards offers to have their studies checked, so the card itself offers nothing
 */
export function onCard(page, card, question, { isOfferedBelow = false } = {}) {
  const { visit, citeGuard } = page,
    studies = studiesBehind([card]),
    isMine = ({ url }) => studies.some((one) => one.url === url);
  if (studies.length === 0) return { first: null, last: null }; // some cards only name rules or a search
  const first = el("div", { class: "withdrawn", tabindex: "-1" }),
    last = el("p", { class: "studies", tabindex: "-1" });
  const words = el("span", { id: `studies-${(cardsSoFar += 1)}` }); // whoever comes with the Tab key hears them at the button
  const button = el("button", {
    class: "words",
    type: "button",
    "aria-describedby": words.id,
    dataset: { careful: "" },
    onClick: async () => {
      page.story.press(button.textContent);
      await ask(page, sayStudies(visit, [card]).open, last, () => (last.hidden ? first : last));
      last.style.minHeight = "";
      if (!last.hidden || !document.activeElement.matches("body")) return;
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "nearest" });
    },
  });

  function draw() {
    const { now } = citeGuard,
      gone = visit.withdrawnBehind([card]),
      { open, says, who, more, citesBad } = sayStudies(visit, [card], CARD),
      isSilent = citeGuard.isSilentOn(open);
    first.hidden = gone.length === 0;
    // With one link below all of the cards (belowDesk), a card only says what has been found, or that it is being looked up.
    last.hidden = !first.hidden || (isOfferedBelow && !says && !now?.studies.some(isMine));
    if (question) question.hidden = !first.hidden;
    fill(
      first,
      gone.length > 0 && [
        studies.length === 1 && isStudy(card)
          ? el("p", { class: "t-label" }, GONE)
          : [
              el("p", { class: "t-label" }, t`A study behind this card has been withdrawn. Don't rely on the card.`),
              gone.map((study) => el("p", {}, source(study))),
            ],
        el("p", {}, whoFound(visit, gone)),
      ],
    );
    button.disabled = now !== null;
    fill(button, says ? askRest(open.length) : t`Ask CiteGuard, another team's website`);
    last.classList.toggle("open", !says); // on paper nobody can tap, and there is nothing to tell yet
    fill(
      last,
      !last.hidden &&
        (now?.studies.some(isMine)
          ? now.studies.every(isMine)
            ? [howFar(now), SPACE, now.doi]
            : t`CiteGuard is looking.`
          : [
              fill(
                words,
                says
                  ? together(says, who, ...more, citesBad ? NOT_WRONG : "", isSilent ? noRest(open.length) : "")
                  : isSilent
                    ? outOfReach(studies.length)
                    : CARD.ask(studies.length),
              ),
              open.length > 0 && [SPACE, button],
            ]),
    );
  }
  const off = citeGuard.onChange(() => (first.isConnected ? draw() : off())); // a card is often drawn anew
  draw();
  return { first, last };
}

/**
 * For the guide, which has offered to have some studies looked up (../studies-asks.js). The button is below its words, and
 * a typed yes is as good as the tap. Then the guide says what was found. Whoever has gone on meanwhile isn't called back:
 * it stands in the list of all that was said, and on the cards.
 *
 * :param turn: the finished turn, with `studies`
 * :param ways: the other buttons that belong to its words
 */
export function byGuide(page, { parts, studies: { studies, isAgreed } }, ways) {
  const {
    visit,
    citeGuard,
    places,
    voice: { agents, guide },
  } = page;
  const button = (words) =>
    el(
      "button",
      {
        class: "btn small",
        type: "button",
        dataset: { careful: "" },
        onClick: () => {
          page.story.press(words);
          look();
          tell(t`CiteGuard is looking.`, () => citeGuard.now !== null);
        },
      },
      words,
    );

  async function look() {
    const place = places.now,
      last = agents.transcript.at(-1);
    guide.working(t`CiteGuard is looking.`);
    await citeGuard.ask(studies);
    const text = agents.toldOf(studies),
      open = studies.filter(({ url }) => !visit.saidOf(url));
    if (agents.busy || places.now !== place || agents.transcript.at(-1) !== last) return agents.note(text);
    guide.say(text, {
      whole: true,
      ways: [open.length > 0 && button(open.length < studies.length ? askRest(open.length) : t`Ask CiteGuard`)],
    });
  }

  if (isAgreed) look();
  else guide.show(parts, { whole: true, ways: [button(t`Ask CiteGuard`), ways] });
}
