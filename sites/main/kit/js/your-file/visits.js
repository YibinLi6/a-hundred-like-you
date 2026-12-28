// Some files need more than a look at their columns. A patient can have a row for each survey, and a date of
// birth is no age. The kit can put both right, and here the page finds out what to tell it.

import { el, fill, number } from "../../../ui/dom.js";
import { aboutTogether, dateReader, onePerPatient, visitsIn, withAges } from "../kit.js";
import { sheetOf } from "./table.js";

const AGE = "Age",
  IS_AGE = /^age\b|\bage$|_age$|^alter\b|^edad\b|^âge\b/i;
const BIRTH = /birth|\bborn\b|dob\b|geburt|geboren|naissance|nacimiento/i;
const TREATMENT = /surg|oper|\bop\b|proc|treat|admi|eingriff|cirug/i;
/** So many of 100 filled cells have to be dates. */
const NEARLY_ALL = 90;

export class Visits {
  #place;
  #changed;
  #whole;
  #found; // what visitsIn found out, or null
  #given; // the same after the visitor's choice, or null if each row is a person

  /**
   * :param place: the element to build in
   * :param changed: called after every choice
   */
  constructor(place, changed) {
    this.#place = place;
    this.#changed = changed;
  }

  /** :param table: what tableOf returns */
  open(table) {
    this.#whole = table;
    this.#given = this.#found = visitsIn(sheetOf(table));
    this.#show();
  }

  /** The table with one row for each patient, and with an age if there is a date of birth. */
  get table() {
    const table = this.#given ? together(this.#whole, this.#given) : this.#whole;
    return withAge(table);
  }

  #show() {
    const { patient, column, times, patients, several } = this.#found ?? {};
    this.#place.hidden = !this.#found;
    if (!this.#found) return fill(this.#place);
    if (!this.#given) {
      return fill(
        this.#place,
        el("p", {}, "Each row counts as one person."),
        this.#button("Put the rows of each patient together", this.#found),
      );
    }
    const select = (name, when) =>
      el(
        "label",
        {},
        el("span", { class: "said" }, name),
        el(
          "span",
          { class: "select" },
          el(
            "select",
            {
              "aria-label": `Rows from ${when}`,
              onchange: ({ target }) => this.#choose(when, times[target.selectedIndex].text),
            },
            times.map(({ text, rows }) =>
              el(
                "option",
                { selected: text === this.#given[when] },
                `${text} (${number(rows)} ${rows === 1 ? "row" : "rows"})`,
              ),
            ),
          ),
        ),
      );
    fill(
      this.#place,
      el(
        "p",
        {},
        `${number(several)} of ${number(patients)} patients in "${patient}" have more than one row, and "${column}" tells them apart. So we put the rows of each patient together.`,
      ),
      el("div", { class: "two" }, select("Before is", "before"), select("After is", "after")),
      this.#button("No, each row is one person", null),
    );
  }

  #button(words, given) {
    return el(
      "button",
      {
        class: "words",
        type: "button",
        onclick: () => {
          this.#given = given;
          this.#show();
          this.#place.querySelector("button").focus();
          this.#changed();
        },
      },
      words,
    );
  }

  #choose(when, text) {
    const [one, other] = [this.#given[when], when === "before" ? "after" : "before"];
    // The same time can't be before and after. So the two change places.
    this.#given = { ...this.#given, [when]: text, ...(this.#given[other] === text && { [other]: one }) };
    this.#show();
    this.#place.querySelector(`[aria-label="Rows from ${when}"]`).focus();
    this.#changed();
  }
}

/** One row for each patient. Of a question there are two columns then, "Stairs, before" and "Stairs, after". */
function together(table, visits) {
  const { patient, column, before, after } = visits,
    sheet = onePerPatient(sheetOf(table), { patient, column, before, after }),
    { headings } = sheet;
  const places = headings.map((heading) => sheet.columns.get(heading));
  const [, ...leftOut] = aboutTogether(sheet.together); // the first sentence stands above the two lists already
  const spaced = table.spaced.flatMap(({ heading, ...value }) =>
    [heading, `${heading}, before`, `${heading}, after`].map((name) => ({ heading: name, ...value })),
  );
  return {
    ...table,
    headings,
    rows: sheet.rows.map((row) => places.map((at) => row[at])),
    notes: [...table.notes, ...leftOut],
    spaced,
    visits: { patient, column, before, after },
  };
}

/** A table can't hold dates of birth, because hardly two people share one. An age can be cut into groups. */
function withAge(table) {
  const { headings, rows } = table;
  if (headings.some((heading) => IS_AGE.test(heading))) return table;
  const dates = headings.filter((_, at) => holdsDates(rows.map((row) => row[at]))),
    born = dates.find((heading) => BIRTH.test(heading));
  const others = dates.filter((heading) => heading !== born),
    on = others.find((heading) => TREATMENT.test(heading)) ?? others[0];
  if (!born || !on) return table;
  const read = dateReader(rows.flatMap((row) => [row[headings.indexOf(born)], row[headings.indexOf(on)]]));
  if (!read.isClear) return table;
  const ages = { [AGE]: { born, on } },
    sheet = withAges(sheetOf(table), ages);
  return {
    ...table,
    headings: [...headings, AGE],
    rows: sheet.rows,
    ages,
    notes: [...table.notes, `We made a column "${AGE}" from "${born}" and "${on}".`],
  };
}

function holdsDates(texts) {
  const filled = texts.filter((text) => text !== ""),
    read = dateReader(filled);
  return filled.length > 0 && filled.filter((text) => read(text)).length * 100 >= filled.length * NEARLY_ALL;
}
