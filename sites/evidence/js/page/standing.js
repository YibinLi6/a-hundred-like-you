// Whether one of the studies behind the cards has been withdrawn. CiteGuard, another team's website, looks all of them up
// after one tap, one after the other, and a small sheet for each gets its tick. Code asks and code answers. Nothing of
// that website is loaded before the tap, and all that goes there are the numbers of the studies, their DOIs.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { moment, t, together } from "../../ui/translate.js";
import { speakLikeThePage } from "./language.js";

const NO_ANSWER = "The site did not answer."; // as the log says it of all others

/** All studies behind the cards, each with its number and the cards that it is on. */
async function load() {
  const [{ openShelf }, { nameOf, studiesBehind }, reply] = await Promise.all([
    import("../../agents/card-desk.js"),
    import("../../agents/studies.js"),
    fetch(new URL("../../studies.json", import.meta.url), { credentials: "omit" }),
    speakLikeThePage(),
  ]);
  const [{ cards }, numbers] = await Promise.all([openShelf(), reply.json()]);
  return studiesBehind(cards).map((study) => ({
    name: nameOf(study),
    doi: numbers[study.url],
    on: cards.filter((card) => [card, ...(card.also ?? [])].some(({ url }) => url === study.url)).map(({ ref }) => ref),
  }));
}

/** :return: what has to get the desk's agents once the guide is there. Their log is the list "Who did what" */
export function standing() {
  const part = document.getElementById("standing"),
    says = part.querySelector(".says"),
    button = part.querySelector("button"),
    sheets = part.querySelectorAll(".sheets span");
  const { name, url } = part.dataset,
    site = { host: new URL(url).host, name, kind: "partner", url };
  const found = new Map(); // what it said about each study, by the study's number
  const rounds = []; // for each tap, the numbers that went out and what came back
  let studies = [],
    agents = null;

  /** Each tap is one line of the list. It has the numbers that have gone out so far, and none that have not. */
  function log(round) {
    if (!agents || round.sent.length === 0) return;
    const what = round.sent.join(", ");
    round.line = Object.assign(round.line ?? agents.notes(site, what), { what, size: what.length }, round.came);
    agents.emit("change", { mode: agents.mode });
  }

  async function ask() {
    const round = { sent: [], came: {} };
    let done = 0;
    rounds.push(round);
    part.style.minHeight = `${part.offsetHeight}px`; // what comes up from below must not get a second tap
    part.classList.add("looking");
    fill(says, el("p", {}, t`CiteGuard is looking.`));
    says.focus({ preventScroll: true }); // so whoever listens hears it
    try {
      if (studies.length === 0) studies = await load();
      const { linesOf, lookUp } = await import("../../agents/withdrawn.js"),
        open = studies.filter(({ doi }) => !found.has(doi));
      const howFar = (doi) =>
        fill(says, el("p", {}, t`CiteGuard has looked up ${done}\u00A0of\u00A0${open.length}.`), el("p", {}, doi));
      const answered = await lookUp(
        open.map(({ doi }) => doi),
        {
          address: url,
          label: name,
          onSend(doi) {
            round.sent.push(doi);
            log(round);
            howFar(doi);
          },
          onAnswer(doi, said) {
            done += 1;
            if (said)
              sheets[studies.findIndex((one) => one.doi === doi)].className = said.isWithdrawn ? "gone" : "stands";
          },
        },
      );
      for (const [doi, said] of answered) found.set(doi, said);
      round.came = answered.size > 0 ? { reply: { text: linesOf(answered), shown: [] } } : { failed: NO_ANSWER };
      log(round);
    } catch (error) {
      // without our own files nobody can be asked, and that is the same to the visitor
      console.error(error);
    }
    part.classList.remove("looking");
    part.style.minHeight = "";
    tellAll();
    tell([...says.querySelectorAll("p")].map((one) => one.textContent).join(" "));
  }

  const linkTo = ({ name, on: [ref] }) => el("a", { href: `#${ref}`, lang: "en" }, name);
  const day = (all) =>
    moment(new Date(Math.min(...all.map(({ at }) => at))), { day: "numeric", month: "long", year: "numeric" });

  function tellAll() {
    const all = studies.length,
      looked = studies.filter(({ doi }) => found.has(doi)),
      open = all - looked.length;
    const of = ({ doi }) => found.get(doi),
      gone = looked.filter((one) => of(one).isWithdrawn),
      cited = looked.filter((one) => !of(one).isWithdrawn && of(one).bad > 0),
      half = looked.filter((one) => of(one).isHalf).length;
    button.hidden = all > 0 && open === 0;
    if (looked.length === 0)
      return fill(
        says,
        el("p", {}, together(t`CiteGuard can't be reached right now.`, t`That says nothing about the studies.`)),
      );
    fill(button, open === 1 ? t`Ask about the other one` : t`Ask about the other ${open}`);
    fill(
      says,
      el(
        "p",
        { class: "t-sub" },
        gone.length === 1
          ? t`One of our ${all} studies has been withdrawn.`
          : gone.length > 1
            ? t`${gone.length} of our ${all} studies have been withdrawn.`
            : open === 0
              ? t`None of our ${all} studies has been withdrawn.`
              : together(
                  t`CiteGuard has looked up ${looked.length}\u00A0of\u00A0${all}.`,
                  t`It found none that has been withdrawn.`,
                ),
      ),
      gone.map((one) => el("p", {}, t`This study has been withdrawn: ${linkTo(one)}. Don't rely on it.`)),
      el("p", {}, t`CiteGuard, another team's website, looked on ${day(looked.map(of))}.`),
      cited.map((one) =>
        el(
          "p",
          {},
          of(one).bad === 1
            ? t`${linkTo(one)}: one of the ${of(one).works} works that it cites has been withdrawn.`
            : t`${linkTo(one)}: ${of(one).bad} of the ${of(one).works} works that it cites have been withdrawn.`,
        ),
      ),
      cited.length > 0 && el("p", {}, t`That alone does not make a study wrong.`),
      half > 0 && el("p", {}, t`For ${half} of them it could only look in one of two registers of research.`),
      open > 0 &&
        el(
          "p",
          {},
          open === 1
            ? t`It gave no answer about the other one. That says nothing about it.`
            : t`It gave no answer about the other ${open}. That says nothing about them.`,
        ),
    );
    // On its card it stands where there was how sure anyone can be, and nobody is told to ask what comes from it.
    for (const ref of new Set(gone.flatMap(({ on }) => on))) {
      const card = document.getElementById(ref),
        sure = card.querySelector(".sure");
      card.classList.add("gone");
      sure.lang = document.documentElement.lang;
      fill(sure, t`A study behind this card has been withdrawn. Don't rely on the card.`);
    }
  }

  button.addEventListener("click", ask);
  return (theirs) => {
    agents = theirs;
    rounds.forEach(log);
  };
}
