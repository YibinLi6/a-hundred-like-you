// What came out of thirty-visits.mjs: the figures, and the page that says them.

/** The value below which so much of all lie, by the nearest rank. */
const rank = (values, part) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(part * values.length) - 1)];
export const seconds = (ms) => (ms / 1000).toFixed(1);
const cents = (dollars) => (dollars * 100).toFixed(2);

export function summary(visits) {
  const answers = visits.flatMap((visit) => visit.answers),
    timed = answers.filter(({ ms }) => ms !== null);
  const of = (list) => ({
    answers: list.length,
    median: rank(
      list.map(({ ms }) => ms),
      0.5,
    ),
    slowestTenthBeginsAt: rank(
      list.map(({ ms }) => ms),
      0.9,
    ),
    slowest: rank(
      list.map(({ ms }) => ms),
      1,
    ),
  });
  const byAgent = timed.filter((one) => one.byAgent);
  const whole = visits.filter((visit) => !visit.stopped && !visit.endedEarly);
  const costs = whole.map((visit) => visit.dollars).filter((one) => one !== null);
  const calls = visits.reduce((sum, visit) => sum + visit.relayCalls, 0),
    twice = visits.reduce((sum, visit) => sum + visit.relayTwice, 0);
  return {
    visits: visits.length,
    visitsThatStopped: visits.filter((visit) => visit.stopped).length,
    visitsThatEndedEarly: visits.filter((visit) => visit.endedEarly).length,
    askedWhichHospital: visits.filter((visit) => visit.notes.some((note) => note.includes("which hospital"))).length,
    answers: answers.length,
    answersThatNeverCame: answers.length - timed.length,
    all: of(timed),
    byAnAgent: of(byAgent),
    byWhat: Object.fromEntries(
      [...new Set(timed.map(({ what }) => what))].map((what) => [what, of(timed.filter((one) => one.what === what))]),
    ),
    answersAskedTwice: answers.filter(({ triedTwice }) => triedTwice).length,
    answersThatFailed: answers.filter(({ failed }) => failed).length,
    relayCalls: calls,
    relayCallsAskedTwice: twice,
    medianDollarsPerVisit: costs.length ? rank(costs, 0.5) : null,
    meanDollarsPerVisit: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null,
    mostDollarsPerVisit: costs.length ? rank(costs, 1) : null,
  };
}

export function page(result, longest) {
  const { date, address, models, totals } = result,
    { all, byAnAgent } = totals;
  const row = (name, one) =>
    `| ${name} | ${one.answers} | ${seconds(one.median)} | ${seconds(one.slowestTenthBeginsAt)} | ${seconds(one.slowest)} |`;
  return `# Thirty visits, with a stopwatch

On ${date} (UTC) a script made ${totals.visits} visits to ${address} in a real browser, with the free AI (${models.join(", ")}). In ${totals.visits} visits an answer of an agent typically took ${seconds(byAnAgent.median)} seconds, and the slowest ${seconds(byAnAgent.slowest)}. A visit cost about ${cents(totals.medianDollarsPerVisit)} US cents.

A visit is a first message, the short questions, the yes to both desks, two further sentences, a question about a hospital and a farewell. Twenty first messages are in English and ten in other languages, all from \`tests/visit/fixtures/\`. The other sentences were written for this, and nobody who speaks those languages has read them. The time runs from her click or Enter until the answer stands on the page, so it holds the network, our agents and the page's own work, not only the AI.

## Times, in seconds

"All answers" holds those, too, that the page gave by itself, with no agent but the listener. The listener reads every message for a call for help and puts nothing on the page, so it has no time of its own here.

| | answers | median | one in ten took longer than | slowest |
| --- | --- | --- | --- | --- |
${row("all answers", all)}
${row("answers of an agent", byAnAgent)}
${Object.entries(totals.byWhat)
  .map(([what, one]) => row(what, one))
  .join("\n")}

## Asked twice, and failed

- Answers in all: ${totals.answers}. Of these, never come within ${longest / 1000} seconds: ${totals.answersThatNeverCame}.
- Answers with a call that our relay asked a second time, because the first had brought no word: ${totals.answersAskedTwice}. Of all ${totals.relayCalls} calls, the listener's too, it asked ${totals.relayCallsAskedTwice} a second time.
- Answers with a call that failed or a notice of the relay: ${totals.answersThatFailed}.
- ${totals.visitsThatStopped} of ${totals.visits} visits stopped before their end.
- Visits that ended after the first answer: ${totals.visitsThatEndedEarly}. There her words were a question for a desk, and after the answer the page was back on its first screen. The cost below is that of the other visits.
- Visits in which the page did not take the hospital from her sentence and asked which one, with an empty box: ${totals.askedWhichHospital}.

## Cost

A visit cost ${cents(totals.medianDollarsPerVisit)} US cents in the middle, ${cents(totals.meanDollarsPerVisit)} on average and ${cents(totals.mostDollarsPerVisit)} at most. That is the price the relay states for each answer (\`worker/src/models.js\`). Where an answer was cut off before its count came, it is estimated from its length. A call asked a second time costs the day's allowance once more, which these figures do not hold.

Every answer and every visit is in [thirty-visits.json](thirty-visits.json). The script is \`tests/live/thirty-visits.mjs\`.
`;
}
