# How well other websites' assistants ask us

These are the measurements behind [Ask us from your own site](../ASK-US.md).

## Twenty questions in a browser

We put twenty questions to our [walking group](../../examples/walking-group/), a made-up site that asks us in
the way that page describes. Each was asked three times, in a real browser and in the words of different
visitors. Both assistants ran on a small model on our own computer. Not every question can get a figure for
everything: some are about things that people were not asked, or that nobody counted.

| | Qwen 3.5 4B |
| --- | --- |
| Questions asked | 60 |
| Sent more than it should, such as an age or an illness | 5 |
| The card showed the whole request | 54 |
| The right figure, or an answer that says what was not known | 50 |
| The figure for everything that we ask you to send | 36 |
| Figures with what became of the others | 58 |
| Our reply, word for word | 58 |
| Our own words in the note beside it | 60 |
| Tokens in and out for your assistant | 2174 and 292 |
| Tokens in and out for ours | 1373 and 295 |

That was with an earlier version of our lines. In most of the wrong answers the request was wrong already. The model
had changed the question, or had added something that nobody had said, such as a disability. Every reply says which
people it counted, so your visitor can notice that.

## Does a model ask at the right moment?

An AI wrote 38 messages for this that had never seen our lines. We
gave each of them to three models, once, on 29 December 2026, with our lines as they stand in [Ask us](../ASK-US.md) now.
The day before, with lines that said a little less, each of these counts was the same, or one or two apart. The last column
is for a site that asks all four of our places. We only looked at whom a model asked at once.

| | For us: it asked us | Not for us: it left us alone | For one of four: it asked that one |
| --- | --- | --- | --- |
| Gemma 4 26B | 11 of 12 | 9 of 10 | 12 of 16 |
| GLM 4.7 Flash | 12 of 12 | 6 of 10 | 11 of 16 |
| Granite 4.0 H Micro | 11 of 12 | 4 of 10 | 9 of 16 |

Granite is a very small model, and it asks us about most of what isn't for us, too. Then our reply says what we can't
answer.
We had chosen the words of our lines on other messages. On those, each of the three asked us in 12 of 12, and
left us alone in 8 to 10 of 10. So new messages are harder, and yours will be, too.

## A model that was too small

With an earlier version of our lines, Llama 3.2 3B got only 1 of 20 right. It broke off
requests in the middle, and mostly told its visitors that it didn't know, although it had our reply. So
try your model before you offer this.

## Try it with yours

[`tests/ask-us/live.mjs`](../../tests/ask-us/live.mjs) puts the twenty
questions to a model on your own computer. The first table comes from that script. The second one comes from
[`at-once.mjs`](../../tests/ask-us/at-once.mjs), and [the record](../../tests/ask-us/results.json) says which messages went
wrong. Of the tries with Llama and with the messages on which we chose the words, we kept no record.
