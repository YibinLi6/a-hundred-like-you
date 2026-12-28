// What the page builds when it has to ask what a word in the visitor's file means.
//
// Both pieces get `given`, a function with the answer so far, or undefined, and `give`, which takes a new
// one. They return { node, show }, and show() writes down again what was given.

import { el, number } from "../../../ui/dom.js";

/** A question with a button for each answer: [words, answer]. */
export function askWith(question, answers, { given, give }) {
  const buttons = answers.map(([words, answer]) =>
    el("button", { type: "button", onclick: () => give(answer) }, words),
  );
  return {
    node: el(
      "div",
      { class: "doubt", role: "group", "aria-label": question },
      el("p", {}, question),
      el("div", { class: "answers" }, buttons),
    ),
    show: () => buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(given() === answers[i][1]))),
  };
}

/** One word of the file with the number of people who have it, and a list of what it may mean: [words, answer]. */
export function askInList({ text, people }, answers, { given, give }) {
  const select = el(
    "select",
    { "aria-label": `What "${text}" means`, onchange: ({ target }) => give(answers[target.selectedIndex][1]) },
    answers.map(([words]) => el("option", {}, words)),
  );
  return {
    node: el(
      "li",
      {},
      el(
        "span",
        {},
        `"${text}" `,
        el("span", { class: "said" }, `${number(people)} ${people === 1 ? "person" : "people"}`),
      ),
      el("span", { class: "select" }, select),
    ),
    show: () => {
      select.selectedIndex = answers.findIndex(([, answer]) => answer === given());
    },
  };
}

/** The question about a number that may stand for no answer, or about a word that may be a slip of another. */
export const doubtAbout = ({ text, people, meant }) =>
  meant === ""
    ? {
        question: `${number(people)} ${people === 1 ? "person has" : "people have"} "${text}", far away from the other numbers. Does it mean that somebody did not answer?`,
        yes: "Yes, no answer",
        no: "No, it is a number like the others",
      }
    : {
        question: `"${text}" looks like a slip of "${meant}". Is it the same?`,
        yes: "Yes, the same",
        no: "No, it is another answer",
      };

/** How many people answered, and what counts as no answer. */
export function peopleIn({ people, blank, noAnswer }) {
  const words =
    noAnswer.length > 0
      ? ` ${noAnswer
          .slice(0, 3)
          .map((text) => `"${text}"`)
          .join(", ")} ${noAnswer.length > 1 ? "count" : "counts"} as no answer.`
      : "";
  return `${number(people)} answered${blank > 0 ? `, ${number(blank)} did not` : ""}.${words}`;
}

/** A sentence that needs doing something about, or else one that is good to know. */
export function tell(element, problem, known) {
  element.textContent = problem || known;
  element.classList.toggle("wrong", Boolean(problem));
}
