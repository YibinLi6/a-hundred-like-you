// Whom the page for the fridge asks, what goes out to them, and what each has said. Our two desks get a request that
// code has worded, over their bridges, and Sow Clock is asked for its list for a gardener who wants to kneel and has
// asked before what they can sow.
//
// What a desk answers only says which of its lines fit. The page shows them from the desk's plan.json, checked
// against the hash that epoch.json has for it, as it does with the cards. Of Sow Clock it takes the names of
// plants that it knows.

import { askBridge } from "../../agents/bridge.js";
import { sentencesOf } from "../../agents/caption.js";
import { inEnglish, spokenNow, t, together } from "../../ui/translate.js";
import { Errands } from "../errands.js";
import { knownOf, requestFor, sayPlants } from "../fridge-plan.js";
import { learnLife } from "../life.js";
import { plantsIn, plantsWanted } from "../sow-clock.js";
import { pageOf } from "./asking.js";
import { NHS_ANSWERS, SOURCE } from "./fridge-words.js";
import { figure } from "./sheet-words.js";

/** So long a website has time to answer, in milliseconds. The page is good without it. */
const PATIENCE = 12_000;
/** What we call on the bridges of our two desks. */
const PLAN = "plan_months";

export function fridgeAsks(page) {
  const { visit, voice } = page,
    { agents } = voice;
  const plans = {}; // the lines of our desks, as they published them
  let partners = null,
    clock = null,
    now = null; // who can be asked, and what would go out: see asking()

  /** What goes out, and to whom: { id, request, asked: [{ who, site, ask }] }, or null while nobody knows the joint. */
  function asking() {
    const { joint } = visit;
    if (!joint || !partners) return null;
    const { life, goals } = knownOf(visit, page.goals, agents.askedBack.entry?.asks),
      request = requestFor({ joint, life, goals }),
      sentence = inEnglish(request);
    const asked = ["recovery", "evidence"].map((who) => ({
      who,
      site: partners.desk(who),
      ask: (one) => askDesk(one, sentence),
    }));
    if (clock && goals.some((id) => clock.goals.includes(id)) && hasAskedToSow())
      asked.push({ who: "garden", site: clock.site, ask: askGarden });
    return { request, asked, id: `${sentence} ${asked.map(({ who }) => who).join(" ")}` };
  }

  /** The plants that a sentence of theirs says they want to sow or grow. */
  const wanted = () => plantsWanted(visit.words.flatMap(sentencesOf));

  /** Whether they have asked what they can sow: Sow Clock has been asked for them, or their words ask or wish it. */
  const hasAskedToSow = () =>
    agents.log.some(({ site }) => site === clock.name) ||
    wanted().size > 0 ||
    visit.words.some((words) => new Errands(visit, () => new Date()).in(words, [clock]) !== null);

  /**
   * The plants that they asked about: in what the guide sent to Sow Clock, in their own sentences that ask it
   * something, and those that they say they want to sow or grow. What they only said they eat is not one of them.
   */
  const askedAbout = () => {
    const asked = plantsIn([
      ...agents.log.filter(({ site }) => site === clock.name).map(({ what }) => what),
      ...visit.words
        .flatMap(sentencesOf)
        .filter((sentence) => new Errands(visit, () => new Date()).in(sentence, [clock]) !== null),
    ]);
    return new Set([...asked, ...wanted()]);
  };

  const isAsked = () => now !== null && page.fridge.id === now.id;
  /** What came back so far: { who: what they said, or null }. Empty before the visitor has said yes. */
  const said = () => (isAsked() ? page.fridge.said : {});
  /** When no region answered there is a count, too, of no desks at all. */
  const isCounted = () => page.goals.length === 0 || visit.shown(page.goals[0].question)?.answer.desks > 0;
  /** Those who were asked and did not answer. The desks of the hospitals are one of them. */
  const silent = () => [...now.asked.filter(({ who }) => !said()[who]), ...(isCounted() ? [] : [HOSPITALS])];

  /**
   * Those who answered and have no line on the page, with `sent`: whether they sent something for which there was no room
   * (fridge-plan.js). Otherwise they had nothing for these months. `from` are those with a line.
   */
  const leftOut = ({ from }) =>
    now.asked
      .filter(({ who }) => said()[who] && !from.includes(who))
      .map((one) => ({ ...one, sent: said()[one.who].length > 0 }));

  /** Every request stands in "Who did what", like those of the guide. */
  async function send({ site }, action, args, what) {
    const entry = agents.notes(site, what);
    voice.asked.update();
    try {
      return {
        entry,
        reply: await askBridge({
          address: site.url,
          label: site.name,
          action,
          args,
          signal: AbortSignal.timeout(PATIENCE),
        }),
      };
    } catch (error) {
      entry.failed = "The site did not answer.";
      throw error;
    }
  }

  const nameOfLine = ({ ref, when, do: { en } }) => `${ref} ${when} ${en}`;
  const readPlan = async (desk) => {
    plans[desk] ??= await partners.plan(desk);
  };

  async function askDesk(one, sentence) {
    const [{ reply, entry }] = await Promise.all([send(one, PLAN, { about: sentence }, sentence), readPlan(one.who)]);
    const theirs = new Set(reply.lines.map(nameOfLine));
    entry.reply = { text: String(reply.report), shown: reply.lines.map(({ ref }) => ref) };
    return plans[one.who].map(nameOfLine).filter((name) => theirs.has(name));
  }

  /** Its list is the same for everybody. If they have asked for it already, it is here (sow-clock.js). */
  const askGarden = async () => (await page.sowClock.ask()) !== null;

  /** The answer of people like them. It is counted as for the page with that answer, and nothing about them goes out. */
  async function count() {
    if (isCounted()) return;
    const [{ question }] = page.goals,
      onRegion = (region) => page.heardFrom(region);
    const { missing } = await visit.answer(question, { onRegion });
    if (missing) await visit.answer(question, { onRegion, group: "everyone" });
  }
  const HOSPITALS = { who: "hospitals", ask: count };

  // --- What came back ----------------------------------------------------------------------------------

  /** What a desk said, in the language of the page: [{ id, who, when, for, last, text, lang, by, link }]. */
  function linesFrom(desk) {
    const { code } = spokenNow(),
      byName = new Map(plans[desk]?.map((line) => [nameOfLine(line), line]));
    return (said()[desk] ?? [])
      .flatMap((name) => byName.get(name) ?? [])
      .map((line) => ({
        ...line,
        id: `${nameOfLine(line)} ${code}`,
        who: desk,
        text: line.do[code] ?? line.do.en,
        lang: code in line.do ? null : "en",
        by: SOURCE[desk],
        link: `${pageOf(partners.desk(desk))}#${line.ref}`,
      }));
  }

  function gardenLine(when) {
    const { plants } = page.sowClock,
      it = said().garden && plants && sayPlants(plants, when?.month, askedAbout());
    if (!it) return null;
    /** What only tells something has no box to tick. */
    const line = (text, tells) => ({
      id: `garden ${tells ? "told " : ""}${inEnglish(text)}`,
      who: "garden",
      text,
      tells,
    });
    return {
      ...line(it.text, it.isForOthers),
      after: it.after,
      by: clock.name,
      link: clock.page,
      ours: { ...line(it.ours, !when), isOurs: true, by: t`This page` },
    };
  }

  function countLine() {
    const [goal] = page.goals,
      it = isAsked() && goal && figure(visit, visit.questions.get(goal.question), page.whose);
    if (!it) return null;
    const { desks } = visit.shown(goal.question).answer,
      text = together(it.of, it.did);
    return { id: `count ${text} ${desks}`, who: "hospitals", tells: true, text, by: NHS_ANSWERS, desks };
  }

  /** Finds out who can be asked, and brings back what stood here before the page was loaded again. While `isBusy()`, somebody else counts. */
  async function prepare(isBusy) {
    partners = await page.partners();
    const { finder, text } = visit;
    const [all] = await Promise.all([
      partners.neighbours().catch(() => []),
      learnLife(finder, text),
      finder.learn(text),
      document.fonts.ready,
    ]);
    clock = all.find(({ name }) => name === "Sow Clock") ?? null;
    now = asking();
    if (!isAsked()) return;
    await Promise.all(
      ["recovery", "evidence"].filter((desk) => said()[desk]).map((desk) => readPlan(desk).catch(() => {})),
    );
    if (!isBusy()) await count().catch(() => {});
  }

  return {
    prepare,
    /** Looks once more who can be asked, or forgets it while the page is not ready. */
    update(isReady) {
      now = isReady ? asking() : null;
    },
    get now() {
      return now;
    },
    get clock() {
      return clock;
    },
    HOSPITALS,
    isAsked,
    silent,
    leftOut,
    linesFrom,
    gardenLine,
    countLine,
  };
}
