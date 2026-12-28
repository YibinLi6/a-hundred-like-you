// One visit: what the visitor said, which goals they kept, what they tapped, what the page
// shows. It has no DOM. The page draws it, and the agents' actions go through the same
// methods, so an agent can do nothing that a tap can't.
//
// The visitor's taps live in a private field. Nothing here hands them to an agent.

import { Emitter } from "../agents/emitter.js";
import { fold } from "../agents/quotes.js";
import { studiesBehind } from "../agents/studies.js";
import { learnCards } from "../agents/topics.js";
import { Words } from "../agents/words.js";
import { sayFigure } from "../count/say.js";
import { findsKey } from "../guard/keys.js";
import { readReference } from "../guard/references.js";
import { outOfHundred } from "../kit/lib/answer.js";
import { deskOf } from "./partners.js";
import { fromItsStart, readFinding } from "./proposal.js";
import { learn, sentencesIn } from "./sentences.js";
import { since } from "./since.js";
import { Paper, pickQuestions, readyQuestions } from "./sheet-questions.js";

export const SCENES = ["arrive", "heard", "about", "answer", "sheet"];
/** Everything after these is about one question, and so about one joint. */
const BEFORE_THE_QUESTIONS = ["arrive", "heard"];
export const MAX_GOALS = 6;
// "I have stairs at home" tells how somebody lives, and nothing that they want. But then "I want to climb them again".
const POINTS_TO_THEM = /\b(?:them|those|these|they)\b|\w+[aei]rlas\b/;
const ONLY_HAS_STAIRS = new RegExp(
  `^(?:${[
    "(?:(?:and|but|so|also) )?(?:(?:i|we) (?:have|ve got|got)|there (?:are|is)) (?:(?:some|a|a flight of|steep) )?(?:stairs|steps) (?:at home|in (?:my|our|the) (?:house|home|flat))",
    "(?:tengo|tenemos|hay) (?:unas )?escaleras en (?:mi |nuestra )?casa",
    "(?:jai|nous avons|il y a) (?:un |des )?escaliers? (?:a la maison|chez (?:moi|nous))",
    "(?:ich habe|wir haben) (?:eine )?treppen? (?:im haus|zu hause)",
    "(?:ho|abbiamo|ci sono) (?:le |delle )?scale (?:in|a) casa",
    "(?:tenho|temos|ha) (?:umas )?escadas (?:em|na) casa",
    "(?:mam|mamy) schody w domu",
    "(?:am|avem) scari in casa",
    "(?:evimde|evimizde) merdiven(?:ler)? var",
    "我?家[里裡]有[楼樓]梯",
  ].join("|")})$`,
);

// The order of asking. Matching follows the catalogue instead.
const ASKING_ORDER = ["disability", "conditions", "sex", "long", "anxious"];

const WHY = {
  now: "People who started out like you are the fairest comparison.",
  disability: "People with a disability had different results from people without one.",
  conditions: "Other health conditions make a difference to the result. We only need to know how many.",
  sex: "Women and men had different results for this.",
  long: "How long a joint has been a problem makes a difference to the result.",
  anxious: "How people felt before the operation went along with how they did after it.",
};
const STAYS = "Your answers about yourself never leave this page.";

/** How long a card waits for what it says in the visitor's language. After that it stands there in English until it comes. */
const A_MOMENT = 1500;
const forAMoment = (promise) =>
  new Promise((go) => {
    const late = setTimeout(go, A_MOMENT);
    promise.then(() => {
      clearTimeout(late);
      go();
    });
  });

const list = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
// The bare figures of the sentences in shared/count/say.js, such as "12" or "fewer than 1", for
// somebody who writes in a language: "<1", "10.068".
const inHundred = ({ share }, language) => {
  const figure = sayFigure({ share }).replace(/ of 100$/, "");
  return (language ?? "en") === "en" ? figure : figure.replace("fewer than ", "<").replace("more than ", ">");
};
const howMany = ({ people }, language) => people.toLocaleString((language ?? "en") === "en" ? "en-GB" : language);

const overlap = (one, other) => {
  const [a, b] = [one, other].map((quote) => fold(quote || "").text);
  return a !== "" && b !== "" && (a.includes(b) || b.includes(a));
};

const namesOf = ({ leftOut }) => leftOut.map(({ name }) => name);

// A picture that somebody tapped for one joint says nothing about the other when nobody was asked about it there.
const hasWords = ({ quote, question }) => Boolean(quote || question);

/** Whether a goal is only the closest question to something that nobody was asked about. In the visitor's own words, or tapped as a picture, it is one of theirs. */
const standsIn = ({ from, quote }) => Boolean(from) && !quote;

export class Visit extends Emitter {
  #taps = new Map();
  #goals = [];
  #joint = null;
  #jointByTap = false;
  #nextGoal = 1;
  #answers = new Map();
  #choices = new Map(); // question id > the group the visitor chose, kept over a new count
  #partners = null;
  #cards = new Map(); // ref > the card, or null while its desk has not sent it
  #figures = new Map(); // ref > what the chosen hospital's desk said, or null after a reload until it has said it again
  #studies = new Map(); // link of a study > what CiteGuard has said about it
  #everyones = new Map(); // question id > the count of everybody's answers, without the visitor's own. leftOut names the regions that are not in it
  #code = null; // of the hospital that the visitor picked. What it is called comes with the partners
  #paper = new Paper();
  #isStillAsked = () => true; // whether the list that an agent writes the sheet from is still about this joint
  #spoken = null; // the language of the page, unless it is English
  #translations = new Map(); // a language > what the cards of our desks say in it, as far as it has come

  /**
   * catalogue  the parsed catalogue.json
   * count      an open Count of shared/count, or null until there is one
   * partners   the partner sites (js/partners.js), or null until they are open
   */
  constructor({ catalogue, count = null, partners = null }) {
    super();
    this.catalogue = catalogue;
    this.count = count;
    this.#partners = partners;
    this.finder = new Words(catalogue);
    this.questions = this.finder.byId;
    this.words = []; // everything the visitor typed, message by message
    /** { language, by: "agent"|"page", questions: [{ id, kind, goal, source, ask, askEn }], more: [the same] } */
    this.sheet = null;
    this.scene = "arrive";
    this.question = null; // the question on stage
    this.comparison = null; // the same figures for other people, once somebody has asked for them: see compared()
  }

  #changed(what) {
    this.emit("change", { what });
  }

  get partners() {
    return this.#partners;
  }

  set partners(partners) {
    this.#partners = partners;
    this.#changed("partners");
    if (this.#code) this.#changed("hospital");
    this.#bringBack();
  }

  // --- What the visitor says -------------------------------------------------------

  /** Everything the visitor typed, as one text. */
  get text() {
    return this.words.join("\n");
  }

  /** Keeps what the visitor typed, unless it holds an AI key. Returns whether it was kept. */
  say(text) {
    const typed = String(text ?? "").trim();
    if (!typed || findsKey(typed)) return false;
    this.words.push(typed);
    this.finder.hear(typed);
    // What was tapped, answered or kept counts more than a knee in a story. "It's my hip" is as good as a tap.
    const joint = this.finder.jointIn(typed),
      isPlain = this.finder.isOnlyTheJoint(typed);
    const isSettled =
      this.#joint !== null &&
      (this.#jointByTap || this.#taps.size > 0 || this.#goals.some(({ state }) => state === "kept"));
    const isAnother = joint !== null && joint !== this.#joint && (isPlain || !isSettled);
    if (isAnother) this.#useJoint(joint);
    this.#jointByTap ||= isPlain;
    this.#changed("words");
    if (!isAnother) return true;
    this.#changed("joint");
    if (!BEFORE_THE_QUESTIONS.includes(this.scene)) this.go("heard"); // there they see what became of their goals
    return true;
  }

  /** What reads the visitor's own English can come after their first words. Then a joint that nobody saw in them is looked for once more. */
  lookAgain(text) {
    const joint = this.#joint ?? this.finder.jointIn(text);
    if (joint === this.#joint) return;
    this.#useJoint(joint);
    this.#changed("joint");
  }

  /** Keeps another text in place of what was typed last, or none. */
  reword(text) {
    if (text === this.words.at(-1)) return;
    this.words.splice(-1, 1, ...(text ? [text] : []));
    this.#changed("words");
  }

  /** The last message is for people, and not for an AI. Its words go, and what was heard in them, unless the visitor has said yes to it. */
  takeBack() {
    const words = this.words.at(-1) ?? "",
      isFromThem = ({ quote }) => Boolean(quote) && words.includes(quote);
    this.reword("");
    this.#goals = this.#goals.filter((goal) => goal.by === "tap" || goal.state !== "heard" || !isFromThem(goal));
    for (const goal of this.#goals) if (goal.by === "tap" && isFromThem(goal)) goal.quote = null; // they tapped it before, in no words of theirs
    this.#changed("goals");
  }

  // --- The joint -------------------------------------------------------------------

  /** "knee", "hip", or null while nobody has said. */
  get joint() {
    return this.#joint;
  }

  /** The visitor taps a joint. Goals move to the same question for that joint. */
  setJoint(joint) {
    if (joint !== "knee" && joint !== "hip") throw new RangeError("The joint is knee or hip.");
    this.#jointByTap = true;
    this.#useJoint(joint);
    this.#changed("joint");
  }

  #useJoint(joint) {
    if (this.#joint === joint) return;
    this.#joint = joint;
    const { finder } = this,
      move = (id) => (id ? finder.forJoint(id, joint) : null);
    for (const goal of this.#goals) {
      const words = goal.quote ?? "",
        before = goal.question ?? goal.other;
      // Socks are no question for a knee. For a hip they are one, and it is the visitor's own.
      goal.question = before
        ? move(before)
        : (finder.match(words, joint).goals.find(({ strong }) => strong)?.question ?? null);
      goal.closest = goal.question ? [] : goal.closest.map(move).filter(Boolean);
      if (goal.nearest) goal.nearest = move(goal.nearest);
      delete goal.other;
      // Kneeling was asked about knees only, socks about hips only. The question comes back with its joint.
      if (before && !goal.question)
        Object.assign(goal, { other: before, closest: finder.neverAsked(words, joint) || [] });
    }
    this.#goals = this.#goals.filter(
      (goal, i) => !goal.question || this.#goals.findIndex((other) => other.question === goal.question) === i,
    );
    this.#goals = this.#goals.filter((goal) => goal.question || !standsIn(goal));
    for (const goal of this.#goals) if (goal.question) this.#takeOut(goal);
    this.question = move(this.question);
    this.#paper.unwrite();
    if (this.sheet) this.#layOut();
  }

  // --- Goals -----------------------------------------------------------------------

  /**
   * [{ id, quote, question|null, closest, state: "heard"|"kept"|"dropped", by, from?, nearest? }]. from is the goal that
   * this one is the closest question to, and nearest the one of its closest questions that the visitor chose.
   */
  get goals() {
    return this.#goals.filter(hasWords).map((goal) => ({ ...goal, closest: [...goal.closest] }));
  }

  /** The questions that they chose for the other joint and that nobody was asked for this one. */
  get onlyElsewhere() {
    return this.#goals
      .filter(({ other, state }) => other && state !== "dropped")
      .map(({ other }) => this.questions.get(other));
  }

  #goal(id) {
    const goal = this.#goals.find((item) => item.id === id);
    if (!goal) throw new RangeError(`There is no goal ${id}.`);
    return goal;
  }

  #open() {
    return this.#goals.filter((goal) => hasWords(goal) && goal.state !== "dropped");
  }

  #addGoal({ quote, question = null, closest = [], by, state = "heard", from = null }) {
    const goal = { id: `g${this.#nextGoal}`, quote, question, closest, state, by };
    if (from) goal.from = from;
    this.#nextGoal += 1;
    this.#goals.push(goal);
    return goal;
  }

  // Puts one finding on the page. Returns the goal, or a reason why not.
  #take({ quote: found, question = null, closest = [], by }) {
    const quote = fromItsStart(found, this.text);
    const same = question
      ? this.#goals.find((goal) => goal.question === question)
      : this.#goals.find((goal) => !goal.question && fold(goal.quote || "").text === fold(quote).text);
    if (same?.state === "dropped") return { why: "The visitor dropped this one." };
    if (same) {
      same.quote ??= quote; // it was tapped first, now the visitor's own words are there too
      if (!question) same.closest = [...new Set([...same.closest, ...closest])].slice(0, 3);
      return { goal: same };
    }
    if (this.#open().filter((goal) => !standsIn(goal)).length >= MAX_GOALS)
      return { why: `There are already ${MAX_GOALS} goals. That is enough for one page.` };
    return { goal: this.#addGoal({ quote, question, closest: closest.slice(0, 3), by }) };
  }

  /**
   * Takes what the goal finder proposes, repaired by js/proposal.js. A card always shows
   * words the visitor typed.
   *
   * Returns { accepted: [goal], refused: [{ quote, why }], fellBack }.
   * fellBack is true when nothing was usable and the key words were used instead.
   */
  propose({ joint = null, goals = [], unasked = [], words = this.words.at(-1) ?? "" } = {}) {
    const { text, finder } = this;
    const { knowsLanguage } = finder;
    const offered = joint === "knee" || joint === "hip" ? joint : null;
    // We would have seen the joint named, except in a language we know no words of.
    if (!this.#joint && offered && !knowsLanguage) this.#useJoint(offered);
    const work = this.#joint || offered || this.#jointOfIds(goals) || "knee";

    const refused = [];
    const accepted = new Map();
    const uncertain = new Set(); // goals that may only be another way to say one of the others
    const take = (finding) => {
      // Said once as a goal, a quote is not also something nobody was asked about.
      const said =
        !finding.question &&
        !finder.neverAsked(finding.quote, work) &&
        [...accepted.values()].some((goal) => goal.question && overlap(goal.quote, finding.quote));
      if (said) return null;
      const { goal, why } = this.#take({ ...finding, by: finding.by || "agent" });
      if (goal) accepted.set(goal.id, goal);
      else refused.push({ quote: finding.quote, why });
      return goal;
    };
    const read = (item, asked) => {
      const field = asked ? item?.question : item?.closest;
      const { findings, why } = readFinding(finder, {
        quote: String(item?.quote ?? ""),
        field: list(field).join("; "),
        asked,
        joint: work,
        text,
      });
      for (const finding of findings) {
        const goal = take(finding);
        if (goal && !goal.question && (asked || knowsLanguage) && !finder.neverAsked(goal.quote, work))
          uncertain.add(goal);
      }
      if (why) refused.push({ quote: String(item?.quote ?? ""), why });
    };
    for (const item of list(goals)) read(item, true);
    for (const item of list(unasked)) read(item, false);
    // Two quotes for one question: the plain one stands for both.
    for (const goal of uncertain) {
      if (
        !goal.closest.length ||
        !goal.closest.every((id) => this.#goals.some((other) => other.question === id && !standsIn(other)))
      )
        continue;
      accepted.delete(goal.id);
      this.#goals = this.#goals.filter((one) => one !== goal);
    }

    if (accepted.size && knowsLanguage) this.#addOverlooked(words, work, take);
    this.#read(accepted, refused, "agent");
    if (accepted.size) return { accepted: this.#heard(accepted), refused, fellBack: false };
    const byWords = this.matchWords(words);
    return {
      accepted: byWords.accepted,
      refused: [...refused, ...byWords.refused],
      fellBack: byWords.accepted.length > 0,
    };
  }

  /** Tells what the page made of a proposal, or of the visitor's own words: { goals, refused, by: "agent"|"words" }. */
  #read(goals, refused, by) {
    if (goals.size || refused.length)
      this.emit("read", {
        goals: [...goals.values()].map(({ id, quote, question }) => ({ id, quote, question })),
        refused,
        by,
      });
  }

  // What a small model overlooked. It has read the words it quotes, so there ours add only what leaves no doubt. For
  // the rest of the message they count as they do without an AI.
  #addOverlooked(words, joint, take) {
    const { goals, unasked } = this.#goalsIn(words, joint),
      { finder } = this;
    const isRead = (stretch) => this.#goals.some(({ quote }) => overlap(quote, stretch));
    for (const { question, quote, strong } of goals) {
      if (this.#goals.some((goal) => goal.question === question && !standsIn(goal))) continue;
      // "Nobody was asked about that. The closest question is …" It is that question, if the whole clause says so.
      const nearly = this.#goals.find((goal) => goal.closest.includes(question) && overlap(goal.quote, quote));
      if (nearly && !finder.neverAsked(nearly.quote, joint)) {
        this.#takeOut(nearly);
        Object.assign(nearly, { quote, question, closest: [] });
      } else if (!nearly && (strong || !isRead(quote))) take({ quote, question, by: "words" });
    }
    for (const { quote, closest } of unasked)
      if (!finder.asksAboutDying(quote) && !isRead(quote)) take({ quote, closest, by: "words" });
  }

  // New goals are on the page, and the visitor says whether they are right.
  #heard(goals) {
    const found = [...goals.values()];
    this.#changed("goals");
    if (found.some((goal) => goal.state === "heard") && this.scene !== "heard") this.go("heard");
    return found.map((goal) => ({ ...goal, closest: [...goal.closest] }));
  }

  #jointOfIds(goals) {
    for (const item of list(goals)) {
      const [id] = this.finder.idsIn(item?.question);
      if (id) return this.questions.get(id).joint;
    }
    return null;
  }

  // Once a goal is kept, no story about the other joint brings one: "My husband had his hip done and he is dancing again."
  #goalsIn(text, joint) {
    const isKept = this.#goals.some(({ state }) => state === "kept");
    const { goals, unasked } = this.finder.match(isKept ? this.finder.withoutTheOther(text, joint) : text, joint);
    const isAbout = POINTS_TO_THEM.test(fold(text).text) || /它/.test(text);
    return { goals: goals.filter(({ quote }) => isAbout || !ONLY_HAS_STAIRS.test(fold(quote).text)), unasked };
  }

  /**
   * Finds goals by key words, without AI: well in English, the plain cases in nine more
   * languages. Returns { accepted, refused, understood, why, say } where why is "language" or "no-match"
   * and say is a sentence for the visitor when nothing was understood.
   */
  matchWords(text = this.words.at(-1) || "") {
    const { goals, unasked } = this.#goalsIn(text, this.#joint || "knee");
    const refused = [];
    const accepted = new Map();
    // "How many people die?" is no wish. It gets its answer from route.js.
    for (const finding of [...goals, ...unasked.filter(({ quote }) => !this.finder.asksAboutDying(quote))]) {
      const { goal, why } = this.#take({
        quote: finding.quote,
        question: finding.question,
        closest: finding.closest,
        by: "words",
      });
      if (goal) accepted.set(goal.id, goal);
      else refused.push({ quote: finding.quote, why });
    }
    this.#read(accepted, [], "words");
    if (accepted.size) return { accepted: this.#heard(accepted), refused, understood: true, why: null, say: null };
    const why = this.finder.knowsLanguage ? "no-match" : "language";
    const say =
      why === "language"
        ? "Without an AI this page can't read that language. Please tap what matters to you."
        : sentencesIn(this.finder.language).noGoal;
    return { accepted: [], refused, understood: false, why, say };
  }

  keep(goalId) {
    this.#goal(goalId).state = "kept";
    this.#changed("goals");
  }

  drop(goalId) {
    const goal = this.#goal(goalId);
    goal.state = "dropped";
    this.#takeOut(goal);
    this.#changed("goals");
  }

  // --- What nobody was asked about ---------------------------------------------------

  /** Their open goals that nobody was asked about. */
  #wishes() {
    return this.#open().filter(({ question }) => !question);
  }

  #nearest({ closest, nearest }) {
    return (
      [nearest, ...closest].find(
        (id) =>
          this.questions.has(id) && !this.#goals.some(({ question, state }) => question === id && state === "dropped"),
      ) ?? null
    );
  }

  /**
   * The question that the page goes on with in place of a goal that nobody was asked about: the closest one, or the one
   * that they chose instead. Null as soon as one of their goals has a question of its own. Then that one leads on, and
   * the page takes nothing for them.
   */
  closestFor(goalId) {
    const wish = this.#wishes().find(({ id }) => id === goalId);
    return wish && !this.#open().some((goal) => goal.question && !standsIn(goal)) ? this.#nearest(wish) : null;
  }

  /** They choose another of the closest questions. It takes the place of the one before for every goal that had that one. */
  takeInstead(before, questionId) {
    const wishes = this.#wishes().filter(({ id }) => this.closestFor(id) === before),
      isIn = this.#goals.some(({ question }) => question === before);
    for (const wish of wishes) wish.nearest = questionId;
    for (const wish of wishes) this.#takeOut(wish, before);
    if (isIn && wishes.length > 0) this.#putIn(wishes[0]);
    this.#changed("goals");
  }

  /** They say yes to all that was heard. From then on the closest questions are among their goals. */
  agree() {
    for (const goal of this.#open()) goal.state = "kept";
    for (const wish of this.#wishes()) if (this.closestFor(wish.id)) this.#putIn(wish);
    this.#changed("goals");
  }

  /** What they said that nobody was asked about, when a question among their goals is only the closest one to that. */
  standsFor(questionId) {
    const goal = this.#open().find(({ question }) => question === questionId);
    return goal && standsIn(goal)
      ? this.#wishes()
          .filter((wish) => wish.id === goal.from || this.#nearest(wish) === questionId)
          .map(({ quote }) => quote)
      : [];
  }

  // Two wishes can have the same closest question. It is counted once.
  #putIn(wish) {
    const question = this.#nearest(wish);
    if (!this.#goals.some((goal) => goal.question === question))
      this.#addGoal({ quote: null, question, by: "page", state: "kept", from: wish.id });
  }

  // The closest questions leave with their wish, or only one of them does. What is the closest one to another wish, too, stays for that.
  #takeOut(wish, only = null) {
    for (const goal of this.#goals.filter(
      (one) => standsIn(one) && one.from === wish.id && one.state !== "dropped" && (!only || one.question === only),
    )) {
      const other = this.#wishes().find((one) => one !== wish && this.#nearest(one) === goal.question);
      if (other) goal.from = other.id;
      else this.#goals = this.#goals.filter((one) => one !== goal);
    }
  }

  /**
   * The visitor taps a question. `from` is the goal nobody was asked about that this one
   * stands in for, `by` is "agent" when an agent did it for them. What an agent adds may be the closest
   * question to such a goal, too. It is always the question for the visitor's joint. Returns the goal.
   */
  add(questionId, { from = null, by = "tap" } = {}) {
    if (!this.questions.has(questionId)) throw new RangeError(`There is no question ${questionId}.`);
    if (!this.#joint) this.#useJoint(this.questions.get(questionId).joint);
    const question = this.finder.forJoint(questionId, this.#joint);
    if (!question) throw new RangeError(`Nobody with a new ${this.#joint} was asked about ${questionId}.`);
    const wish = this.#wishes().find(({ id }) =>
      from ? id === from : by === "agent" && this.closestFor(id) === question,
    );
    if (from && wish) wish.nearest = question;
    from ??= wish?.id ?? null;
    const known = this.#goals.find((goal) => goal.question === question);
    if (known) known.state = "kept";
    if (known && !from && by === "tap") delete known.from;
    const goal = known || this.#addGoal({ quote: null, question, by, state: "kept", from });
    this.#changed("goals");
    return { ...goal };
  }

  // --- Taps ------------------------------------------------------------------------

  /**
   * The taps still open, in asking order: for one question, or for every kept goal.
   * Returns [{ name, ask, answers: [{ value, label }], list?, note?, why }].
   */
  toAsk(questionId = null) {
    const wanted = questionId
      ? [this.questions.get(questionId)]
      : this.#goals
          .filter((goal) => goal.state === "kept" && goal.question)
          .map((goal) => this.questions.get(goal.question));
    const asks = [];
    for (const question of wanted) {
      if (!question.traits.includes("now")) continue;
      asks.push({
        name: `now:${question.id}`,
        ask: question.nowQuestion,
        answers: question.answers.map((label, level) => ({ value: question.levels[level], label })),
        why: `${WHY.now} ${STAYS}`,
      });
    }
    for (const trait of ASKING_ORDER) {
      if (!wanted.some((question) => question.traits.includes(trait))) continue;
      const { ask, answers, list: choices, note, bins } = this.catalogue.traits[trait];
      const values = bins.filter((bin) => bin !== "?" && Object.hasOwn(answers, bin));
      asks.push({
        name: trait,
        ask,
        answers: values.map((value) => ({ value, label: answers[value] })),
        ...(choices ? { list: [...choices] } : {}),
        ...(note ? { note } : {}),
        why: `${WHY[trait]} ${STAYS}`,
      });
    }
    return asks.filter((ask) => !this.#taps.has(ask.name));
  }

  #askNamed(name) {
    const [trait, questionId] = String(name).split(":");
    if (trait === "now") {
      const question = this.questions.get(questionId);
      return question?.nowQuestion ? question.levels : null;
    }
    const known = Object.hasOwn(this.catalogue.traits, trait) ? this.catalogue.traits[trait] : null;
    return known?.answers ? known.bins.filter((bin) => bin !== "?") : null;
  }

  tap(name, value) {
    const values = this.#askNamed(name);
    if (!values) throw new RangeError(`There is nothing to tap called ${name}.`);
    if (!values.includes(value)) throw new RangeError(`${value} is not an answer to ${name}.`);
    this.#taps.set(name, value);
    this.#forgetAnswers();
    this.#changed("taps");
  }

  /** Skips a question about the visitor. It is then left out of the match. */
  skip(name) {
    if (!this.#askNamed(name)) throw new RangeError(`There is nothing to skip called ${name}.`);
    this.#taps.set(name, null);
    this.#forgetAnswers();
    this.#changed("taps");
  }

  /** Opens a tap again, so that the visitor can change it. */
  untap(name) {
    this.#taps.delete(name);
    this.#forgetAnswers();
    this.#changed("taps");
  }

  /** What was tapped: a value, null when skipped, undefined when still open. For the page only. */
  tapped(name) {
    return this.#taps.get(name);
  }

  #forgetAnswers() {
    this.#answers.clear();
    this.#choices.clear();
  }

  // --- The answer ------------------------------------------------------------------

  // The visitor's own answers for one question, for the count that runs in this page.
  #aboutMe(question) {
    const me = {};
    for (const trait of question.traits) {
      const value = this.#taps.get(trait === "now" ? `now:${question.id}` : trait);
      if (value !== undefined && value !== null) me[trait] = value;
    }
    return me;
  }

  /**
   * Counts the people like the visitor for one question. Returns the Answer of
   * shared/count, or { missing: [names] } while taps are open. The count for everyone
   * (group "everyone") needs no taps. As long as some are open there is nobody like the
   * visitor in it, whatever they said at another goal: they may have gone on to "My mum is
   * 82. Can she still climb stairs?" Without a group it shows the one the visitor chose
   * last, or "like_me". onRegion hears from each region as it answers. `again` asks the
   * regions once more that did not. Without it nobody waits for them a second time.
   */
  async answer(questionId, { onRegion, group = null, again = false } = {}) {
    const question = this.questions.get(questionId);
    if (!question) throw new RangeError(`There is no question ${questionId}.`);
    const missing = this.toAsk(questionId).map((ask) => ask.name);
    if (missing.length && group !== "everyone") return { missing };
    if (!this.count) throw new Error("The desks' tables are not open yet. Please wait a moment and try again.");
    await this.count.table(questionId, { onRegion, again });
    const answer = this.count.answer(questionId, missing.length ? {} : this.#aboutMe(question));
    const choice = this.#choices.get(questionId),
      theirs = answer.steps[choice?.step];
    // A narrower group than ours stays while the same people are in it. When a region is missing, there are fewer, or none.
    const step =
      theirs && (choice.step <= answer.chosen || theirs.people === choice.people) ? choice.step : answer.chosen;
    const asked = group || choice?.group || "like_me";
    this.#answers.set(questionId, { answer, step, asked, group: step === "everyone" ? "everyone" : asked });
    this.#changed("answer");
    return answer;
  }

  /** Steps the group wider or narrower, or shows everyone. */
  choose(questionId, step) {
    const shown = this.#answers.get(questionId);
    if (!shown) throw new RangeError("Count this question first.");
    if (step === "everyone") Object.assign(shown, { group: "everyone", asked: "everyone" });
    else if (shown.answer.steps[step]) Object.assign(shown, { step, group: "like_me", asked: "like_me" });
    else throw new RangeError(`There is no step ${step}.`);
    this.#choices.set(questionId, {
      step: shown.step,
      group: shown.group,
      people: shown.answer.steps[shown.step]?.people,
    });
    this.#changed("answer");
  }

  /** The questions that were counted for the visitor. */
  counted() {
    return [...this.#answers.keys()].map((id) => this.questions.get(id));
  }

  /**
   * What is on stage for a question, or null: { answer, step, group, asked, tooFew }. group is
   * "like_me" or "everyone". asked is the group somebody asked for. The two differ when the visitor
   * said nothing about themselves, or when too few people started out like them. The latter is
   * tooFew. An agent may only know what was asked for.
   */
  shown(questionId) {
    const shown = this.#answers.get(questionId);
    return shown
      ? { ...shown, tooFew: shown.asked === "like_me" && shown.step === "everyone" && shown.answer.steps.length > 0 }
      : null;
  }

  /**
   * What the headline of the group on stage leaves out: { partly?, rest, better?, same?, worse? }.
   * partly are those who came close, rest is everybody else. The last three compare each answer with
   * the same person's before the operation. Each is { people, of100 }. For the page only.
   */
  beyond(questionId) {
    const { answer, step } = this.#answers.get(questionId);
    const mine = answer.steps[step] ?? answer.everyone;
    const beyond = Object.fromEntries(
      mine.others.map((others, i) => [i === mine.others.length - 1 ? "rest" : "partly", others]),
    );
    const change = this.#changeIn(questionId, mine);
    if (change)
      Object.entries(change).forEach(([what, some]) => {
        beyond[what] = some;
      });
    return beyond;
  }

  // The count starts from the visitor's answers. With those of a wider group only, it is about that group.
  #changeIn(questionId, { match, people }) {
    const { steps, chosen, everyone } = this.count.answer(questionId, match);
    if ((steps[chosen] ?? everyone).people !== people) return null;
    const change = this.count.change(questionId, match);
    if (!change?.people) return null;
    const names = ["better", "same", "worse"];
    const hundred = outOfHundred(
      names.map((what) => change[what]),
      [0],
      [[1], [2]],
    );
    return Object.fromEntries(names.map((what, i) => [what, { people: change[what], of100: hundred[i] }]));
  }

  /** Loads what counts a figure again for other people (compare/), and what it says in the visitor's language. */
  async compared() {
    const { Comparison } = await import("./compare/comparison.js");
    this.comparison ??= new Comparison(this);
    await this.comparison.learn(this.finder.language);
    return this.comparison;
  }

  /** The numbers behind the references, for the guard. For the page only. */
  numbers() {
    const { language } = this.finder;
    const numbers = {};
    const put = (ref, step) => {
      numbers[ref] = inHundred(step, language);
    };
    for (const [id, everyone] of this.#everyones) {
      put(`everyone:${id}`, everyone);
      everyone.others.forEach(({ of100 }, i, { length }) =>
        put(`everyone:${id}:${i === length - 1 ? "rest" : "partly"}`, { share: of100 / 100 }),
      );
    }
    for (const { ref, figure, usual } of this.figures) {
      if (figure) put(ref, { share: figure.of100 / 100 });
      if (usual)
        Object.assign(numbers, {
          [`${ref}:usual`]: inHundred({ share: usual.usual / 100 }, language),
          [`${ref}:low`]: String(usual.low),
          [`${ref}:high`]: String(usual.high),
        });
    }
    for (const [id, { answer, step }] of this.#answers) {
      if (!answer.everyone.people) continue; // no region could be reached
      const mine = answer.steps[step] ?? answer.everyone;
      put(`count:${id}`, mine);
      put(`everyone:${id}`, answer.everyone);
      numbers[`people:${id}`] = howMany(mine, language);
      for (const [what, { of100 }] of Object.entries(this.beyond(id))) put(`${what}:${id}`, { share: of100 / 100 });
    }
    for (const [ref, step] of this.comparison?.figures(this.#everyones) ?? []) put(ref, step);
    return numbers;
  }

  // --- Cards and the hospital --------------------------------------------------------

  /** The cards on the page: [{ ref, goal, title, says, ... }]. */
  get cards() {
    return [...this.#cards.values()]
      .filter(Boolean)
      .map((card) => ({ ...card, goal: this.#goalFor(card.goals)?.id ?? null }));
  }

  /** The goal that a card or a figure for some questions belongs to. One that was left out only when no other does. */
  #goalFor(ids) {
    const isIts = ({ question }) => question && list(ids).includes(question);
    return this.#open().find(isIts) ?? this.#goals.find(isIts);
  }

  /** Fetches cards from the desks that own them. Those of one desk come together, and no desk waits for the other. Returns { shown, refused }. */
  async showCards(refs) {
    const wanted = [...new Set(list(refs).map((raw) => readReference(raw)?.ref ?? String(raw)))];
    const wereHere = new Set(wanted.filter((ref) => this.#cards.has(ref))); // some of them only before a reload
    for (const ref of wanted) if (!wereHere.has(ref)) this.#cards.set(ref, null); // each has its place already, so it comes once, however many ask for it
    await Promise.all(
      [...new Set(wanted.map(deskOf))].map((desk) =>
        this.#bringCards(
          desk,
          wanted.filter((ref) => deskOf(ref) === desk),
          wereHere,
        ),
      ),
    );
    const isHere = (ref) => Boolean(this.#cards.get(ref));
    return {
      shown: wanted.filter(isHere),
      refused: wanted.filter((ref) => !isHere(ref)).map((ref) => ({ ref, why: "The desk has no such card." })),
    };
  }

  async #bringCards(desk, refs, wereHere) {
    const coming = refs.map((ref) => this.#cards.get(ref) ?? this.partners?.card(ref).catch(() => undefined)); // null when its desk has no such card
    const translated = this.#translate([desk]),
      cards = await Promise.all(coming);
    // So they are in the visitor's language from their first moment on the page. But signs that need a call wait for
    // nothing. The page can say those by itself.
    if (cards.some(Boolean) && !cards.some((card) => card?.when === "urgent")) await forAMoment(translated);
    let isNew = false;
    for (const [i, ref] of refs.entries()) {
      if (this.#cards.get(ref)) continue;
      if (cards[i]) this.#cards.set(ref, { ...cards[i], ref });
      else if (cards[i] === null || !wereHere.has(ref)) this.#cards.delete(ref);
      isNew ||= Boolean(cards[i]);
    }
    if (isNew) this.#changed("cards");
  }

  /**
   * Learns what the cards of these desks say in the languages of the page and of the guide. Nobody is asked for that who
   * hasn't been asked for a card. It is over when all of it is here or can't be had. Then nobody asks again before the next
   * answer. What comes late is a change of its own, because the cards stand there in English by then.
   */
  async #translate(desks) {
    const codes = [...new Set([this.#spoken?.code, this.finder.language])].filter(Boolean);
    await Promise.all(
      codes.flatMap((code) =>
        desks.map(async (desk) => {
          const lines = await this.partners?.translated(desk, code).catch(() => null),
            known = this.#translations.get(code) ?? {};
          if (!lines || Object.keys(lines).every((text) => Object.hasOwn(known, text))) return;
          this.#translations.set(code, { ...known, ...lines });
          if (this.#spoken?.code !== code) return;
          Object.assign(this.#spoken.sentences, lines);
          if (this.cards.some((card) => card.desk === desk)) this.#changed("translation");
        }),
      ),
    );
  }

  /** What a sentence on a card is in the guide's language, or undefined while there is nothing for it. */
  translationOf(sentence) {
    const { language } = this.finder;
    return (language === this.#spoken?.code ? this.#spoken.sentences : this.#translations.get(language))?.[sentence];
  }

  /**
   * What CiteGuard, another team's website, has said about a study, by its link: { isWithdrawn, … } as in
   * shared/agents/withdrawn.js. Undefined as long as nobody has asked, or got an answer.
   */
  saidOf(url) {
    return this.#studies.get(url);
  }

  /** CiteGuard has answered: [[link, what it said]]. */
  learnOf(studies) {
    for (const [url, said] of studies) this.#studies.set(url, said);
    this.#changed("studies");
    if (this.sheet) this.#layOut();
  }

  /** Those of the studies behind some cards that have been withdrawn. */
  withdrawnBehind(cards) {
    return studiesBehind(cards).filter(({ url }) => this.saidOf(url)?.isWithdrawn);
  }

  /** Whether one of the studies behind a card has been withdrawn. Then nobody should rely on it. */
  isWithdrawn(card) {
    return this.withdrawnBehind([card]).length > 0;
  }

  /** The hospital the visitor picked: { code, name, town, url }, or null. */
  get hospital() {
    const hospital = this.#code && this.partners?.hospital(this.#code);
    return hospital ? { ...hospital } : null;
  }

  setHospital(code) {
    if (code !== null && !this.partners?.hospital(code)) throw new RangeError(`There is no desk for ${code}.`);
    this.#code = code;
    for (const ref of [...this.#figures.keys()]) if (readReference(ref)?.code !== code) this.#figures.delete(ref);
    this.#changed("hospital");
  }

  /**
   * What the chosen hospital's desk said: what Count.own returns, with ref and question, and
   *   usual    what would be usual for its people, and what chance alone can do: { usual, low, high,
   *            where, maybeTheForm? } as in sayChance of shared/count/say-chance.js. Its figure
   *            should not stand without this. Null when it could not be read, or when this hospital
   *            is not compared
   *   england  the group of everyone in all regions: { people, share, leftOut, ... }, for a hospital
   *            without a figure. leftOut are the names of the regions that are not in it. Null when no
   *            region can be reached
   * figure is null when too few people answered there.
   */
  get figures() {
    return [...this.#figures.values()].filter(Boolean).map((figure) => ({ ...figure }));
  }

  /**
   * Fetches one figure of the chosen hospital, such as "RRF:knee-kneel", and shows it.
   * Null when the reference is not one of that hospital's, or when they have said meanwhile that it is
   * another one. A desk that could not be read comes back with ok: false and is not shown.
   */
  async showHospital(ref) {
    const reference = readReference(ref);
    if (reference?.kind !== "hospital" || reference.code !== this.#code || !this.questions.has(reference.question))
      return null;
    const known = this.#figures.get(reference.ref);
    if (known) return { ...known };
    const { code, question } = reference;
    const isStill = since(() => this.#code);
    const [own, usual, england] = await Promise.all([
      this.partners.figure(code, question),
      this.partners.usual(code, question),
      this.#everyone(question),
    ]);
    if (!isStill()) return null;
    const figure = { ...own, usual: own.figure ? usual : null, england, ref: reference.ref, question };
    if (own.ok) {
      this.#figures.set(figure.ref, figure);
      this.#changed("figures");
    }
    return { ...figure };
  }

  /** Counts everybody's answers to some questions, for the references [everyone:...]. Returns whether all could be counted. */
  async countEveryone(ids) {
    return (await Promise.all(ids.map((id) => this.#everyone(id, { again: true })))).every(Boolean);
  }

  // What lacks a region has to do for now, and with `again` that region is asked once more.
  async #everyone(questionId, { again = false } = {}) {
    const known = this.#everyones.get(questionId) ?? null;
    if (known && !(again && known.leftOut.length)) return known;
    try {
      await this.count.table(questionId, { again });
      const { everyone, regions } = this.count.answer(questionId);
      if (!everyone.people) return known;
      const all = { ...everyone, leftOut: namesOf(regions) },
        shown = this.#answers.get(questionId);
      this.#everyones.set(questionId, all);
      // A region has come in since. All figures of a question on the page are about the same people, so the one on the stage is counted again.
      if (shown && String(namesOf(shown.answer.regions)) !== String(all.leftOut))
        await this.answer(questionId, { group: shown.asked });
      return all;
    } catch {
      return known; // the page says what it can without it
    }
  }

  /** The names of the regions that are not in everybody's figures for some questions, as numbers() has them. */
  leftOutOf(ids) {
    const inAnswer = (id) => {
      const answer = this.#answers.get(id)?.answer;
      return answer?.everyone.people && namesOf(answer.regions);
    };
    return [...new Set(ids.flatMap((id) => inAnswer(id) || this.#everyones.get(id)?.leftOut || []))];
  }

  /**
   * Whether a question can be counted for each age. The file with the ages has all regions in it. So while one of them is
   * left out of the figure on the page, there are none: they would be about other people.
   */
  hasAges(id) {
    return this.leftOutOf([id]).length === 0;
  }

  /** Every card and figure the page can show, for the guard. */
  references() {
    return [...this.cards, ...this.figures].map(({ ref }) => ref);
  }

  // --- The sheet -------------------------------------------------------------------

  // Not on the sheet: what belongs to a goal that was left out, and what is about the other joint only.
  #isWanted(ids) {
    const goal = this.#goalFor(ids);
    if (goal) return goal.state !== "dropped";
    return !ids.length || !this.#joint || ids.some((id) => this.questions.get(id)?.joint === this.#joint);
  }

  // The cards that have a question for the sheet.
  #asking() {
    return this.cards.filter(
      ({ joints, goals, ask }) => ask && (!this.#joint || joints.includes(this.#joint)) && this.#isWanted(list(goals)),
    );
  }

  /** Those of them whose question is not on it, because a study behind them has been withdrawn. */
  get takenOff() {
    return this.#asking().filter((card) => this.isWithdrawn(card));
  }

  #ready() {
    const cards = this.#asking().filter((card) => !this.isWithdrawn(card)),
      figures = this.figures.filter(({ question }) => this.#isWanted([question]));
    return readyQuestions({ goals: this.#open(), cards, figures, finder: this.finder, told: this.text });
  }

  /**
   * The lines an agent writes the sheet from, chosen by js/sheet-questions.js:
   * [{ id, kind, goal, about, asked, ask }]. ask is a question in English that fits without any AI.
   */
  material() {
    this.#isStillAsked = since(() => this.#joint);
    return pickQuestions(this.#ready(), this.#open(), this.#paper.wishes).questions;
  }

  /**
   * Takes the questions an agent wrote for the appointment, one for each source.
   * Returns { accepted: [{ ask, askEn, source, goal }], refused: [{ ask, why }] }.
   */
  async writeSheet(proposal = {}) {
    const [{ guard }] = await Promise.all([import("../guard/guard.js"), learnCards()]); // an agent writes it, so the guard is here by now
    if (!this.#isStillAsked())
      return {
        accepted: [],
        refused: [{ ask: "", why: `The visitor has said meanwhile that it is their ${this.#joint}.` }],
      };
    const result = this.#paper.write(proposal, this.#ready(), {
      typed: this.text,
      theirs: this.finder.language,
      guard,
      finder: this.finder,
    });
    if (result.accepted.length) this.#layOut();
    return result;
  }

  /**
   * Brings the sheet up to date with the goals and cards on the page, without AI. What an
   * agent wrote and what the visitor added or took off stays.
   */
  draftSheet() {
    this.#layOut();
  }

  /** The visitor puts one of `sheet.more` on the sheet, by its id. */
  addToSheet(id) {
    this.#paper.wish(id, true);
    this.#layOut();
  }

  /** A card has come for an answer of the visitor's, so its question belongs on the sheet, unless they have taken it off there. */
  bringToSheet(id) {
    if (!this.#paper.wishes.has(id)) this.#paper.wish(id, true);
  }

  /** The visitor takes one of `sheet.questions` off the sheet, by its id. It goes to `sheet.more`. */
  takeOffSheet(id) {
    this.#paper.wish(id, false);
    this.#layOut();
  }

  /**
   * The page speaks another language now (ui/translate.js), or English again without one. Until the
   * visitor has written something, so does the guide.
   */
  async speak(language = null) {
    if (language) await learn(language.code);
    if (!this.words.length) this.finder.language = language?.code ?? null;
    this.#spoken = language;
    if (language) Object.assign(language.sentences ?? {}, this.#translations.get(language.code));
    this.#translate([...new Set([...this.#cards.keys()].map(deskOf))]); // the page turns now, and its cards after it
    if (this.sheet) this.#layOut();
  }

  #layOut() {
    this.sheet = this.#paper.layOut(this.#ready(), this.#open(), this.#spoken);
    this.#changed("sheet");
  }

  // --- The stage --------------------------------------------------------------------

  /** Moves the page to a scene, and to a question when one is given. */
  go(scene, questionId = null) {
    if (!SCENES.includes(scene)) throw new RangeError(`There is no scene ${scene}.`);
    if (questionId && !this.questions.has(questionId)) throw new RangeError(`There is no question ${questionId}.`);
    this.scene = scene;
    if (questionId) this.question = questionId;
    this.#changed("scene");
  }

  // --- Over a reload -----------------------------------------------------------------

  /** The whole visit as plain data. It holds the taps, so it may only be kept in this browser. */
  snapshot() {
    return {
      words: [...this.words],
      joint: this.#joint,
      jointByTap: this.#jointByTap,
      goals: this.#goals.map((goal) => ({ ...goal })), // also those that wait for their joint
      taps: [...this.#taps],
      choices: [...this.#choices],
      cards: [...this.#cards.keys()],
      hospital: this.#code,
      figures: [...this.#figures.keys()],
      studies: [...this.#studies],
      sheet: this.sheet && this.#paper.snapshot(),
      scene: this.scene,
      question: this.question,
    };
  }

  /**
   * Puts a snapshot back, at once. Cards and figures are fetched and checked again, when the partners are
   * there. What can't be had now keeps its place, so that one reload without a desk forgets nothing.
   * Returns `restored`.
   */
  restore({
    words = [],
    joint = null,
    jointByTap = false,
    goals = [],
    taps = [],
    choices = [],
    cards = [],
    hospital = null,
    figures = [],
    studies = [],
    sheet = null,
    scene = "arrive",
    question = null,
  }) {
    this.words = [...words];
    this.words.forEach((typed) => this.finder.hear(typed));
    this.#joint = joint;
    this.#jointByTap = jointByTap;
    this.#goals = goals
      .filter((goal) => !goal.question || this.questions.has(goal.question))
      .map((goal) => ({ ...goal, closest: [...goal.closest] }));
    this.#nextGoal = 1 + Math.max(0, ...this.#goals.map((goal) => Number(goal.id.slice(1))));
    this.#taps = new Map(taps.filter(([name, value]) => value === null || this.#askNamed(name)?.includes(value)));
    this.#answers.clear();
    this.#choices = new Map(choices);
    this.#cards = new Map(cards.map((ref) => [ref, null]));
    this.#figures = new Map(figures.map((ref) => [ref, null]));
    this.#studies = new Map(studies);
    this.#code = hospital;
    this.#paper = new Paper(sheet ?? {});
    this.sheet = null;
    if (sheet) this.#layOut();
    this.scene = SCENES.includes(scene) ? scene : "arrive";
    this.question = this.questions.has(question) ? question : null;
    for (const what of ["words", "goals", "taps", "hospital", "scene"]) this.#changed(what);
    this.#bringBack();
    // The questions on the sheet go by what the visitor wrote, too, and that can only be read with the words of its language.
    if (words.length || sheet)
      this.restored = Promise.all([
        this.restored,
        sheet && learn(sheet.language),
        words.length && this.finder.learn(this.text),
      ]).then(() => {
        if (this.sheet) this.#layOut();
      });
    return this.restored;
  }

  /** Settles when what was on the page before a reload is there again, or can't be had. */
  restored = Promise.resolve();

  #bringBack() {
    const missing = (places) => [...places].filter(([, there]) => !there).map(([ref]) => ref);
    const cards = missing(this.#cards),
      figures = missing(this.#figures);
    if (!this.partners || !(cards.length + figures.length)) return;
    this.restored = Promise.all([
      this.showCards(cards),
      ...figures.map((ref) => this.showHospital(ref).catch(() => null)),
    ]).then(() => {
      if (this.sheet) this.#layOut();
    }); // now with the questions from the cards
  }

  /** What an agent may know about the page. No tap shows in it, not even the hospital, and no count. */
  describe() {
    return {
      scene: this.scene,
      joint: this.#joint || "not said yet",
      question: this.question,
      goals: this.#open().map((goal) => ({
        id: goal.id,
        quote: goal.quote,
        question: goal.question,
        ...(goal.question ? {} : { never_asked: true, closest: goal.closest }),
        ...(standsIn(goal) && { only_closest_to: goal.from }),
        state: goal.state,
      })),
      cards: this.cards.map((card) => ({ ref: card.ref, title: card.title })),
      sheet: this.sheet ? "written" : "not written",
    };
  }
}
