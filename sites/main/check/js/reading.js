// The part for those who want to read. Every number in it is read, when the page opens, from the
// result files of our research, and each piece links to its file. The words are in index.html.

import { ENOUGH_PEOPLE } from "../../kit/lib/answer.js";
import { el, fill, number } from "../../ui/dom.js";
import { drawAgainst } from "./against.js";
import { Held } from "./held.js";
import { load } from "./load.js";
import { RESULTS } from "./results.js";
import { Unseen } from "./unseen.js";
import { capital } from "./words.js";

const IN_WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Fills the whole part. */
export async function reading(part) {
  const [catalogue, facts, ...results] = await Promise.all(["catalogue/catalogue.json", "catalogue/facts.json", ...RESULTS.map((name) => `check/results/${name}.json`)].map(load));
  const [rule, against, quality, who, age, watch] = results;
  const { questions } = catalogue;
  const find = (name) => part.querySelector(`[data-${name}]`);

  const numbers = numbersOf({ questions, facts, rule, against, quality, who, age });
  for (const node of part.querySelectorAll("[data-read]")) node.textContent = numbers[node.dataset.read];

  new Held(find("held"), { questions, rule });
  drawAgainst(find("against"), { questions, against });
  new Unseen(find("missing"), { who, everyone: (100 * facts["knee-kneel-can"].value) / facts["knee-kneel-people"].value });
  fill(find("faults"), quality.faults.found.map(({ name, where, what, evidence }) => el("div", {},
    el("dt", {}, capital(name)),
    el("dd", {}, `${capital(where)}. ${what}`, el("details", {}, el("summary", {}, "How we know"), evidence.map((sentence) => el("p", {}, sentence)))))));
  find("too-low").textContent = watch.findings[0].found;
  fill(find("checked"), watch.in_order.map(({ checked, found }) => el("div", {}, el("dt", {}, checked), el("dd", {}, found))));
}

/** Our tests of AI models, seen from the page. index.html has no link to it, because it may not be there. */
export const MODELS = "results/models.json";

/**
 * Which AI models we tried. The whole part is made here, so that nothing of it is on the page
 * before the tests are done.
 *
 * :param part: the empty section it goes into
 * :param models: what stands in MODELS
 */
export function drawModels(part, { in_plain_words: words, table }) {
  const [first, ...others] = table.heads;
  fill(part,
    el("div", { class: "tell" },
      el("h2", { class: "t-say", id: "models-title" }, "Which AI can be the guide"),
      words.map((sentence) => el("p", { class: "t-text" }, sentence)),
      el("p", { class: "from" }, el("a", { href: MODELS }, "The file behind this"))),
    el("table", { class: "agree" },
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, first), others.map((head) => el("th", { scope: "col" }, head)))),
      el("tbody", {}, table.rows.map(([name, ...values]) => el("tr", {}, el("th", { scope: "row" }, name), values.map((value) => el("td", {}, String(value))))))));
  part.hidden = false;
}

/** The numbers in the sentences of index.html, by the name each has there. */
function numbersOf({ questions, facts, rule, against, quality, who, age }) {
  const goals = questions.filter(({ kind }) => kind === "goal").map(({ id }) => rule.questions[id]);
  const worries = questions.filter(({ kind }) => kind === "worry");
  const typical = (key) => oneDecimal(middle(goals.map((goal) => goal[key])));
  const { ours, same_three_answers: same, best_full_model: model, people_10_points_apart: apart } = against.typical_goal;
  const of = (id, whose) => against.questions[id].skill[whose === "ours" ? "ours" : against.questions[id].best_model].toFixed(1);
  const official = quality.against_nhs_england;
  const { left_the_overall_questions_blank: blank, change_from_one_year_to_the_next: change } = who;
  const repeats = ["knee", "hip"].flatMap((joint) => Object.values(quality.rows[joint])).reduce((sum, { repeat_operations: rows }) => sum + rows, 0);
  const [widest] = age.largest_by_age;
  const widestGoal = questions.find(({ id }) => id === widest.question);
  return {
    off: typical("usual_gap"),
    chance: typical("gap_chance_would_leave"),
    ours: ours.toFixed(1),
    model: model.toFixed(1),
    "same-answers": same.toFixed(1),
    apart: Math.round(apart),
    "pain-knee": of("knee-pain", "ours"),
    "pain-hip": of("hip-pain", "ours"),
    "pain-knee-model": of("knee-pain", "model"),
    "pain-hip-model": of("hip-pain", "model"),
    worries: number(worries.length),
    "worries-alike": number(worries.filter(({ traits }) => traits.length === 0).length),
    seen: 100 - who.what_if.of_100_operated_we_do_not_see,
    unseen: who.what_if.of_100_operated_we_do_not_see,
    "blank-knee": Math.abs(blank.knee.points),
    "blank-hip": Math.abs(blank.hip.points),
    faults: quality.faults.found.length,
    "faults-in-words": IN_WORDS[quality.faults.found.length],
    "forms-first": Math.round(change.returned_of_100_asked["2022/23"]),
    "forms-second": Math.round(change.returned_of_100_asked["2023/24"]),
    "fell-knee": Math.abs(change.points.knee),
    "fell-hip": Math.abs(change.points.hip),
    repeats: number(repeats),
    enough: ENOUGH_PEOPLE,
    "age-adds": Math.max(...Object.values(age.goals).map(({ skill_age_would_add: adds }) => adds.points)),
    "age-goals": IN_WORDS[age.largest_by_age.length],
    "age-gap": Math.abs(Math.round(widest.points)),
    "age-goal": widestGoal.name,
    "age-joint": widestGoal.joint,
    "age-group": widest.age,
    ...Object.fromEntries(["knee", "hip"].flatMap((joint) => [["theirs", "official"], ["ours", "our_count"]].flatMap(([whose, key]) => [
      [`score-${joint}-${whose}`, official[joint][key].improved.toFixed(1)],
      [`better-${joint}-${whose}`, official[joint][key].much_better_with_repeat_operations.toFixed(1)],
    ]))),
    "guide-ours": facts["knee-better-everyone"].value,
  };
}

/** The value in the middle: half are smaller, half are larger. */
function middle(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/** One digit after the point. A half goes to the even digit, as in our research, so that both say 1.2 for 1.25. */
function oneDecimal(value) {
  const tenths = Number((value * 10).toFixed(6));
  const near = Math.round(tenths);
  return ((Math.abs(tenths - Math.trunc(tenths)) === 0.5 && near % 2 !== 0 ? near - 1 : near) / 10).toFixed(1);
}
