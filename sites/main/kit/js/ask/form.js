// Whom to ask, and what: one hospital's desk about a goal or a worry from the list, or all of England
// in the visitor's own words. That is how the two take a request from any site.

import { el, fill } from "../../../ui/dom.js";
import { switchOf } from "../switch.js";

const nameOf = ({ name }) => name.replace(/^The /, "");

export class Form {
  #find;
  #desks;
  #questions;
  #home;
  #all = false;

  /**
   * :param find(name): the part's element with that data attribute
   * :param count: an open Count, with its `desks`
   * :param home: the address of the main page
   * :param changed: called when the visitor chooses or writes something else
   */
  constructor(find, { count, desks, home, changed }) {
    this.#find = find;
    this.#questions = count.catalogue.questions;
    this.#home = home;
    this.#desks = [...desks].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    find("whose").append(
      switchOf({
        label: "Whom to ask",
        options: [
          { value: false, name: "One hospital" },
          { value: true, name: "All of England" },
        ],
        chosen: false,
        pick: (all) => {
          this.#all = all;
          find("one").hidden = all;
          find("all").hidden = !all;
          changed();
        },
      }),
    );
    fill(
      find("whom"),
      count.regions.map(({ id, name }) =>
        el(
          "optgroup",
          { label: name },
          this.#desks
            .filter(({ region }) => region === id)
            .map((desk) => el("option", { value: desk.code }, `${nameOf(desk)}, ${desk.town}`)),
        ),
      ),
    );
    fill(
      find("what"),
      [
        ["knee", "A new knee"],
        ["hip", "A new hip"],
      ].map(([joint, label]) =>
        el(
          "optgroup",
          { label },
          this.#questions
            .filter((question) => question.joint === joint)
            .map(({ id, name }) => el("option", { value: id }, name)),
        ),
      ),
    );
    for (const name of ["whom", "what", "words"]) find(name).addEventListener("input", changed);
  }

  /** The desk that is chosen, or undefined for all of England. */
  get desk() {
    return this.#all ? undefined : this.#desks.find(({ code }) => code === this.#find("whom").value);
  }

  /** The question for that desk, as the catalogue has it. */
  get question() {
    return this.#questions.find(({ id }) => id === this.#find("what").value);
  }

  /** Where the request goes: the bridge page of the other site. */
  get bridge() {
    return new URL("bridge/action-bridge.html", this.desk?.url ?? this.#home);
  }

  /** What to ask there: { name, args }. */
  get request() {
    if (this.#all) return { name: "count_people_like", args: { request: this.#find("words").value } };
    const { joint, name } = this.question;
    return { name: "how_did_it_go", args: { joint, about: name } };
  }

  /** True when there is something to ask. Otherwise the empty field gets the focus. */
  isReady() {
    if (!this.#all || this.#find("words").value.trim()) return true;
    this.#find("words").focus();
    return false;
  }
}
