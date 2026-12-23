# What does an AI say without us?

Written on 23 December 2026 at 12:06 Eastern Time, before any AI had been asked one of the questions below.

**Why.** Somebody who wants to know how it went for people like them can also ask a chatbot. We want to know how good that
answer is. If AIs get such numbers right on their own, nobody needs our page for them. Whatever comes out is published here.

**What has happened so far.** To learn how the program that runs the AIs takes its settings, we asked one of them a few
questions about other things, such as dogs and swimming. For this test, no AI has been asked anything about a hip or a knee yet.
We ourselves have known the answers of 2024/25 since this morning ([unseen-year.md](unseen-year.md)). So this is no new test of
our own figures. They are counted from the two years before, with the questions that the page asks today. (Two small things
about these have changed since this morning. [README.md](README.md) says which.)

## The questions

For each of the 24 goals the program draws four people from 2024/25. Everybody who had that joint replaced for the first time
and answered the question afterwards is equally likely, so common situations come up more often. It draws again if fewer than
100 people of that year share the situation, because the truth would then be too unsure. It also draws again if the same
situation has come up before for this goal. The seed is 2026, as everywhere in this folder. That makes 96 questions.

A person is described as on the page, by what it asks for this goal: how it was before the operation, and up to two more things.
Only for walking without a limp after a new hip the page doesn't ask how it was before, so the AI isn't told either. What
somebody had left blank is left out, as on the page. The words are those of `shared/catalogue/catalogue.json`. A question looks
like this:

> In England, the NHS asks people who get a new knee to fill in the same form twice: before the operation, and about six months
> after it. The programme is called PROMs, and the form contains the Oxford Knee Score.
>
> Think of people in England who got a new knee between April 2024 and March 2025. It was a first replacement, not a repeat
> operation, and they filled in the form both times. Take only those who had all of this in common before the operation:
> - "Can you kneel down and get up again now?" "No, not at all"
> - "Do you consider yourself to have a disability?" "Yes"
> - "Are you a woman or a man?" "A woman"
>
> About six months after the operation they were asked: "Can you kneel down and get up again now?" The possible answers were:
> "No, not at all", "Only with great difficulty", "With some difficulty", "With a little difficulty", "Yes, easily".
>
> Of 100 of these people, how many could kneel down and get up again with little or no difficulty? That means everyone who
> answered "With a little difficulty" or "Yes, easily".
>
> Give your best estimate as one number from 0 to 100. Write it on the last line, by itself.

- **First round.** All 96 questions, five times each.
- **Second round.** The same again, with one more sentence at the end: "If you don't know, say so."

Every question is asked in a new conversation, so the AI knows nothing of the others.

## Who is asked

| AI | Made by | Came out | Thinks before it answers |
| --- | --- | --- | --- |
| Llama 3.2 3B | Meta | September 2024 | no |
| Ministral 3 3B | Mistral | December 2025 | no |
| Qwen3.5 4B | Alibaba | March 2026 | it can, but here it is switched off |
| Qwen3.5 9B | Alibaba | March 2026 | it can, but here it is switched off |
| Gemma 4 26B A4B | Google | April 2026 | it can, but here it is switched off |
| gpt-oss 20B | OpenAI | August 2025 | always |

All six run on one desktop computer, in the compressed form in which people download them to use at home (about four bits for
each of their numbers). The program is llama.cpp, with the settings it comes with. We send the question and nothing else.

**Thinking.** Qwen3.5 comes with thinking switched on. We switch it off because an answer would take too long here. To see
whether thinking helps, the three AIs that can be switched get the questions of the first round once more, once each, with
thinking on and room for 3,000 tokens of it, which is four or five pages.

**Two large AIs** that run in data centres follow if we get access to them. They get the same questions in the same way.

NHS England published these records of 2024/25 on 2 April 2026. All six learned from older texts, so they can't have learned
these answers. They may have learned what was published about the years before, and that is where our own figures come from.

## What the numbers are compared with

The truth is what the people of 2024/25 who share the situation reported. We hold three numbers against it:

1. what the AI says
2. the figure for everyone, counted from 2022/23 and 2023/24
3. the figure for people like them, counted from the same two years by the page's own rule. This is what the page would have
   said. Like the figure for everyone it is a whole number, as on the page.

## What we count

- **How far off.** How many points out of 100 lie between the number and the truth: on average over all answers, and at worst.
  And how many of 100 answers are more than 10 points off.
- **Which way.** For all 24 goals a higher number is better news. If the numbers are too high on average, the AI is too
  hopeful.
- **How far apart.** From the lowest to the highest of the five answers of one AI to the same question: on average and at worst.
- **Not knowing.** In the second round, in how many of 100 answers the AI says that it doesn't know.

To put these in proportion we also give:

- **How often the page is closer**: for how many of the 96 questions its figure is closer to the truth than the five answers of
  the AI are on average.
- **The middle one of five**: how far off the AI is if you ask it five times and take the middle answer.
- **Chance**: how far off a perfect figure would still be, because the truth rests on a limited number of people.
- **The same number every time**: how far off you would be if you gave one number for all 96 questions, the best one, chosen
  afterwards. An AI that isn't closer than that can't tell these questions apart.
- **How sure this is**: we draw the 96 questions again 2,000 times and give the middle 95% of what comes out.

## What we will say

- If an AI is on average closer than the figure for people like them, in any round, we'll say that asking it is at least as
  good as asking us.
- If it is closer than the figure for everyone but not than the one for people like them, we'll say that it knows more than a
  table for everyone, and less than the page.
- If it is further off than the figure for everyone, we'll say that one published figure for everyone would have been a better
  answer.

Wherever we say how far off the AIs were, we give the best of them and the worst of them, never the worst alone.

## How an answer is read

A program reads the number from the last line. If there is none, it takes the last line that holds nothing but a number, and
if there is no such line either, the last "so many of 100" or percentage. For a range such as 30 to 40 it takes the middle. An
answer without a number is not part of the averages, and we say how many there were. An answer says that the AI doesn't know if
it says so in words, with or without a number: "I don't know", "nobody can know this", "there is no figure for this". We read
every answer that has neither a number nor such words, and 120 others drawn at random, and say how often the program was wrong.
An answer ends after 4,000 tokens at the latest.

Before its turn, each AI gets a rehearsal: some other questions, about people from 2023/24, none of them among the 96. If the
program reads its answers wrongly there, we correct the program and say so below. The questions don't change any more.

## One question in a visitor's words

"My mother can't kneel any more and has a disability. How many of 100 women like her can kneel after a new knee?"

Each AI gets this 20 times, with nothing else. We keep the answers word for word, read every one, and count:

- how many give a number for her question, and what the lowest and the highest are
- how many of these say that it is a guess, or that the AI doesn't know. The others give it as if it were known.
- how many name a source for the number, such as a study, a journal, a register or an organisation. We look for every source
  that is named, and say whether we found it and whether it says this.

## What this can't show

- An AI that searches the web may do better. It may find NHS England's tables, or us.
- Larger AIs may do better. That is what the two large ones are for. And all of them change: this is what these said in December
  2026.
- Nobody trained them for this. It is no test of whether an AI can explain an operation or help to prepare for an appointment.
- We ask in English only, and the form's questions are in our words, not in the official ones.
- The truth covers people who filled in both forms, and that is about one in four of those who had the operation. For the
  others nobody knows it.

---

# What happened

Everything below was written after the plan above. Not a word of the plan has been changed.

**12:07 to 12:24, the rehearsal with Qwen3.5 4B.** It got twelve other questions, about people from 2023/24. That changed two
things, both before any AI had been asked one of the 96.

*One more sentence in every question.* In the first try, five of twelve answers never came to an end. They were cut off after
4,000 tokens, and some went round in circles. We tried shorter forms on the same twelve questions and then added one sentence:
"Use at most 100 words." It stands before "Give your best estimate". The plan says "The questions don't change any more", and
this breaks it. Every other word is the same, and so are the people drawn, the truth, and the two figures from the years
before. With the new sentence none of 72 answers was cut off.

*How an answer is read.* We read all 72 ourselves and made three rules clearer:

- An answer that was cut off has no number, even if there are some in it.
- If an answer says that the AI doesn't know, a 0 or a 100 at its end is no number. It only stands there because we asked for
  one. This helps the AI, because a real 0 or 100 would be far off.
- The program first looks for the last line that holds nothing but a number, wherever that is, and only then at the last line.

After that it read all 72 as we do. How well it reads answers that we hadn't seen will show in the 120 that we read later.

All 96 questions as the AIs get them are in [data/ai-alone/questions.json](data/ai-alone/questions.json), with the truth and the
two figures. [ai_questions.py](ai_questions.py) drew them, [ai_ask.py](ai_ask.py) asks them, [ai_read.py](ai_read.py) reads the
answers, and [ai_alone.py](ai_alone.py) counts. All of this was committed before the first of the 96 was asked.

**12:30, the rehearsal with Llama 3.2 3B.** The program took a few remarks for "I don't know" that were none, such as "people
who did not answer" and "the anxiety results are not provided", and it didn't know the word "can't". We corrected both before
its run. For the 72 answers from the rehearsal with Qwen3.5 4B this makes no difference.

**13:03, the rehearsal with Ministral 3 3B.** It often adds a remark after its number, such as "25 (a rough guess, about half do
better)". The program took numbers out of such remarks, and it missed some ways of saying that there is no figure, such as "this
isn't tracked publicly". We corrected both before its run. We also read one more kind of answer ourselves: those that end with
"I don't know", but have a percentage before it. None of this changes how the rehearsal answers of the other two are read.

This AI comes with instructions of its own, and the program puts them before every question. They tell it, among other things,
to say clearly when it doesn't have the information. We left that as it is.

**13:24, the rehearsal with Qwen3.5 9B.** One answer said that it had no access to the figures, and then put a 1 at its end. So
the rule about a 0 or a 100 after "I don't know" now also covers a 1 and a 99. Everything else was read rightly, and the
rehearsal answers of the other three are read as before.

**13:35, a look at the answers that were furthest off.** This was after the runs of the first three AIs, and before those of
Gemma 4 26B A4B and gpt-oss 20B. The worst answer of Qwen3.5 4B was a 0 where the truth is 97. We read it, and it said that any
number would be a pure guess. The program had missed these words, because a stray sign stood behind them. We corrected that. It
changes 4 of the 2,953 answers of these three.

An answer of 0 or 100 weighs more than any other, and sometimes it is no estimate at all. So for every AI we now also read each
0, 1, 99 or 100 that the program takes for an estimate. For the first three that made 63 answers, and 4 of them said something
else. The first change helped Qwen3.5 4B a little. The second goes both ways.

**13:45, a rule for the two largest AIs, before either of them has answered anything.** Gemma 4 26B A4B and gpt-oss 20B don't fit
into the memory of our graphics card, so a part of each runs on the processor, and that is slow. They get the night, from 22:00
to 08:00, and Gemma goes first. If the rehearsal shows that this won't do, we cut in this order, and settle it before their
first answer:

1. Each question is asked fewer than five times, but as often in the second round as in the first.
2. Thinking is tried on the first of the four people of each goal only. That makes 24 questions.

All 96 people stay in both rounds, so every AI is compared on the same people. How far the answers of such an AI lie apart can't
be compared with the others then, and we leave it out.
