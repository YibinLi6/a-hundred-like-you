// The rows of "Why 12 and not 30?" (compare.js): groups of people one below the other, each with its number and with its
// hundred side by side. First everyone, then all who have one thing in common with the visitor, and last the people like
// them. A tap on a few words counts again by something else: by how it was before the operation, by women and men, by age.
//
// All of that is added up here in the page, from the tables that are here already. Only the desks' tables don't hold age.
// So the figures for the four ages come from a file of their own (tools/ages.mjs), and this part says so.

import { groupOf, inFigures, NEW_JOINT, sayPeople } from "../../count/sentences.js";
import { cast, drawPerson, SCENES, SvgPen } from "../../crowd/draw.js";
import { ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill, label } from "../../ui/dom.js";
import { capital, t, together } from "../../ui/translate.js";
import { AGE, apart, WHY } from "../compare/groups.js";
import { sayGroup } from "../compare/on-stage.js";
import { firstTitle, isAnother, keepingPlace } from "./compare.js";
import { addStyles } from "./styles.js";
import { forWhom, fromMe, smooth } from "./wording.js";

/** What the figure can be counted by: the title of these rows, and the words that lead there. */
const COUNTED_BY = {
  now: [t`How it was before the operation`, t`how it was before`],
  disability: [t`With and without a disability`, t`disability`],
  conditions: [t`With and without other illnesses`, t`other illnesses`],
  sex: [t`Women and men`, t`women and men`],
  long: [t`How long it had been a problem`, t`how long it had been a problem`],
  anxious: [t`Anxious or low before the operation`, t`feeling anxious or low`],
  [AGE]: [t`What was it at my age?`, t`age`],
};
/** Whom the four ages are counted from, unless they are people like the visitor. */
const EVERYONE = { knee: t`Everyone with a new knee`, hip: t`Everyone with a new hip` };
/** In the order of AGES in count/ages.js. */
const AGED = [t`Under 60`, t`60 to 69`, t`70 to 79`, t`80 or over`];

/** What stands below rows that lie no further apart than this, as apart() in groups.js calls it. */
const NO_CAUSE = { hardly: t`That is hardly a difference.`, chance: t`Chance alone could make that difference.` };

/** With fewer people than this, chance moves a figure by some points. Then each row tells how many they are. */
const FEW = 1000;
/** The most lines that a hundred people stand in. How many it takes is a matter of the window (compare.css). */
const LINES = 4;

/** Some people side by side, nobody in front of anybody else. Each row lets its colours shine through them. With `sex` they are all women, or men. */
function outlines(count, sex) {
  const cell = 14,
    tall = 36,
    pen = new SvgPen(cell * count, tall, { digits: 1 }),
    colours = { ...SCENES.arrive, ground: "none", quiet: "#000" };
  cast(undefined, sex)
    .slice(0, count)
    .forEach((who, i) =>
      drawPerson(pen, { who, pose: "stand", x: (i + 0.5) * cell, y: tall - 1, size: 33, quiet: true, colours }),
    );
  return `url("data:image/svg+xml,${encodeURIComponent(pen.toString())}")`;
}

const sameGroup = (one, other) =>
  JSON.stringify(Object.entries(one).sort()) === JSON.stringify(Object.entries(other).sort());

const asGroup = (question, answer, { step }) => ({ step, said: sayGroup(question, answer, step) });

/** `title` and `body` are what is filled in here, both in `part`. `stage` puts a group of other people on the stage. */
export async function compared(page, { part, title, body, stage }) {
  await addStyles("css/compare.css");
  const { visit } = page;
  const about = el("p", { class: "t-label" }),
    rows = el("ol", { class: "sets" }),
    honest = el("p", { class: "t-head" }),
    small = el("p", { class: "small" }),
    others = el("p", { class: "by" });
  for (const [name, sex] of [["--people"], ["--woman", "woman"], ["--man", "man"]])
    body.style.setProperty(name, outlines(100 / LINES, sex));
  // They come in when somebody can see them, or is there with the Tab key.
  const seen = () => rows.classList.add("seen");
  new IntersectionObserver(
    ([{ isIntersecting }]) => {
      if (isIntersecting) seen();
    },
    { rootMargin: "0% 0% -20%" },
  ).observe(rows);
  rows.addEventListener("focusin", seen);

  /** What stands there now: what somebody has tapped on, or what the guide has counted, or else what each answer begins with. */
  function wanted(question, shown) {
    const { open } = visit.comparison,
      hasWhy = Boolean(shown.answer.steps[shown.step]);
    const isThere =
      open?.question === question.id &&
      (open.match || (open.by === WHY ? hasWhy : visit.comparison.canCount(question, open.by)));
    return isThere ? open : { by: hasWhy ? WHY : AGE };
  }

  /** The rows as they are shown: [{ name, step, tap?, isOn }]. `unknown`, for the ages, is of how many of 100 people the files don't tell it. */
  async function read(question, shown, { by, match, ofAll }) {
    const { answer, step, group } = shown,
      mine = group === "everyone" || ofAll ? null : answer.steps[step];
    if (by === AGE && !match) {
      const { ages, unknown } = await visit.count.ages(question.id, mine?.match ?? {});
      return { unknown, all: ages.map((one, i) => ({ name: AGED[i], step: one.people ? one : null })) };
    }
    const all = visit.comparison.rows(question, { by, match, ofAll }),
      isSingle = by === WHY && !match && all.length === 2;
    const nameOf = (row) => {
      if (row.isEveryone) return capital(t`everyone`);
      const who = capital(groupOf(question, row));
      if (by === WHY || match)
        return !row.isTheirs
          ? who
          : isSingle
            ? forWhom(t`${who}, like you`, page.whose)
            : page.whose
              ? smooth(t`Like your ${t(page.whose)}`)
              : t`People like you`;
      return by === "now"
        ? t(question.answers[question.levels.indexOf(row.match.now)])
        : capital(groupOf(question, { match: { [by]: row.match[by] } }));
    };
    return { all: all.map((row) => ({ ...row, name: nameOf(row), canStand: Boolean(row.step?.hundred) })) };
  }

  /** One group: its name, its number and its hundred. */
  function draw({ name, step, match = {}, tap, isOn }, i, hasFew) {
    if (!step)
      return el(
        "li",
        { class: "few" },
        el(
          "div",
          { class: "set" },
          el("span", { class: "name" }, name),
          " ",
          el("span", { class: "size" }, t`Fewer than ${ENOUGH_PEOPLE} people`),
        ),
      );
    const of100 = ofHundred(step.share),
      { text } = inFigures(of100),
      size = hasFew && sayPeople(step);
    const looks = [
      el("span", { class: "name" }, name, size && el("span", { class: "size" }, " ", size)),
      " ",
      el("b", { class: of100 % 100 === 0 && "wordy" }, text),
      el(
        "span",
        { class: "side-by-side" },
        Array.from({ length: LINES }, () => el("i")),
      ),
    ];
    const said = t`${name}: ${text} of 100`; // "Everyone 30" could be thirty of them
    const set = tap
      ? el("button", { class: "set", type: "button", "aria-pressed": String(isOn), onClick: tap }, looks)
      : el(
          "div",
          { class: "set" },
          el("span", { class: "ears" }, together(t`${said}.`, size)),
          el("div", { "aria-hidden": "true" }, looks),
        );
    if (tap) label(set, "aria-label", size ? together(t`${said}.`, size) : said);
    return el(
      "li",
      { style: { "--i": i, "--n": of100, ...(match.sex && { "--people": `var(--${match.sex})` }) } },
      set,
    );
  }

  const titleOf = (shown, { by, match }) =>
    match ? t`How was it for others?` : by === WHY ? firstTitle(page, shown) : fromMe(COUNTED_BY[by][0], page.whose);

  let run = 0,
    last = "";
  /** Writes everything anew. `isWaiting` only keeps the room for what will stand there. */
  function write(question, staged, shown, { by, match, ofAll }, { all, unknown }, isWaiting = false) {
    const { answer, step, group } = shown;
    const isLikeYou =
      group !== "everyone" &&
      !ofAll &&
      by !== WHY &&
      !match &&
      (by === AGE || Object.keys(answer.steps[step]?.match ?? {}).some((fact) => fact !== by));
    const isOn = (row) =>
      staged
        ? sameGroup(staged.step.match, row.match ?? {})
        : group === "everyone"
          ? Boolean(row.isEveryone)
          : Boolean(row.isTheirs);
    const tap = (row) => () => {
      if (row.isEveryone || row.isTheirs) visit.choose(question.id, row.isEveryone ? "everyone" : step);
      stage(row.isEveryone || row.isTheirs ? null : asGroup(question, answer, row));
    };
    const isAges = by === AGE && !match,
      hasFew = all.some((row) => row.step && row.step.people < FEW);
    body.classList.toggle("to-come", isWaiting);
    fill(title, titleOf(shown, { by, match }));
    const whom = isAges && EVERYONE[question.joint];
    fill(about, isLikeYou ? forWhom(t`People otherwise like you`, page.whose) : whom);
    const now = JSON.stringify([question.id, by, match, isLikeYou]);
    if (now !== last) rows.classList.remove("seen"); // so they come in once more
    last = isWaiting ? "" : now;
    fill(
      rows,
      all.map((row, i) => draw({ ...row, tap: row.canStand && tap(row), isOn: isOn(row) }, i, hasFew || isAges)),
    );
    const isWhy = by === WHY && !match,
      chance = t`With few people, chance can change a number a lot.`;
    const noCause = NO_CAUSE[apart(all.flatMap((row) => row.step ?? []))],
      cause =
        isWhy && isAnother(shown) ? t`Nobody can say what caused it.` : t`Nobody can say what caused the difference.`;
    fill(
      honest,
      el("span", {}, noCause ?? (isAges ? chance : cause)),
      (isWhy || match) && all.length > 2 && [" ", el("span", {}, t`Compare each row with the first one.`)],
    );
    const source =
      isAges &&
      together(
        t`These four come straight from NHS England's files.`,
        t`For ${unknown} of 100 people with ${NEW_JOINT[question.joint]}, the files don't tell the age.`,
      );
    const hasChance = hasFew && (noCause || !isAges); // or the line above has said it already
    fill(small, (hasChance || source) && together(hasChance && chance, source));
    const more = [...question.traits, AGE].filter(
      (fact) => (fact !== by || match) && visit.comparison.canCount(question, fact),
    );
    const words = (text, what) =>
      el("button", { class: "words", type: "button", onClick: () => count({ question: question.id, by: what }) }, text);
    fill(
      others,
      answer.steps[step] && !isWhy && words(firstTitle(page, shown), WHY),
      more.length > 0 && el("span", {}, t`Count again by`),
      more.map((fact) => words(COUNTED_BY[fact][1], fact)),
    );
    if (!rows.isConnected) fill(body, about, rows, honest, small, others);
    requestAnimationFrame(() => {
      if (rows.offsetParent && rows.getBoundingClientRect().top < innerHeight * 0.8) seen();
    });
  }

  return {
    /** The group that the guide has counted for somebody, as the stage has it, or null when there is none that a hundred people can stand for. */
    named(question) {
      const row = visit.comparison.named;
      return row?.step?.hundred && !row.isTheirs ? asGroup(question, visit.shown(question.id).answer, row) : null;
    },
    /** `staged` is the group of other people who stand on the stage, or null. */
    async draw(question, staged) {
      const mine = ++run,
        shown = visit.shown(question.id),
        view = wanted(question, shown);
      const coming = read(question, shown, view);
      if (!rows.isConnected && view.by === AGE && !view.match)
        keepingPlace(part, () =>
          write(
            question,
            staged,
            shown,
            view,
            { all: AGED.map((name, i) => ({ name, step: { people: FEW, share: (i + 1) / 10 } })), unknown: 10 },
            true,
          ),
        );
      const told = await coming;
      if (mine !== run) return;
      body.removeAttribute("aria-busy");
      keepingPlace(part, () => write(question, staged, shown, view, told));
    },
  };

  /** Counts by something else. The words that were tapped are gone then, so the title gets the focus, and says by then what is counted now. */
  function count(what) {
    visit.comparison.show(what);
    fill(title, titleOf(visit.shown(what.question), what));
    body.classList.add("to-come");
    title.closest("section").scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
    title.focus({ preventScroll: true });
  }
}
