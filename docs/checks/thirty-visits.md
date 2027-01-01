# Thirty visits, with a stopwatch

On 2027-01-01 (UTC) a script made 30 visits to https://a-hundred.like-you.workers.dev in a real browser, with the free AI (@cf/google/gemma-4-26b-a4b-it). In 30 visits an answer of an agent typically took 2.3 seconds, and the slowest 7.2. A visit cost about 0.08 US cents.

A visit is a first message, the short questions, the yes to both desks, two further sentences, a question about a hospital and a farewell. Twenty first messages are in English and ten in other languages, all from `tests/visit/fixtures/`. The other sentences were written for this, and nobody who speaks those languages has read them. The time runs from her click or Enter until the answer stands on the page, so it holds the network, our agents and the page's own work, not only the AI.

## Times, in seconds

"All answers" holds those, too, that the page gave by itself, with no agent but the listener. The listener reads every message for a call for help and puts nothing on the page, so it has no time of its own here.

| | answers | median | one in ten took longer than | slowest |
| --- | --- | --- | --- | --- |
| all answers | 241 | 1.8 | 3.7 | 7.2 |
| answers of an agent | 156 | 2.3 | 4.0 | 7.2 |
| first message | 30 | 2.2 | 3.1 | 4.0 |
| yes to both desks | 35 | 2.9 | 4.4 | 4.9 |
| second sentence | 29 | 1.3 | 2.1 | 2.7 |
| third sentence | 29 | 0.8 | 1.1 | 1.8 |
| third sentence, after her yes | 29 | 2.0 | 4.6 | 7.2 |
| question to a hospital | 29 | 1.3 | 1.8 | 2.3 |
| question to a hospital, after her yes | 29 | 2.2 | 4.2 | 5.6 |
| farewell | 29 | 1.8 | 3.0 | 3.8 |
| first message, after her yes | 2 | 2.5 | 3.8 | 3.8 |

## Asked twice, and failed

- Answers in all: 241. Of these, never come within 75 seconds: 0.
- Answers with a call that our relay asked a second time, because the first had brought no word: 17. Of all 342 calls, the listener's too, it asked 18 a second time.
- Answers with a call that failed or a notice of the relay: 0.
- 0 of 30 visits stopped before their end.
- Visits that ended after the first answer: 1. There her words were a question for a desk, and after the answer the page was back on its first screen. The cost below is that of the other visits.
- Visits in which the page did not take the hospital from her sentence and asked which one, with an empty box: 1.

## Cost

A visit cost 0.08 US cents in the middle, 0.09 on average and 0.12 at most. That is the price the relay states for each answer (`worker/src/models.js`). Where an answer was cut off before its count came, it is estimated from its length. A call asked a second time costs the day's allowance once more, which these figures do not hold.

## A first run, not counted

An hour before, the same thirty visits were run with a script that did not yet know three things the page does: it shows what it would send for a question in the first message, it can put an offer where the message box was, and it can ask which hospital. 4 visits stopped there, and 2 of their answers were noted as never come, though the page was only waiting for a tap. In that run an answer of an agent typically took 2.1 seconds, one in ten took longer than 3.5, and the slowest took 5.5. The figures above are from the second run alone, with the script as it is here.

Every answer and every visit is in [thirty-visits.json](thirty-visits.json). The script is `tests/live/thirty-visits.mjs`.
