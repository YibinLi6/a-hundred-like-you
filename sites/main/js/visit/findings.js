// Puts what was found in the visitor's words on the list of goals: what an agent proposes, or what the key words find.

import { clauseAt, findExact, fold } from "../../agents/quotes.js";
import { neverDid, readFinding } from "../proposal.js";
import { sentencesIn } from "../sentences.js";
import { standsIn } from "./goals.js";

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

const list = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);

const overlap = (one, other) => {
  const [a, b] = [one, other].map((quote) => fold(quote || "").text);
  return a !== "" && b !== "" && (a.includes(b) || b.includes(a));
};

/** Whether two quotes share some words of a text: "get down on the floor and up again", "up again with my little grandson". */
function meet(one, other, text) {
  const [a, b] = [one, other].map((quote) => findExact(quote || "", text));
  return Boolean(a && b) && a.start < b.end && b.start < a.end;
}

// Once a goal is kept, no story about the other joint brings one: "My husband had his hip done and he is dancing again."
function goalsIn(words, { finder, goals: { hasKept }, joint }) {
  const { goals, unasked } = finder.match(hasKept ? finder.withoutTheOther(words, joint) : words, joint);
  const isAbout = POINTS_TO_THEM.test(fold(words).text) || /它/.test(words);
  return {
    goals: goals.filter(({ quote }) => isAbout || !ONLY_HAS_STAIRS.test(fold(quote).text)),
    unasked: unasked.filter(({ quote }) => !neverDid(finder, quote, words)),
  };
}

/** Why a goal is refused once another joint has been settled. */
export const NOT_THIS_JOINT = "That is about their other joint. This visit isn't.";

/** The joint of the first question that an agent proposes, or null. */
function jointOf(goals, finder) {
  for (const item of list(goals)) {
    const [id] = finder.idsIn(item?.question);
    if (id) return finder.byId.get(id).joint;
  }
  return null;
}

export class Findings {
  #finder;
  #goals;
  #text;
  #read;
  #found;

  /**
   * :param finder: the Words of the visit
   * :param goals: the Goals of goals.js
   * :param text: returns all that the visitor typed
   * :param read: called with what the page made of a proposal, or of the visitor's own words: { goals, refused, by: "agent"|"words" }
   * :param found: called with the goals that are on the list now
   */
  constructor({ finder, goals, text, read, found }) {
    this.#finder = finder;
    this.#goals = goals;
    this.#text = text;
    this.#read = read;
    this.#found = found;
  }

  /**
   * Takes what the goal finder proposes, repaired by ../proposal.js. A card always shows
   * words the visitor typed.
   *
   * Returns { accepted: [goal], refused: [{ quote, why }], fellBack }.
   * fellBack is true when nothing was usable and the key words were used instead.
   *
   * :param joint: the one that it proposes, or null
   * :param words: those that it has read. What it overlooked in them is added
   */
  propose({ joint, goals, unasked, words }) {
    const visit = this.#readFor(this.#goals.joint || joint || jointOf(goals, this.#finder) || "knee"),
      proposal = new Proposal(visit, words);
    for (const item of list(goals)) proposal.read(item, true);
    for (const item of list(unasked)) proposal.read(item, false);
    proposal.joinTheSame();
    if (proposal.accepted.size && visit.finder.knowsLanguage) proposal.addOverlooked(words);
    const { accepted, refused } = proposal;
    this.#tell(accepted, refused, "agent");
    if (accepted.size) return { accepted: this.#show(accepted), refused, fellBack: false };
    const byWords = this.byWords(words);
    return {
      accepted: byWords.accepted,
      refused: [...refused, ...byWords.refused],
      fellBack: byWords.accepted.length > 0,
    };
  }

  /**
   * Finds goals by key words, without AI: well in English, the plain cases in nine more
   * languages. Returns { accepted, refused, understood, why, say } where why is "language" or "no-match"
   * and say is a sentence for the visitor when nothing was understood.
   */
  byWords(words) {
    const visit = this.#readFor(this.#goals.joint || "knee"),
      { finder, text } = visit;
    const { goals, unasked } = goalsIn(words, visit);
    const accepted = new Map(),
      refused = [];
    // "How many people die?" is no wish. It gets its answer from route/known-answer.js.
    for (const finding of [...goals, ...unasked.filter(({ quote }) => !finder.asksAboutDying(quote))]) {
      const { goal, why } = this.#goals.take({ ...finding, by: "words" }, text);
      if (goal) accepted.set(goal.id, goal);
      else refused.push({ quote: finding.quote, why });
    }
    this.#tell(accepted, [], "words");
    if (accepted.size) return { accepted: this.#show(accepted), refused, understood: true, why: null, say: null };
    const why = finder.knowsLanguage ? "no-match" : "language";
    const say =
      why === "language"
        ? "Without an AI this page can't read that language. Please tap what matters to you."
        : sentencesIn(finder.language).noGoal;
    return { accepted: [], refused, understood: false, why, say };
  }

  #readFor(joint) {
    return { finder: this.#finder, goals: this.#goals, joint, text: this.#text() };
  }

  #tell(goals, refused, by) {
    if (!goals.size && !refused.length) return;
    this.#read({ goals: [...goals.values()].map(({ id, quote, question }) => ({ id, quote, question })), refused, by });
  }

  #show(goals) {
    const found = [...goals.values()];
    this.#found(found);
    return found.map((goal) => ({ ...goal, closest: [...goal.closest] }));
  }
}

// What an agent proposes for one message. `visit` is { finder, goals, joint, text }.
class Proposal {
  accepted = new Map();
  refused = [];
  #uncertain = new Set(); // goals that may only be another way to say one of the others
  #visit;
  #words;

  constructor(visit, words = "") {
    this.#visit = visit;
    this.#words = words;
  }

  /** Once a goal is kept, "My hip hurts at night, too" is no goal for the knee. "My hip is fine, but I can't kneel" still has one. */
  #isOfTheOther(quote) {
    const { finder, goals, joint } = this.#visit,
      start = goals.hasKept ? findExact(quote, this.#words)?.start : undefined;
    return start !== undefined && ![joint, null].includes(finder.jointIn(clauseAt(this.#words, start)?.text ?? quote));
  }

  /** :param asked: whether the agent says that people were asked about it */
  read(item, asked) {
    const { finder, joint, text } = this.#visit,
      quote = String(item?.quote ?? "");
    const field = asked ? item?.question : item?.closest;
    const { findings, why } = readFinding(finder, { quote, field: list(field).join("; "), asked, joint, text });
    for (const finding of findings) {
      if (this.#isOfTheOther(finding.quote)) {
        this.refused.push({ quote: finding.quote, why: NOT_THIS_JOINT });
        continue;
      }
      const goal = this.#take(finding);
      if (goal && !goal.question && (asked || finder.knowsLanguage) && !finder.neverAsked(goal.quote, joint))
        this.#uncertain.add(goal);
    }
    if (why) this.refused.push({ quote, why });
  }

  #take(finding) {
    const { finder, goals, joint, text } = this.#visit;
    // Said once as a goal, a quote is not also something nobody was asked about.
    const said =
      !finding.question &&
      !finder.neverAsked(finding.quote, joint) &&
      [...this.accepted.values()].some(
        ({ question, quote }) =>
          question && (overlap(quote, finding.quote) || meet(quote, finding.quote, this.#words || text)),
      );
    if (said) return null;
    const { goal, why } = goals.take({ ...finding, by: finding.by || "agent" }, text);
    if (goal) this.accepted.set(goal.id, goal);
    else this.refused.push({ quote: finding.quote, why });
    return goal;
  }

  /** Two quotes for one question: the plain one stands for both. */
  joinTheSame() {
    const { goals } = this.#visit,
      isThere = (id) => goals.all.some((other) => other.question === id && !standsIn(other));
    for (const goal of this.#uncertain) {
      if (!goal.closest.length || !goal.closest.every(isThere)) continue;
      this.accepted.delete(goal.id);
      goals.remove(goal);
    }
  }

  /**
   * What a small model overlooked. It has read the words it quotes, so there ours add only what leaves no doubt. For
   * the rest of the message they count as they do without an AI.
   */
  addOverlooked(words) {
    const { finder, goals, joint } = this.#visit,
      found = goalsIn(words, this.#visit);
    const isRead = (stretch) => goals.all.some(({ quote }) => overlap(quote, stretch));
    for (const { question, quote, strong } of found.goals) {
      if (goals.all.some((goal) => goal.question === question && !standsIn(goal))) continue;
      // "Nobody was asked about that. The closest question is …" It is that question, if the whole clause says so.
      const nearly = goals.all.find((goal) => goal.closest.includes(question) && overlap(goal.quote, quote));
      if (nearly && !finder.neverAsked(nearly.quote, joint)) {
        goals.takeOut(nearly);
        Object.assign(nearly, { quote, question, closest: [] });
      } else if (!nearly && (strong || !isRead(quote))) this.#take({ quote, question, by: "words" });
    }
    for (const { quote, closest } of found.unasked)
      if (!finder.asksAboutDying(quote) && !isRead(quote)) this.#take({ quote, closest, by: "words" });
  }
}
