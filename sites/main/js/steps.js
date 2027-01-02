// Who did what in this visit, in its order: the visitor, an AI, or the page itself. "Who did what" begins with it.
// Nobody needs this before they open that, so it is not in story.js, which is there from the first moment.

import { wordIn } from "../agents/listener.js";
import { findExact } from "../agents/quotes.js";
import { ABOUT_THEIR_LIFE } from "./action-list.js";
import { GO_BETWEEN } from "./go-between.js";
import { NEVER_WRITTEN } from "./proposal.js";

/** So many steps are in sight. The others are one tap away. */
const IN_SIGHT = 10;
/** Whoever only taps after their first message goes the whole way to the paper in one piece. That much of it is in sight. */
const AT_FIRST = 14;
/** A question, somebody who listens for a call for help, an answer, and what the page made of it. */
const SHORT = 4;
/** Those of our agents whose words the visitor reads, or who can choose what comes next. */
const SPEAKS = ["guide", "goal_finder", "sheet_writer"];

/** The host in the address of a site. The log can have the host alone, such as "localhost:8100". */
const hostOf = (site = "") => (/^https?:/.test(site) ? new URL(site).host : site);
const isOver = ({ reply, failed }) => Boolean(reply || failed);

/**
 * The story as steps: { steps, more, hasAi }. A step is { who: "you"|"ai"|"page", acts: [{ did, … }] }, and one of an AI
 * also has `agent`, `ms`, and `site`, the entry of the log for another website whose agent it was. An act that has an
 * `entry` can be shown word for word: what the log has of it, and in `made` what became of that on the page, as far as
 * something did: { line } with the parts the visitor read, { read } as in a note, or { sent } with entries of the log.
 * `more` are the steps that are too many to be in sight, in groups that go behind the step with the number `after`:
 * [{ after, questions, steps }]. `questions` is how many questions to the guide are in there.
 */
export function storyOf({ notes, transcript, log }) {
  const chapters = [[]]; // each message of the visitor begins one
  const partners = log.filter(({ kind }) => kind === "partner"),
    hosts = new Set(partners.map(({ to }) => to));
  let turn = {}, // what an AI has done for the last message
    message = "";

  const step = (who, act, more = {}) => {
    const chapter = chapters.at(-1),
      last = chapter.at(-1);
    const isSame =
      last?.who === who && last.agent === more.agent && !last.site === !more.site && last.site?.to === more.site?.to;
    if (isSame) {
      last.acts.push(act);
      if (more.ms) last.ms += more.ms;
    } else chapter.push({ who, acts: [act], ...more });
  };
  /** The calls that the agent of another website has made for one request: until the next request that went there. */
  const callsFor = (entry) => {
    const next = partners.find(({ id, to }) => id > entry.id && to === entry.to)?.id ?? Infinity;
    return log.filter(
      ({ id, kind, site }) => kind === "model" && id > entry.id && id < next && hostOf(site) === entry.to,
    );
  };

  const tellPartner = (entry) => {
    const calls = callsFor(entry),
      ms = calls.reduce((sum, call) => sum + (call.ms ?? 0), 0),
      by = { agent: "", ms, site: entry };
    const failed = calls.findLast((call) => call.failed)?.failed ?? entry.failed;
    if (!isOver(entry)) return;
    if (calls.length && (entry.byCode || entry.failed)) step("ai", { did: "failed", why: failed }, by);
    else if (!entry.byCode) step("ai", entry.failed ? { did: "failed", why: failed } : { did: "looked", entry }, by);
    if (entry.byCode) step("page", { did: "asked", entry });
    turn.hasBrought = true;
    turn.asking?.made.sent.push(entry);
  };

  const tellCall = (entry) => {
    const { agent, job, ms = 0, reply, failed } = entry,
      by = { agent, ms };
    if (hosts.has(hostOf(entry.site)) || !isOver(entry)) return; // that one belongs to another website: see tellPartner
    if (failed && job !== "aside") return step("ai", { did: "failed", why: failed }, by);
    const act = { entry, made: {} };
    if (job === "translation") return step("ai", (turn.translated = { did: "translated", ...act }), by);
    if (job === "aside") {
      const { asks } = partners.findLast(({ id, asks }) => id < entry.id && asks) ?? {};
      return asks?.state === "kept" && asks.by === "guide"
        ? step("ai", { did: "kept back", ...act, because: asks.because }, by)
        : undefined; // otherwise the visitor was asked, and that is told
    }
    if (agent === "listener")
      return step("ai", (turn.listened = { did: "listened", ...act, heard: wordIn(reply.text) }), by);
    if (agent === GO_BETWEEN) {
      const { site: whose, next = {} } = partners.findLast(({ id, next }) => id < entry.id && next) ?? {},
        { desk, question: what, isRefused } = next;
      const sent = what ? [{ what, whose: desk }] : [];
      step("ai", { did: "read on", ...act, made: { sent }, whose, desk, isRefused }, by);
      if (isRefused) step("page", { did: "said instead" });
      return;
    }
    if (!SPEAKS.includes(agent)) return step("ai", { did: "took part", ...act }, by);
    const proposed = reply.calls.find(({ name }) => name === "website_propose_goals"),
      wrote = reply.calls.find(({ name }) => name === "website_write_sheet");
    if (proposed) return step("ai", (turn.heard = { did: "heard", ...act, ...heardIn(proposed, message) }), by);
    if (wrote) return step("ai", { did: "wrote questions", ...act }, by);
    if (reply.calls.length)
      return step(
        "ai",
        (turn.asking = { did: "chose", ...act, made: { sent: [] }, tools: reply.calls.map(({ name }) => name) }),
        by,
      );
    if (!reply.text.trim()) return;
    step("ai", (turn.answer = { did: "answered", ...act }), by);
  };

  const tellLine = ({ who, text, parts = [], heard }) => {
    if (who === "visitor") {
      chapters.push([]);
      turn = {};
      message = text;
      return step("you", { did: "wrote", text });
    }
    if (heard && turn.listened) {
      // whom to call: that is no answer, and what the guide says to it comes besides
      turn.listened.made.line ??= parts;
      return;
    }
    for (const act of [turn.answer, turn.translated]) if (act) act.made.line ??= parts;
    const struck = parts.filter(({ type }) => type === "struck").map(({ text: words, why }) => ({ text: words, why })),
      figures = parts.filter(({ type }) => type === "number").length;
    const named = turn.answer && !turn.answer.entry.isUnsaid ? figures : 0; // those that an AI has named, and not the page
    if (struck.length || named) step("page", { did: "filled in", figures: named, struck });
    else if (turn.answer?.entry.isUnsaid) step("page", { did: "said instead" });
    else if (!turn.answer && !turn.hasBrought && !turn.hasRead) step("page", { did: "replied" });
  };

  let [chosen, tapped] = [[], { answered: 0, skipped: 0 }];
  const tellers = {
    line: (line) => transcript[line] && tellLine(transcript[line]),
    sent: (id) => {
      const entry = log.find((one) => one.id === id);
      if (entry) (entry.kind === "partner" ? tellPartner : tellCall)(entry);
    },
    read: ({ goals, refused, by }) => {
      turn.hasRead = true;
      if (by === "agent" && turn.heard) turn.heard.made.read = { goals, refused };
      const made = refused.filter(({ why }) => why === NEVER_WRITTEN).map(({ quote }) => quote);
      if (goals.length || made.length)
        step("page", {
          did: "read",
          by,
          refused: made,
          asked: goals.filter(({ question }) => question).length,
          unasked: goals.filter(({ question }) => !question).map(({ quote }) => quote),
        });
    },
    chosen: (now) => {
      const questions = now.filter(({ id }) => !chosen.some((one) => one.id === id)).map(({ question }) => question);
      chosen = now;
      if (questions.length) step("you", { did: "chose goals", questions });
    },
    tapped: (now) => {
      const answered = now.answered - tapped.answered,
        skipped = now.skipped - tapped.skipped;
      tapped = now;
      step("you", { did: "tapped", answered: Math.max(0, answered), skipped: Math.max(0, skipped) });
    },
    counted: (figure) => step("page", { did: "counted", ...figure }),
    decided: ({ yes, sites, quotes, by }) => {
      if (by)
        step("you", { did: "sent it" }); // an agent had written it, and that is told
      else {
        step("page", { did: "offered", sites, quotes });
        step("you", { did: yes ? "agreed" : "declined", letters: sites.length });
      }
      turn = {};
    },
    back: ({ question, isSent }) => step("you", { did: isSent ? "answered back" : "declined", question }),
    allowed: (yes) => step("you", { did: yes ? "agreed" : "declined", letters: 1 }),
    pressed: (button) => {
      step("you", { did: "pressed", button });
      turn = {}; // what comes back now is no answer to the last message
    },
  };
  for (const note of notes) for (const [what, news] of Object.entries(note)) tellers[what]?.(news);

  return { ...inSight(chapters.filter(({ length }) => length > 0)), hasAi: log.some(({ kind }) => kind === "model") };
}

/**
 * What the goal finder says that it has heard in a message, in its own words: { quotes, isAlarm }. Of each wish the page's
 * next step says whether it really stands there. Of what they told about their life, such as that they live alone, no step
 * says that. So only what does stand there is told.
 */
function heardIn({ arguments: json }, message) {
  let said = {};
  try {
    said = JSON.parse(json);
  } catch {
    /* then it has said nothing that anybody could read */
  }
  const [goals, unasked, also] = ["goals", "unasked", "also"].map((name) =>
    Array.isArray(said[name]) ? said[name] : [],
  );
  const isTheirs = (one) => Object.hasOwn(ABOUT_THEIR_LIFE, one?.about) && findExact(String(one.quote ?? ""), message);
  const quotes = [...goals, ...unasked, ...also.filter(isTheirs)]
    .map((one) => String(one?.quote ?? "").trim())
    .filter(Boolean);
  return { quotes: [...new Set(quotes)], isAlarm: said.emergency === "yes" };
}

/** Whether the page has taken something back in it that an AI had made up. Nobody should have to look for that. */
const hasRefused = (steps) =>
  steps.some(({ acts }) =>
    acts.some(({ refused, struck, did }) => refused?.length || struck?.length || did === "said instead"),
  );

/** The start of the visit, and then as many questions as there is room for: first those where something was refused. */
function inSight([first = [], ...others]) {
  const start = first.length > AT_FIRST + 1 ? first.slice(0, AT_FIRST) : first,
    open = new Set();
  let room = IN_SIGHT + 1 - start.length;
  const [refused] = others.filter(hasRefused);
  if (refused?.length > room) room = Math.min(refused.length, SHORT); // it is worth a step or two more
  for (const chapter of [refused, ...others]) {
    if (!chapter || open.has(chapter) || chapter.length > room) continue;
    open.add(chapter);
    room -= chapter.length;
  }
  const steps = [...start],
    more = start === first ? [] : [{ after: start.length, questions: 0, steps: first.slice(AT_FIRST) }];
  for (const chapter of others) {
    if (open.has(chapter)) steps.push(...chapter);
    else if (more.at(-1)?.after === steps.length && more.at(-1).questions)
      Object.assign(more.at(-1), { questions: more.at(-1).questions + 1, steps: [...more.at(-1).steps, ...chapter] });
    else more.push({ after: steps.length, questions: 1, steps: chapter });
  }
  return { steps, more };
}

/** A quote that stands inside another one of the same line is left out there. */
export const withoutParts = (quotes) =>
  quotes.filter(
    (one, i) => !quotes.some((other, j) => j !== i && other.includes(one) && (other.length > one.length || j < i)),
  );
