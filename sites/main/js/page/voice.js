// The guide on this page: the agents of the visit, with their bar, their panels and their questions.

import { sentencesIn } from "../sentences.js";
import { placeName } from "../../count/sentences.js";
import { mountAsked } from "../../ui/asked.js";
import { el } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { mountGuide } from "../../ui/guide.js";
import { mountRequest } from "../../ui/request.js";
import { FOR_SETTINGS, mountSetup } from "../../ui/setup.js";
import { inEnglish, SPACE, spokenNow, t } from "../../ui/translate.js";
import { urgentNotice } from "../../ui/urgent.js";
import { readReference } from "../../guard/references.js";
import { joined } from "../../agents/caption.js";
import { callsForHelp } from "../../agents/help.js";
import { shortName } from "../../agents/hospital-names.js";
import { tellsHowTheyAre } from "../requests.js";
import { questionBesides } from "../route/last-message.js";
import { isInTrouble } from "../told-and-asked.js";
import { aboutDesks, ASKED, askedOne, asking, nameOf, whileAsking } from "./asking.js";
import { isReply, replyRef } from "./brought.js";
import { GuideAgents } from "./guide-agents.js";
import { hers } from "./hers.js";
import { askForHospital } from "./hospital.js";
import { URGENT } from "./language.js";
import { memory } from "./memory.js";
import { offers } from "./offers.js";
import { askGarden } from "./sowing-asked.js";
import { byGuide } from "./still-stands.js";
import { toFigure } from "./to-figure.js";
import { HER } from "./whose.js";

const DOING = {
  guide: t`The guide is reading what you wrote`,
  goal_finder: t`The goal finder is looking for what you want to do again`,
  sheet_writer: t`The sheet writer is writing your questions`,
  show_answer: t`Adding up how it went for others`,
  compare: t`Counting it again for other people`,
  evidence_desk: t`The evidence desk is looking through its research`,
  recovery_desk: t`The recovery desk is looking through its advice`,
  desk: t`Your hospital's desk is looking up its figure`,
};
const DESKS = ["evidence", "recovery"];
const GARDEN =
  /\b(garden|allotment|roses|flower ?bed|jard[ií]n|huert[ao]|rosas|rosales)|花园|花園|菜园|菜園|院子|玫瑰/i;
/** How long a message waits for the agents to load, in milliseconds. After that it goes without them. */
const PATIENCE = 6000;

/**
 * Returns a function that tells whether the visitor is still where they are now, and neither writes nor answers anything.
 * Cards that come in further up make the page longer. Most browsers scroll it then, so that whoever reads below keeps
 * the same lines before them. That is no going on: something they had before them is still where it was.
 *
 * :param places: the places of the page, and box the message box of the guide
 */
function standing(places, box) {
  const { now } = places,
    at = scrollY;
  const topOf = (one) => one.getBoundingClientRect().top,
    isNear = (one, other) => Math.abs(one - other) < innerHeight / 2;
  const seen = [0.2, 0.4, 0.6].flatMap(
    (share) =>
      document.elementsFromPoint(innerWidth / 2, share * innerHeight).find((one) => one.closest("main > *")) ?? [],
  );
  const tops = seen.map(topOf);
  return () =>
    places.now === now &&
    (isNear(scrollY, at) || seen.some((one, i) => one.offsetHeight > 0 && isNear(topOf(one), tops[i]))) &&
    !document.querySelector("dialog[open]") &&
    !document.activeElement.matches("input, select, textarea") &&
    !box.value.trim();
}

/** `saved` is what the agents knew before a reload, from agents.snapshot(). */
export function openVoice(page, { base, saved = null }) {
  const { visit } = page;
  const agents = new GuideAgents({
    visit,
    base,
    // The partner sites may open later than the agents.
    partners: {
      deskNetwork: (hospital) => visit.partners.deskNetwork(hospital),
      siteOf: (host, hospital) => visit.partners?.siteOf(host, hospital),
      cards: async (desk) => (await page.partners()).cards(desk),
    },
  });

  agents.onStage = () => page.places.now.refs ?? [];
  agents.whose = () => page.whose;
  if (saved) agents.restore(saved);
  else if (memory.isAiOff) agents.rest(true);
  const started = agents.start();
  const ready = Promise.race([started.catch(() => {}), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);

  /** What a reference in a caption stands for, and where on the page it is. */
  function card(ref) {
    const known = visit.cards.find((one) => one.ref === ref);
    const figure = visit.figures.find((one) => one.ref === ref);
    if (!known && !figure) return null;
    const goal = figure && visit.questions.get(figure.question).name;
    const title = known ? t(known.title) : t`${t(goal)}, at ${placeName(shortName(figure.name))}`;
    return {
      title,
      names: goal ? [`${goal}: how it went there`, goal] : [],
      onClick: (event) => {
        event.preventDefault();
        page.show([ref]);
      },
    };
  }

  /** Somebody who wants to do something in a garden again. For them another team's website knows more than ours: ../../neighbours.json. */
  const isGardening = () =>
    agents.mode !== "none" && visit.goals.some(({ state, quote }) => state !== "dropped" && GARDEN.test(quote ?? ""));

  let shownOnce = false; // the settings are offered once, not after every message

  /** What came before something went wrong, and the AI settings, where they help on. */
  function waysOn({ error, studies, sowing }) {
    const open = (name) => el("button", { class: "btn small line", type: "button", onClick: () => setup.open() }, name);
    const known = later.length > 0 && toCards(later);
    if (FOR_SETTINGS.includes(error.code)) return [known, open(t`AI settings`)];
    if (error.code !== "no-ai" || shownOnce || agents.off || studies || sowing) return known;
    shownOnce = true;
    return [known, open(t`Set up the AI guide`)];
  }

  const offer = offers({
    agents,
    stage: page.stage,
    ask: askOffered,
    write: () => guide.focus(),
    read: (words) => tell(words),
    keepRoom: () => guide.keepRoom(),
    isHers: () => page.whose === HER,
  });
  const guide = mountGuide(document.getElementById("guide"), {
    agents,
    words: { doing: DOING, asking },
    card,
    waysOn,
    onTurn,
    ready,
    asks: offer.element,
    quiet: () => page.isTheirPoster,
  });
  const figure = toFigure(page, { agents, guide });
  let isLeft = false; // the visitor switched the AI off while it was at work
  const setup = mountSetup(document.getElementById("ai"), {
    agents,
    tell: (text) => guide.say(text),
    rest: (off, { wasAtWork }) => {
      isLeft = off && wasAtWork && Boolean(page.hearing);
      agents.rest(off);
    },
  });
  mountRequest({
    agents,
    words: { to: askedOne },
    other: { hospital: ({ request, signal }) => askForHospital(page, { heard: request, signal }) },
  });
  // A letter that tells how somebody is comes with what can't wait for a desk. So does any other that they get when they
  // have just told of a trouble.
  const comesWithACall = (request) =>
    tellsHowTheyAre(visit, request) || (visit.words.length > 0 && isInTrouble(visit.finder, visit.words.at(-1)));
  const { askVisitor } = agents;
  agents.askVisitor = async (question) => {
    await urgent.closed();
    return askVisitor(
      DESKS.includes(question.site?.kind) && comesWithACall(question.request) ? { why: URGENT, ...question } : question,
    );
  };
  const desksIn = (regions) => regions.reduce((sum, { desks }) => sum + desks, 0);
  const asked = mountAsked(document.getElementById("asked"), {
    agents,
    words: ASKED,
    card,
    // The lists are true without the story.
    story: {
      get length() {
        return page.story.notes.length;
      },
      load: () => import("./story.js").then(({ styles }) => styles()).catch(() => null),
      draw: () => import("./story.js").then(({ drawStory }) => drawStory(page, { card })).catch(() => null),
    },
    desks: {
      // After a reload no region has been heard from, but whoever has seen a figure had asked them all.
      count: () => desksIn(page.asked().length || !memory.shown ? page.asked() : visit.count.regions),
      regions: () => page.asked({ withNames: true }),
      about: (regions, close) =>
        aboutDesks(
          regions,
          desksIn(visit.count.regions),
          visit.count.regions.some(({ websites }) => websites) && { isFromEach: visit.count.isFromEach },
          // With a figure that has been seen, there is a part of the answer that says why. One hospital alone has none.
          memory.shown &&
            desksIn(visit.count.regions) > 1 &&
            (() => {
              close();
              page.showWhy(memory.shown.question);
            }),
        ),
    },
  });
  for (const event of ["asks-back", "go-between"]) agents.on(event, () => asked.update());
  // With the last region its sum comes a moment later than the region itself.
  visit.on("change", ({ what }) => what === "answer" && asked.update({ isNew: false }));
  // What somebody writes about wanting to die is for people. The page is where it was when they wrote it, unless they have gone on since.
  agents.on("heard", ({ word }) => {
    if (word !== "TALK") return;
    page.hearing = "";
    if ([here, led].includes(page.places.now)) page.places.go(from, { replace: true, byGuide: true });
  });
  const urgent = urgentNotice({
    agents,
    guide,
    goOn: () => guide.send(visit.words.at(-1) ?? "", { with: (words, options) => agents.goOn(options) }),
    where: () => (page.places.now.scene === "arrive" && !page.places.now.view ? page.arrive : guide),
    also: () => page.inHers.then(() => hers.help),
  });

  let turning = false; // true while the page follows what the guide just did

  // The words become the poster when an AI begins to read them. By then they have been checked for a sign that
  // needs help now, and what somebody wrote about wanting to die is no longer among them.
  agents.on("step", ({ kind, state }) => {
    if (kind === "agent" && state === "working") page.listen(visit.words.at(-1));
  });

  function onTurn(turn) {
    // Whoever switches the AI off while it reads their first words has said them all the same. Now the page looks for words it
    // knows.
    const unread = isLeft && turn.stopped && !agents.busy && page.hearing;
    isLeft = false;
    if (unread)
      return guide.send(unread, { with: (words, options) => agents.send(words, { ...options, again: true }) });
    turning = true;
    const { now } = page.places;
    follow(turn);
    if (now === here && page.places.now !== now) led = page.places.now;
    turning = false;
  }

  function follow(turn) {
    if (turn.stopped && agents.heard === "TALK") return; // the page is where it was
    if (turn.urgent) {
      guide.show(turn.parts, urgent.bar(turn.urgent));
      urgent.open(turn.urgent);
      return;
    }
    const { answers, parts, note } = turn;
    if (!answers) {
      page.afterTurn(turn);
      if (turn.studies) byGuide(page, turn, turn.error && waysOn(turn));
      else if (turn.sowing) askGarden(page, turn, turn.error && waysOn(turn));
      else if (later.length > 0 && turn.ok && !turn.error) guide.show(parts, { ways: [toCards(later)] });
      else if (isOnStage() && (sent.some(isReply) || isOnlyFigure(turn)))
        guide.hush(); // it stands there large, and whole
      else if (isOldNews(turn)) guide.hush();
      else if (sent.length === 0) {
        const way = figure.after(turn) ?? toAnother(turn);
        if (way) guide.show(parts, { ways: [way, turn.error && waysOn(turn)] });
      }
      if (note) late = { parts, say: () => translated(parts, note) };
      return;
    }
    const came = answers.filter(({ refs }) => refs.length > 0),
      refs = [...new Set(came.flatMap((one) => one.refs))];
    if (!turn.ok || !refs.length) return;
    if (turn.isHere) page.show(refs);
    const isWhole = turn.isHere || came.length === answers.length;
    function say() {
      const why = refs.some((ref) => String(card(ref).title) === inEnglish(card(ref).title)) && note; // for titles that nobody has translated
      // What the papers say, the guide shows no second time. Whoever listens hears it once, like everything it says.
      // It only has a word for a desk that sent none.
      if (!isWhole) return translated(parts, note) ?? parts;
      if (!turn.isHere) return [...inTitles(came), ...(why ? asText(SPACE, why) : [])];
      const { noAnswer, nothingThere } = sentencesIn(visit.finder.language);
      const rest = joined(
        [
          ...answers
            .filter((one) => !came.includes(one))
            .map(({ site, failed }) => (failed ? noAnswer : nothingThere)(site.short)),
          why,
        ].filter(Boolean),
      );
      return rest ? asText(rest) : [];
    }
    const words = say();
    if (!words.length) return guide.hush();
    guide.show(words, { whole: isWhole, ways: turn.isHere ? [] : [toCards(refs)] });
    if (note) late = { parts: words, say };
  }

  // The guide says of a card that it is in English when nobody has translated it. But the translation can come late (visit.js).
  // Then the card turns, and these words with it.
  let late = null; // { parts, say }: what the guide shows, and what it says instead by then, or null when it knows nothing better
  const translated = (parts, why) =>
    (why && spokenNow().sayAgain?.(parts, why, (sentence) => visit.translationOf(sentence))) || null;
  visit.on("change", ({ what }) => {
    const words = what === "translation" && late?.say();
    if (!words) return;
    guide.reword(late.parts, words);
    late.parts = words;
  });

  // What a button has asked other sites, while it is out: { isInPlace, replies }. isInPlace is true when a part of the page
  // asks that says itself who is being asked, and shows what comes back. The replies are [{ site, request, refs, failed }].
  let out = null;

  /** Asks these offers. Returns what agents.ask() returns, and the `replies`. */
  async function askSites(ids, { isInPlace, ...options }) {
    if (agents.busy) return { ...(await agents.ask(ids, options)), replies: [] }; // it says so. Whoever is asked just now is still asked for the button before
    const mine = { isInPlace, replies: [] };
    out = mine;
    const turn = await agents.ask(ids, options);
    if (out === mine) out = null; // after a stop the next one can wait already
    return { ...turn, replies: mine.replies };
  }

  /**
   * Asks what the guide offered. The offer is one half of a picture, and what comes back is the other
   * (found.js): it opens by itself as soon as everybody has answered. But if the visitor has gone on
   * meanwhile, nothing jumps. Then it is said where the guide speaks, with a way to the cards.
   */
  function askOffered(ids) {
    const asked = agents.offers.filter(({ id }) => ids.includes(id));
    return guide.send("", {
      saying: whileAsking(asked),
      with: async (words, options) => {
        const isStanding = standing(page.places, guide.element.querySelector("textarea"));
        const { replies, ...turn } = await askSites(ids, { ...options, isInPlace: false });
        // In the order they stood in the offer, whoever was the first to answer.
        const answers = asked.map(
          (one) =>
            replies.findLast(({ request }) => request === one.request) ?? { site: one.site, refs: [], failed: true },
        );
        return { ...turn, answers, isHere: isStanding() };
      },
    });
  }

  const asText = (...texts) => texts.map((text) => ({ type: "text", text }));
  /** What each of them found, by the title of its first card. Longer words would hide what the second one says. */
  const inTitles = (came) =>
    came.flatMap(({ site, refs: [ref] }, i) => [
      ...asText(i > 0 ? SPACE : "", t`${nameOf(site)} says:`, SPACE),
      { type: "card", ref },
      ...asText("."),
    ]);

  /** For a part of the page with a button of its own. The guide only has one to stop it. */
  async function askHere(ids) {
    await ready;
    return askSites(ids, { hasRoom: false, isInPlace: true });
  }
  for (const event of ["step", "ask-partner"])
    agents.on(event, () => {
      if (out?.isInPlace) guide.hush();
    });

  const toCards = (refs) =>
    el(
      "button",
      { class: "btn small", type: "button", onClick: () => page.show(refs) },
      refs.some(isReply)
        ? t`See what came back`
        : refs.length === 1
          ? t`See the card`
          : t`See the ${refs.length} cards`,
    );

  /** To "For somebody else, start again and write only about them": the first screen, which asks before it clears anything. */
  function toAnother({ text }) {
    if (!text?.includes(sentencesIn(visit.finder.language).forAnother)) return null;
    const words = visit.words.at(-1);
    const go = () => {
      page.places.go({ scene: "arrive" });
      page.arrive.send(words);
    };
    return el("button", { class: "btn small", type: "button", onClick: go }, t`Start again`);
  }

  let sent = []; // what this message has brought on stage, as references
  let later = []; // what came when the visitor had gone on to something else
  let from = null; // the place at which they asked
  let here = null; // the same, or the one to which the guide has taken them since
  let led = null; // where the page went by itself when the guide had finished
  agents.on("change", ({ busy }) => {
    if (busy) [sent, later, from, here, led] = [[], [], page.places.now, page.places.now, null];
  });
  /** Whether the guide has only said again what a hospital's desk has sent, which is on the stage. */
  const isOnlyFigure = ({ text, ok, error }) => {
    const figure = sent.length === 1 && visit.figures.find(({ ref }) => ref === sent[0]);
    if (!figure || !ok || error) return false;
    const known = sentencesIn(visit.finder.language).atHospital(visit.questions.get(figure.question), figure);
    return known.includes(text.trim());
  };
  const isOnStage = () => sent.length > 0 && String(page.places.now.refs) === String(sent);
  /**
   * On a slow computer, or with a slow AI, they can have agreed to what the page heard and gone on before the guide has
   * spoken. What it heard is old news then, and would only stand in front of what it offers next. An answer to a question,
   * and whom to call, still comes.
   */
  const isOldNews = ({ text }) =>
    from?.scene === "arrive" &&
    here.scene === "heard" &&
    page.places.now !== here &&
    !questionBesides(visit) &&
    !callsForHelp(text);

  // What a site sent comes on stage. The words of our own desks are in "Who did what", and their
  // cards here. Another team's website has no cards, so its words come. All that comes back on the same
  // message is one answer, and stands there together. But it takes nothing away from a visitor who has gone
  // on: then the guide says what came, with a way there.
  agents.on("partner-reply", ({ site, request, shown = [], failed, declined, stopped }) => {
    if (stopped) return; // "Who did what" has it
    const isTheirs = site?.kind === "partner";
    const theirs = isTheirs && !failed && !declined;
    const refs = theirs
      ? [replyRef(agents.log.findLast(({ kind, to }) => kind === "partner" && to === site.host))]
      : shown.map(({ ref }) => ref).filter((ref) => readReference(ref));
    // What one yes asked comes on together, our desks and the other team's website alike (askOffered).
    if (theirs && !(out && !out.isInPlace)) return bring(refs);
    if (out) out.replies.push({ site, request, refs, failed });
    else if (refs.length > 0) bring(refs);
  });

  function bring(refs) {
    const together = (known) => [...new Set([...known, ...refs])].sort((one, other) => isReply(other) - isReply(one));
    if (page.places.now !== here) {
      later = together(later);
      return;
    }
    const goesOn = isOnStage();
    sent = together(goesOn ? sent : []);
    page.show(sent, { replace: goesOn, byGuide: true });
  }

  const reader = () => page.arrive.readBy(agents.mode !== "none");
  agents.on("change", reader);
  agents.on("relay", reader);
  // A failure shows again, in plain words, with the first message.
  started
    .then(
      ({ signIn }) => {
        if (signIn) guide.say(signIn.message);
      },
      () => {},
    )
    .finally(reader);

  return {
    agents,
    /** Settles when they have loaded, so that everybody knows whether there is an AI, or when that takes too long. */
    ready,
    guide,
    figure,
    asked,
    askHere,
    /** A number stands on the stage, so the guide may offer something soon. */
    stands: () => offer.stands(),
    /** Makes a change above what somebody reads, and they keep their place. */
    stay: offer.stay,
    /** Whether the guide offers to ask this desk here, or will in a moment. */
    isOffering: (kind) => offer.isFor(kind),
    /** The page went to another place. The first one has a message box of its own. */
    moved(place, before, byGuide) {
      const isAtWork = agents.busy;
      if (byGuide) {
        here = place;
        figure.led();
      }
      if (before?.view === "listening" && place.scene === "arrive" && !place.view) agents.stop(); // they went back to change their words
      guide.box(place.scene !== "arrive" || Boolean(place.view));
      const isToBeAsked = isGardening() && !agents.hasOfferedGarden; // the third letter asks that already
      guide.example(isToBeAsked ? t`Ask the guide, for example “When can I plant sunflowers?”` : undefined);
      const next =
        place.scene === "answer" && !place.view && !place.everyone && page.after(place.question).place.question;
      offer.moved(place, {
        isKnown: Boolean(visit.shown(place.question)),
        hasNew: Boolean(next && !visit.shown(next)),
      });
      // When the visitor goes on by tapping, the last caption is old news.
      if (before && !isAtWork && !turning) {
        guide.hush();
        guide.call();
      }
      guide.keepRoom(); // the scene comes next, and its first picture has to fit
    },
  };
}
