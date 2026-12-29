// The agents of the main page: shared/agents bound to one visit.

import { Agents } from "../agents/agents.js";
import { SEARCH } from "../agents/bridge.js";
import { gapAfter, joined, sentencesOf, speaksOfData } from "../agents/caption.js";
import { callsForHelp } from "../agents/help.js";
import { languageNamed } from "../agents/language.js";
import { goesFirst } from "../agents/language-files.js";
import { isAdvice, notHarmless } from "../agents/no-advice.js";
import { contentWords, hasWord } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";
import { visitActions } from "./actions.js";
import { AskedBack, settled } from "./asked-back.js";
import { hospitalHint, hospitalMeant, requestForHospital } from "./hospital-desk.js";
import { getReady, learnLife } from "./life.js";
import { Neighbours } from "./neighbours.js";
import { Offers } from "./offers.js";
import { showReply } from "./replies.js";
import { requestForDesk } from "./requests.js";
import { toolNeeded, toolsFor } from "./route.js";
import { deskAskedFor } from "./route/desks.js";
import { comparisonAsked, figureSaid, prepareFigure } from "./route/figures.js";
import { findsGoals, isAWish, isForADesk } from "./route/goals-first.js";
import { WHERE_IT_ASKS } from "./route/kinds.js";
import { knownAnswer } from "./route/known-answer.js";
import { latestWords, questionBesides, questionIn, toolsWanted, wishIn } from "./route/last-message.js";
import { learn, named, sentencesIn, withTheTaps } from "./sentences.js";
import { listIn } from "./sow-clock.js";
import { StudiesAsked } from "./studies-asks.js";
import { isInTrouble } from "./told-and-asked.js";

// Without an example to copy: a small model sends the example.
const TOOL_NOTES = {
  evidence:
    "The evidence desk, another site. It knows the research on what helps before or after a new hip or knee. Ask about the one thing the visitor asked about.",
  recovery:
    "The recovery desk, another site. It knows what the NHS and some of its hospitals advise on getting ready and on the weeks after: stairs, living alone, driving, sleep, pain, the wound. Ask about the one thing the visitor asked about.",
  my_hospital_desk:
    "The desk for the visitor's own hospital, another site. It knows how things went for people operated on there. The visitor picks the hospital on the page. Ask how one goal went.",
};

// The first call of an hour can take ten seconds, until the model is there. Nobody has to wait so long
// for goals that our own words are sure of. An AI of the visitor's own may think first, or run on a slow
// computer. In milliseconds.
const PATIENCE = { free: 5_000, own: 12_000 };
const NOTHING_NEW = { joint: "not said", goals: [], unasked: [], also: [] }; // then the words count

/**
 * It has three more events than the others: "offers", when the guide offers to ask something else, "asks-back", when
 * there is news about what a desk asks back, and "decided", when the visitor has said yes or no to an offer:
 * { yes, sites: [{ kind, name }], quotes }, where quotes are what they had written that it is about. A turn has one more
 * part when the guide has offered to have studies looked up: `studies`, as StudiesAsked.next() returns it. And it has one
 * when the guide has offered to ask Sow Clock for its list: `sowing`, as Neighbours.offer has it.
 */
export class VisitAgents extends Agents {
  #visit;
  #neighbours;
  #offers;
  #offered = "[]"; // the offers, as the page last heard of them
  #named = []; // the references in the guide's last answer, until the visitor goes on
  #askedAt = new Set(); // the hospitals whose desks the guide has asked
  #isCalm = false; // the visitor has said that nothing urgent is happening
  #guessed = null; // the code of the hospital that only their words named so far
  #notMeant = new Set(); // hospitals they said they did not mean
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
        cards: cardsOf(visit),
        visitorText: visit.text,
        names: [...visit.catalogue.questions, ...visit.cards].map(({ name, title }) => name ?? title),
        told: sentencesOnPage(visit).join("\n"),
      }),
      context: {
        guide: (message) => ({ message, state: [pageState(visit), this.#answerIn()].filter(Boolean).join("\n") }),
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
      instead: {
        guide: (said, { isStruck }) => {
          const { finder, text: visitorText } = visit;
          const { notOurs, whatThisIs, noRanking } = sentencesIn(finder.language);
          if (speaksOfData(said)) return whatThisIs;
          if (isStruck("calm")) return notHarmless(finder.language);
          if (isStruck("praise")) return noRanking;
          return (
            takenForTheirs(visit, said) ??
            (isAdvice(said, {
              asked: finder.isAboutTheChoice(latestWords(visit)),
              language: finder.language,
              visitorText,
            })
              ? notOurs
              : null)
          );
        },
      },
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
      linkFor: async (slot, { asked }) => neighbours.networkOf(slot) ?? this.#hospitalFor({ asked }),
      linkHint: () => hospitalHint(visit, { notMeant: this.#notMeant }),
      siteOf: (host, hint) => {
        const site =
          neighbours.siteOf(host, hint) ??
          named(partners?.siteOf(host, visit.hospital) ?? { kind: "partner", name: host }, visit.finder.language);
        return site.kind === "hospital" && site.code === this.#guessed ? { ...site, guessed: true } : site;
      },
      bridgeOf: ({ kind, url }) => (kind in SEARCH ? { address: url, action: SEARCH[kind] } : null),
      onPartnerReply: async (reply) => {
        const answer = await showReply(visit, reply),
          { site, request, failed, declined } = reply;
        if (site?.kind === "hospital") this.#settleHospital(reply);
        else if (site && !failed) this.#offers.settle(site.kind, request, declined ? null : (answer.shown ?? []));
        return neighbours.tell(reply, answer);
      },
    });
    this.#visit = visit;
    this.#neighbours = neighbours;
    this.#offers = new Offers(visit);
    /** What our recovery desk asks back, and what came of it. */
    this.askedBack = new AskedBack({ visit, offers: this.#offers, agents: this });
    this.#studies = new StudiesAsked(visit);
    this.on("heard", ({ word }) => {
      if (word === "TALK") this.#takeBack();
    }); // it is for people, and no AI gets it again
    this.on("said", ({ who, parts }) => {
      if (who === "guide") this.#named = parts.flatMap(({ ref }) => ref ?? []);
    });
    this.on("partner-reply", ({ site, request }) => {
      const entry = this.log.findLast(
        ({ kind, to, what }) => kind === "partner" && to === site?.host && what === request,
      );
      if (entry && !entry.asks) this.askedBack.notice(entry, { hasRoom: this.#hasRoom });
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

  /** What a part of the page with a button of its own would ask one of the two desks about these goals. Like one of `offers`, or null. */
  letterTo(desk, questionIds) {
    const letter = this.#offers.letter(desk, questionIds);
    return (letter && this.#withSites([letter])[0]) ?? null;
  }

  /** The cards that a desk has sent about a goal, by their references. Undefined as long as it hasn't answered. */
  sentAbout(desk, questionId) {
    return this.#offers.answer(desk, questionId);
  }

  #withSites(offers) {
    const { partners, finder } = this.#visit;
    if (!partners) return [];
    return offers.flatMap(({ desk, ...offer }) => {
      const site = partners.desk(desk);
      return site ? { ...offer, site: named(site, finder.language) } : [];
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
      tool: desk,
      host: this.#visit.partners.desk(desk).host,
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
    const sites = [...offers.map(({ desk }) => this.#visit.partners.desk(desk)), ...theirs].map(({ kind, name }) => ({
      kind,
      name,
    }));
    const quotes = offers.flatMap(({ about }) => [...about].flatMap((one) => this.#offers.wordsFor(one) || []));
    this.emit("decided", { yes, sites, quotes: [...new Set(quotes)] });
  }

  #tellOffers() {
    const now = JSON.stringify(this.offers);
    if (now === this.#offered) return;
    this.#offered = now;
    this.emit("offers", {});
  }

  snapshot() {
    return { ...super.snapshot(), offers: this.#offers.snapshot() };
  }

  restore({ offers, log = [], ...rest }) {
    super.restore({ ...rest, log: settled(log) });
    this.#offers.restore(offers);
  }

  // --- The hospital --------------------------------------------------------------------------------

  // The address of the desk for the hospital they mean, or null when the page has to ask for it.
  #hospitalFor({ asked }) {
    const meant = hospitalMeant(this.#visit, { asked, notMeant: this.#notMeant });
    if (!meant) return null;
    if (asked) this.#guessed = null;
    if (meant.code !== this.#visit.hospital?.code) {
      this.#visit.setHospital(meant.code);
      this.#guessed = meant.code;
    }
    return this.#visit.partners.deskNetwork(meant);
  }

  // A hospital that was only guessed is the right one when they send something there.
  #settleHospital({ site: { code }, declined, another }) {
    if (!declined) this.#askedAt.add(code);
    if (another) {
      this.#notMeant.add(code);
      this.#visit.setHospital(null);
    }
    if (another || !declined) this.#guessed = null;
  }

  /** The language the visitor wrote in last. Until they have written something it is the one that the page speaks (see Visit.speak). */
  get language() {
    return super.language ?? languageNamed(this.#visit.finder.language);
  }

  // Small models answer in English unless the language has a name.
  #answerIn() {
    const { name, code } = this.language ?? {};
    return name && code !== "en" ? `The visitor writes in ${name}. Answer in ${name}.` : "";
  }

  // Fetches what code needs to understand these words, and to answer them if it can.
  async #learn(words) {
    const visit = this.#visit,
      { finder } = visit,
      { stopping } = this;
    await Promise.all([learn(finder.language), finder.learn(words), learnLife(finder, words)]);
    await goesFirst(async () => {
      await getReady(finder);
      stopping?.throwIfAborted();
      visit.lookAgain(words); // before a figure is looked for: it can depend on the joint
      await prepareFigure(visit, this.#named, stopping);
    });
    this.#isWish = isAWish(visit);
    this.#whichAi =
      finder.asksAboutThePage(questionBesides(visit) || words) === "ai"
        ? await this.aboutTheAi(finder.language).catch(() => "")
        : "";
    this.#isAnswer = await this.askedBack.hear(words, { signal: stopping });
    stopping?.throwIfAborted();
  }

  #known() {
    if (this.#isAnswer) return this.#afterAnswer();
    return (
      this.#studies.answer(this.#named, this.onStage()) ??
      knownAnswer(this.#visit, { named: this.#named, askedAt: this.#askedAt, whichAi: this.#whichAi })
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
    const isNew = (!isWarned || !visit.isSaid) && this.#say(text);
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
    if (turn.urgent && !isWarned) visit.reword(turn.urgent.rest);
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
    // The AI answered and put nothing on the page. If the words leave no doubt, the page does.
    if (!visit.matchWords().understood) return turn;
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
    const isGuess = visit.hospital?.code === this.#guessed;
    if (isGuess && this.#guessed !== hospital?.code) visit.setHospital(hospital?.code ?? null);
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
    if (this.#isWish) visit.matchWords(words);
    const other = comparisonAsked(visit, this.#named); // before "Why is my number lower than everyone's?" is taken for the number
    if (other)
      return other.hope
        ? this.#known()
        : (await visit.comparison.answer({ words: questionIn(visit), stopping: this.stopping }, other.question.id))
            .report;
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
    const { byWords, check, leaveOut, noAi, needsAi, askLater, setOneUp, nothingNew, thereAlready, choice, sorry } =
      sentencesIn(visit.finder.language);
    if (besides) {
      const goals = visit.goals.length > before ? [isSetUp ? byWords : noAi, this.#onceInSight(check)] : [];
      return joined([...goals, this.#known() ?? joined([needsAi, isSetUp ? askLater : setOneUp])]);
    }
    const onTheChoice = visit.finder.isAboutTheChoice(words) ? choice : "";
    if (visit.goals.length > before)
      return joined([
        visit.finder.tellsOfADeath(words) ? sorry : "",
        asksADesk ? needsAi : isSetUp ? byWords : noAi,
        this.#onceInSight(asksADesk ? leaveOut : check),
        onTheChoice,
      ]);
    const known = this.#known();
    if (known) return known;
    if (asksADesk || (why === "no-match" && visit.finder.asksSomething(words)))
      return joined([needsAi, isSetUp ? askLater : setOneUp]);
    if (understood) return isSetUp ? nothingNew : joined([noAi, thereAlready]);
    return isSetUp && before > 0 ? null : say;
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

const cardsOf = (visit) =>
  new Map([...visit.references().map((ref) => [ref, null]), ...visit.cards.map((card) => [card.ref, card])]);

// --- What the agents know about the page ---------------------------------------------------------

// Never a tap, never a count, and nothing that depends on one: the sentence on stage has a
// reference where the figure stands, and it is the same for everybody.
export function pageState(visit) {
  const { joint, goals, sheet } = visit.describe();
  const goal = ({ id, quote, question, closest = [], only_closest_to: wish, state }) =>
    `${id} "${quote ?? visit.questions.get(question).name}" ${question ?? `(nobody was asked; closest ${closest.join(", ") || "none"})`}${wish ? ` (only the closest question to ${wish}, which has no figure)` : ""}${state === "kept" ? "" : " (not kept yet)"}`;
  return [
    "The page right now, for you to know. The visitor sees it, so do not describe it.",
    `Joint: ${joint}. ${goals.length ? `Goals: ${goals.map(goal).join("; ")}.` : "No goals yet."}`,
    `On screen: ${onScreen(visit)}`,
    visit.cards.length
      ? `Cards: ${visit.cards.map((card) => `[${card.ref}] ${card.title}${visit.isWithdrawn(card) ? " (withdrawn, so don't use it)" : ""}`).join("; ")}.`
      : "",
    `Sheet: ${sheet}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// What the page says of the goals and of the question on stage. Some have a time in them: "on no
// more than one or two nights in four weeks".
function sentencesOnPage(visit) {
  const ids = new Set([...visit.goals.map(({ question }) => question), visit.question]);
  return [...ids]
    .flatMap((id) => visit.questions.get(id) ?? [])
    .map((question) => sentencesIn("en").figureOf(question, "everyone"));
}

function onScreen(visit) {
  const shown = visit.scene === "answer" && visit.shown(visit.question);
  if (shown)
    return joined([
      sentencesIn("en").figureOf(visit.questions.get(visit.question), shown.asked),
      notTheirs(visit, visit.question),
    ]);
  return {
    arrive: "the start, with a box for what they want to do again.",
    heard: "the goals, for them to keep or drop.",
    about: "a few questions about them, to answer by tapping.",
    answer: "the desks are counting.",
    sheet: "the sheet for the appointment.",
  }[visit.scene];
}

// The figure on stage can be that of the closest question to what they said. Nobody may take it for theirs.
function notTheirs(visit, id) {
  const wishes = visit.standsFor(id);
  return wishes.length
    ? `That is only the closest question. ${sentencesIn("en").whatWasHeard([], wishes)} So never say this figure of that.`
    : "";
}

/** "hik" for "hike", "hikes" and "hiking". */
const bare = (word) => (word.length > 4 ? word.replace(/(?:ing|ed|e?s|e)$/, "") : word);

/**
 * An AI can take the figure of the closest question for that of the wish itself: "[count:knee-walk] of 100 could go
 * hiking", or "could do that". Returns what the page says instead, or null when the words may stand.
 */
export function takenForTheirs(visit, said) {
  const { finder, joint, questions } = visit,
    heard = (text) => finder.readRequest(text.replace(/\[[^\]]*\]/g, ""), joint); // a reference names its question, too
  const figures = (text) => referencesIn(text).filter(({ ref }) => /^(?:count|everyone):[\w-]+$/.test(ref));
  for (const { ref, question: id } of figures(said)) {
    const wishes = visit.standsFor(id);
    if (!wishes.length) continue;
    const say = sentencesIn(finder.language),
      question = questions.get(id),
      figure = say.figureOf(question, ref.startsWith("everyone:") ? "everyone" : "like_me");
    const own = contentWords(figure),
      theirs = contentWords(wishes.join(" ")).filter((word) => !hasWord(own, word)),
      bareTheirs = theirs.map(bare);
    const namesTheirs = (sentence) =>
      heard(sentence).unasked.length > 0 ||
      contentWords(sentence).some((word) => hasWord(theirs, word) || bareTheirs.includes(bare(word)));
    const isOfTheirs = sentencesOf(said).some(
      (sentence) => figures(sentence).some((one) => one.question === id) && namesTheirs(sentence),
    );
    const words = contentWords(said),
      saysWhat = heard(said).asked.includes(id) || own.filter((word) => hasWord(words, word)).length * 2 >= own.length;
    if (isOfTheirs || !saysWhat) return joined([say.whatWasHeard([], wishes), figure]);
  }
  return null;
}

function forTheSheet(visit) {
  const { goals } = visit.describe(),
    isClosest = (id) => goals.some((goal) => goal.id === id && goal.only_closest_to);
  return [
    `The visitor wrote: "${visit.words.join(" ").slice(0, 600)}"`,
    "The list:",
    ...visit
      .material()
      .map(
        ({ id, about, asked, ask }) =>
          `${id} | ${about}${asked ? "" : ", nobody was asked about this"}${isClosest(id) ? ", only the closest question to what they said" : ""} | ${ask}`,
      ),
  ].join("\n");
}
