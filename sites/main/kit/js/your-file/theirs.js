// The dark side of "Your own file" when the visitor's group has a catalogue already. Nobody may change it to
// fit one hospital. So the visitor says which of their columns and answers it means.

import { el, fill, list, number } from "../../../ui/dom.js";
import { columnsIn, looksTheSame, slipsIn } from "../kit.js";
import { askInList, askWith, doubtAbout, peopleIn, tell } from "./asking.js";
import { columnsOf, guessOwn, isNoAnswer, NUMBER, twinOf, valueOf } from "./columns.js";
import { doubtsIn } from "./doubts.js";

/** More unknown answers than this, and it is another column, or one that has to be put into groups first. */
const MOST_TO_ASK = 30;
/** So many answers of the catalogue can be shown with their numbers in one line. */
const MOST_TO_TELL = 12;
const OPEN = undefined,
  NOTHING = "";

export class Theirs {
  #place;
  #changed;
  #table;
  #columns;
  #parts;
  #known; // the catalogue's columns, as columnsIn gives them, without those that a file may lack
  #own; // a Map from each of them to the visitor's column, or to null as long as none is chosen
  #meanings; // a Map from each of them to a Map from the visitor's answers to the catalogue's, "" for none
  #scales; // a Map from each column with a scale of numbers to whether they mean the same here, once somebody has said so

  /**
   * :param place: the element to build in
   * :param changed: called after every choice
   */
  constructor(place, changed) {
    this.#place = place;
    this.#changed = changed;
  }

  /**
   * :param table: what tableOf returns
   * :param catalogue: the group's catalogue, as parseCatalogue returns it
   */
  open(table, catalogue) {
    this.catalogue = catalogue;
    [this.question] = catalogue.questions;
    this.#table = table;
    this.#columns = columnsOf(table);
    this.#known = new Map([...columnsIn(catalogue)].filter(([, { isOptional }]) => !isOptional));
    this.#own = guessOwn(
      [...this.#known.keys()],
      this.#columns.map(({ name }) => name),
    );
    this.#meanings = new Map([...this.#known.keys()].map((name) => [name, new Map()]));
    this.#scales = new Map();
    this.#parts = new Map(
      [...this.#known.keys()].map((name) => [name, { said: el("p", { class: "said" }), asked: el("div"), shown: [] }]),
    );
    const about = el("p", { class: "said" });
    this.#tellQuestion = () => {
      about.textContent = `${list(this.question.counted.map((level) => `"${level}"`))} ${this.question.counted.length > 1 ? "count" : "counts"}.`;
    };
    fill(
      this.#place,
      row(
        "What does your group want to know?",
        catalogue.questions.length > 1 ? this.#selectQuestion() : el("p", { class: "t-body" }, nameOf(this.question)),
        about,
      ),
      [...this.#parts].map(([name, { said, asked }]) =>
        row(`Your column for "${name}"`, this.#selectColumn(name), said, asked),
      ),
    );
    this.#tellQuestion();
    for (const name of this.#known.keys()) this.#ask(name);
  }

  /** How much the visitor still has to say before anything can be counted. */
  get questions() {
    return [...this.#known.keys()].reduce(
      (sum, name) => sum + (this.#problemWith(name) ? 1 : this.#openIn(name).length),
      0,
    );
  }

  /** What the visitor said, in the form that the kit reads with --words. */
  get words() {
    const columns = [...this.#own].filter(([name, own]) => own && own !== name),
      answers = [...this.#known.keys()].flatMap((name) => {
        const { answers: known, none } = this.#known.get(name);
        // What nobody could take for an answer is none, even if the catalogue doesn't know the word.
        const plain = this.#saidIn(name)
          .filter(({ text }) => isNoAnswer(text) && !known.includes(text) && !none.includes(text))
          .map(({ text }) => [text, ""]);
        const meant = [...plain, ...this.#meanings.get(name)].filter(
          ([text, answer]) => answer !== OPEN && answer !== text,
        );
        return meant.length > 0 ? [[name, Object.fromEntries(meant)]] : [];
      });
    return { columns: Object.fromEntries(columns), answers: Object.fromEntries(answers) };
  }

  #tellQuestion;

  #selectQuestion() {
    const { questions } = this.catalogue;
    const pick = ({ target }) => {
      this.question = questions[target.selectedIndex];
      this.#tellQuestion();
      this.#changed();
    };
    return el(
      "span",
      { class: "select" },
      el(
        "select",
        { "aria-label": "Question", onchange: pick },
        questions.map((question) => el("option", {}, nameOf(question))),
      ),
    );
  }

  #selectColumn(name) {
    const pick = ({ target }) => {
      const chosen = target.value === NOTHING ? null : this.#columns[target.value].name;
      this.#own.set(name, chosen);
      if (chosen) this.#chooseTwin(name, chosen);
      this.#meanings.set(name, new Map());
      this.#scales.delete(name);
      for (const each of this.#known.keys()) this.#ask(each); // one column can't stand for two, so the others may be concerned
      this.#changed();
    };
    return el(
      "span",
      { class: "select" },
      el(
        "select",
        { "aria-label": `Your column for ${name}`, onchange: pick },
        el("option", { value: NOTHING }, "Choose a column"),
        this.#columns.map((column, i) =>
          el("option", { value: i, selected: column.name === this.#own.get(name) }, column.name),
        ),
      ),
    );
  }

  /** Whoever has found the column with the answers from after has found the one from before, too, or the other way round. */
  #chooseTwin(name, chosen) {
    const { after, before } =
      this.catalogue.questions.find(
        (question) => question.before && [question.after, question.before].includes(name),
      ) ?? {};
    const other = name === after ? before : after,
      twin =
        other &&
        twinOf(
          chosen,
          this.#columns.map((column) => column.name),
        );
    if (!twin || this.#own.get(other) !== null || [...this.#own.values()].includes(twin)) return;
    this.#own.set(other, twin);
    this.#place.querySelector(`[aria-label="${CSS.escape(`Your column for ${other}`)}"]`).value =
      this.#columns.findIndex((column) => column.name === twin);
  }

  /** Everything that stands in the visitor's column, with the number of people. */
  #saidIn(name) {
    const at = this.#table.headings.indexOf(this.#own.get(name)),
      people = new Map();
    if (at >= 0) for (const cells of this.#table.rows) people.set(cells[at], (people.get(cells[at]) ?? 0) + 1);
    return [...people].map(([text, count]) => ({ text, people: count }));
  }

  /**
   * Whether the answers are nothing but numbers. A 1 can be the best answer in one file and the worst in the
   * next, and by the numbers alone nobody could tell.
   */
  #isScale(name) {
    return (
      this.catalogue.questions.some(({ after, before }) => [after, before].includes(name)) &&
      this.#known.get(name).answers.every((answer) => NUMBER.test(answer))
    );
  }

  /** The answers that the catalogue has never heard of, or all of them if its numbers mean something else here. */
  #strangersIn(name) {
    const { answers, none, hasOthers } = this.#known.get(name);
    if (hasOthers) return [];
    const strangers = this.#saidIn(name).filter(
      ({ text }) =>
        (!answers.includes(text) || this.#scales.get(name) === false) && !none.includes(text) && !isNoAnswer(text),
    );
    const areNumbers = strangers.every(({ text }) => NUMBER.test(text));
    return strangers.sort((one, other) =>
      areNumbers ? valueOf(one.text) - valueOf(other.text) : other.people - one.people,
    );
  }

  /** A 9 can be a number of the catalogue, and still mean that nobody answered here. */
  #codesIn(name) {
    const column = this.#columns.find((each) => each.name === this.#own.get(name)),
      { answers } = this.#known.get(name);
    return column && this.#scales.get(name) !== false
      ? doubtsIn(column).filter(({ text, meant }) => meant === "" && answers.includes(text))
      : [];
  }

  #openIn(name) {
    const meant = this.#meanings.get(name),
      scale = this.#isScale(name) && !this.#scales.has(name) ? [{ text: null }] : [];
    return [
      ...scale,
      ...[...this.#strangersIn(name), ...this.#codesIn(name)].filter(({ text }) => meant.get(text) === OPEN),
    ];
  }

  #problemWith(name) {
    const own = this.#own.get(name),
      other = [...this.#own].find(([each, column]) => each !== name && column === own)?.[0],
      strangers = own ? this.#strangersIn(name) : [];
    if (!own) return "Which column of your file is that?";
    if (other) return `You also chose "${own}" for "${other}". Each column can stand for one only.`;
    if (strangers.length > MOST_TO_ASK)
      return `"${own}" has ${number(strangers.length)} answers that the catalogue does not know, such as "${strangers[0].text}". Is it the right column? If it is, put its answers into the catalogue's groups first.`;
    return null;
  }

  /** Below a column: every answer that the catalogue does not know, with a list of what it may mean. */
  #ask(name) {
    const part = this.#parts.get(name),
      { answers } = this.#known.get(name),
      meant = this.#meanings.get(name);
    part.shown = [];
    this.#explain(name);
    if (this.#problemWith(name)) return fill(part.asked);
    const ways = (text) => ({ given: () => meant.get(text), give: (answer) => this.#mean(name, text, answer) });
    const ask = ({ node, show }) => {
      part.shown.push(show);
      return node;
    };
    const strangers = this.#strangersIn(name),
      slips = new Map(
        slipsIn(strangers, answers)
          .filter((slip) => answers.includes(slip.meant))
          .map((slip) => [slip.text, slip]),
      );
    const codes = this.#codesIn(name).map((doubt) => {
      const { question, yes, no } = doubtAbout(doubt);
      return ask(
        askWith(
          question,
          [
            [yes, ""],
            [no, doubt.text],
          ],
          ways(doubt.text),
        ),
      );
    });
    const others = strangers.filter(({ text }) => !slips.has(text)),
      shown = answers.length <= MOST_TO_ASK ? answers : [];
    const alike = [...slips.values()].filter(({ text, meant: known }) => looksTheSame(text, known)),
      isLong = alike.length > 1;
    fill(
      part.asked,
      this.#isScale(name) && ask(this.#askAboutScale(name)),
      codes,
      isLong && ask(this.#askAboutAll(name, alike)),
      [...slips.values()]
        .filter((slip) => !isLong || !alike.includes(slip))
        .map((slip) => {
          const { question, yes } = doubtAbout(slip);
          return ask(
            askWith(
              question,
              [
                [yes, slip.meant],
                ["No, leave these people out", ""],
              ],
              ways(slip.text),
            ),
          );
        }),
      others.length > 0 &&
        el(
          "p",
          { class: "said" },
          this.#scales.get(name) === false
            ? "What do your numbers mean in the catalogue?"
            : `The catalogue does not know ${others.length === 1 ? "this answer. What does it mean" : "these answers. What do they mean"}?`,
        ),
      others.length > 0 &&
        el(
          "ul",
          { class: "meanings" },
          others.map((value) =>
            ask(
              askInList(
                value,
                [["Choose", OPEN], ...shown.map((answer) => [answer, answer]), ["No answer", ""]],
                ways(value.text),
              ),
            ),
          ),
        ),
    );
    part.shown.forEach((show) => show());
  }

  #askAboutScale(name) {
    const { counted, levels } = this.catalogue.questions.find(({ after, before }) => [after, before].includes(name)),
      { answers } = this.#known.get(name);
    return askWith(
      `The catalogue has the numbers from ${levels[0]} to ${levels.at(-1)} here, and ${list(counted)} ${counted.length > 1 ? "count" : "counts"}. Does each number mean the same in your file?`,
      [
        ["Yes, the same", true],
        ["No, they mean something else", false],
      ],
      {
        given: () => this.#scales.get(name),
        give: (isSame) => {
          for (const other of this.#alikeTo(name)) {
            if (other !== name && this.#scales.has(other)) continue;
            // What the catalogue's own numbers were said to mean goes with the scale. The rest stays, such as a 9999.
            if (!isSame || this.#scales.get(other) === false)
              answers.forEach((answer) => this.#meanings.get(other).delete(answer));
            this.#scales.set(other, isSame);
            this.#ask(other);
          }
          this.#parts.get(name).asked.querySelector(`[aria-pressed="true"]`).focus();
          this.#changed();
        },
      },
    );
  }

  /** Many files begin every answer with a capital letter. Nobody wants to say five times that it is the same. */
  #askAboutAll(name, alike) {
    const [{ text, meant }] = alike,
      says = (value) => this.#meanings.get(name).get(value);
    return askWith(
      `${number(alike.length)} answers differ from the catalogue's only in capital letters, accents or spaces, such as "${text}" and "${meant}". Are they the same?`,
      [
        ["Yes, all the same", true],
        ["No, leave these people out", false],
      ],
      {
        given: () =>
          alike.every((slip) => says(slip.text) === slip.meant)
            ? true
            : alike.every((slip) => says(slip.text) === "")
              ? false
              : OPEN,
        give: (isSame) =>
          this.#meanEach(
            name,
            alike.map((slip) => [slip.text, isSame ? slip.meant : ""]),
          ),
      },
    );
  }

  /** Before and after have the same answers, and a word means the same in both. So nobody is asked twice. */
  #alikeTo(name) {
    const { answers } = this.#known.get(name);
    return [...this.#known.keys()].filter(
      (other) => this.#own.get(other) && String(this.#known.get(other).answers) === String(answers),
    );
  }

  #mean(name, text, answer) {
    this.#meanEach(name, [[text, answer]]);
  }

  #meanEach(name, meanings) {
    for (const [text, answer] of meanings) {
      const columns = this.#alikeTo(name).filter(
        (other) => other === name || this.#openIn(other).some((value) => value.text === text),
      );
      for (const meant of columns.map((column) => this.#meanings.get(column))) {
        if (answer === OPEN) meant.delete(text);
        else meant.set(text, answer);
      }
    }
    for (const other of this.#alikeTo(name)) {
      this.#parts.get(other).shown.forEach((show) => show());
      this.#explain(other);
    }
    this.#changed();
  }

  /** How many people gave each answer, in the catalogue's words. So a scale that runs the other way can be seen. */
  #explain(name) {
    const problem = this.#problemWith(name),
      { said } = this.#parts.get(name);
    if (problem) return tell(said, problem);
    const { answers, none } = this.#known.get(name),
      meant = this.#meanings.get(name),
      people = new Map(answers.map((answer) => [answer, 0]));
    const noAnswer = [];
    let blank = 0;
    for (const { text, people: count } of this.#saidIn(name)) {
      const answer = meant.get(text) ?? text;
      if (people.has(answer)) people.set(answer, people.get(answer) + count);
      else if (answer === "" || none.includes(text) || isNoAnswer(text)) {
        blank += count;
        if (text !== "") noAnswer.push(text);
      }
    }
    const given = [...people].filter(([, count]) => count > 0);
    const words = peopleIn({ people: this.#table.rows.length - blank, blank, noAnswer });
    tell(
      said,
      null,
      answers.length <= MOST_TO_TELL && given.length > 0
        ? `${words} In your group's words: ${given.map(([answer, count]) => `${answer} ${number(count)}`).join(", ")}.`
        : words,
    );
  }
}

const row = (question, ...controls) =>
  el("div", { class: "choice" }, el("h3", { class: "t-label" }, question), el("div", {}, controls));
const nameOf = ({ name, can, after, id }) => name ?? can ?? after ?? id;
