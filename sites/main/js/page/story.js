// "Who did what" begins with the story of the visit: who did what, one step after the other,
// along a line that hands on from one to the next. What tells the three apart is what a step is made of: what the visitor
// did is a slip of paper, an AI is somebody who stands on a stage, and what the page did is set in type.

import { QUESTIONS } from "../../agents/asks-back.js";
import { sayAmong, sayPeople } from "../../count/sentences.js";
import { ASKED_WORDS, exactly, writtenIn } from "../../ui/asked.js";
import { el } from "../../ui/dom.js";
import { clerkOf, giver } from "../../ui/handover.js";
import { nodesOf } from "../../ui/parts.js";
import { COMMA, decimal, langOf, list, ours, Sentence, SPACE, t } from "../../ui/translate.js";
import { NEVER_WRITTEN } from "../proposal.js";
import { storyOf, withoutParts } from "../steps.js";
import { ASKED, whoPassedOn } from "./asking.js";
import { addStyles } from "./styles.js";
import { DESKS, forWhom } from "./wording.js";

const WHO = { you: t`You`, page: t`This page` };
/** What each of the three does here, whatever happens in a visit. */
const EACH_DOES = t`You write, tap and allow. An AI reads and answers. This page counts, and checks what the AI says.`;
const NO_AI = { wrote: t`No AI took part. The page went by the words it knows.`, tapped: t`No AI took part.` };
const OURS = {
  goal_finder: t`Goal finder`,
  sheet_writer: t`Sheet writer`,
  guide: t`Guide`,
  listener: t`Safety check`,
  go_between: t`Go-between`,
};
/** What the listener has found. listener.js says what each of its words means. */
const HEARD = {
  NO: t`There were none.`,
  NOW: t`There was one.`,
  TODAY: t`Found something that a nurse or a doctor should hear of today.`,
  TALK: t`Found that somebody needs to talk to someone now.`,
};
/** Whom our guide can ask, by the names of its tools. */
const ASKS = {
  ...DESKS,
  my_hospital_desk: t`the desk for your hospital`,
  goal_finder: t`the goal finder`,
  sheet_writer: t`the sheet writer`,
};

/** So many characters of a message are enough to know it again. */
const ENOUGH = 120;
const start = (text) =>
  text.length <= ENOUGH
    ? text
    : `${text.slice(0, text.lastIndexOf(" ", ENOUGH) + 1 || ENOUGH).replace(/[\s.,;:…]+$/, "")}…`;

/**
 * A sentence as a printer would set it. Somebody's own words can end with a full stop of their language, or a question
 * mark. Then ours is one too many: “…again.”. And an apostrophe is a curved one, like the quotation marks around it.
 */
const asPrinted = (words) =>
  words instanceof Sentence
    ? words.changed((text) =>
        text.replace(/(\p{L})'(?=\p{L})/gu, "$1’").replace(/([.?!…。．？！।॥۔؟]["”’»]+)[.。](?=\s|$)/gu, "$1"),
      )
    : words;
const line = (...words) => el("p", {}, words.map(asPrinted));
const inTurn = (...sentences) =>
  sentences.some(Boolean) &&
  line(sentences.filter(Boolean).map((sentence, i) => [i > 0 && SPACE, asPrinted(sentence)]));
const theirs = (quote) => el("q", { dir: "auto", lang: langOf(quote) }, start(quote));
const quoted = (quotes) => list(quotes.map((quote) => t`“${start(quote)}”`));
const large = (...words) => el("p", { class: "t-sub" }, words);

function saidByYou(act) {
  const { answered, skipped, letters } = act;
  switch (act.did) {
    case "wrote":
      return el("p", { class: "wrote" }, theirs(act.text));
    case "chose goals":
      return line(t`Tapped ${list(act.names)}.`);
    case "tapped":
      return inTurn(
        answered === 1
          ? t`Answered 1 question with a tap.`
          : answered > 0 && t`Answered ${answered} questions with a tap.`,
        skipped === 1 ? t`Skipped 1 question.` : skipped > 0 && t`Skipped ${skipped} questions.`,
        !answered && !skipped && t`Changed an answer.`,
        answered > 0 && t`No AI has read the answers. They stayed on this page.`,
      );
    case "agreed":
      return line(
        letters === 1
          ? t`Let this page ask one website.`
          : letters === 2
            ? t`Let this page ask both websites.`
            : t`Let this page ask ${letters} websites.`,
      );
    case "pressed":
      return line(t`Tapped ${t`“${act.button}”`}.`);
    case "sent it":
      return line(t`Sent that question.`);
    case "answered back":
      return line(t`Answered “${t(QUESTIONS[act.question].asks)}” Only the answer went out.`);
    default:
      return line(t`Said no. Nothing was sent.`);
  }
}

/** The desk for a hospital has the name of a real one, so whose website it is stands beside that. */
const isOurs = (site) => site?.whose === "hospital" && t`It's one of our own websites.`;

/** What came back from another website, whether an AI had a part in it or not. */
function brought({ entry, all }, { some, none }) {
  const { reply, whose, asks } = entry,
    cards = reply?.shown.length ?? 0;
  if (entry.failed) return [ours(entry.failed)];
  const what =
    whose === "partner"
      ? t`It answered in its own words.`
      : cards === 0
        ? none
        : whose === "hospital"
          ? t`It said which of its figures fits.`
          : all
            ? some(cards, all)
            : t`It sent cards.`;
  return [what, asks && t`It asked back: “${t(QUESTIONS[asks.question].asks)}”`, asks && whoPassedOn(asks)];
}

function doneByAi(act, site) {
  const { quotes, tools = [] } = act;
  switch (act.did) {
    case "heard":
      return line(
        quotes.length
          ? t`Heard ${quoted(withoutParts(quotes))}.`
          : act.isAlarm
            ? t`Heard a sign that may need help now.`
            : t`Heard no wish in it.`,
      );
    case "failed":
      return inTurn(isOurs(site), ours(act.why));
    case "listened":
      return inTurn(t`Looked for signs that somebody needs a doctor right now.`, HEARD[act.heard]);
    case "took part":
      return line(t`Was asked, and gave an answer.`);
    case "translated":
      return line(t`Put that into your language.`);
    case "kept back":
      return line(t`Kept that question back, because you had written “${act.because}”.`);
    case "wrote questions":
      return line(t`Wrote questions for your appointment.`);
    case "read on":
      return line(
        act.desk
          ? t`Read the answer of ${act.whose}, and wrote a question for ${DESKS[act.desk]}.`
          : act.isRefused
            ? t`Read the answer of ${act.whose}, and wrote a question.`
            : t`Read the answer of ${act.whose}, and had nothing to ask.`,
      );
    case "chose": {
      const whom = tools
        .filter((name) => !name.startsWith("website_"))
        .map((name) => ASKS[name] ?? t`a website of another team`);
      return line(whom.length ? t`Chose to ask ${list(whom)}.` : t`Chose what this page does next.`);
    }
    case "looked":
      return inTurn(
        isOurs(site),
        ...brought(act, {
          some: (cards, all) => t`Brought ${cards} of its ${all} cards.`,
          none: t`Found no card on this.`,
        }),
      );
    default:
      return line(t`Answered in its own words.`);
  }
}

function doneByPage(act, page, before) {
  const { sites = [], quotes = [], figures, struck = [], people } = act;
  switch (act.did) {
    case "read":
      return [
        act.refused.length > 0 && [
          large(act.refused.map((quote, i) => [i > 0 && COMMA, el("s", {}, t`“${start(quote)}”`)])),
          line(t`Crossed out: you never wrote that.`),
        ],
        inTurn(
          act.by === "words"
            ? t`Went by the words it knows.`
            : act.asked + act.unasked.length > 0 &&
                (act.refused.length > 0 ? t`Found the rest in your own words.` : t`Found that in your own words.`),
          act.asked === 1
            ? t`It fits one of the questions that patients were asked.`
            : act.asked > 0 && t`It fits ${act.asked} of the questions that patients were asked.`,
          act.unasked.length > 0 && t`Nobody was asked about ${quoted(act.unasked)}.`,
        ),
      ];
    case "counted": {
      const { can } = page.visit.questions.get(act.question),
        isFirst = before?.did !== "counted",
        isAnother = before?.people !== people;
      const from = act.isLikeThem
        ? t`Added up ${act.desks} hospitals and found ${people} people like you.`
        : t`Added up ${act.desks} hospitals, with the answers of ${people} people.`;
      return [
        isFirst && line(forWhom(from, page.whose)),
        el(
          "p",
          { class: "t-sub tally" },
          forWhom(sayAmong(act, act.isLikeThem), page.whose).with(({ text }) => el("b", {}, text)),
        ),
        line(t(can), !isFirst && isAnother && [" (", sayPeople(act), ")"]),
      ];
    }
    case "offered": {
      const whom = list(sites.map(({ kind, name }) => DESKS[kind] ?? name));
      return line(quotes.length ? t`Saw ${quoted(quotes)} and offered to ask ${whom}.` : t`Offered to ask ${whom}.`);
    }
    case "asked": {
      const desk = DESKS[act.entry.whose] ?? act.entry.site;
      return inTurn(
        act.entry.isAnswer ? t`Passed your answer on to ${desk}.` : t`Asked ${desk}, without an AI.`,
        act.entry.whose === "partner" && t`It is another team's website.`,
        isOurs(act.entry),
        ...brought(act, {
          some: (cards, all) => t`It sent ${cards} of its ${all} cards.`,
          none: t`It has no card on this.`,
        }),
      );
    }
    case "filled in":
      return [
        struck.length > 0 && [
          large(struck.map(({ text }, i) => [i > 0 && COMMA, el("s", {}, start(text))])),
          line(t`Crossed out: ${list([...new Set(struck.map(({ why }) => why))].map((why) => t(why)))}.`),
        ],
        figures > 0 &&
          line(
            figures === 1
              ? t`Put in the number itself. The AI only said where it goes.`
              : t`Put in ${figures} numbers itself. The AI only said where they go.`,
          ),
      ];
    case "said instead":
      return line(t`Did not let that stand, and used words of its own.`);
    default:
      return line(t`Answered by itself, without an AI.`);
  }
}

// --- Word for word -------------------------------------------------------------------------------
// For whoever wants to know what really went through the wires. The lists below have the same calls with all that went out.

const more = (summary, ...content) =>
  el("details", { class: "proof" }, el("summary", {}, el("span", {}, summary)), el("div", { class: "exact" }, content));
/** What went out and what came back stand side by side where there is room. */
const headed = (title, ...content) => content.some(Boolean) && el("div", {}, el("h4", {}, title), content);
const link = (href) =>
  el("a", { href, target: "_blank", rel: "noopener noreferrer" }, href.replace(/^https?:\/\//, ""));

/** What became of an AI's words on the page. */
function madeOf({ line: said, read, sent = [] }, page, card) {
  if (read) {
    const goals = read.goals.map(({ quote, question }) => [
      t`“${start(quote)}”`,
      COMMA,
      question ? el("b", {}, t(page.visit.questions.get(question).name)) : t`which nobody was asked about`,
    ]);
    return el(
      "ul",
      {},
      goals.map((words) => el("li", {}, words)),
      read.refused.map(({ quote, why }) =>
        el(
          "li",
          {},
          el("s", {}, t`“${start(quote)}”`),
          COMMA,
          why === NEVER_WRITTEN ? t`which you never wrote` : t`left out`,
        ),
      ),
    );
  }
  if (said) return el("p", { dir: "auto" }, nodesOf(said, { card }));
  return sent.map(({ what, site, whose }) => el("p", {}, t`To ${DESKS[whose] ?? site}:`, SPACE, theirs(what)));
}

function wordForWord({ entry, made }, page, card) {
  if (!entry.reply) return null;
  const written = writtenIn(entry.reply),
    hasGap = made.line?.some(({ type }) => type === "number") && /\[\w+:/.test(written);
  return more(
    t`Word for word`,
    headed(t`What the AI wrote`, exactly(written)),
    headed(t`What the page made of it`, madeOf(made, page, card)),
    hasGap && line(t`In square brackets the AI names a figure that it doesn't have. This page put the figure in.`),
    line(`${entry.model}, ${entry.to}`),
  );
}

/** What another website was sent, what it sent, and what it never got. */
function exchangeWith({ entry }, page) {
  const { what, reply, from, byCode } = entry,
    hasAnswered = page.visit.snapshot().taps.some(([, value]) => value !== null);
  const wrote = page.voice.agents.transcript.filter(({ who, text }) => who === "visitor" && !what.includes(text));
  const kept = [
    hasAnswered && t`your answers to the short questions`,
    wrote.length > 0 && t`the rest of what you wrote`,
  ].filter(Boolean);
  return more(
    t`Word for word`,
    from &&
      line(
        byCode
          ? t`This page asked at its address for other websites:`
          : t`This page fetched the file that describes its agents, and ran them in your browser:`,
        SPACE,
        link(new URL(from).href),
      ),
    headed(ASKED_WORDS.ai.out, exactly(what)),
    reply?.text && headed(ASKED_WORDS.ai.back, exactly(reply.text)),
    kept.length > 0 && line(t`Not sent to it: ${list(kept)}.`),
  );
}

/** One of the files that a figure was added up from. */
function fileOf({ question, region: known, desks }, page) {
  const region = page.visit.count.regions.find(({ id }) => id === known);
  return (
    region &&
    more(
      t`Where the figures come from`,
      line(
        t`${t(region.name)}, all hospitals in one file:`,
        SPACE,
        link(new URL(`bundles/${question}.bin`, `${region.origin}/`).href),
      ),
      line(t`Adding them up needs no AI. Each hospital's website has an agent, too, for questions in words.`),
      line(t`You can add up all ${desks} yourself on ${el("a", { href: "check/" }, t`Check our work`)}.`),
    )
  );
}

/** What can be opened below something that an AI or the page did. Of several figures in a row the last one has the file. */
function proofOf(act, next, page, card) {
  if (act.did === "counted") return next?.did !== "counted" && fileOf(act, page);
  if (!act.entry) return null;
  return ["looked", "asked"].includes(act.did) ? exchangeWith(act, page) : wordForWord(act, page, card);
}

/** The name of an agent that has none here, such as "Some helper" for some_helper. */
const plain = (agent) =>
  String(agent || "agent")
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());

/** Who it was. Whoever listens hears that first, in every step. */
function nameOf({ who, agent, site, ms }) {
  if (who !== "ai") return el("p", { class: "hand" }, el("b", {}, WHO[who]));
  const whose = !site
    ? t`an AI`
    : site.whose === "partner"
      ? t`an AI from somebody else's website`
      : t`an AI from another website of ours`;
  return el(
    "p",
    { class: "hand" },
    el("b", {}, site ? ASKED.sites.name(site) : (OURS[agent] ?? plain(agent))),
    COMMA,
    whose,
    ms >= 50 && [COMMA, el("span", { class: "took" }, t`${decimal(ms / 1000, 1)} seconds`)],
  );
}

function stepOf(page, step, card) {
  const { who, acts, site } = step;
  const says = {
    you: saidByYou,
    ai: (act) => doneByAi(act, site),
    page: (act, i) => doneByPage(act, page, acts[i - 1]),
  }[who];
  const proofs = acts.map((act, i) => proofOf(act, acts[i + 1], page, card));
  return el(
    "li",
    { class: `step by-${who}` },
    who === "ai" && (site ? clerkOf(site.whose) : giver()),
    nameOf(step),
    el(
      "div",
      { class: "deed" },
      who === "you"
        ? el("div", { class: "note" }, acts.map(says))
        : who === "ai"
          ? acts.map(says)
          : acts.map((act, i) => [says(act, i), proofs[i]]),
    ),
    who === "ai" && proofs,
  );
}

/** What only the page knows: the names of goals, and how many cards a desk has. */
async function complete(page, steps) {
  const { visit } = page;
  await Promise.all(
    steps
      .flatMap(({ acts }) => acts)
      .map(async (act) => {
        if (act.did === "chose goals") act.names = act.questions.map((id) => t`“${t(visit.questions.get(id).name)}”`);
        if (act.entry?.reply?.shown?.length && act.entry.whose in DESKS)
          act.all = (await visit.partners?.cards(act.entry.whose).catch(() => null))?.length;
      }),
  );
}

/** Some open this to see who made the page. That stands at the foot of the first screen, and a window of its own leaves the visit as it is. */
const toMaker = () => el("a", { href: "./#end", target: "_blank", rel: "noopener noreferrer" }, t`Who made this page?`);

/** The whole story as one element, or null as long as nothing has happened. `card` says what a reference stands for. */
export async function drawStory(page, { card }) {
  const nameOnly = (ref) => {
    const known = card(ref);
    return known && { title: known.title, names: known.names };
  };
  const { transcript, log } = page.voice.agents;
  const { steps, more, hasAi } = storyOf({ notes: page.story.notes, transcript, log });
  if (steps.length === 0) return null;
  await Promise.all([complete(page, [...steps, ...more.flatMap((group) => group.steps)]), styles()]);
  const listOf = (some) =>
    el(
      "ol",
      { class: "relay" },
      some.map((step) => stepOf(page, step, nameOnly)),
    );
  const parts = [],
    hasWritten = [...steps, ...more.flatMap((group) => group.steps)].some(({ acts }) =>
      acts.some(({ did }) => did === "wrote"),
    );
  const noAi = !hasAi && NO_AI[hasWritten ? "wrote" : "tapped"];
  let from = 0;
  for (const { after, questions, steps: behind } of more) {
    if (after > from) parts.push(listOf(steps.slice(from, after)));
    from = after;
    parts.push(
      el(
        "details",
        {},
        el(
          "summary",
          {},
          el(
            "span",
            {},
            questions === 0
              ? t`And ${behind.length} more steps`
              : questions === 1
                ? t`And 1 more question`
                : t`And ${questions} more questions`,
          ),
        ),
        listOf(behind),
      ),
    );
  }
  if (steps.length > from) parts.push(listOf(steps.slice(from)));
  return el("div", { class: "story rule" }, el("p", { class: "each" }, noAi || EACH_DOES, SPACE, toMaker()), parts);
}

let coming = null;
/** Fetches how it looks, once. */
export const styles = () =>
  (coming ??= addStyles("css/story.css").catch(() => {
    coming = null;
  }));
