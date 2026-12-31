// The part for those who want to read. Every number in it is read, when the page opens, from the
// result files of our research, and each piece links to its file. The words are in index.html.

import { ENOUGH_PEOPLE } from "../../kit/lib/answer.js";
import { el, fill, number } from "../../ui/dom.js";
import { drawAgainst } from "./against.js";
import { drawChatbots } from "./chatbots.js";
import { Held } from "./held.js";
import { load } from "./load.js";
import { READ } from "./results.js";
import { groups, inRecords, Unseen } from "./unseen.js";
import { capital } from "./words.js";

const IN_WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Fills the whole part. */
export async function reading(part) {
  const [catalogue, facts, ...results] = await Promise.all(
    ["catalogue/catalogue.json", "catalogue/facts.json", ...READ.map((name) => `check/results/${name}.json`)].map(load),
  );
  const [unseen, asking, against, quality, who, age, watch, chatbots, chatbotsAsking] = results;
  const { questions } = catalogue;
  const find = (name) => part.querySelector(`[data-${name}]`);

  const numbers = numbersOf({ questions, facts, unseen, asking, against, quality, who, age, chatbots });
  for (const node of part.querySelectorAll("[data-read]")) node.textContent = numbers[node.dataset.read];

  new Held(find("held"), { questions, tests: unseen.goals });
  drawChatbots(find("chatbots"), { alone: chatbots, asking: chatbotsAsking });
  drawAgainst(find("against"), { questions, against });
  new Unseen(find("missing"), { who, example: exampleOf(facts) });
  fill(find("groups"), groups(who));
  fill(
    find("faults"),
    quality.faults.found.map(({ name, where, what, evidence }) =>
      el(
        "div",
        {},
        el("dt", {}, capital(name)),
        el(
          "dd",
          {},
          `${capital(where)}. ${what}`,
          el(
            "details",
            {},
            el("summary", {}, "How we know"),
            evidence.map((sentence) => el("p", {}, sentence)),
          ),
        ),
      ),
    ),
  );
  find("too-low").textContent = watch.findings[0].found;
  fill(
    find("checked"),
    watch.in_order.map(({ checked, found }) => el("div", {}, el("dt", {}, checked), el("dd", {}, found))),
  );
}

/** Our tests of AI models, seen from the page. index.html has no link to it, because it may not be there. */
export const MODELS = "results/models.json";

/**
 * Which AI models we tried. The whole part is made here, so that nothing of it is on the page
 * before the tests are done.
 *
 * :param part: the empty element it goes into, folded like the other parts
 * :param models: what stands in MODELS
 */
export function drawModels(part, { in_plain_words: words, table }) {
  const [first, ...others] = table.heads;
  fill(
    part,
    el("summary", {}, el("h2", { id: "models-title" }, "Which AI can be the guide")),
    el(
      "div",
      { class: "part" },
      el(
        "div",
        { class: "tell" },
        words.map((sentence) => el("p", { class: "t-text" }, sentence)),
        el("p", { class: "from" }, el("a", { href: MODELS }, "The file behind this")),
      ),
      el(
        "table",
        { class: "agree" },
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", { scope: "col" }, first),
            others.map((head) => el("th", { scope: "col" }, head)),
          ),
        ),
        el(
          "tbody",
          {},
          table.rows.map(([name, ...values]) =>
            el(
              "tr",
              {},
              el("th", { scope: "row" }, name),
              values.map((value) => el("td", {}, String(value))),
            ),
          ),
        ),
      ),
    ),
  );
  part.hidden = false;
}

const exampleOf = (facts) => ({ people: facts["example-people"].value, can: facts["example-can"].value });

/** What AIs said that can search the web, from research/ai-alone.md. */
function ofTheWeb({ ais, together }) {
  const { answers, with_a_number: numbers, close, say_nobody_has_published_it: nowhere, seconds } = together;
  const [least, , most] = seconds.map((all) => Math.round(all / 60));
  return {
    "web-ais": IN_WORDS[Object.keys(ais).length],
    "web-answers": answers,
    "web-numbers": numbers,
    "web-close": close,
    "web-without": answers - numbers,
    "web-nowhere": nowhere,
    "web-minutes": `${least} to ${most}`,
  };
}

/** The numbers in the sentences of index.html, by the name each has there. */
function numbersOf({ questions, facts, unseen, asking, against, quality, who, age, chatbots }) {
  const worries = questions.filter(({ kind }) => kind === "worry");
  const {
    off_by: off,
    chance_would_leave: chance,
    skill: oursLater,
    skill_of_better_full_model: modelLater,
  } = unseen.typical_goal;
  const [worst, { off_by: worstOff, people: tested }] = Object.entries(unseen.goals).reduce((most, next) =>
    next[1].off_by > most[1].off_by ? next : most,
  );
  const worstGoal = questions.find(({ id }) => id === worst);
  const {
    hospitals_that_changed_less_the_others: changed,
    last_year_less_the_years_before: { never_the_other_way: unchanged },
  } = asking.goals[worst];
  const {
    ours,
    same_three_answers: same,
    best_full_model: model,
    people_10_points_apart: apart,
  } = against.typical_goal;
  const of = (id, whose) =>
    against.questions[id].skill[whose === "ours" ? "ours" : against.questions[id].best_model].toFixed(1);
  const official = quality.against_nhs_england;
  const {
    left_the_overall_questions_blank: blank,
    had_help_with_the_second_form: helped,
    change_from_one_year_to_the_next: change,
    of_100_people_operated_on: lost,
    what_if: whatIf,
  } = who;
  const { a_typical_goal_is_lower_by: lower, "knee-kneel": kneeling } =
    who.if_everybody_we_do_not_see_had_done_as_much_worse_as_those_who_had_help;
  const [[, formsFirst], [fewer, formsSecond]] = Object.entries(change.returned_of_100_asked);
  const { same_hospital_from_year_to_year: moreForms } =
    who.hospitals_with_many_and_with_few.returned.kneeling["10_more_in_100"];
  const repeats = ["knee", "hip"]
    .flatMap((joint) => Object.values(quality.rows[joint]))
    .reduce((sum, { repeat_operations: rows }) => sum + rows, 0);
  const [widest] = age.largest_by_age;
  const widestGoal = questions.find(({ id }) => id === widest.question);
  return {
    off: off.toFixed(1),
    chance: chance.toFixed(1),
    "new-year": Object.keys(tested).at(-1),
    "worst-goal": worstGoal.name,
    "worst-joint": worstGoal.joint,
    "worst-off": worstOff.toFixed(1),
    changed: changed.changed,
    "changed-fell": (-changed.points).toFixed(1),
    "unchanged-fell": (-unchanged.points).toFixed(1),
    failing: /more than (\d+) points/.exec(unseen.how_to_read.failed)[1],
    failed: unseen.failed ? "It did fail." : "Neither happened.",
    ours: ours.toFixed(1),
    model: model.toFixed(1),
    "ours-later": oursLater.toFixed(1),
    "model-later": modelLater.toFixed(1),
    "same-answers": same.toFixed(1),
    apart: Math.round(apart),
    "pain-knee": of("knee-pain", "ours"),
    "pain-hip": of("hip-pain", "ours"),
    "pain-knee-model": of("knee-pain", "model"),
    "pain-hip-model": of("hip-pain", "model"),
    worries: number(worries.length),
    "worries-alike": number(worries.filter(({ traits }) => traits.length === 0).length),
    seen: 100 - whatIf.of_100_operated_we_do_not_see,
    unseen: whatIf.of_100_operated_we_do_not_see,
    "seen-kneel": inRecords(who, exampleOf(facts)).kneeling,
    "lost-before": lost.never_filled_in_the_first_form,
    "lost-match": lost.sent_back_both_but_could_not_be_matched,
    "lost-after": lost.filled_in_the_first_form_only,
    "more-forms": 10, // as the name in the file says
    "more-moved": Math.abs(moreForms.points),
    "helped-knee": Math.abs(helped.knee.points).toFixed(1),
    "helped-hip": Math.abs(helped.hip.points).toFixed(1),
    "if-worse": Math.round(lower),
    "kneel-if-worse": kneeling.it_would_be,
    "kneel-everyone": kneeling.counted,
    "blank-knee": Math.abs(blank.knee.points).toFixed(1),
    "blank-hip": Math.abs(blank.hip.points).toFixed(1),
    faults: quality.faults.found.length,
    "faults-in-words": IN_WORDS[quality.faults.found.length],
    "year-fewer": fewer,
    "forms-first": Math.round(formsFirst),
    "forms-second": Math.round(formsSecond),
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
    ...Object.fromEntries(
      ["knee", "hip"].flatMap((joint) =>
        [
          ["theirs", "official"],
          ["ours", "our_count"],
        ].flatMap(([whose, key]) => [
          [`score-${joint}-${whose}`, official[joint][key].improved.toFixed(1)],
          [`better-${joint}-${whose}`, official[joint][key].much_better_with_repeat_operations.toFixed(1)],
        ]),
      ),
    ),
    "official-year": official.year,
    "guide-ours": facts["knee-better-everyone"].value,
    "ai-questions": chatbots.questions.length,
    "ai-page": chatbots.compared_with.like_them.off_by.toFixed(1),
    "ai-everyone": chatbots.compared_with.everyone.off_by.toFixed(1),
    "ai-count": IN_WORDS[Object.keys(chatbots.ais).length],
    "ai-closest": facts["ai-alone-memory-least"].value.toFixed(1),
    "ai-furthest": facts["ai-alone-memory-most"].value.toFixed(1),
    "ai-least": facts["ai-alone-memory-least"].text,
    "ai-most": facts["ai-alone-memory-most"].text,
    ...Object.fromEntries(
      ["answers", "numbers", "lowest", "highest", "truth", "at-all", "close", "sources"].map((name) => [
        `ai-${name}`,
        Math.round(facts[`ai-alone-kneel-${name}`].value),
      ]),
    ),
    ...ofTheWeb(chatbots.with_the_web),
    "years-from": facts["years-from"].text,
    "years-to": facts["years-to"].text,
  };
}
