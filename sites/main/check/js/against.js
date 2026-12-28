// What the full statistical models add over counting people like you, goal by goal: one table for
// each joint. Under each goal is a bar: the outline is as long as the model's score, and ours fills it.

import { el, fill } from "../../ui/dom.js";

/**
 * :param place: the element for the two tables
 * :param questions: the questions of the catalogue
 * :param against: research/results/against_model.json
 */
export function drawAgainst(place, { questions, against }) {
  const rows = questions
    .filter(({ kind }) => kind === "goal")
    .map((question) => {
      const { skill, best_model: best } = against.questions[question.id];
      return { question, ours: skill.ours, model: skill[best] };
    })
    .sort((one, other) => other.ours - one.ours);
  place.style.setProperty("--end", Math.max(...rows.map(({ model }) => model)));
  fill(
    place,
    [
      ["knee", "A new knee"],
      ["hip", "A new hip"],
    ].map(([joint, title]) =>
      el(
        "table",
        { class: "against" },
        el("caption", { class: "t-sub" }, title),
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", { scope: "col" }, "Score for each goal"), // or "18.6" beside "Do my own shopping" looks like people out of a hundred
            el("th", { scope: "col", class: "ours" }, "Our count"),
            el("th", { scope: "col", class: "model" }, "Full model"),
          ),
        ),
        el(
          "tbody",
          {},
          rows
            .filter(({ question }) => question.joint === joint)
            .map(({ question, ours, model }) =>
              el(
                "tr",
                {},
                el(
                  "th",
                  { scope: "row" },
                  question.name,
                  el("i", { class: "bar", style: { "--ours": ours, "--model": model } }),
                ),
                el("td", {}, ours.toFixed(1)),
                el("td", {}, model.toFixed(1)),
              ),
            ),
        ),
      ),
    ),
  );
}
