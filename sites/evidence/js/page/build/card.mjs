// Writes one research card: what was found and how sure anyone can be, everyone it was tried on, and what it
// doesn't show.

import { capital, SPACE, t, together } from "../../../../../shared/ui/translate.js";
import { html } from "../../../../desk/js/page/build/html.mjs";
import { alsoPart } from "../../../../recovery/js/page/build/cards.mjs";
import { bound, withCalls } from "../../../../recovery/js/page/build/words.mjs";
import { english } from "./languages.mjs";

/** Up to this many people everyone is drawn. Beyond, a figure stands for ten, a hundred and so on. */
const MOST = 3000;
/** Up to this many figures fit into two rows. Beyond the second number they need the whole window. */
const FEW = 82,
  SOME = 400;

/** Those who were to get what was tested are shown at it, by the goal of the card. Else they hold a hand up. */
const WALKING = {
  poses: "walk walkScarf walk walkStick",
  say: (got, others) =>
    t`The ${got} who are walking were picked by chance to get what was tested. The other ${others} were not.`,
};
const AT_IT = {
  kneel: {
    poses: "kneel kneelOne kneelReach",
    say: (got, others) =>
      t`The ${got} on their knees were picked by chance to get what was tested. The other ${others} were not.`,
  },
  walk: WALKING,
  limp: WALKING,
};
const HAND_UP = {
  poses: "handUp",
  say: (got, others) =>
    t`The ${got} with a hand up were picked by chance to get what was tested. The other ${others} were not.`,
};

/** What the two facts are called. Most cards are about a study, some about advice or a search. */
const NAMES = {
  study: [t`Who took part`, t`What it doesn't show`],
  "official advice": [t`Whom it is for`, t`Its limits`],
  "our own search": [t`Where we looked`, t`What it doesn't show`],
};
const READ = {
  "full text": t`We read all of it.`,
  abstract: t`We read only its summary.`,
  "official advice": null,
  "our own search": null,
};

const onOneLine = (sentence) => sentence.changed((text) => text.replaceAll(" ", "\u00a0"));

/**
 * A card is a line that unfolds. All cards unfolded would be 55 phone screens, and nobody saw at a glance
 * what has been tested well and what hasn't. `above` and `below` say in which language it is and who has
 * translated it: see cardIn().
 */
export function cardPart(card, about, { open = false, lang, above, below } = {}) {
  const { ref, people } = card,
    [title, says, appliesTo, limits, ask, strength] = [
      card.title,
      card.says,
      card.appliesTo,
      card.limits,
      card.ask,
      card.strength,
    ].map((text) => t(text));
  const each = people > MOST ? 10 ** Math.ceil(Math.log10(people / MOST)) : 1,
    figures = Math.round(people / each);
  const [who, but] = NAMES[card.basis] ?? NAMES.study;
  const look =
    people === null ? "advice" : people === 0 ? "nobody" : figures <= FEW ? "few" : figures <= SOME ? "some" : "many";
  return html`<details
    class="card fold ${look} ${about.join(" ")}"
    id="${ref}"
    ${lang && html` lang="${lang}"`}${open && html` open`}
  >
    <summary>
      <h2 class="t-label">${bound(title)}</h2>
      <span class="sure"
        >${together(t`${capital(strength)}.`, people > 0 && t`${onOneLine(t`${people} people`)}.`)}</span
      >
    </summary>
    <div class="inside">
      ${peoplePart(card, { each, figures })}
      <div class="says">
        ${above}
        <p class="t-text">${withCalls(says)}</p>
        ${below}
      </div>
      <dl>
        <div>
          <dt>${who}</dt>
          <dd>${bound(appliesTo)}</dd>
        </div>
        <div>
          <dt>${but}</dt>
          <dd>${withCalls(limits)}</dd>
        </div>
        <div>
          <dt>${t`You could ask`}</dt>
          <dd>${bound(ask)}</dd>
        </div>
        <div class="source">
          <dt>${t`Source`}</dt>
          <dd>${sources(card)}</dd>
        </div>
      </dl>
    </div>
  </details> `;
}

function peoplePart({ people, treated, goals }, { each, figures }) {
  if (people === null)
    return html`<p class="none">${t`This is advice and not a test, so there are no people to show.`}</p>`;
  if (people === 0)
    return html`<figure>
      <div class="people"></div>
      <figcaption>${t`Nobody stands here. If there had been a test, everyone who took part would.`}</figcaption>
    </figure>`;
  const { poses, say } = AT_IT[goals[0].replace(/^(knee|hip)-/, "")] ?? HAND_UP;
  const here = each === 1 ? t`All ${people} are here.` : t`Each figure stands for ${onOneLine(t`${each} people`)}.`;
  const groups = treated && [SPACE, say(treated, people - treated)];
  return html`<figure>
    <div
      class="people"
      aria-hidden="true"
      data-figures="${figures}"
      ${treated && html` data-treated="${Math.round(treated / each)}" data-poses="${poses}"`}
    ></div>
    <figcaption><span class="here">${here}</span>${groups}</figcaption>
  </figure>`;
}

function sources({ ref, source, year, url, basis, also = [] }) {
  if (!(basis in READ)) throw new Error(`Nothing here says how much was read when a card's basis is "${basis}".`);
  // Every study has a year. Some official pages give none.
  const link = ({ source, year, url }) => {
    const name = html`<a href="${url}" ${english()}>${bound(source)}</a>`;
    return year ? t`${name}, ${String(year)}` : name;
  };
  return html`<span>${together(t`${link({ source, year, url })}.`, READ[basis])}</span>${alsoPart(also.map(link))}<a
      href="sources#${ref}"
      >${t`Our notes`}</a
    >`;
}
