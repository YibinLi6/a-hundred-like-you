// The guide on this page: the agents of the visit, with their bar, their panels and their questions.

import { VisitAgents } from "../agents.js";
import { placeName } from "../../count/sentences.js";
import { mountAsked } from "../../ui/asked.js";
import { el } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { mountGuide } from "../../ui/guide.js";
import { mountRequest } from "../../ui/request.js";
import { FOR_SETTINGS, mountSetup } from "../../ui/setup.js";
import { inEnglish, SPACE, t } from "../../ui/translate.js";
import { urgentNotice } from "../../ui/urgent.js";
import { readReference } from "../../guard/references.js";
import { shortName } from "../../agents/hospital-names.js";
import { aboutDesks, ASKED, askedOne, asking, nameOf, whileAsking } from "./asking.js";
import { isReply, replyRef } from "./found.js";
import { askForHospital } from "./hospital.js";
import { offers } from "./offers.js";

const DOING = {
  guide: t`The guide is reading what you wrote`,
  goal_finder: t`The goal finder is looking for what you want to do again`,
  sheet_writer: t`The sheet writer is writing your questions`,
  show_answer: t`Asking the desks how it went for others`,
  evidence_desk: t`The evidence desk is looking through its research`,
  recovery_desk: t`The recovery desk is looking through its advice`,
  desk: t`Your hospital's desk is looking up its figure`,
};
/** How long a message waits for the agents to load, in milliseconds. After that it goes without them. */
const PATIENCE = 6000;

/** The agents of the visit, with a switch for those who want no AI at all, not even a free one. */
class GuideAgents extends VisitAgents {
  #off = false;

  get mode() {
    const mode = super.mode;
    return this.#off && mode === "free" ? "none" : mode;
  }

  get off() {
    return this.#off;
  }

  rest(off) {
    this.#off = off;
    this.emit("change", { mode: this.mode });
  }

  snapshot() {
    return { ...super.snapshot(), off: this.#off };
  }

  restore({ off = false, ...rest }) {
    super.restore(rest);
    this.#off = off;
  }
}

/** `saved` is what the agents knew before a reload, from agents.snapshot(). */
export function openVoice(page, { base, saved = null }) {
  const { visit } = page;
  const agents = new GuideAgents({
    visit, base,
    // The partner sites may open later than the agents.
    partners: { deskNetwork: (hospital) => visit.partners.deskNetwork(hospital), siteOf: (host, hospital) => visit.partners?.siteOf(host, hospital) },
  });

  if (saved) agents.restore(saved);
  const started = agents.start();
  const ready = Promise.race([started.catch(() => {}), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);

  /** What a reference in a caption stands for, and where on the page it is. */
  function card(ref) {
    const known = visit.cards.find((one) => one.ref === ref);
    const figure = visit.figures.find((one) => one.ref === ref);
    if (!known && !figure) return null;
    const goal = figure && visit.questions.get(figure.question).name;
    const title = known ? t(known.title) : t`${t(goal)}, at ${placeName(shortName(figure.name))}`;
    return { title, names: goal ? [`${goal}: how it went there`, goal] : [], onClick: (event) => { event.preventDefault(); page.show([ref]); } };
  }

  let shownOnce = false; // the settings are offered once, not after every message

  /** The AI settings, where they help on. */
  function waysOn({ error }) {
    const open = (name) => el("button", { class: "btn small line", type: "button", onClick: () => setup.open() }, name);
    if (FOR_SETTINGS.includes(error.code)) return open(t`AI settings`);
    if (error.code !== "no-ai" || shownOnce || agents.off) return null;
    shownOnce = true;
    return open(t`Set up the AI guide`);
  }

  const offer = offers({ agents, stage: page.stage, ask: askOffered, write: () => guide.focus(), read: (words) => tell(words), keepRoom: () => guide.keepRoom() });
  const guide = mountGuide(document.getElementById("guide"), { agents, words: { doing: DOING, asking }, card, waysOn, onTurn, ready, asks: offer.element, quiet: () => page.isTheirPoster });
  const setup = mountSetup(document.getElementById("ai"), { agents, tell: (text) => guide.say(text), rest: (off) => agents.rest(off) });
  mountRequest({ agents, words: { to: askedOne }, other: { hospital: ({ request, signal }) => askForHospital(page, { heard: request, signal }) } });
  const desksIn = (regions) => regions.reduce((sum, { desks }) => sum + desks, 0);
  const asked = mountAsked(document.getElementById("asked"), {
    agents,
    words: ASKED,
    card,
    desks: {
      count: () => desksIn(page.asked()), regions: () => page.asked({ withNames: true }),
      about: (regions) => aboutDesks(regions, desksIn(visit.count.regions)),
    },
  });
  const urgent = urgentNotice({ goOn: () => guide.send(visit.words.at(-1), { with: (words, options) => agents.goOn(options) }) });

  let turning = false; // true while the page follows what the guide just did

  // The words become the poster when an AI begins to read them. By then they have been checked for a sign that
  // needs help now, and what somebody wrote about wanting to die is no longer among them.
  agents.on("step", ({ kind, state }) => { if (kind === "agent" && state === "working") page.listen(visit.words.at(-1)); });

  function onTurn(turn) {
    turning = true;
    follow(turn);
    turning = false;
  }

  function follow(turn) {
    if (turn.urgent) {
      guide.show(turn.parts, urgent.bar(turn.urgent));
      urgent.open(turn.urgent);
      return;
    }
    const { came, parts } = turn;
    if (!came) {
      page.afterTurn(turn);
      if (isOnStage() && sent.some(isReply)) guide.hush(); // it stands there large, and whole
      return;
    }
    if (!turn.ok || !came.length) return;
    const everybody = came.length === turn.asked;
    guide.show(everybody ? inTitles(came, turn.note) : parts, { whole: everybody, ways: [toCards([...new Set(came.flatMap(({ refs }) => refs))])] });
  }

  let replies = null; // what the desks send while the guide asks what it offered: [{ site, request, refs }]

  /**
   * Asks what the guide offered. The visitor is reading an answer meanwhile and stays there. What comes
   * back is said where the guide speaks, with a way to the cards.
   */
  function askOffered(ids) {
    const asked = agents.offers.filter(({ id }) => ids.includes(id));
    return guide.send("", { saying: whileAsking(asked), with: async (words, options) => {
      replies = [];
      const turn = await agents.ask(ids, options);
      // In the order they stood in the offer, whoever was the first to answer.
      const came = asked.flatMap(({ request }) => replies.find((one) => one.request === request) ?? []);
      replies = null;
      return { ...turn, came, asked: asked.length };
    } });
  }

  /** What each of them found, by the title of its first card. Longer words would hide what the second one says. `note` goes with titles in English. */
  function inTitles(came, note) {
    const asText = (...texts) => texts.map((text) => ({ type: "text", text }));
    const parts = came.flatMap(({ site, refs: [ref] }, i) => [...asText(i > 0 ? SPACE : "", t`${nameOf(site)} says:`, SPACE), { type: "card", ref }, ...asText(".")]);
    const isEnglish = came.some(({ refs: [ref] }) => String(card(ref).title) === inEnglish(card(ref).title));
    return note && isEnglish ? [...parts, ...asText(SPACE, note)] : parts;
  }

  const toCards = (refs) => el("button", { class: "btn small", type: "button", onClick: () => page.show(refs) }, refs.length === 1 ? t`See the card` : t`See the ${refs.length} cards`);

  let sent = []; // what this message has brought on stage, as references
  agents.on("change", ({ busy }) => { if (busy) sent = []; });
  const isOnStage = () => sent.length > 0 && String(page.places.now.refs) === String(sent);

  // What a site sent comes on stage. The words of our own desks are in the list of who was asked, and their
  // cards here. Another team's website has no cards, so its words come. All that comes back on the same
  // message is one answer, and stands there together.
  agents.on("partner-reply", ({ site, request, shown = [], failed, declined }) => {
    const isTheirs = site?.kind === "partner";
    if (isTheirs && !failed && !declined) return bring([replyRef(agents.log.findLast(({ kind, to }) => kind === "partner" && to === site.host))]);
    const refs = shown.map(({ ref }) => ref).filter((ref) => readReference(ref));
    if (refs.length === 0) return;
    page.brought = [...new Set([...page.brought, ...refs])];
    if (replies) replies.push({ site, request, refs });
    else bring(refs);
  });

  function bring(refs) {
    const goesOn = isOnStage();
    sent = goesOn ? [...new Set([...sent, ...refs])].sort((one, other) => isReply(other) - isReply(one)) : refs;
    page.show(sent, { replace: goesOn });
  }

  const reader = () => page.arrive.readBy(agents.mode !== "none");
  agents.on("change", reader);
  agents.on("relay", reader);
  // A failure shows again, in plain words, with the first message.
  started.then(({ signIn }) => { if (signIn) guide.say(signIn.message); }, () => {}).finally(reader);

  return {
    agents,
    /** Settles when they have loaded, so that everybody knows whether there is an AI, or when that takes too long. */
    ready,
    guide,
    asked,
    /** A number stands on the stage, so the guide may offer something soon. */
    stands: () => offer.stands(),
    /** The page went to another place. The first one has a message box of its own. */
    moved(place, before) {
      if (before?.view === "listening" && place.scene === "arrive" && !place.view) agents.stop(); // they went back to change their words
      guide.box(place.scene !== "arrive" || Boolean(place.view));
      offer.moved(place);
      // When the visitor goes on by tapping, the last caption is old news.
      if (before && !agents.busy && !turning) guide.hush();
      guide.keepRoom(); // the scene comes next, and its first picture has to fit
    },
  };
}
