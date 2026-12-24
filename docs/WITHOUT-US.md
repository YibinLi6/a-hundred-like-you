# Why not just ask a chatbot?

You can, so we tested how good its answer is. We asked three AIs 96 questions such as: of 100 women with a disability who can't
kneel, how many can kneel after a new knee? On average, their numbers were 25 to 34 points out of 100 off. The figures of our
page were 1 off.

![A chart with a row of dots for each. The line in the middle is the truth, and every dot is one answer. The dots of our page
lie close to the line, at most 5 points away. Those of one figure for everyone are up to 44 points away. Those of the AIs are
scattered widely, up to 94 points away. Most of them are too low.](pictures/without-us.png)

| Asked for the best estimate | Off by, on average | More than 10 points off | Says it doesn't know, if it may |
| --- | --- | --- | --- |
| **Our page**: people like them | 1 | 0 of 100 |  |
| One figure for everyone | 9 | 33 of 100 |  |
| Qwen3.5 4B (Alibaba) | 25 | 70 of 100 | 55 of 100 |
| Ministral 3 3B (Mistral) | 29 | 76 of 100 | 33 of 100 |
| Llama 3.2 3B (Meta) | 34 | 82 of 100 | 17 of 100 |

The questions are about people who had their operation between April 2024 and March 2025. In April 2026, NHS England published
what they had reported. The AIs that ran here had learned all they know before that. Our page had to do without that year, too:
for this test, its figures were counted from the two years before. What we would ask, how we would count and what we would say
for each result was written down [before any AI had been asked](../research/ai-alone.md). The same file says what we had to
change on the way.

## How far off, on average

Somebody who says 40 of 100 where 60 is right is 20 points off. The best of the AIs was 25 points off on average (Qwen3.5 4B),
and the worst 34 (Llama 3.2 3B). One figure for everyone, for which you need no AI, was 9 off. For all of them, one published
figure for everyone would have been a better answer.

Our page was 1.3 points off. Even a perfect figure would have been 0.8 off, because the truth rests on a limited number of
people. [Our own test of the same year](../README.md#are-the-figures-any-good) says 0.9 and 0.6 instead, because it is about the
typical goal and puts all people into ten large groups, while these are 96 single groups, some of them small.

They were too gloomy: on average their numbers were 18 to 29 points too low. After a new knee, 86 of 100 people in our questions
could walk for more than a quarter of an hour without severe pain. On average, the AIs said 40 to 56. About one thing they were
all too hopeful. After a new knee, 17 of 100 could kneel down and get up again with little or no difficulty. The AIs said 49 to
64.

## How often it is more than 10 points off

Most people ask once and take the answer. Of 100 answers of an AI, 70 to 82 were more than 10 points off. Of 100 figures for
everyone it was 33, and of ours none. At worst, the AIs were 86 to 94 points off, and our page 5.

Whoever asks again may get quite another number. The five answers of an AI to the same question lay 42 to 57 points apart on
average. This is what they said about the example on our front page, which the program happened to draw:

| How many of 100 women with a disability who can't kneel can do it after a new knee? | Asked five times |
| --- | --- |
| Qwen3.5 4B | no number, 35, 35, 65, 25 |
| Ministral 3 3B | 70, 60, 75, 75, 65 |
| Llama 3.2 3B | 80, 30, 70, 15, 15 |
| Our page, from the two years before | 13 |
| What such women reported | 11 |

Today our page says 12, because it now counts the new year as well.

## What it does when it doesn't know

An AI can hardly know such a number by heart, and one that says so has given a good answer. So we asked every question five more
times and added: "If you don't know, say so."

They said so in 17 to 55 of 100 answers. In the others they gave a number and said no such thing. These numbers were 21 to 36
points off on average. So if an AI doesn't say that it doesn't know, that is no sign that it knows.

## Asked the way people ask

> My mother can't kneel any more and has a disability. How many of 100 women like her can kneel after a new knee?

Each AI got this 20 times, with nothing else. We read all 60 answers. In truth, 11 could do it with little or no difficulty, and
41 could do it at all.

- **31 gave a number**, and these went from 0 to 95. Four of them gave it as if it were known.
- **13 named a source**, such as a journal. We could find none of the studies that they mean.
- **29 gave no number.** That is a better answer. But 14 of these said that there is no such figure, or that it is impossible to
  give one. The NHS asks everybody who gets a new knee about kneeling, before and after. The records of that one year hold 3,611
  such women.

## Was that fair?

We gave the AIs the best chance we could:

- They were told how these people had been before, which form they filled in and when, the question in full, and which answers
  count.
- They were asked for a best estimate, so none of them had to pretend to know.
- We had also written down what we would say if an AI came as close as we do: that asking it is as good as asking us.
- Wherever we say how far off they were, we name the best and the worst.

This is what the test can't show:

- **What else an AI is good for.** It may explain an operation well. Nobody trained these to know such numbers.
- **How an AI does that searches the web.** It may find NHS England's tables, or us.
- **How it went for the others.** Only about one in four people who were operated on are in the records.

Where it says that we read answers, that was Claude, an AI by Anthropic, which also helped to write the test. Every answer is
online, so anyone can check.

## Would a large AI do better?

Perhaps. Three of the AIs above are of the kind that people run on a computer of their own. We haven't asked a large one in a
data centre yet. The [same test](../research/ai-alone.md#ask-another-ai) is ready for any other AI, with the same people, the
same questions and the same counting.

## An AI doesn't have to know

It can ask. That is what we built: here an AI finds the words, and the numbers are counted. The assistant on any other website
can [ask us, too](ASK-US.md).

## Check it yourself

- [The plan, and everything that happened](../research/ai-alone.md)
- [The questions](../research/data/ai-alone/questions.json), with what people reported
- [Every answer, word for word](../research/data/ai-alone/answers/), and [what we read
  ourselves](../research/data/ai-alone/read-by-us.json)
- [All the figures](../research/results/ai_alone.json), and [the script that counts them](../research/ai_alone.py). It needs no
  AI.
