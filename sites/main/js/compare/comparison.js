// The figure on the page, counted again for other people while the visitor looks: for women and men, for each age, for
// everybody who has one thing in common with them. Nobody is asked for that. The tables of all the desks are here
// already.
//
// The page loads this when somebody wants it. The guide has it as its tool `compare` (../actions.js), and asks for it
// by itself when the visitor's words are plain (asks.js). What it says is the same for every visitor, whatever they
// tapped. Why their figure is lower than everyone's depends on their own answers, so only the page says that: see
// withTheTaps().

import { OTHER_PEOPLE } from "../action-list.js";
import { joined } from "../../agents/caption.js";
import { sentencesIn } from "../sentences.js";
import { since } from "../since.js";
import { comparisonIn, learn as learnAsks } from "./asks.js";
import { AGE, apart, GROUPS, Groups, WHY } from "./groups.js";
import { learn, sentencesOn } from "./sentences.js";
import { toldAge } from "./told-age.js";

const UNASKED = "unasked";

export class Comparison {
  #visit;
  #groups;
  #said = new Map(); // what an AI may read > a function that gives the same for the page alone
  #open = null;
  #read = { words: null, asked: null }; // what was read last. A turn asks for it several times

  constructor(visit) {
    this.#visit = visit;
    this.#groups = new Groups(visit);
  }

  /** Loads how people ask for others in a language, and what is said about them, if there is anything: "es" or null. */
  learn(code) {
    return Promise.all([learn(code), learnAsks(code)]);
  }

  /**
   * What the page shows side by side, or null: { question, by, value, match, ofAll }. `by` is "why" or one of FACTS in groups.js,
   * and `value` the one of its groups that somebody has named: "And for men?" match is somebody who has several things in common,
   * and ofAll tells that the groups are of everybody, not only of those who are like the visitor otherwise.
   */
  get open() {
    return this.#open && { ...this.#open };
  }

  /** Shows the figure of a question by something else, or nothing any more. `byGuide` tells that the visitor didn't tap on it. */
  show(open, { byGuide = false } = {}) {
    this.#open = open;
    this.#visit.emit("change", { what: "comparison", byGuide });
  }

  /** The row of the group that somebody has named, or null. Ages have none: they are counted from another file. */
  get named() {
    const { question, by, value, match } = this.#open ?? {};
    if (!match && (value === undefined || by === AGE)) return null;
    const isNamed = match
      ? (row) =>
          Object.keys(match).length === Object.keys(row.match).length &&
          Object.entries(match).every(([fact, one]) => row.match[fact] === one)
      : (row) => row.match[by] === value;
    return this.rows(this.#visit.questions.get(question), this.#open).findLast(isNamed) ?? null;
  }

  /** The rows for the page, as Groups.rows has them. */
  rows(question, what) {
    return this.#groups.rows(question, what, this.#visit.shown(question.id));
  }

  /** Whether the page can count a question by a fact, as Groups.canCount says it. */
  canCount(question, fact) {
    return this.#groups.canCount(question, fact);
  }

  /** What somebody wants to have compared, as asks.js tells it, or null. */
  asked(words) {
    const { finder, words: messages } = this.#visit,
      { language } = finder,
      told = toldAge(words, messages);
    if (this.#read.words !== words || this.#read.language !== language || this.#read.told !== told) {
      const asked = comparisonIn(words, language, told),
        isElsewhere = asked?.nextTo && !asked.few && finder.topicsIn(asked.nextTo).length > 0; // "It's swollen. Why?"
      this.#read = { words, language, told, asked: isElsewhere ? null : asked };
    }
    return this.#read.asked;
  }

  #sentences(question) {
    return sentencesOn(question, this.#visit.finder.language, { hasAges: this.canCount(question, AGE) });
  }

  // A sentence for the visitor. What an AI reads is `said`, and what the page says in its place is `forPage`.
  #tell(said, forPage) {
    this.#said.set(said, forPage);
    return said;
  }

  /** For somebody who has lost hope. The figure of their question is on the page. */
  hopeFor(question) {
    const say = this.#sentences(question),
      { id } = question;
    return this.#tell(say.hope(), () =>
      this.#visit.shown(id)?.step === "everyone" ? say.hope("everyone") : say.hope(),
    );
  }

  /**
   * Counts a figure again and says what came out.
   *
   * :param question: the question of the catalogue. Its table is here
   * :param asked: as asks.js tells it. namesIt tells whether they named the question, too: "What about sleep for men?"
   * :return: the sentence, or null when nobody can be compared, because the desks can't be read
   */
  async tell(question, { namesIt = false, ...asked }) {
    const say = this.#sentences(question);
    if (asked.by === UNASKED) return say.notTold(asked.value);
    if (this.#isOfAnother(question, asked)) {
      const { onePerson, forAnother } = sentencesIn(this.#visit.finder.language);
      return joined([onePerson, forAnother]);
    }
    const { missing, held } = this.#heldOf(question, asked);
    if (!missing) return this.#tellAll(question, asked);
    const first = missing === AGE ? say.noAges : say.notBy(missing);
    if (!held)
      return namesIt && question.traits.length
        ? joined([
            first,
            sentencesIn(this.#visit.finder.language).figureOf(
              question,
              this.#visit.shown(question.id)?.asked ?? "everyone",
            ),
          ])
        : first;
    const rest = await this.#tellAll(question, held);
    return rest && this.#tell(joined([first, rest]), () => joined([first, this.withTheTaps(rest)]));
  }

  /**
   * "And what about Dad?" Where a figure can be split into women and men, that asks for the men. But not where it can't, nor
   * when they have told that Dad needs something else than Mum. Whoever asks for their mother and says "for my mum" once
   * more doesn't mean another one.
   */
  #isOfAnother(question, { isPartner = false }) {
    if (!isPartner) return false;
    const { finder, words, text } = this.#visit,
      last = words.at(-1) ?? "";
    if (finder.openly?.hasToldOf(last, text)) return true;
    return !this.canCount(question, "sex") && !finder.openly?.asksForTheSame(last, words.slice(0, -1).join("\n"));
  }

  /** The first thing that a question can't be counted by, or null, and what is left of `asked` without it, or null. */
  #heldOf(question, asked) {
    const told = Object.entries(asked.match ?? { [asked.by]: asked.value ?? null }),
      held = told.filter(([fact]) => this.canCount(question, fact));
    const [missing] = told.find((one) => !held.includes(one)) ?? [];
    if (!missing) return { missing: null, held: asked };
    return {
      missing,
      held: held.length
        ? { ...asked, by: held[0][0], value: held[0][1], match: held.length > 1 ? Object.fromEntries(held) : null }
        : null,
    };
  }

  async #tellAll(
    question,
    { by, value = null, match = null, few = false, isPlain = false, ending = null, before = null },
  ) {
    const { id } = question,
      say = this.#sentences(question),
      groups = this.#groups,
      { everyone } = this.#visit.count.answer(id);
    const shown = () => this.#visit.shown(id),
      mine = () => shown()?.answer.steps[shown().step] ?? null;
    if (match && say.canName) {
      const { [AGE]: age, ...told } = match;
      if (age && !(await groups.learnAges(question, { match: told }))) return null;
      const name = groups.name(question, match),
        step = groups.whole(question, match),
        how = { ending, before, away: step && apart([step, everyone], { isPart: true }) };
      return this.#tell(say.group(match, name, how), () => say.group(match, name, { ...how, isFew: !step }));
    }
    if (isPlain) return sentencesIn(this.#visit.finder.language).comparisonOf(question);
    if (by === WHY) {
      const first = few ? say.more() : "",
        whole = (why) => [first, why].filter(Boolean).join(" ");
      return this.#tell(whole(say.why()), () => whole(say.why(shown() && groups.explain(question, shown()))));
    }
    if (by === AGE && !(await groups.learnAges(question, mine()))) return null;
    const ends = groups.ends(question, by, value),
      isNamed = ends.length > 0 && ends[0] === value;
    if (!ends.length) return null;
    const stepOf = (one) => groups.everybody(question, by, one),
      all = Object.keys(GROUPS[by]).map(stepOf),
      hasAll = all.every(Boolean);
    const told = by === AGE && !isNamed && hasAll ? all : ends.map(stepOf);
    // Two groups can lie close together while two others don't. Then these two alone would sound as if the fact made no difference
    const isFar = !isNamed && !apart(all.filter(Boolean));
    const away = isFar ? null : told.length > 1 ? apart(told) : apart([...told, everyone], { isPart: true });
    const how = { ends, isNamed, hasAll, ending, before, away };
    return this.#tell(say.by(by, how), () =>
      say.by(by, { ...how, likeYou: this.#alike(question, by, isNamed ? value : null) }),
    );
  }

  /**
   * Whether the people who are like the visitor otherwise can be told apart by a fact: null, or { away }, how far their
   * figures lie apart, as apart() in groups.js says it. `value` is the group that somebody has named, and an age is held
   * against all people like them. How it was before the operation is told of everybody: there are few people who are like
   * somebody in all but that.
   */
  #alike(question, by, value) {
    const groups = this.#groups,
      shown = this.#visit.shown(question.id),
      mine = shown?.answer.steps[shown.step];
    if (
      !mine ||
      shown.group === "everyone" ||
      by === "now" ||
      !Object.keys(mine.match).some((fact) => fact !== by) ||
      !this.#sentences(question).canBeLikeYou
    )
      return null;
    const needed = by !== AGE ? groups.ends(question, by, value) : value ? [value] : Object.keys(GROUPS[AGE]);
    const found = needed.map((one) => groups.otherwise(question, mine, by, one));
    if (!found.every(Boolean)) return null;
    return { away: by === AGE && value ? apart([found[0], mine], { isPart: true }) : apart(found) };
  }

  /**
   * The guide's tool.
   *
   * :param by: as the guide calls it (OTHER_PEOPLE in ../action-list.js). The visitor's own words count more
   * :param id: the question that is meant, or null
   * :param show: shows how it went for people like the visitor with a question, as the tool show_answer does
   * :param stopping: a signal: the visitor wants no answer any more
   * :return: as shared/agents/steps.js wants it
   */
  async answer({ by, words, stopping = null }, id, show) {
    const visit = this.#visit,
      question = visit.questions.get(id);
    if (!question)
      return {
        shown: false,
        next: "No figure is on the page yet. Ask the visitor what they want to be able to do again.",
      };
    const theirs = this.asked(words),
      asked = theirs?.by
        ? { ...theirs, namesIt: visit.finder.readRequest(theirs.about, question.joint).asked.includes(id) }
        : { by: OTHER_PEOPLE[by] ?? WHY, ...(OTHER_PEOPLE[by] === AGE && { value: toldAge(words, visit.words) }) };
    if (!visit.shown(id) && asked.by === WHY) {
      const first = await show(id);
      if (!first.shown) return first;
    }
    const isStill = since(() => visit.joint),
      say = sentencesIn(visit.finder.language);
    if (!visit.shown(id) && !(await visit.countEveryone([id]))) return { shown: false, report: say.noneReadable };
    const report = await this.tell(question, asked);
    stopping?.throwIfAborted();
    if (!isStill()) return { shown: false, report: say.whatNext }; // they have said that it is the other joint
    if (!report) return { shown: false, report: say.noneReadable };
    if (visit.shown(id) && !this.#isOfAnother(question, asked)) {
      visit.go("answer", id);
      const { by, value = null, match = null } = this.#heldOf(question, asked).held ?? { by: WHY },
        isByFact = by in GROUPS && !match;
      this.show(
        {
          question: id,
          by: isByFact ? by : WHY,
          ...(match && { match }),
          ...(isByFact && value !== null && { value }),
          ...(isByFact && { ofAll: !this.#alike(question, by, value) }),
        },
        { byGuide: true },
      );
    }
    return { shown: true, question: id, report };
  }

  /** The figures behind the references to groups, for the guard. `everyones` has the count of everybody, by question. */
  figures(everyones) {
    const visit = this.#visit,
      answers = new Map(visit.counted().map(({ id }) => [id, visit.shown(id)]));
    return [...new Set([...everyones.keys(), ...answers.keys()])].flatMap((id) => {
      const shown = answers.get(id);
      return this.#groups.figures(
        visit.questions.get(id),
        shown?.answer ?? everyones.get(id),
        shown?.answer.steps[shown.step],
      );
    });
  }

  /** A text of the guide as the page shows it: with what depends on the visitor's own answers. */
  withTheTaps(text) {
    // One sentence can be the beginning of another one
    const said = [...this.#said.keys()]
      .filter((one) => text.includes(one))
      .reduce((longest, one) => (one.length > longest.length ? one : longest), "");
    return said ? text.replace(said, this.#said.get(said)) : text;
  }
}
