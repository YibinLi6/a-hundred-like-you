// Writes one research card: what was found and how sure anyone can be, everyone it was tried on, and what it
// doesn't show.

import { html } from "../../../../desk/js/page/build/html.mjs";
import { alsoPart } from "../../../../recovery/js/page/build/cards.mjs";
import { bound, withCalls } from "../../../../recovery/js/page/build/words.mjs";

/** Up to this many people everyone is drawn. Beyond, a figure stands for ten, a hundred and so on. */
const MOST = 3000;
/** Up to this many figures fit into two rows. Beyond the second number they need the whole window. */
const FEW = 82, SOME = 400;

/** Those who were to get what was tested are shown at it, by the goal of the card. Else they hold a hand up. */
const AT_IT = {
  kneel: { poses: "kneel kneelOne kneelReach", who: "on their knees" },
  walk: { poses: "walk walkScarf walk walkStick", who: "who are walking" },
  limp: { poses: "walk walkScarf walk walkStick", who: "who are walking" },
};
const HAND_UP = { poses: "handUp", who: "with a hand up" };

/** What the two facts are called. Most cards are about a study, some about advice or a search. */
const NAMES = {
  study: ["Who took part", "What it doesn't show"],
  "official advice": ["Whom it is for", "Its limits"],
  "our own search": ["Where we looked", "What it doesn't show"],
};
const READ = { "full text": "We read all of it.", abstract: "Only its summary is free to read.", "official advice": "", "our own search": "" };

const grouped = (number) => number.toLocaleString("en-GB");
const sentence = (text) => `${text[0].toUpperCase()}${text.slice(1)}.`;
const onOneLine = (text) => text.replaceAll(" ", "\u00a0");

/**
 * A card is a line that unfolds. All cards unfolded would be 55 phone screens, and nobody saw at a glance
 * what has been tested well and what hasn't.
 */
export function cardPart(card, about, { open = false } = {}) {
  const { ref, title, says, appliesTo, limits, ask, strength, people } = card;
  const each = people > MOST ? 10 ** Math.ceil(Math.log10(people / MOST)) : 1, figures = Math.round(people / each);
  const [who, but] = NAMES[card.basis] ?? NAMES.study;
  const look = people === null ? "advice" : people === 0 ? "nobody" : figures <= FEW ? "few" : figures <= SOME ? "some" : "many";
  return html`<details class="card fold ${look} ${about.join(" ")}" id="${ref}"${open && html` open`}>
  <summary>
    <h2 class="t-label">${bound(title)}</h2>
    <span class="sure">${sentence(strength)}${people > 0 && html` ${onOneLine(`${grouped(people)} people`)}.`}</span>
  </summary>
  <div class="inside">
    ${peoplePart(card, { each, figures })}
    <p class="t-text">${withCalls(says)}</p>
    <dl>
      <div><dt>${who}</dt><dd>${bound(appliesTo)}</dd></div>
      <div><dt>${but}</dt><dd>${withCalls(limits)}</dd></div>
      <div><dt>You could ask</dt><dd>${bound(ask)}</dd></div>
      <div class="source"><dt>Source</dt><dd>${sources(card)}</dd></div>
    </dl>
  </div>
</details>
`;
}

function peoplePart({ people, treated, goals }, { each, figures }) {
  if (people === null) return html`<p class="none">This is advice and not a test, so there are no people to show.</p>`;
  if (people === 0) return html`<figure><div class="people"></div><figcaption>Nobody stands here. If there had been a test, everyone who took part would.</figcaption></figure>`;
  const { poses, who } = AT_IT[goals[0].replace(/^(knee|hip)-/, "")] ?? HAND_UP;
  const here = each === 1 ? `All ${grouped(people)} are here.` : `Each figure stands for ${onOneLine(`${grouped(each)} people`)}.`;
  const groups = treated && html` The ${grouped(treated)} ${who} were picked by chance to get what was tested. The other ${grouped(people - treated)} were not.`;
  return html`<figure>
      <div class="people" aria-hidden="true" data-figures="${figures}"${treated && html` data-treated="${Math.round(treated / each)}" data-poses="${poses}"`}></div>
      <figcaption><span class="here">${here}</span>${groups}</figcaption>
    </figure>`;
}

function sources({ ref, source, year, url, basis, also = [] }) {
  if (!(basis in READ)) throw new Error(`Nothing here says how much was read when a card's basis is "${basis}".`);
  // Every study has a year. Some official pages give none.
  const link = ({ source, year, url }) => html`<a href="${url}">${bound(source)}</a>${year && html`, ${year}`}`;
  return html`<span>${link({ source, year, url })}. ${READ[basis]}</span>${alsoPart(also.map(link))}<a href="sources#${ref}">Our notes</a>`;
}
