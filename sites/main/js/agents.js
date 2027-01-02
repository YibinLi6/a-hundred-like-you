// The agents of the main page: shared/agents bound to one visit.

import { Agents } from "../agents/agents.js";
import { SEARCH } from "../agents/bridge.js";
import { gapAfter, joined } from "../agents/caption.js";
import { callsForHelp } from "../agents/help.js";
import { languageNamed } from "../agents/language.js";
import { goesFirst } from "../agents/language-files.js";
import { referencesIn } from "../guard/references.js";
import { visitActions } from "./actions.js";
import { AskedBack, settled } from "./asked-back.js";
import { GoBetween, resumed } from "./go-between.js";
import { HospitalAsked, requestForHospital } from "./hospital-desk.js";
import { getReady, learnLife } from "./life.js";
import { Neighbours } from "./neighbours.js";
import { Offers } from "./offers.js";
import { withoutNames, withoutWishes } from "./only-named.js";
import { factsOfThePage, forTheSheet, pageState, sentencesOnPage } from "./page-state.js";
import { showReply } from "./replies.js";
import { requestForDesk } from "./requests.js";
import { isLeftToTheGuide, toolNeeded, toolsFor } from "./route.js";
import { deskAskedFor } from "./route/desks.js";
import { comparisonAsked, figureSaid, prepareFigure } from "./route/figures.js";
import { forAnother } from "./route/for-another.js";
import { findsGoals, isAWish, isForADesk } from "./route/goals-first.js";
import { onlyAsksOfUs, WHERE_IT_ASKS } from "./route/kinds.js";
import { latestWords, questionBesides, questionIn, toolsWanted, wishIn } from "./route/last-message.js";
import { learn, named, sentencesIn, withTheTaps } from "./sentences.js";
import { listIn } from "./sow-clock.js";
import { StudiesAsked } from "./studies-asks.js";
import { isInTrouble } from "./told-and-asked.js";

let knownAnswer = null,
  insteadOf = null;
/** Fetches what only an answer needs. Like the guard (../agents/checks.js) it comes when somebody begins to write, or with the first message. */
async function fetchAnswers() {
  const [known, instead] = await Promise.all([import("./route/known-answer.js"), import("./instead.js")]);
  ({ knownAnswer } = known);
  ({ insteadOf } = instead);
}

// Without an example to copy: a small model sends the example.
const TOOL_NOTES = {
  evidence:
    "The evidence desk, another site. It knows the research on what helps before or after a new hip or knee. Ask about the one thing the visitor asked about.",
  recovery:
    "The recovery desk, another site. It knows what the NHS and some of its hospitals advise on getting ready and on the weeks after: stairs, living alone, driving, sleep, pain, the wound. Ask about the one thing the visitor asked about.",
  my_hospital_desk:
    "The desk for the visitor's own hospital, another site. It knows how things went for people operated on there. The visitor picks the hospital on the page. Ask how one goal went.",
};

/** What one of our own sentences calls a part of the page: "How sure is this?" stands in quotation marks there, and nobody has said it. */
const partNamedIn = (sentence) => /["“]([^"”]+)["”]/.exec(sentence)?.[1] ?? [];

// The first call of an hour can take ten seconds, until the model is there. Nobody has to wait so long
// for goals that our own words are sure of. An AI of the visitor's own may think first, or run on a slow
// computer. In milliseconds.
const PATIENCE = { free: 5_000, own: 12_000 };
const NOTHING_NEW = { joint: "not said", goals: [], unasked: [], also: [] }; // then the words count

/**
 * It has four more events than the others: "offers", when the guide offers to ask something else, "asks-back", when
 * there is news about what a desk asks back, "go-between", when there is news about what our go-between makes of another
 * team's answer, and "decided", when the visitor has said yes or no to an offer: { yes, sites: [{ kind, name }], quotes, by },
 * where quotes are what they had written that it is about, and `by` the agent that had worded it, if our code hadn't. A turn has one more
 * part when the guide has offered to have studies looked up: `studies`, as StudiesAsked.next() returns it. And it has one
 * when the guide has offered to ask Sow Clock for its list: `sowing`, as Neighbours.offer has it.
 */
export class VisitAgents extends Agents {
  #visit;
  #neighbours;
  #offers;
  #offered = "[]"; // the offers, as the page last heard of them
  #named = []; // the references in the guide's last answer, until the visitor goes on
  #hospital; // whose desk the guide asks
  #isCalm = false; // the visitor has said that nothing urgent is happening
  #studies; // what they ask about the studies behind the cards
  #whichAi = ""; // the answer, when the last message asks which AI this is or who pays for it
  #hasRoom = true; // whether the page can pass on what a desk asks back
  #isAnswer = false; // whether the last message was the visitor's answer to that
  #isWish = false; // whether it was a wish put as a question: "Will I ever kneel again?"
  #before = null; // what else the last message can have changed, as it was before: { told, hospital }
  unsaid = null; // what the page says once the joint is known
  onStage = () => []; // the references of the cards that the page shows large just now

  /** base is the address of the page's folder, partners an open Partners. neighbours are the other teams' websites. */
  constructor({
    visit,
    base = new URL("./", document.baseURI).href,
    partners = visit.partners,
    neighbours = new Neighbours(visit, {
      base,
      cards: partners?.cards && ((desk) => partners.cards(desk)),
      plants: () => listIn(this.log),
    }),
  }) {
    const toolNotes = { ...TOOL_NOTES },
      slots = { guide: ["my_hospital_desk"] };
    const requests = {
      my_hospital_desk: (request) => requestForHospital(visit, request),
      evidence: (request) => requestForDesk(visit, "evidence", request, neighbours.rest || undefined),
      recovery: (request) => requestForDesk(visit, "recovery", request, neighbours.rest || undefined),
    };
    // An errand to a neighbour goes first, and then to one of our desks, if the rest of the message asks for it.
    const errandStep = (used) => neighbours.next(used) ?? deskAskedFor(visit, neighbours.rest, used);
    // Their list comes with the first message, so only then the guide gets to know them. They get what code has
    // found to ask them, and never what an AI would like to say.
    const introduce = () => {
      for (const [tool, note] of Object.entries(neighbours.tools).filter(([tool]) => !(tool in toolNotes))) {
        toolNotes[tool] = note;
        slots.guide.push(tool);
        requests[tool] = () => neighbours.requestTo(tool);
      }
    };
    const ours = (tools) => tools.filter((tool) => !(tool in neighbours.tools));
    super({
      base,
      actions: visitActions(visit, {
        notice: (also) => this.#offers.notice(latestWords(visit), also),
        listener: () => this.heard,
        stopping: () => this.stopping,
      }),
      guardData: () => ({
        numbers: visit.numbers(),
        cards: new Map([
          ...visit.references().map((ref) => [ref, null]),
          ...visit.cards.map((card) => [card.ref, card]),
        ]),
        visitorText: visit.text,
        names: [...visit.catalogue.questions, ...visit.cards]
          .map(({ name, title }) => name ?? title)
          .concat(partNamedIn(sentencesIn(visit.finder.language).howSure)),
        told: sentencesOnPage(visit).join("\n"),
        withoutNames: (text) => withoutNames(visit, withoutWishes(text), { alsoCounted: true }),
      }),
      context: {
        guide: (message) => ({
          message,
          state: [pageState(visit), this.#factsOfThePage(), this.#answerIn()].filter(Boolean).join("\n"),
        }),
        goal_finder: () =>
          `${visit.joint ? `It is about the ${visit.joint}.\n` : ""}The visitor wrote:\n"""\n${wishIn(visit)}\n"""`,
        sheet_writer: () =>
          `${forTheSheet(visit)}\nWrite the questions in ${this.language ? `${this.language.name} (${this.language.code})` : "the visitor's language"}.`,
      },
      toolNotes,
      offer: {
        guide: (tools, used) =>
          neighbours.isOn
            ? [errandStep(used)?.tool].filter(Boolean)
            : toolsFor(visit, ours(tools), { used, named: this.#named }),
      },
      insist: {
        guide: (used, said) =>
          neighbours.isOn ? errandStep(used) : toolNeeded(visit, { used, said, named: this.#named }),
      },
      known: { guide: () => (neighbours.isOn ? neighbours.says : this.#known()) },
      besides: { guide: (used) => (used.has("goal_finder") && !neighbours.isOn ? this.#besides() : null) },
      instead: { guide: (said, { isStruck }) => insteadOf(visit, said, isStruck) },
      requests,
      whenSlow: {
        goal_finder: () =>
          findsGoals(visit, { onlyStrong: true })
            ? {
                after: PATIENCE[this.mode],
                tool: "website_propose_goals",
                input: NOTHING_NEW,
                say: sentencesIn(visit.finder.language).slow,
              }
            : null,
      },
      prepare: async (words) => {
        await this.#learn(words);
        await neighbours.read(words);
        introduce();
        this.#offers.notice(words);
      },
      slots,
      linkFor: async (slot, { asked }) => neighbours.networkOf(slot) ?? this.#hospital.address({ asked }),
      linkHint: () => this.#hospital.hint,
      siteOf: (host, hint) => {
        const site =
          neighbours.siteOf(host, hint) ??
          named(partners?.siteOf(host, visit.hospital) ?? { kind: "partner", name: host }, visit.finder.language);
        return site.kind === "hospital" && this.#hospital.isGuess(site.code) ? { ...site, guessed: true } : site;
      },
      bridgeOf: ({ kind, url }) => (kind in SEARCH ? { address: url, action: SEARCH[kind] } : null),
      onPartnerReply: async (reply) => {
        const answer = await showReply(visit, reply),
          { site, request, failed, declined } = reply;
        if (site?.kind === "hospital") this.#hospital.settle(reply);
        else if (site && site.kind !== "partner" && !failed)
          this.#offers.settle(site.kind, request, declined ? null : (answer.shown ?? []));
        return neighbours.tell(reply, answer);
      },
    });
    this.#visit = visit;
    this.#neighbours = neighbours;
    // Sow Clock's agent needs an AI.
    this.#offers = new Offers(visit, { garden: () => (this.mode === "none" || this.isOut ? null : neighbours.garden) });
    this.#hospital = new HospitalAsked(visit);
    /** What our recovery desk asks back, and what came of it. */
    this.askedBack = new AskedBack({ visit, offers: this.#offers, agents: this });
    /** What another team's answer asks of their body, and who can tell when it can do that again. */
    this.goBetween = new GoBetween({ visit, offers: this.#offers, agents: this });
    this.#studies = new StudiesAsked(visit);
    this.on("heard", ({ word }) => {
      if (word === "TALK") this.#takeBack(); // it is for people, and no AI gets it again
    });
    this.on("said", ({ who, parts }) => {
      if (who === "guide") this.#named = parts.flatMap(({ ref }) => ref ?? []);
    });
    this.on("partner-reply", ({ site, request }) => {
      const entry = this.log.findLast(
        ({ kind, to, what }) => kind === "partner" && to === site?.host && what === request,
      );
      if (entry && !entry.asks) this.askedBack.notice(entry, { hasRoom: this.#hasRoom });
      if (entry) this.goBetween.notice(entry);
    });
    this.on("change", () => this.#tellOffers());
    visit.on("change", ({ what }) => {
      if (what === "scene") {
        this.#named = [];
        this.#studies.forget();
      }
      this.#tellOffers();
    });
  }

  // --- What it offers to ask ----------------------------------------------------------------------

  /**
   * What the guide would ask other sites, for a yes or a no: [{ id, quote, request, site }]. quote is what
   * the visitor wrote that it is about, or null when it is about one of their goals. request goes out as it
   * is. They only go to our own two desks, which answer without an AI, too.
   */
  get offers() {
    return this.#withSites(this.#offers.open);
  }

  /** Fetches the list of other teams' websites. A visit that was kept can have a letter for one of them. */
  async knowNeighbours() {
    await this.#neighbours.load();
    this.#tellOffers();
  }

  /** Whether the guide has offered to ask Sow Clock, or they have said yes or no to that. */
  get hasOfferedGarden() {
    return this.#offers.hasOfferedGarden;
  }

  /** What a part of the page with a button of its own would ask one of the two desks about these goals. Like one of `offers`, or null. */
  letterTo(desk, questionIds) {
    const letter = this.#offers.letter(desk, questionIds);
    return (letter && this.#withSites([letter])[0]) ?? null;
  }

  /** The cards that a desk has sent about a goal, by their references. Undefined as long as it hasn't answered. */
  sentAbout(desk, questionId) {
    return this.#offers.answer(desk, questionId);
  }

  // Who the offer is for, as far as anybody has said.
  #siteFor(desk) {
    return desk === "garden" ? this.#neighbours.garden?.site : this.#visit.partners.desk(desk);
  }

  // `at` is where in their message the quoted words stand, so that the page can name them in that order.
  #withSites(offers) {
    const { partners, finder, text } = this.#visit;
    if (!partners) return [];
    return offers.flatMap(({ desk, ...offer }) => {
      const site = this.#siteFor(desk),
        at = offer.quote ? text.indexOf(offer.quote.split(" … ")[0]) : -1;
      return site ? { ...offer, at, site: desk === "garden" ? site : named(site, finder.language) } : [];
    });
  }

  /**
   * Asks what the visitor said yes to: offers, or questions for other teams' websites (Partners.neighbours), by
   * their ids. `hasRoom` says whether what a desk asks back can stand where its cards will be. Returns what send() returns.
   */
  async ask(ids, { hasRoom = true, ...options } = {}) {
    const over = this.isEnding && (await this.untilFree());
    if (over) return over;
    const theirs = ids.every((id) => this.#offers.has(id)) ? [] : await this.#neighbours.agreed(ids);
    if (this.busy) return this.askSites([], options); // it says so, and whoever is asked just now hears nothing of this
    const taken = this.#offers.take(ids);
    const ours = taken.map(({ desk, request }) => ({
      tool: desk === "garden" ? this.#neighbours.garden.tool : desk,
      host: this.#siteFor(desk).host,
      request,
    }));
    if (ours.length + theirs.length)
      this.#tellDecision(
        true,
        taken,
        theirs.map(({ host }) => this.#neighbours.siteOf(host) ?? { kind: "partner", name: host }),
      );
    this.#hasRoom = hasRoom;
    const { unanswered, ...turn } = await this.askSites([...ours, ...theirs], options);
    this.#hasRoom = true;
    this.#offers.putBack(taken.filter(({ request }) => unanswered.some((one) => one.request === request)));
    this.#tellOffers();
    return turn;
  }

  /** The visitor would rather not ask these. */
  decline(ids) {
    this.#tellDecision(
      false,
      ids.flatMap((id) => this.#offers.made(id) ?? []),
    );
    this.#offers.decline(ids);
    this.#tellOffers();
  }

  #tellDecision(yes, offers, theirs = []) {
    const sites = [...offers.flatMap(({ desk }) => this.#siteFor(desk) ?? []), ...theirs].map(({ kind, name }) => ({
      kind,
      name,
    }));
    const quotes = offers.flatMap(({ about }) => [...about].flatMap((one) => this.#offers.wordsFor(one) || []));
    this.emit("decided", { yes, sites, quotes: [...new Set(quotes)], by: offers[0]?.by });
  }

  #tellOffers() {
    const now = JSON.stringify(this.offers);
    if (now === this.#offered) return;
    this.#offered = now;
    this.emit("offers", {});
  }

  // --- Over a reload -------------------------------------------------------------------------------

  snapshot() {
    return { ...super.snapshot(), offers: this.#offers.snapshot() };
  }

  restore({ offers, log = [], ...rest }) {
    super.restore({ ...rest, log: settled(log).map(resumed) });
    this.#offers.restore(offers);
    this.knowNeighbours().catch(() => {});
  }

  // --- What it says --------------------------------------------------------------------------------

  /** The language the visitor wrote in last. Until they have written something it is the one that the page speaks (see Visit.speak). */
  get language() {
    return super.language ?? languageNamed(this.#visit.finder.language);
  }

  // Small models answer in English unless the language has a name.
  #answerIn() {
    const { name, code } = this.language ?? {};
    return name && code !== "en" ? `The visitor writes in ${name}. Answer in ${name}.` : "";
  }

  #factsOfThePage() {
    const isAsked = !this.#neighbours.isOn && isLeftToTheGuide(this.#visit, this.#named);
    return isAsked ? factsOfThePage({ isOurAi: !this.keys.current }) : "";
  }

  getReady() {
    fetchAnswers().catch(() => {}); // if it doesn't come now, it does with the message
    return super.getReady();
  }

  // Fetches what code needs to understand these words, and to answer them if it can.
  async #learn(words) {
    const visit = this.#visit,
      { finder } = visit,
      { stopping } = this;
    await Promise.all([fetchAnswers(), learn(finder.language), finder.learn(words), learnLife(finder, words)]);
    await goesFirst(async () => {
      await getReady(finder);
      stopping?.throwIfAborted();
      visit.lookAgain(words); // before a figure is looked for: it can depend on the joint
      await prepareFigure(visit, this.#named, stopping);
    });
    this.#isWish = isAWish(visit);
    const besides = questionBesides(visit);
    this.#whichAi =
      finder.asksAboutThePage(besides || words) === "ai"
        ? // Next to a wish the goal finder asks the AI first, and the listener after it. So nobody waits for that one here.
          await this.aboutTheAi(finder.language, { now: Boolean(besides) }).catch(() => "")
        : "";
    this.#isAnswer = await this.askedBack.hear(words, { signal: stopping });
    stopping?.throwIfAborted();
  }

  #known() {
    if (this.#isAnswer) return this.#afterAnswer();
    return (
      this.#studies.answer(this.#named, this.onStage()) ??
      knownAnswer(this.#visit, { named: this.#named, askedAt: this.#hospital.askedAt, whichAi: this.#whichAi })
    );
  }

  // As the bubble of the desk says it now.
  #afterAnswer() {
    const { finder, partners } = this.#visit,
      say = sentencesIn(finder.language),
      { card, isSilent } = this.askedBack.entry.asks;
    return isSilent
      ? say.noAnswer(named(partners.desk("recovery"), finder.language).short)
      : card
        ? say.takeToo
        : say.notNeeded;
  }

  // What comes of the question that stood next to a goal, now that the goal is on the page: our own sentence, or words
  // for the AI. Nothing if a desk can answer, because that one is asked next anyway.
  #besides() {
    const visit = this.#visit,
      question = questionBesides(visit);
    if (this.#isWish) return figureSaid(visit); // "Will I ever kneel again?" The goal is on the page, and here is how many do
    const known = question ? this.#known() : null;
    if (known || !question || toolsWanted(visit).length) return known;
    const { needsAi, askLater } = sentencesIn(visit.finder.language);
    return { ask: question, orElse: joined([needsAi, askLater]) };
  }

  /** Takes what the visitor typed, with or without AI. Returns what Agents.send returns. */
  async send(text, options = {}) {
    return this.#withWhomToCall(await this.#answered(text, options), options);
  }

  // Whoever tells of a trouble next to what they want to do again gets no letter about it, and hears whom to call. A
  // letter says so itself, and so does the notice for an urgent sign, and what the page says when the listener has heard one.
  #withWhomToCall(turn, { onCaption }) {
    const visit = this.#visit;
    if (
      !turn.text ||
      !turn.parts ||
      turn.urgent ||
      turn.asked ||
      this.#isCalm ||
      ["NOW", "TODAY"].includes(this.heard) ||
      !WHERE_IT_ASKS.includes(visit.scene) ||
      callsForHelp(turn.text)
    )
      return turn;
    if (!isInTrouble(visit.finder, latestWords(visit))) return turn;
    const { whomToCall } = sentencesIn(visit.finder.language),
      parts = [...turn.parts, { type: "text", text: `${gapAfter(turn.text)}${whomToCall}` }];
    this.note(whomToCall);
    onCaption?.(parts, { final: true });
    return { ...turn, parts, text: joined([turn.text, whomToCall]) };
  }

  async #answered(text, options) {
    const over = this.isEnding && (await this.untilFree());
    if (over) return over;
    if (this.busy) return super.send(text, options);
    const visit = this.#visit;
    const isWarned = options.goOn || this.isAskedAgain(text);
    const isNew = (!(isWarned || options.again) || !visit.isSaid) && this.#say(text);
    const things = () => visit.goals.length + visit.references().length;
    const before = things();
    this.#isCalm = isWarned;
    const turn = await super.send(text, options);
    if (turn.stopped) {
      this.#studies.forget();
      this.#neighbours.finish(turn);
      if (isNew && things() === before) this.#takeBack();
      return turn;
    }
    turn.studies = this.#studies.next(turn.text);
    if (turn.urgent && !isWarned) {
      visit.reword(turn.urgent.rest);
      this.goBetween.takeBack();
    }
    if (turn.ok || turn.byWords) turn.sowing = this.#neighbours.offer;
    if (this.#neighbours.finish()) return turn;
    if (
      visit.goals.length ||
      things() > before ||
      !turn.ok ||
      turn.urgent ||
      turn.byWords ||
      turn.asked ||
      callsForHelp(turn.text)
    )
      return turn;
    // The AI answered and put nothing on the page. If the words leave no doubt, the page does. A garden in a question about
    // us is no doubtless wish.
    if (onlyAsksOfUs(visit, questionIn(visit)) || !visit.matchWords().understood) return turn;
    const { byWords, check } = sentencesIn(visit.finder.language),
      found = joined([byWords, this.#onceInSight(check)]);
    this.note(found);
    const parts = [{ type: "text", text: found }];
    options.onCaption?.(parts, { final: true });
    return { ...turn, parts, text: found, byWords: true };
  }

  // Keeps what the visitor typed, unless it is empty or holds a key. Returns whether it did.
  #say(text) {
    const { told } = this.#offers.snapshot(),
      { hospital } = this.#visit;
    if (!this.#visit.say(text)) return false;
    this.#before = { told, hospital };
    return true;
  }

  // The last message counts as not said. Nobody may read "You wrote: I live alone" once they have taken that out. What was
  // said and sent stays in the lists of that.
  #takeBack() {
    const visit = this.#visit;
    if (!visit.isSaid) return;
    const { told, hospital } = this.#before;
    visit.takeBack();
    this.#offers.restore({ ...this.#offers.snapshot(), told });
    this.#hospital.takeBack(hospital);
    this.#tellOffers();
  }

  // The guide speaks of people like the visitor. When there are too few of them, the figure is
  // everyone's, and only the page may say so: it would tell the AI something about the taps.
  finished(text) {
    const compared = this.#visit.comparison?.withTheTaps(text) ?? text;
    if (compared !== text) return compared;
    const visit = this.#visit,
      isEveryones = (id) => visit.shown(id)?.step === "everyone";
    const ids = [
      ...new Set(referencesIn(text).flatMap(({ ref, question }) => (ref.startsWith("count:") ? question : []))),
    ];
    if (!ids.some(isEveryones)) return withTheTaps(visit, text);
    const say = sentencesIn(visit.finder.language);
    return joined([
      ...ids.map((id) => say.figureOf(visit.questions.get(id), isEveryones(id) ? "everyone" : "like_me")),
      ids.some((id) => visit.shown(id)?.tooFew) ? say.tooFew : "",
    ]);
  }

  /**
   * The second half of what is said about goals that key words found. Nobody sees them before the joint is
   * known: the page asks for that first. So it says what to do with them when they come into sight (heard.js).
   */
  #onceInSight(words) {
    const { joint, finder } = this.#visit;
    this.unsaid = joint ? null : sentencesIn(finder.language).leaveOut;
    return joint ? this.closest || words : "";
  }

  /** Which question the page goes on with in place of what nobody was asked about, or "": see Visit.closestFor. */
  get closest() {
    const visit = this.#visit,
      id = visit.goals.map((goal) => visit.closestFor(goal.id)).find(Boolean);
    return id ? sentencesIn(visit.finder.language).closestTo(visit.questions.get(id)) : "";
  }

  /**
   * Without an AI, or when it failed, key words still find goals, and the page knows a few answers. A question for
   * one of our two desks goes there, if the visitor says yes: code answers it.
   */
  async withoutAi(words, code) {
    const visit = this.#visit,
      before = visit.goals.length;
    await this.#learn(words);
    this.#offers.notice(words);
    if (!this.#neighbours.isOn) await this.#neighbours.read(words, { onlyByCode: true });
    this.stopping?.throwIfAborted();
    if (this.#neighbours.isOn && this.#neighbours.says) return this.#neighbours.says.text;
    const onStudies = this.#studies.answer(this.#named, this.onStage()); // before "Can I trust it?" is taken for trust in the knee
    if (onStudies) return onStudies;
    if (!questionBesides(visit) && onlyAsksOfUs(visit, questionIn(visit)))
      return this.#known() ?? this.#whereToRead(code);
    if (this.#isWish) visit.matchWords(words);
    const other = comparisonAsked(visit, this.#named); // before "Why is my number lower than everyone's?" is taken for the number
    if (other)
      return other.hope
        ? this.#known()
        : (await visit.comparison.answer({ words: questionIn(visit), stopping: this.stopping }, other.question.id))
            .report;
    const another = !isForADesk(visit) && findsGoals(visit) && forAnother(visit); // before they become goals of this visit
    if (another) return this.#known() ?? another;
    const figure = figureSaid(visit); // the goal it is about is on the page already
    if (figure) return figure;
    const besides = questionBesides(visit),
      heard = besides && visit.matchWords(wishIn(visit));
    const asksADesk = isForADesk(visit); // before the words are goals
    const desks =
      asksADesk && !this.#known()
        ? toolsWanted(visit).flatMap((tool) => (tool in SEARCH && visit.partners?.desk(tool)) || [])
        : [];
    if (desks.length) return desks.map(({ host, kind }) => ({ host, request: requestForDesk(visit, kind) }));
    const { understood, why, say } = heard || visit.matchWords(words),
      isSetUp = code !== "no-ai";
    const sentences = sentencesIn(visit.finder.language),
      { byWords, check, leaveOut, noAi, needsAi, askLater, setOneUp, nothingNew, thereAlready, sorry } = sentences;
    const isForTwo = Boolean(visit.finder.openly?.asksForTwo(words)),
      first = isForTwo ? sentences.onePerson : visit.finder.isAboutTheChoice(words) ? sentences.choice : "";
    if (besides) {
      const goals = visit.goals.length > before ? [isSetUp ? byWords : noAi, this.#onceInSight(check)] : [];
      return joined([first, ...goals, this.#known() ?? joined([needsAi, isSetUp ? askLater : setOneUp])]);
    }
    if (visit.goals.length > before)
      return joined([
        visit.finder.tellsOfADeath(words) ? sorry : "",
        first,
        asksADesk ? needsAi : isSetUp ? byWords : noAi,
        this.#onceInSight(asksADesk ? leaveOut : check),
      ]);
    const known = this.#known();
    if (known) return known;
    if (asksADesk || (why === "no-match" && visit.finder.asksSomething(words)))
      return joined([needsAi, isSetUp ? askLater : setOneUp]);
    if (understood) return isSetUp ? nothingNew : joined([noAi, thereAlready]);
    return isSetUp && before > 0 ? null : say;
  }

  // "What have you tested?" The documents are where the code is.
  #whereToRead(code) {
    const { needsAi, codeIsOpen, askLater, setOneUp } = sentencesIn(this.#visit.finder.language);
    return joined([needsAi, codeIsOpen, code === "no-ai" ? setOneUp : askLater]);
  }

  /** What CiteGuard, another team's website, has found about some studies, in the words of the guide. */
  toldOf(studies) {
    return this.#studies.told(studies);
  }

  /** What Sow Clock's list has for a month, in the words of the guide, or that no answer came: `sowing` is that part of a turn. */
  toldOfSowing(sowing) {
    return this.#neighbours.told(sowing);
  }

  inEnglish() {
    return sentencesIn(this.#visit.finder.language).inEnglish;
  }
}
