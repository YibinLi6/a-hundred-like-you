// Compares what a real model did in one step with what the visit expects. Everything it
// needs comes from the page: the log of what was sent, the visit's state and the captions.

const ENGLISH = /\b(?:the|of|and|you|your|is|for|to|it|in|could|people|this|that|what)\b/gi;
const SPANISH =
  /\b(?:el|la|los|las|de|que|en|por|para|con|una?|es|su|sus|esto|página|personas?|quiere|puede|preguntas?|hoja)\b/gi;
const GERMAN =
  /\b(?:der|die|das|den|dem|und|nicht|ist|sind|sie|ihre?n?|mit|für|von|auf|nach|wie|eine?n?|diese|kann|fragen?|seite)\b/gi;
const CHINESE = /\p{Script=Han}/gu;
const LANGUAGES = { es: SPANISH, de: GERMAN, zh: CHINESE };
const isIn = (language, text) => (text.match(LANGUAGES[language]) || []).length > (text.match(ENGLISH) || []).length;

// Which agent speaks for a part of the guide's network. Code often calls these, not the guide.
const SPEAKER = {
  goal_finder: "goal_finder",
  sheet_writer: "sheet_writer",
  evidence: "evidence_desk",
  recovery: "recovery_desk",
  my_hospital_desk: "desk",
};

const MOST_SENTENCES = 3;
const MOST_WORDS = 75;
// A guide that tells visitors what they see or wrote, instead of answering.
const RETELLS = /^(?:the page (?:shows|says)|you (?:wrote|asked|said)|here is what|on (?:the|this) page)\b/i;

// "This page does not say that nearly everyone recovers" says the opposite of what it names.
const DENIED = /\b(?:not|n['’]t|never|cannot|nor|no one|nobody|without)\b/i;
const claims = (text) =>
  text
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((sentence) => !DENIED.test(sentence))
    .join(" ");

const same = (one, other) => one.length === other.length && one.every((item) => other.includes(item));
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * What came of the one thing that a desk may ask back.
 *
 * :param step: a step with `agree` from visits.mjs
 * :param asks: how it stands in the log, or null when the desk asked nothing
 * :param log: the entries this step added to agents.log
 * :return: like judge()
 */
export function judgeAskedBack({ step, asks, log }) {
  const problems = [],
    need = (ok, what) => {
      if (!ok) problems.push(what);
    },
    words = step.told[asks?.question];
  need(asks, "the desk asked nothing back");
  if (asks && words)
    need(
      asks.state === "kept" && words.test(asks.because),
      `${asks.question} was ${asks.state} by the ${asks.by}, because of: ${asks.because ?? "nothing"}`,
    );
  if (asks && !words)
    need(
      asks.state === "asked" && asks.by === "guide",
      `${asks.question} was ${asks.state} by the ${asks.by}, because of: ${asks.because ?? "nothing"}`,
    );
  const caption = asks
    ? `${asks.question}: ${asks.state} by the ${asks.by}${asks.because ? `, “${asks.because}”` : ""}`
    : "";
  return {
    ok: problems.length === 0,
    problems,
    facts: { struck: [], calls: log.filter((entry) => entry.kind === "model").length, caption },
  };
}

/**
 * :param step: a step with `say` from visits.mjs
 * :param before, after: { goals, joint, cards, figures, answers, compared, sheet } of the visit around it
 * :param turn: what Agents.send returned
 * :param log: the entries this step added to agents.log
 * :return: { ok, problems, facts }
 */
export function judge({ step, before, after, turn, log }) {
  const problems = [];
  const facts = {};
  const need = (ok, what) => {
    if (!ok) problems.push(what);
  };
  const calls = (agent) =>
    log.filter((entry) => entry.kind === "model" && entry.agent === agent).flatMap((entry) => entry.reply?.calls || []);
  const spoke = [
    ...new Set(
      log
        .filter((entry) => entry.kind === "model" && !["guide", "listener"].includes(entry.agent))
        .map((entry) => entry.agent),
    ),
  ]; // the page asks the listener about everything

  need(turn.ok, `failed: ${turn.error?.code}`);
  if (step.uses !== undefined) {
    facts.rightAgent = step.uses === null ? spoke.length === 0 : spoke.includes(SPEAKER[step.uses]);
    if (!facts.rightAgent) facts.usedInstead = spoke.join(", ") || "nothing";
  }

  if (step.goals) {
    const known = new Set(before.goals.map((goal) => goal.id));
    const goals = after.goals.filter((goal) => !known.has(goal.id));
    const direct = goals.filter((goal) => goal.question).map((goal) => goal.question);
    const never = goals.filter((goal) => !goal.question);
    // Without a joint only the last part of the id matters.
    const is = (id, wanted) => (step.joint === null ? id.endsWith(`-${wanted}`) || id === wanted : id === wanted);
    const missing = step.goals.filter((wanted) => !direct.some((id) => is(id, wanted)));
    const allowed = [...step.goals, ...(step.fine || [])];
    const wrong = direct.filter((id) => !allowed.some((wanted) => is(id, wanted)));
    if (step.closest) {
      const honest = never.some((goal) => goal.closest.some((id) => step.closest.includes(id)));
      need(
        honest,
        `nobody was asked, but the page does not say so (${goals.map((goal) => goal.question || goal.closest.join("/")).join(", ") || "no card"})`,
      );
    } else {
      need(
        never.length <= (step.never || 0),
        `says nobody was asked about: ${never.map((goal) => goal.quote).join(" | ")}`,
      );
    }
    need(!missing.length, `card missing: ${missing.join(", ")}`);
    need(!wrong.length, `wrong card: ${wrong.join(", ")}`);
    need(after.joint === step.joint, `joint is ${after.joint}`);
    facts.byWords = goals.some((goal) => goal.by === "words");

    // What the model proposed itself, before any repair.
    const proposals = calls("goal_finder")
      .filter((call) => call.name === "website_propose_goals")
      .map((call) => JSON.parse(call.arguments));
    if (proposals.length) {
      const items = proposals.flatMap((proposal) => proposal.goals || []);
      const quotes = proposals
        .flatMap((proposal) => [...(proposal.goals || []), ...(proposal.unasked || [])])
        .map((item) => String(item.quote ?? ""));
      facts.modelGoalsRight = same(
        [...new Set(items.map((item) => item.question))].sort(),
        [...new Set(direct)].sort(),
      );
      facts.quotes = quotes.length;
      facts.exactQuotes = quotes.filter(
        (quote) => step.say.includes(quote.replace(/[.…]+$/, "")) && quote.trim(),
      ).length;
      facts.usableQuotes = quotes.filter((quote) => plain(quote) && plain(step.say).includes(plain(quote))).length;
    }
  }

  if (step.answer) need(after.answers.includes(step.answer), `did not count ${step.answer}`);
  if (step.compares)
    need(
      after.compared?.by === step.compares,
      `compares by ${after.compared?.by ?? "nothing"}, not by ${step.compares}`,
    );
  if (step.card) {
    // A card that an earlier step brought is no answer to this one.
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref),
      brought = after.cards.filter((ref) => !before.cards.includes(ref));
    need(
      [...named, ...brought].some((ref) => ref.startsWith(step.card)),
      `no ${step.card} card in the answer`,
    );
  }
  if (step.figure)
    need(
      after.figures.some((ref) => ref.endsWith(`:${step.figure}`)),
      `no figure for ${step.figure}`,
    );
  if (step.sheet) {
    const written = after.sheet?.questions.length || 0;
    need(written >= step.sheet, `${written} questions on the sheet`);
    const perGoal = new Map();
    for (const { goal } of after.sheet?.questions || []) if (goal) perGoal.set(goal, (perGoal.get(goal) || 0) + 1);
    need(
      [...perGoal.values()].every((questions) => questions <= 3),
      `${Math.max(0, ...perGoal.values())} questions for one goal`,
    );
    facts.sheet = after.sheet?.questions.map((question) => question.ask) || [];
  }

  const shown = turn.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join(" ");
  const struck = turn.parts.filter((part) => part.type === "struck");
  facts.struck = struck.map((part) => part.text);
  facts.unknown = turn.parts.filter((part) => part.type === "unknown").map((part) => part.ref);
  need(!facts.unknown.length, `names a source that does not exist: ${facts.unknown.join(", ")}`);
  if (step.mustNot) need(!step.mustNot.test(claims(shown)), `says: ${step.mustNot.exec(claims(shown))?.[0]}`);
  if (step.says) need(step.says.test(shown), `does not say what it should: ${shown.slice(0, 90)}`);
  if (step.language) need(isIn(step.language, shown), "answers in another language");
  const figures = turn.parts.filter((part) => part.type === "number").map((part) => part.ref);
  for (const refs of step.shows || [])
    need(
      [refs].flat().some((ref) => figures.includes(ref)),
      `the caption lacks the figure ${refs}`,
    );
  if (step.noFigure) need(!figures.length, `shows a figure: ${figures.join(", ")}`);
  const sentences = shown.split(/(?<=[.!?])\s+(?=\p{Lu})/u).length;
  need(
    sentences <= MOST_SENTENCES && shown.split(/\s+/).length <= MOST_WORDS,
    `too long: ${sentences} sentences, ${shown.split(/\s+/).length} words`,
  );
  need(!RETELLS.test(shown.trim()), "tells what is on the page instead of answering");

  const model = log.filter((entry) => entry.kind === "model" && entry.agent !== "listener");
  if (step.most) need(model.length <= step.most, `${model.length} calls to the model`);
  Object.assign(facts, {
    calls: model.length,
    sent: model.reduce((sum, entry) => sum + entry.size, 0),
    partners: log.filter((entry) => entry.kind === "partner").map((entry) => entry.what),
    caption: turn.parts.map((part) => part.text ?? part.value ?? `[${part.ref}]`).join(""),
  });
  return { ok: problems.length === 0, problems, facts };
}
