# Why not just ask a chatbot?

You can, so we tested how good its answer is. We asked eight AIs 96 questions such as: of 100 women with a disability who can't
kneel, how many can kneel after a new knee? On average, their numbers were 9 to 35 points out of 100 off. With thinking switched
on, three of them were 10 to 13 off. The figures of our page were 1 off.

**Then we let two of them ask us.** On average, the numbers that the visitors read were 2 to 4 points off. The requests of
Granite 4.0 H Micro arrived wrapped once too often, and our page can't read that. So our test unwrapped them, in a small program
between the page and the AI. A website that gets this AI the same way has to do that, too.

![A chart with rows of dots. The line in the middle is the truth, and every dot is one answer. The dots of our page lie close to
the line, the farthest 5 points away. Those of one figure for everyone are up to 44 points away. Those of the AIs on their own
are scattered widely, up to 94 points away. Most of them are too low. When an AI asks us, 88 to 100 of 100 dots are at most 10
points away.](pictures/without-us.png)

An AI was asked each question up to five times, and each of its answers is a dot. Our page has one figure for each question, and
so has the table for everyone. So each of these stands there five times.

|  | Off by, on average | More than 10 points off | Says it doesn't know, if it may |
| --- | --- | --- | --- |
| **Our page**: people like them | 1 | 0 of 100 |  |
| One figure for everyone | 9 | 33 of 100 |  |
| Inkling 2 Small (Thinking Machines) | 9 | 39 of 100 | 33 of 100 |
| Inkling 2 Small, thinking at length first | 10 | 45 of 100 |  |
| **Gemma 4 26B, when it asks us** | 2 | 0 of 100 |  |
| Gemma 4 26B (Google) | 12 | 39 of 100 | 27 of 100 |
| Gemma 4 26B, thinking at length first (24 of the 96 questions, where it was 11 off without) | 10 | 27 of 100 |  |
| gpt-oss 120B (OpenAI) | 16 | 68 of 100 | 0 of 100 |
| DeepSeek V4.1 Flash (DeepSeek) | 19 | 71 of 100 | 100 of 100 |
| Qwen3.5 4B (Alibaba) | 25 | 70 of 100 | 55 of 100 |
| Qwen3.5 4B, thinking at length first | 13 | 54 of 100 |  |
| Ministral 3 3B (Mistral) | 29 | 76 of 100 | 33 of 100 |
| Llama 3.2 3B (Meta) | 34 | 82 of 100 | 17 of 100 |
| **Granite 4.0 H Micro, when it asks us** | 4 | 12 of 100 |  |
| Granite 4.0 H Micro (IBM) | 35 | 92 of 100 | 28 of 100 |

The questions are about people who had their operation between April 2024 and March 2025. In April 2026, NHS England published
what they had reported. Inkling 2 Small and DeepSeek V4.1 Flash came out later than that, so they may have seen it. The others
had learned all they know before. Our page had to do without that year, too: for this test, its figures were counted from the
two years before. What we would ask, how we would count and what we would say for each result was written down [before any AI
had been asked](../research/ai-alone.md). The same file says what we had to change on the way.

## The same AI, when it asks us

An AI doesn't have to know such numbers. It can ask. So visitors went to the website of a made-up walking group and asked its
assistant about the same 96 people. One of them wrote:

> My mother is thinking about a new knee. She has a disability. She can't kneel down at all. What are the chances that she can
> kneel down and get up again without much trouble after that?

That website follows our [three steps for other websites](ASK-US.md) and has nothing else from us. Gemma 4 26B and Granite 4.0 H
Micro played its assistant, one after the other, and ours as well, which the first one asks. Our figures were again counted from
the two years before, so nobody could look the answers up.

Asking us took Gemma 4 26B and Granite 4.0 H Micro from worse than one published figure for everyone to better than that. In 1
to 3 of 100 visits, depending on the AI, the visitor got no figure, or another one than ours. With the visitors' words and
nobody to ask, 82 to 98 of 100 answers had no number for what the visitor wanted to know. Where an AI gave more than a handful,
these were 14 points off.

|  | Off by, on its own | Off by, when it asks us | Visits without our figure | Seconds to the answer |
| --- | --- | --- | --- | --- |
| Gemma 4 26B | 12 | 2 | 1 of 192 | 18 |
| Granite 4.0 H Micro | 35 | 4 | 6 of 192 | 17 |

Each line is about the same people, on its own and when it asks us. In 182 visits the visitor had said how the person is today,
and Granite 4.0 H Micro passed it on to us in only 62 of them. The numbers were 2 points off when it did, and 6 when it didn't.
The requests of Granite 4.0 H Micro arrived wrapped once too often, and our page can't read that. So our test unwrapped them, in
a small program between the page and the AI. A website that gets this AI the same way has to do that, too. The seconds are those
of the middle one of all visits. [The plan, and everything that happened](../research/ai-asks-us.md).

## How far off, on its own

Somebody who says 40 of 100 where 60 is right is 20 points off. The best of the AIs was 9 points off on average (Inkling 2
Small), and the worst 35 (Granite 4.0 H Micro). One figure for everyone, for which you need no AI, was 9 off.

**Thinking first does not help all of them, and they write 5 to 22 times as much for it.** With it, Inkling 2 Small was 9.5
points off instead of 9.3, Gemma 4 26B 10.2 instead of 10.7 (24 of the 96 questions) and Qwen3.5 4B 13.2 instead of 24.6.
Inkling 2 Small does so even at its lowest level. gpt-oss 120B does so always.

For all of them, one published figure for everyone would have been a better answer. With Inkling 2 Small the difference is so
small that it may be chance. Our page was 1.3 points off. Even a perfect figure would have been 0.8 off, because the truth rests
on a limited number of people. [Another test of ours](TRUST-AND-LIMITS.md#are-the-figures-any-good) says 0.9 and 0.6. It asks
about the typical goal, in at most ten groups of people, most of them large. Here are 96 groups, and some are small.

Seven of them were too gloomy: on average their numbers were 6 to 31 points too low. After a new knee, 86 of 100 people in our
questions could do the household shopping on their own with little or no difficulty. On average, the AIs said 44 to 75.

## How often it is more than 10 points off

Most people ask once and take the answer. Of 100 answers of an AI, 39 to 92 were more than 10 points off. Of 100 figures for
everyone it was 33, and of ours none. At worst, the AIs were 26 to 94 points off, and our page 5.

Whoever asks again may get quite another number. Where we asked an AI more than once, two of its answers to the same question
were 4 to 29 points apart on average. This is what they said about the example on our front page, which the program happened to
draw:

| How many of 100 women with a disability who can't kneel can do it after a new knee? | Each answer |
| --- | --- |
| Inkling 2 Small | 18 |
| Gemma 4 26B | 80, 80, 75 |
| gpt-oss 120B | 25 |
| DeepSeek V4.1 Flash | 9, 12, 6 |
| Qwen3.5 4B | no number, 35, 35, 65, 25 |
| Ministral 3 3B | 70, 60, 75, 75, 65 |
| Llama 3.2 3B | 80, 30, 70, 15, 15 |
| Granite 4.0 H Micro | 40, no number, 60, 60, 70 |
| Our page, from the two years before | 13 |
| What such women reported | 11 |

Today our page says 12, because it now counts the new year as well.

## What it does when it doesn't know

An AI can hardly know such a number by heart, and one that says so has given a good answer. So we asked every question as often
again, and added: "If you don't know, say so."

DeepSeek V4.1 Flash said so every time, and the others in 0 to 55 of 100 answers, often with a number all the same. In nearly
all the others they gave a number and no such warning. These numbers were 10 to 36 points off on average. So if an AI doesn't
say that it doesn't know, that is no sign that it knows.

## Asked the way people ask

> My mother can't kneel any more and has a disability. How many of 100 women like her can kneel after a new knee?

Each AI got this 20 times, with nothing else. We read all 160 answers. In truth, 11 could do it with little or no difficulty,
and 41 could do it at all.

- **100 gave a number**, and these went from 5 to 95. All of them added that it is only a rough number, or that it depends on
  the person.
- **37 named a source**, such as a journal. We found none that gives this figure.
- **60 gave no number.** That is a better answer. But 33 of these said that there is no such figure, or that it is impossible to
  give one. The NHS asks everybody who gets a new knee about kneeling, before and after. The records of that one year hold 3,611
  such women.

## If it can search the web

None of the AIs above could look anything up, and the chatbots that many people use can. So we put the same question to four AIs
by Google that search the web, five times each: Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen and Gemini Helium. The program
that passed it on told them that another AI was asking, and that they may search the web and open pages. It took them 2 to 18
minutes.

- **12 of the 20 answers had a number for women like her**, and 8 were close, so at most 10 points off. Of the 160 answers from
  memory, 31 were: 12 of 20 by Inkling 2 Small, 8 of 20 by DeepSeek V4.1 Flash and 11 of 120 by the others.
- **The other 8 named an average of everybody**, and said that women like her do worse. If we took that average for their
  number, 12 would be close.
- **They name studies that exist.** We looked for the four that they name most often, and found them all. But these are about
  everybody with a new knee. The AIs said that women like her do worse, and 12 of the 20 answers guessed how much.
- **16 said that nobody has published this figure, and 11 that somebody could count it in the NHS's records.** They couldn't do
  that themselves: where we asked them, an AI can open pages but run no programs. Our page counts it.

[Each answer, and how we read it](../research/ai-alone.md#the-result).

## Was that fair?

We gave the AIs the best chance we could:

- Small AIs would have been an easy target. So Inkling 2 Small, Gemma 4 26B, gpt-oss 120B and DeepSeek V4.1 Flash got the same
  questions. All eight are open-weight models: anybody can download them.
- They were told what our page would know about these people, which form they filled in and when, the question in full, and
  which answers count.
- In these 96 questions they were asked for a best estimate, so none of them had to pretend to know.
- We had also written down what we would say if an AI came as close as we do: that asking it is as good as asking us.
- Wherever we say how far off they were, we name the best and the worst.

Two things may have held them back. Each of the questions ended with "Use at most 100 words", because in the rehearsal some
answers never came to an end. And Qwen3.5 4B, Ministral 3 3B and Llama 3.2 3B ran on our own computer, in the compressed form in
which people use them at home.

This is what the tests can't show:

- **What else an AI is good for.** It may explain an operation well. Nobody trained these to know such numbers.
- **How an AI that searches the web does with other questions.** It got only the one above.
- **How Claude does.** We had meant to ask Claude Haiku 5.5 and Claude Opus 5.6 by Anthropic, too. They have not been asked,
  because that needs a paid key.
- **How it goes with real visitors.** Those of the walking group are made up. Their sentences are neat and leave nothing out.
- **How it goes with any other assistant.** We had tried our three steps with Granite 4.0 H Micro and Gemma 4 26B before, on
  other people, and changed their wording until the assistant asked us.
- **How it went for the others.** Only about one in four people who were operated on are in the records.

Where it says that we read answers, that was Claude, an AI by Anthropic, which also helped to write the tests. Claude Sonnet 5.6
and Claude Haiku 5.5, by Anthropic too, read the 160 answers to the question in a visitor's words again, and two of the four
that search the web, Gemini 4 Neon and Gemini 4 Carbon, the 20 from the web. None of them knew how we had read them. These two
may have read answers of their own. Where both saw something else, we say what they say. Every answer is online, so anyone can
check.

## Would a larger AI do better?

Not always. An AI is made of numbers that it has learned. The more there are, the larger the AI, and the computer that it needs.
Four of the AIs above have 3 or 4 billion of them, and were 25 to 35 points off on average. Gemma 4 26B has 26 billion and was
12 off. gpt-oss 120B has 120 billion and was 16 off. DeepSeek V4.1 Flash has 552 billion and was 19 off. Inkling 2 Small has 594
billion and was 9 off. One figure for everyone was 9 off, and our page 1.

The [same test](../research/ai-alone.md#ask-another-ai) is ready for any other AI, with the same people, the same questions and
the same counting.

## Check it yourself

|  | On its own | When it asks us |
| --- | --- | --- |
| The plan, and everything that happened | [ai-alone.md](../research/ai-alone.md) | [ai-asks-us.md](../research/ai-asks-us.md) |
| What was asked, about the same people | [questions](../research/data/ai-alone/questions.json) | [visitors' words](../research/data/ai-asks-us/visitors.json) |
| Every answer, word for word | [answers](../research/data/ai-alone/answers/) | [visits](../research/data/ai-asks-us/visits/) |
| What we read ourselves | [our reading](../research/data/ai-alone/read-by-us.json) | [our reading](../research/data/ai-asks-us/read-by-us.json) |
| The program that counts. It needs no AI | [ai_alone.py](../research/ai_alone.py) | [ai_asks_us.py](../research/ai_asks_us.py) |
| All the figures | [ai_alone.json](../research/results/ai_alone.json) | [ai_asks_us.json](../research/results/ai_asks_us.json) |
