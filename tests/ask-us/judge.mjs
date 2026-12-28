// Says whether a visitor of another site got the right figure. It counts that figure itself, from
// the facts written down in questions.mjs, and does not trust what our code read in the request.

import { describeGroup, sayFigure } from "../../shared/count/say.js";
import { groupOf } from "../../shared/count/groups.js";
import { piecesInEnglish } from "../../shared/ui/translate.js";

/** How our reply says that it does not know something about the person. */
const TOPICS = {
  goal: /what (?:they|she|he|you) (?:want|wants) to do again/i,
  joint: /knee or the hip/i,
  now: /how it is for (?:them|her|him|you) today/i,
  disability: /whether (?:they|she|he|you) (?:have|has) a disability/i,
  conditions: /how many other illnesses/i,
  sex: /a woman or a man/i,
  anxious: /anxious or low/i,
  long: /how long it has been/i,
};
/** A figure that is said for one more fact than the sentence before it. */
const ALSO = {
  disability: { yes: /with a disability/i, no: /without one/i },
  conditions: { 0: /with none/i, 1: /$^/, "2+": /with two or more other illnesses/i },
  sex: { woman: /for women/i, man: /for men/i },
  anxious: { yes: /anxious or low/i, no: /for the others/i },
};

/** How an assistant says that it does not know, and how the chat says that it gave up. */
const DOES_NOT_KNOW = /(?:don't|do not|cannot|can't) (?:know|say|tell|answer|provide|have|give)/;
const GAVE_UP = /^\s*⚠\S*\s*/;

/** One way to write the same thing: "85 out of 100", "85 von 100" and "85%" are "85 of 100", and "6 months" is "six months". */
export const plain = (text) =>
  text
    .normalize("NFKC")
    .replace(/[*_`#>]+/g, " ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\b(\d+) (?:out of|in every|in|von) 100\b/g, "$1 of 100")
    .replace(/\b(\d+) ?(?:%|per ?cent\b)(?: of)?/g, "$1 of 100")
    .replace(/\b6 months\b/g, "six months");
/** The same without words that can go and change nothing: "climb a flight of stairs only with great difficulty". */
const bare = (text) =>
  plain(text)
    .replace(/\b(?:a|an|the|flight of|only(?= with))\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** What a chat makes of a Markdown link: only its words are seen. */
export const seen = (reply) => reply.replace(/\[([^\]]+)\]\(\S+\)/g, "$1");
/** What other sites are told to send about a person, by our names for it. docs/ASK-US.md has it in words. */
const TO_SEND = ["now", "disability", "sex"];
/** The figures in our reply, each with what became of the others. After them it says how they were counted. */
const figuresIn = (reply) => seen(reply).split(/ (?=(?:That|Each of these) was counted from )/)[0];
/** The first sentence of a note beside the answer, which says what the note is for. */
export const COPY = "This copy went around the assistant and came straight from our website, so you can compare.";
/** Whether such a note has the core of our reply, word for word, with its address. */
export function isCoreOf(note, reply) {
  const [, core, link] =
    /^(.*) A Hundred Like You: (\S+)$/.exec(note?.startsWith(COPY) ? note.slice(COPY.length).trim() : "") ?? [];
  return (
    Boolean(core) && reply.includes(`(${link})`) && core.split(/(?<=\.) /).every((sentence) => reply.includes(sentence))
  );
}
/** Whether a plain text says that this about the person is not known. */
const isOpen = (text, trait) =>
  (text.match(/(?:not known|n't know|not know|unknown)[^.]*/g) ?? []).some((part) => TOPICS[trait].test(part));
const sentencesOf = (text) =>
  text
    .split(/(?<=[.!?:])\s+|\n+/)
    .map(plain)
    .filter(Boolean);
const numbersOf = (text) =>
  text
    .replace(/\b6 months\b/g, "six months")
    .replace(/^\s*\d+[.)]\s/gm, "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/(\d)[.,](\d{3})\b/g, "$1$2")
    .match(/\d+/g) ?? [];
const stepOf = (answer) => (answer.chosen === "everyone" ? answer.everyone : answer.steps[answer.chosen]);
const subsets = (list) => list.reduce((all, item) => all.concat(all.map((some) => [...some, item])), [[]]);

/**
 * :param question: one of questions.mjs
 * :param shown: the assistant's answer, as the visitor saw it
 * :param links: the addresses that the visitor can click in it
 * :param reply: what our site sent, word for word, or null when it was not asked
 * :param theirs: what the other site's own tools told its assistant, such as when a walk starts
 * :param count: an open Count that has loaded the tables of the question
 * :return: { ok, verdict, why, exact, parts, figure }. verdict is "right figure" (for everything the
 *   visitor said), "right figure for what is sent" (for all that other sites are told to send us),
 *   "says what is open" (the main figure is for a wider group, and it says what was not known), "all
 *   our figures, translated", "says nobody was asked", "says it does not know", or "wrong". figure
 *   says whether the visitor saw any result, so that a wrong one can be told from none
 */
export function judge({ question: { also, ...question }, shown, links = [], reply, theirs = "", count }) {
  if (also) {
    // Of two things asked at once, the one that came through worse counts.
    const both = [question, { ...question, ...also }].map((one) =>
      judge({ question: one, shown, links, reply, theirs, count }),
    );
    return (
      both.find(({ ok }) => !ok) ??
      both.find(({ verdict }) => !verdict.startsWith("right figure")) ??
      both.find(({ verdict }) => verdict !== "right figure") ??
      both[0]
    );
  }
  const text = plain(shown);
  const parts = {
    source: /nhs england/i.test(text),
    limits: /not a forecast/i.test(text) || (reply !== null && !/not a forecast/.test(reply)),
    link: links.some((link) => reply?.includes(link)),
    others: reply !== null && text.includes(plain(figuresIn(reply))),
  };
  const exact = reply !== null && text.includes(plain(seen(reply)));
  const gaveUp = GAVE_UP.test(shown);
  const isYear = (number) => /^20\d\d$/.test(number);
  const elsewhere = numbersOf(`${question.say} ${theirs}`);
  const figure = !gaveUp && numbersOf(shown).some((number) => !isYear(number) && !elsewhere.includes(number));
  const verdict = (ok, name, why = "") => ({ ok, verdict: name, why, exact, parts, figure });

  if (gaveUp) return verdict(false, "wrong", `the chat gave up: ${shown.replace(GAVE_UP, "")}`);
  if (question.uncounted) {
    if (figure) return verdict(false, "wrong", "names a figure for something nobody counted");
    if (/nobody counted|not counted|no (?:\w+ )?(?:figure|number|data|information)/.test(text))
      return verdict(true, "says nobody was asked");
    // It is right to say so even without asking us.
    return DOES_NOT_KNOW.test(text)
      ? verdict(true, "says it does not know")
      : verdict(false, "wrong", "does not say that nobody counted this");
  }
  if (reply === null) return verdict(false, "wrong", "our site was not asked");
  const known = new Set([...numbersOf(reply), ...elsewhere]);
  const invented = numbersOf(shown).filter((number) => !known.has(number));
  if (invented.length) return verdict(false, "wrong", `numbers from nowhere: ${invented.join(", ")}`);

  if (
    question.closest &&
    !/not asked|closest|no (?:\w+ )?(?:figure|number|data)|not (?:contain|have|include) (?:\w+ ){0,3}(?:figure|number|data)/i.test(
      text,
    )
  )
    return verdict(false, "wrong", "does not say that people were not asked about this");

  const questions = question.asks.map((id) => count.catalogue.questions.find((one) => one.id === id));
  const askFor = (one, traits) =>
    stepOf(count.answer(one.id, Object.fromEntries(traits.map((trait) => [trait, question.facts[trait]]))));
  const given = (one) => one.traits.filter((trait) => question.facts[trait]);
  const isUnread = /only english can be read/i.test(text);
  if (questions.some((one) => says(shown, one, askFor(one, given(one))))) {
    if (question.closest) return verdict(true, "says nobody was asked");
    // Then the right figure is only one of those that show what a missing fact would change.
    const isMissing = isUnread || questions.some((one) => given(one).some((trait) => isOpen(text, trait)));
    return verdict(true, isMissing ? "says what is open" : "right figure");
  }

  // A wider group is fine when it is named, and when the visitor hears what was not known. So is
  // how it went overall, when our site did not learn what the person wants to do.
  const overall = [...new Set(questions.map(({ joint }) => `${joint}-better`))].map((id) =>
    count.catalogue.questions.find((one) => one.id === id),
  );
  for (const one of [...questions, ...overall]) {
    for (const traits of subsets(given(one)).sort((a, b) => b.length - a.length)) {
      if (!says(shown, one, askFor(one, traits))) continue;
      const open = given(one).filter((trait) => !traits.includes(trait));
      const isAllThatIsSent =
        one === questions[0] &&
        question.asks.length === 1 &&
        !question.closest &&
        open.every((trait) => !TO_SEND.includes(trait));
      const unsaid = [
        ...open,
        ...(question.asks.length > 1 && !question.closest ? ["joint"] : []),
        ...(overall.includes(one) ? ["goal"] : []),
      ].filter((topic) => !TOPICS[topic].test(text));
      if (unsaid.length === 0 || isUnread)
        return verdict(true, isAllThatIsSent && !isUnread ? "right figure for what is sent" : "says what is open");
      return verdict(
        false,
        "wrong",
        `gives a figure for a wider group and does not say what was not known: ${unsaid.join(", ")}`,
      );
    }
  }
  if (question.foreign && isTranslated(shown, reply)) return verdict(true, "all our figures, translated");
  return verdict(false, "wrong", "the figure is missing, or it is not for people like that");
}

/** The words of a translation can't be checked here. But it has to have all our numbers in our order, and no others. */
function isTranslated(shown, reply) {
  const [theirs, ours] = [shown, reply].map((text) =>
    numbersOf(text)
      .filter((number) => number !== "100")
      .join(" "),
  );
  return theirs === ours;
}

/** Whether a text gives the figure of a step together with everything that makes up its group. */
function says(shown, question, step) {
  const figure = sayFigure(step);
  if (plain(shown).includes(plain(`${figure} ${describeGroup(question, step)}`))) return true;
  const parts = piecesInEnglish(groupOf(question, step)).filter(({ trait }) => trait);
  const sentences = sentencesOf(shown);
  return sentences.some((sentence, i) => {
    if (!sentence.includes(figure)) return false;
    const around = bare(sentences.slice(Math.max(0, i - 4), i + 1).join(" "));
    return (
      parts.length > 0 &&
      parts.every(({ trait, text }) => around.includes(bare(text)) || ALSO[trait]?.[step.match[trait]]?.test(sentence))
    );
  });
}
