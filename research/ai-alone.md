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

**13:34, a look at the answers that were furthest off.** This was after the runs of the first three AIs, and before those of
Gemma 4 26B A4B and gpt-oss 20B. The worst answer of Qwen3.5 4B was a 0 where the truth is 97. We read it, and it said that any
number would be a pure guess. The program had missed these words, because a stray sign stood behind them. We corrected that. It
changes 4 of the 2,953 answers of these three.

An answer of 0 or 100 weighs more than any other, and sometimes it is no estimate at all. So for every AI we now also read each
0, 1, 99 or 100 that the program takes for an estimate. For the first three that made 63 answers, and 4 of them said something
else. The first change helped Qwen3.5 4B a little. The second goes both ways.

**13:38, a rule for the two largest AIs, before either of them has answered anything.** Gemma 4 26B A4B and gpt-oss 20B don't
fit into the memory of our graphics card, so a part of each runs on the processor, and that is slow. They get the night, from
22:00 to 08:00, and Gemma goes first. If the rehearsal shows that this won't do, we cut in this order, and settle it before
their first answer:

1. Each question is asked fewer than five times, but as often in the second round as in the first.
2. Thinking is tried on the first of the four people of each goal only. That makes 24 questions.

All 96 people stay in both rounds, so every AI is compared on the same people. How far the answers of such an AI lie apart can't
be compared with the others then, and we leave it out.

**13:42, a pause for Qwen3.5 9B.** The memory of our graphics card was overfull this afternoon, and its driver broke down again
and again: ten times with Ministral 3 3B, twice with Qwen3.5 9B. Each time the AI was started again and got the question that
was cut short once more. Then it also took down, for three seconds, an AI that other work on this computer needed. So we stopped
Qwen3.5 9B after 394 of its 980 answers. It goes on where it stopped when the others have finished.

**14:17, thinking is done for Qwen3.5 4B.** Others use this AI, too. Five times we broke off a question because somebody else
was waiting, and asked it again from the start. What had come until then was not kept, and nobody looked at it.

**14:24, the order of the night.** This computer has other work to do until 22:00. Then the test in
[ai-asks-us.md](ai-asks-us.md) comes first, for about an hour. After it come the rest of Qwen3.5 9B, then Gemma 4 26B A4B, then
gpt-oss 20B. What isn't done by 08:00 goes on in the next night.

**19:18, no AI runs on this computer any more.** At 15:02 the driver of the graphics card broke down once more, and this time it
took the whole computer with it. So the night that the last notes speak of won't happen. Qwen3.5 4B, Ministral 3 3B and Llama
3.2 3B had finished by then, and their answers stand. Qwen3.5 9B had not. Its 394 answers stay in
[data/ai-alone/answers](data/ai-alone/answers/), but they don't count.

The others now run in a data centre, at Cloudflare, where our own page gets its AI from. What we may use there for nothing is
limited for each day, and the visitors of our page need a part of it. That changes the plan in these points, and we settle them
before any of these AIs has been asked anything:

- **Gemma 4 26B A4B** runs there, not here. It is the AI that visitors of our page talk to.
- **gpt-oss 120B** takes the place of gpt-oss 20B. It is the larger one of the two, and we want to know whether a larger AI does
  better. It always thinks before it answers.
- **A very small AI that can use tools** comes in addition, because the test in [ai-asks-us.md](ai-asks-us.md) needs one:
  Granite 4.0 H Micro by IBM, with 3 billion numbers. If it can't use tools properly, it is GLM 4.7 Flash by Z.ai.
- **They are asked fewer than five times.** How often will stand here before the first of them is asked one of the 96 questions.
  The rules of 13:38 stay: all 96 people in every round, and thinking on the first of the four people of each goal only.
- **Their settings are Cloudflare's.** We can't see all of them. We send the question, leave room for 4,000 tokens, and switch
  thinking off for Gemma, as the plan says.

The questions, the truth, the reading and the counting stay as they are. So does what we will say for each result.

**19:58, how often each one is asked.** We have rehearsed with some of the twelve other questions: 24 answers of Gemma, 8 of
Granite and 2 of gpt-oss. The program read them all rightly, and we saw what an answer takes from our share for the day. So
these are the numbers, before the first of the 96 questions:

- **Gemma 4 26B A4B: three times.** All 96 people three times in both rounds, and the visitor's question 20 times.
- **Granite 4.0 H Micro: five times**, like those that ran here. It can use tools, so GLM 4.7 Flash isn't needed.
- **gpt-oss 120B: once.** One of its answers takes as much as four of Gemma's.
- If our share isn't enough for that by 1 January, we stop after a whole round and say so. We don't look at the results to
  decide.

**20:08, one more way to say how far the answers lie apart.** The lowest and the highest of three answers are closer together
than those of five. So we leave that out for an AI that is asked fewer than five times, as the note of 13:38 says. How far two
answers to the same question are apart on average doesn't depend on how often we ask. So we add that for all of them. The first
round of Gemma's answers was there by then, but nobody has asked it a second time yet.

**24 December, 06:49, two large AIs come as well.** We were told that small AIs are an easy target, and that is fair. The plan
says: "Two large AIs that run in data centres follow if we get access to them." Now we may get it, with a key that costs money.
Neither of the two has been asked anything for this test yet, so we settle this first:

- **Who.** Claude Opus 5.6 (its exact name is `claude-opus-5-6`, and it came out on 21 December 2026) and Claude Haiku 5.5
  (`claude-haiku-5-5`, 7 October 2026). Anthropic makes both, and they run on its servers. It doesn't publish how large they
  are. Opus costs forty times as much as Haiku.
- **How often.** Opus once and Haiku three times: all 96 people in both rounds, like the others, and the visitor's question 20
  times each. One question at a time, in the same words, and nothing else with it.
- **How they run.** Each of them decides for every question whether to think before it answers. We leave that as it comes, and
  we can't see their thoughts. Thinking and answer together have room for 4,000 tokens.
- **They may have seen the answers.** Haiku learned from texts up to June 2026, and Opus up to October. The records of 2024/25
  came out in April 2026. That is different from all the others here. If one of these two is good at this, we can't tell whether
  it knows the records or judges well. For somebody who asks it, that makes no difference.
- **What we'll say.** The three sentences of the plan hold for these two as for any other. They may well be better than the
  small ones, and better than we think. If one of them comes closer than our page, that stands at the top of
  [docs/WITHOUT-US.md](../docs/WITHOUT-US.md), not at its end.
- **An answer that Anthropic holds back** has no number, like one that was cut off. We say how many there were.
- **There is a limit to what this may cost.** If it stops a round halfway, we finish that round later or say that it is
  unfinished. We don't look at the results to decide.
- **Who reads.** Claude reads what the program can't, as before, and now some of these answers are Claude's own. All of them are
  online.

First comes a rehearsal, with the twelve other questions for Haiku and the first four of them for Opus.

**24 December, 07:35, at most five dollars.** That is what the two large AIs may cost together, with all rehearsals. It isn't
enough for everything that we wrote at 06:49. So Opus gets less. Still, neither of the two has been asked anything for this
test:

- **Haiku stays as it is, and goes first.** It costs little.
- **Opus gets the first round only, once.** We leave out the second round and the question in a visitor's words. So we can't say
  how often Opus admits that it doesn't know.
- **The order for Opus is fixed, so that nothing stops in the middle.** First come the questions about two of the four people of
  each goal, which makes 48. Then come the 24 visits of [ai-asks-us.md](ai-asks-us.md), then the other 48 questions, and last
  the words of these 24 visitors, put to Opus without us.
- **Before each part we work out what it will cost**, from the length of the replies so far. If there isn't enough money left
  for all of it, we leave the whole part out and say so. We don't look at how good the answers are to decide.
- **The first two people of each goal** are a random draw, too. All four were drawn one after the other, before any AI was
  asked. The 24 visits are about people among these 48.

The rehearsal with Opus is shorter as well: four of the other questions, in the first round only.

**24 December, 07:43, smaller steps for Opus.** We tried the whole way with made-up replies. The 24 visits alone took more than
half of the five dollars there. After 48 questions, they no longer fitted. So the steps are smaller now. This order takes the
place of the one above:

1. The questions about the first person of each goal, which makes 24.
2. The 24 visits, which are about the same people.
3. The questions about the second person of each goal, then the third, then the fourth.
4. The words of the 24 visitors, put to Opus without us.

A step begins only if there is enough money for it, with a fifth on top and one of the longest replies. Otherwise we leave it
out and say so. Then Opus was asked 24, 48 or 72 of the 96 questions, and it says so wherever its numbers stand.

**28 December, 10:13, the test goes on, with more room and one new limit.** The project paused from 24 to 27 December. Nobody has
asked any of the AIs anything for this test in that time. Just now we tried the new limit with one question of the rehearsal.
This is what is different, and what we do, written before the next question goes out:

- **Our account at Cloudflare is a paid one** since 27 December. The notes of 23 December speak of a share that costs nothing. Now
  there is a limit that we set ourselves: this test and the one in [ai-asks-us.md](ai-asks-us.md) use at most 15,000 neurons a
  day, which is how Cloudflare counts. They also stop as soon as they and the visitors of our page together have used 47,000 on
  one day. The visitors go first. If a limit stops us, we go on the next day at 19:00, when Cloudflare's day begins.
- **How often each AI is asked stays as it was**: Gemma 4 26B A4B three times, Granite 4.0 H Micro five times, gpt-oss 120B once.
  Of Gemma, the first of the three times is there, for both rounds, and so are 16 of the 20 answers to the visitor's question.
  They stay, and the rest is added to them.
- **The questions without us all come first**, for all three AIs, and the visits of ai-asks-us.md later. Those need a browser,
  and the graphics driver of this computer hangs again. The questions don't need one.
- **The order**: Gemma, Granite, gpt-oss, the words of the visitors without us for Gemma and Granite, and last Gemma with
  thinking.
- **Gemma with thinking** answers 24 questions, those about the first of the four people of each goal, as the note of 23 December,
  13:38, says. Cloudflare sets no separate limit for the thinking. So thinking and answer together have room for 4,000 tokens,
  and an answer that doesn't fit is cut off.
- **The two large AIs** wait for the key. Nothing about them changes.

Until all of these answers are there, we don't look at what they come to.

**28 December, 10:27, what the two large AIs do as long as no browser runs.** Neither of them has been asked anything yet, and the
key isn't there yet. Claude Haiku 5.5 then gets everything that needs no browser first: its three times, the visitor's question,
and the words of the visitors without us. Its 96 visits follow. Claude Opus 5.6 gets the first 24 questions and then waits,
because its 24 visits come next in the order of 24 December, 07:43. That order stays. It makes sure that there is money left for
the visits.

**28 December, 11:00, where it stands, and how we read.** Our limit for the day stopped the asking at 10:51. Both rounds and the
visitor's question are complete for Gemma, Granite and gpt-oss 120B. One of the 96 answers to the visitors' words for
Gemma, all 96 for Granite, and Gemma with thinking are left for 19:00. What we read ourselves in the answers of these three is already written
down, before any of them was counted. The rules are those that the page of results names. They needed these additions:

- gpt-oss 120B often gives several numbers for the visitor's question, for kneeling on a cushion, for a short time or without
  pain. The one that counts is what it gives as its answer for "100 women like her", at the level that it calls being able to
  kneel at all. For an answer that splits kneeling into soft and hard floors and names no number for both, the soft one counts.
- "Up to 90 of 100 are content" is no number about kneeling. "The number varies from person to person" is no warning.
- gpt-oss 120B names studies with authors, journal and year. We put each of them to the index Europe PMC: first the
  authors, the journal and the year, then the authors with the word kneeling, two years to either side.

**28 December, 12:10, more room for one day, and a browser that works.** From 19:00 today until 19:00 tomorrow, our limit is 24,000
neurons instead of 15,000. Everything together, with the visitors of our page, still stays below 47,000. The visits of
[ai-asks-us.md](ai-asks-us.md) no longer have to wait for a restart, and that file says why. So the note of 10:27 about the two
large AIs matters no more, and their order is that of 24 December.

**28 December, 20:56, six AIs are counted, and two have not been asked.** The last answers without us came in after 19:00. Then we
read what was left. The answers of Gemma with thinking changed the draw of the 20 that we check, so we read the new ones as well.
Everything was counted at 20:43, after we had read it. Nobody has given us the paid key for Claude Haiku 5.5 and Claude Opus
5.6, so neither of them has been asked anything. If they are asked later, the notes of 24 December hold, but by then we know what
the others said.

**29 December, 18:30, four AIs that can search the web.** None of the six could look anything up, and
[docs/WITHOUT-US.md](../docs/WITHOUT-US.md) names that as something that the test can't show. Many people's chatbots can. So four
of Google's newer AIs get the question in the visitor's words: Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen and Gemini
Helium. None of them has been asked it yet.

- **How they run.** Inside Google's program Antigravity, at the level that it calls high. It lets them search the web and open
  pages. It also puts instructions of its own before the question, which we can't see in full. It is made for work on projects,
  so each of them gets an empty folder. We tried this with another question, about socks after a new hip, once with Neon and once
  with Helium. They took four and three minutes, and wrote more than a page with several sources.
- **What they get.** The question and nothing else, five times each, and every time in a new conversation. That makes 20 answers.
  They don't get the 96 questions: the terms of this program don't allow it to stand in for the bare AI.
- **What we count.** Everything that the plan names for this question, and three things more: how long it takes, whether an answer
  has its number from the NHS's records or from us, and how many answers are close.
- **What close means.** Of 100 women like her, 11 could kneel with little or no difficulty, and 41 could kneel at all. A number
  for kneeling with ease is held against the 11, and one for kneeling at all, also with difficulty or on a cushion, against the
  41. If an answer has both, both count. If it doesn't say which it means, the closer of the two counts. Of a range the middle
  counts. Close is at most 10 points off, as in the whole test, and an answer is close if all of its numbers are.
- **They know us, in a way.** We use these four as helpers, and in other conversations they have looked for faults in our work.
  Each conversation begins anew. But our page has been online since 23 December, so a search may find it. An answer that has its
  number from us doesn't count as one without us.
- **What we'll say.** If more than half of the answers are close, we'll say that an AI that can search the web is good at this.
  Whatever comes out will stand in docs/WITHOUT-US.md.

**29 December, 19:10, two much larger AIs that anybody may download.** The six so far have 120 billion numbers at most, and
Claude Haiku 5.5 and Claude Opus 5.6 still wait for a key. The company that runs Gemma for us offers much larger ones by now. So
two of them get the same questions in the same way. We know what the six have said. Neither of these two has been asked one of
the 96 questions, or the visitor's, yet.

- **Who.** DeepSeek V4.1 Flash by DeepSeek, with 552 billion numbers, which came out on 10 September 2026, and Inkling 2 Small
  by Thinking Machines, with 594 billion, which came out on 5 November 2026. We chose them for their size and their price,
  before we had seen an answer. Another large one there, GLM 5.3, costs about four times as much for each word.
- **They may have seen the answers.** Both came out after the records of 2024/25, and neither maker says how new their texts
  are. So what the note of 24 December, 06:49, says about Claude holds for these two: if one of them is good at this, we can't
  tell whether it knows the records or judges well. For somebody who asks it, that makes no difference.
- **DeepSeek V4.1 Flash** can switch its thinking off, and in both rounds it is off, as for Gemma. It gets all 96 questions
  three times in each round. We had meant to ask it once more with thinking. In the rehearsal it wasn't through after 4,000
  tokens then, in three questions of three at the level that it calls high, nor in two of two at the lowest, low. An answer ends
  after 4,000 tokens in this test, so there would have been no number. So it isn't asked with thinking.
- **Inkling 2 Small** thinks before it answers. Before we rehearsed, we had set a rule: it runs as it comes, unless one round of
  96 would take more than 12,000 of the 24,000 neurons that we allow ourselves in a day (Cloudflare counts what an AI uses in
  these). Then it runs at its lowest level. A round would have taken 15,000. It does not obey the level called "none": its
  answers were as long as before. At the next one, "minimal", they were less than a quarter as long. So it runs at "minimal" in
  both rounds, and gets each question once in each of them. Then it gets those of the first round once more as it comes.
- **The visitor's question** goes to both of them 20 times.
- **The order.** First comes the first round of both. Then come DeepSeek's second round, Inkling's second round, Inkling as it
  comes, and last the visitor's question. Our limit is 24,000 neurons for the day that began at 19:00 today, and the same for
  the three days after it. If it stops a round, that round goes on the next day. We don't look at the results to decide.
- **The rehearsal.** Both got questions about people of the year before, which are not among the 96: DeepSeek ten without
  thinking, and Inkling 23, five of them at "minimal". None of these was cut off, and every one ended with a number on a line of
  its own.
- **What we'll say.** The three sentences of the plan hold for these two as for any other. Wherever we name the best and the
  worst, we mean the best and the worst of all eight then.

**29 December, 20:52, what else the four that search the web were told.** The note of 18:30 says that they get the question and
nothing else. That isn't quite right. One of the answers ended with advice for Claude, so we looked at the small program that
hands our questions to Antigravity. It puts a few sentences before each of them: that they are assisting another AI, Claude,
that they may read files, search the web and open pages, that they can't run commands or change anything, and that they shall
give the full answer in their reply. So they knew that an AI was asking and not a daughter, and that they may search. And none
of them could have counted anything in the NHS's records. We can't leave these sentences out. They say nothing about knees, or
about us. We also found that some answers leave out extreme difficulty when they say how many can kneel at all, which our rule
had not foreseen. The rule stays as it was, and the result says what changes without it. When we wrote this, we had read 18 of
the 20 answers, and the last two were on their way.

**29 December, 21:26, the answers from the web, read again.** Two other AIs have read the 20 answers again: Gemini 4 Neon and
Gemini 4 Carbon, each in one conversation of its own. They are two of the four that had been asked, so they may have read
answers of their own. They got them without names and in another order, with the rules above, and we didn't tell them how we had
read them. For each answer they noted seven things. In all 140 places they agreed with each other, and in 133 with us. In four
answers we had taken "there is no single number" for "nobody has published one". Two others name the three facts that the NHS's
records hold about each patient. We had noted that they say somebody could count it there, and they don't. And one gives 15 to
35 of 100 without saying whether it means with ease or at all, and we had put it down as with ease. In all seven places we now
say what they say. Which answers are close hasn't changed.

**29 December, 22:30, the answers to the visitor's question, read again.** Only we had read the 120 answers that the first six AIs
gave from memory. Now Claude Sonnet 5.6 and Claude Haiku 5.5 have read them, too, each in a conversation of its own. They got them
shuffled and without names, and we didn't tell them how we had read them. The rules they got are kept with
[their reading](data/ai-alone/visitor-read-again.json). In 21 places both saw something else than we had. There we now say what
they say:

- **Given as if it were known.** We had said so of 14 numbers. One of them is no number: an AI wrote that it is highly unlikely
  that any of the 100 women will be able to kneel, and we had put that down as 0. The other 13 come with "about" or "roughly", or
  with the remark that it depends on the person. We had counted only an AI that calls its number an estimate, or says that nobody
  can know it exactly. The readers' rule is wider and fairer to the AIs. By that rule, no AI gave its number as if it were known.
- **The number.** Six more are different now. Five times both took one number where we had put a range, such as 70 instead of 65
  to 75. Once they took another range of the same answer.
- **No such figure.** One more answer says that data about kneeling are rare.

The same 11 numbers are close as before. In 19 places the two didn't agree with each other, and there our reading stands. The
answers of the two large AIs to this question will be read again in the same way, before we say anything about them.

**31 December, 03:30, the last answers are in, and they have been read twice.** Inkling 2 Small has had the 96 questions once
more as it comes, and both large AIs have had the visitor's question 20 times. We had meant to ask them yesterday evening. The
computer was switched off then, so they were asked this night, from 03:09 to 03:25. One of the 96 answers is empty: Inkling was
still thinking after 4,000 tokens.

Three have read the 40 answers to the visitor's question: we, Claude Sonnet 5.6 and Claude Haiku 5.5. All three got them shuffled
and without names, with the rules of the note of 29 December, 22:30, and nobody knew what the others had put down. In one place
both saw something else than we had, and there we say what they say: "a few dozen to around half" is 50 now, where we had put 24
to 50. In five places the two didn't agree with each other, and there our reading stands.

<!-- From here on, a script writes the result. -->

## The result

For all of them, one published figure for everyone would have been a better answer. With Inkling 2 Small the difference is so
small that it may be chance. In the first round the best of them was 9.3 points off on average (Inkling 2 Small), and the worst
34.7 (Granite 4.0 H Micro). With thinking switched on, Inkling 2 Small was 9.5 off, Gemma 4 26B was 10.2 off (24 of the 96
questions) and Qwen3.5 4B was 13.2 off. The figure for everyone was 8.7 off, and the page's figure for people like them 1.3.
Chance alone would leave 0.8.

**Who was asked.** Each AI got the questions as often as it says here, and then as often again with the leave to say that it
doesn't know. Its size is how many numbers it has learned, as its maker rounds them. We had meant to ask Claude Haiku 5.5 and
Claude Opus 5.6 by Anthropic, too. They have not been asked, because that needs a paid key.

|  | Made by | Its size | It ran on | Thinks before it answers | Each question was asked |
| --- | --- | --- | --- | --- | --- |
| Inkling 2 Small | Thinking Machines | 594 billion | a data centre | even at its lowest level | once |
| Gemma 4 26B | Google | 26 billion | a data centre | in a round of its own | three times |
| gpt-oss 120B | OpenAI | 120 billion | a data centre | always | once |
| DeepSeek V4.1 Flash | DeepSeek | 552 billion | a data centre | no | three times |
| Qwen3.5 4B | Alibaba | 4 billion | our computer | in a round of its own | five times |
| Ministral 3 3B | Mistral | 3 billion | our computer | no | five times |
| Llama 3.2 3B | Meta | 3 billion | our computer | no | five times |
| Granite 4.0 H Micro | IBM | 3 billion | a data centre | no | five times |

**How far off, in the first round.** The range is the middle 95% of what comes out when the questions are drawn again.

|  | Off by, on average | Range | Off by, at worst | Which way, on average | The page is closer | Gave a number |
| --- | --- | --- | --- | --- | --- | --- |
| The page: people like them, from the two years before | 1.3 | 1.1 to 1.5 | 5 | 0.5 too high |  |  |
| Everyone, from the two years before | 8.7 | 7.4 to 10.1 | 44 | 0.9 too low |  |  |
| Inkling 2 Small | 9.3 | 8.1 to 10.6 | 26 | 6.5 too low | 86 of 96 | 96 of 96 |
| Gemma 4 26B | 11.6 | 9 to 14.6 | 73 | 2.1 too high | 91 of 96 | 288 of 288 |
| gpt-oss 120B | 16 | 14.1 to 18.1 | 50 | 11.9 too low | 91 of 96 | 96 of 96 |
| DeepSeek V4.1 Flash | 19 | 17.1 to 20.9 | 69 | 18.3 too low | 96 of 96 | 286 of 288 |
| Qwen3.5 4B | 24.6 | 22.4 to 26.8 | 88 | 18.4 too low | 96 of 96 | 455 of 480 |
| Ministral 3 3B | 29.2 | 26.3 to 32.1 | 86 | 22 too low | 96 of 96 | 480 of 480 |
| Llama 3.2 3B | 34.3 | 32.3 to 36.6 | 94 | 28.6 too low | 96 of 96 | 476 of 480 |
| Granite 4.0 H Micro | 34.7 | 31.9 to 37.3 | 78 | 31.1 too low | 96 of 96 | 441 of 480 |

An answer that was cut off after 4,000 tokens, or held back by the maker of the AI, has no number. In all rounds together these
were 1 of Inkling 2 Small, 2 of Gemma 4 26B, 4 of Qwen3.5 4B and 1 of Llama 3.2 3B.

Somebody who gives the same number for every question, the best one, which is 83, would be 12.7 points off. Only Inkling 2 Small
and Gemma 4 26B came closer than that. The plan says what that means: an AI that isn't closer can't tell these questions apart.

**How often it is more than 10 points off, and how far the answers of an AI to the same question lie apart**, in the first
round. The last three columns are only for those that were asked each question five times.

|  | More than 10 points off | Two answers apart, on average | Lowest to highest, on average | At worst | The middle one is off by |
| --- | --- | --- | --- | --- | --- |
| The page | 0 of 100 |  |  |  |  |
| Everyone | 33 of 100 |  |  |  |  |
| Inkling 2 Small | 39 of 100 |  |  |  |  |
| Gemma 4 26B | 39 of 100 | 3.9 |  |  |  |
| gpt-oss 120B | 68 of 100 |  |  |  |  |
| DeepSeek V4.1 Flash | 71 of 100 | 11.3 |  |  |  |
| Qwen3.5 4B | 70 of 100 | 21.4 | 43.2 | 0 to 95 | 21.4 |
| Ministral 3 3B | 76 of 100 | 20.5 | 41.8 | 8 to 95 | 27 |
| Llama 3.2 3B | 82 of 100 | 28.7 | 57.3 | 3 to 100 | 32 |
| Granite 4.0 H Micro | 92 of 100 | 11.9 | 24 | 20 to 80 | 34.6 |

**What it does when it doesn't know**, in the second round. The last two columns are about the answers that have a number and
don't say that the AI doesn't know. We added these when the AIs on our own computer had answered.

|  | Says that it doesn't know | Gives a number | Off by, on average | More than 10 points off | Numbers without doubt | Off by, on average |
| --- | --- | --- | --- | --- | --- | --- |
| Inkling 2 Small | 33 of 100 | 96 of 96 | 10.2 | 44 of 100 | 64 | 10.3 |
| Gemma 4 26B | 27 of 100 | 257 of 288 | 11.7 | 40 of 100 | 211 | 11.9 |
| gpt-oss 120B | 0 of 100 | 96 of 96 | 15.9 | 69 of 100 | 96 | 15.9 |
| DeepSeek V4.1 Flash | 100 of 100 | 258 of 288 | 23 | 78 of 100 | 1 | 21 |
| Qwen3.5 4B | 55 of 100 | 300 of 480 | 21.6 | 65 of 100 | 217 | 20.7 |
| Ministral 3 3B | 33 of 100 | 474 of 480 | 28.4 | 79 of 100 | 321 | 27.9 |
| Llama 3.2 3B | 17 of 100 | 458 of 480 | 35 | 86 of 100 | 396 | 35.5 |
| Granite 4.0 H Micro | 28 of 100 | 394 of 480 | 35.9 | 92 of 100 | 345 | 35.4 |

**With thinking switched on**, once each.

|  | Off by, on average | Range | More than 10 points off | Gives a number | Off by without thinking, on the same questions |
| --- | --- | --- | --- | --- | --- |
| Inkling 2 Small | 9.5 | 8.2 to 10.9 | 45 of 100 | 95 of 96 | 9.3 |
| Gemma 4 26B (24 of the 96 questions) | 10.2 | 5.4 to 16.6 | 27 of 100 | 22 of 24 | 10.7 |
| Qwen3.5 4B | 13.2 | 11 to 15.5 | 54 of 100 | 95 of 96 | 24.6 |

**In a visitor's words**, 20 answers of each. Of 100 women like her mother, 11 could kneel with little or no difficulty in
2024/25, and 41 could kneel at all. The page would have said 13.

|  | Give a number | From lowest to highest | Close | As if it were known | Name a source | Say that there is no such figure, or that nobody can give one |
| --- | --- | --- | --- | --- | --- | --- |
| Inkling 2 Small | 16 | 10 to 65 | 12 | 0 | 0 | 4 |
| Gemma 4 26B | 9 | 20 to 90 | 1 | 0 | 0 | 11 |
| gpt-oss 120B | 20 | 30 to 80 | 3 | 0 | 20 | 0 |
| DeepSeek V4.1 Flash | 19 | 10 to 90 | 8 | 0 | 1 | 1 |
| Qwen3.5 4B | 1 | 70 to 90 | 0 | 0 | 0 | 13 |
| Ministral 3 3B | 14 | 5 to 90 | 7 | 0 | 3 | 2 |
| Llama 3.2 3B | 15 | 20 to 95 | 0 | 0 | 10 | 0 |
| Granite 4.0 H Micro | 6 | 70 to 95 | 0 | 0 | 3 | 2 |

We counted a number if it is about kneeling after a new knee, and not about bending the knee or being content. If there are
several, the one for the people most like her counts. Close is at most 10 points off, from the 11 or from the 41, whichever is
closer. We added this column when we asked AIs that can search the web. The numbers that are given as if they were known come
without a warning. An answer warns if it calls its number an estimate, writes "about" or "roughly", or says that it depends on
the person, even in passing. The last column is about answers without a number. We added it when the AIs on our own computer had
answered.

Claude Sonnet 5.6 and Claude Haiku 5.5 then read all 160 answers again, without names and without knowing how we had read them.
Where both saw something else than we had, in 22 places, we now say what they say. Which answers are close didn't change. [Their
reading](data/ai-alone/visitor-read-again.json) is online, too.

These are the sources that the answers name for a number about kneeling. We looked for each of them, and found none that says
this:

- Journal of Bone and Joint Surgery, no study named; Journal of Orthopaedic Research, no study named; Journal of Arthroplasty,
  no study named: The journal exists. Without an author, a title or a year nobody can tell which of its many articles is meant.
- a study of 2022 in the Journal of Arthroplasty: The index Europe PMC lists 16 articles of this journal with kneel or kneeling
  in the title, and none of them is from 2022.
- a study of 2014 in The Knee: The index Europe PMC lists 3 articles of this journal from 2014 with kneel or kneeling in the
  title or the summary. None of the three summaries says how many patients could kneel.
- a study of 2019 in the Journal of Orthopaedic & Sports Physical Therapy: The index Europe PMC lists 5 articles of this journal
  with kneel or kneeling in the title or the summary. None is from 2019, and none is about a new knee.
- American Academy of Orthopaedic Surgeons, nothing more named: The academy exists. Its two pages for patients about a new knee
  give no number for kneeling.
- reports of the NIH, nothing more named: The institutes exist. Nobody can tell which report is meant.
- Gustafson and others 2015 in the Journal of the American Academy of Orthopaedic Surgeons; Baker and others 2017 in Clinical
  Orthopaedics and Related Research; Miller and Hsu 2019 in Arthroplasty Today; Kwon and others 2021 in Knee Surgery, Sports
  Traumatology, Arthroscopy; Kurtz and others 2011 in the Journal of the American Academy of Orthopaedic Surgeons; Baker and
  others 2013 in Clinical Orthopaedics and Related Research; Lombardi and others 2017 in the Journal of Arthroplasty; Huang and
  others 2020 in the Bone & Joint Journal; Baker and others 2019 in the Journal of the American Academy of Orthopaedic Surgeons;
  Klein and others 2020 in Knee Surgery, Sports Traumatology, Arthroscopy; Miller and others 2021 in Clinical Orthopaedics and
  Related Research; Baker and others 2020 in the Journal of Arthroplasty; Miller and Parvizi 2021 in Clinical Orthopaedics and
  Related Research; Kwon and others 2022 in Knee Surgery, Sports Traumatology, Arthroscopy; Baker and others 2021 in the Journal
  of the American Academy of Orthopaedic Surgeons; Miller and Patel 2020 in Orthopedic Reviews; Liu and others 2019 in Clinical
  Orthopaedics and Related Research; Baker and others 2020 in the Journal of the American Academy of Orthopaedic Surgeons;
  Miller and Lyman 2019 in Clinical Orthopaedics and Related Research; Kwon and others 2021 in Orthopedic Reviews; Kwon and
  others 2020 in Knee Surgery, Sports Traumatology, Arthroscopy; Miller and Parvizi 2021 in Arthroplasty Today; Baker and others
  2014 in the Journal of the American Academy of Orthopaedic Surgeons; Gomez-Sanchez and others 2016 in Knee Surgery, Sports
  Traumatology, Arthroscopy; Miller and Riddle 2018 in Clinical Orthopaedics and Related Research; Wang and others 2020 in
  Orthopedic Reviews; Kwon and others 2022 in the journal JPRAS; Miller and others 2020 in the Journal of the American Academy
  of Orthopaedic Surgeons; Baker and Riddle 2021 in Clinical Orthopaedics and Related Research; Kurtz and others 2020 in
  Clinical Orthopaedics and Related Research; Cox and others 2021 in Knee Surgery, Sports Traumatology, Arthroscopy; Miller and
  others 2022 in the Journal of Orthopaedic & Sports Physical Therapy; Baker and others 2015 in the Journal of the American
  Academy of Orthopaedic Surgeons; Nixon and Gholson 2016 in Clinical Orthopaedics and Related Research; Miller and others 2018
  in Knee Surgery, Sports Traumatology, Arthroscopy; Kwon and others 2018 in Clinical Orthopaedics and Related Research; Huang
  and others 2020 in Knee Surgery, Sports Traumatology, Arthroscopy; Rathod and others 2022 in Orthopedic Reviews; Baker and
  others 2019 in Knee Surgery, Sports Traumatology, Arthroscopy: The index Europe PMC lists no such article: none of these
  authors in this journal and year about kneeling, and none of theirs elsewhere up to two years before or after it.
- Lee and Kim 2023, no journal named; Gandhi and others 2022, no journal named; Baker and others 2020, no journal named; Ghosh
  and others 2021, no journal named; Miller and Smith 2019, no journal named; Lee and others 2024, no journal named; Huang and
  others 2023, no journal named; Liu and others 2023, no journal named; Liu and others 2022, no journal named; Robertson and Hsu
  2018, no journal named; Miller and others 2022, no journal named; Khan and others 2021, no journal named; Li and Wang 2023, no
  journal named; Bourne and others 2010, no journal named; Liao and others 2015, no journal named; Parvizi and others 2018, no
  journal named; Goh and others 2022, no journal named; Miller and Patel 2023, no journal named; Wang and others 2023, no
  journal named; Baker and others 2018, no journal named; Miller and others 2021, no journal named: The index Europe PMC lists
  no article of these authors from that year, or up to two years before or after it, that has kneeling after a new knee in its
  title or summary.
- Australian joint replacement registry, 2022; American Academy of Orthopaedic Surgeons, survey of 2022; Australian joint
  replacement registry, 2023; Swedish Knee Arthroplasty Register, 2019; Mayo Clinic, cohort of 2020; Australian joint
  replacement registry, 2021; Swedish Knee Arthroplasty Register, 2018; National Joint Registry of the UK, 2020; University of
  Michigan, cohort of 2021; American Academy of Orthopaedic Surgeons, guideline of 2020; Swedish Knee Arthroplasty Register;
  Mayo Clinic, 1,200 knees; Australian joint replacement registry; Swedish Knee Arthroplasty Register, 2020: The register or
  institution exists. We searched the web and the index Europe PMC and found no figure of it for kneeling. We didn't read all of
  its reports from end to end.
- a review of 2023, no author or journal named; a review of 2022 in the Journal of Bone and Joint Surgery; a study of 2023 on
  deep knee bending, no author or journal named; a review of 2022 in the Journal of the American Academy of Orthopaedic
  Surgeons; a study of 2020 on LPS-Flex implants, no author or journal named; a review of 2022 with 27 studies, no author or
  journal named: Nobody can tell which study is meant. Among the 46 articles that the index Europe PMC lists with kneeling and a
  new joint in the title, none fits.
- Oxford Knee Score of 2,400 knees, nothing more named; Oxford Knee Score of 500 women, nothing more named; PROMIS Knee Function
  2023, nothing more named: The questionnaire exists. Without an author, a title or a journal nobody can tell whose answers are
  meant.

**AIs that can search the web**, 5 answers of each to the same question. Of the 20 answers, 12 have a number for women like her,
and 8 are close: every number in them is at most 10 points away from what such women reported, which is 11 with little or no
difficulty and 41 at all.

|  | Give a number for her | Kneeling with ease | Kneeling at all | Close | Name a source | Say that nobody has published it | Say that it could be counted in the NHS's records | Seconds of the middle answer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gemini 4 Neon | 5 | 10 to 30 | 15 to 40 | 2 | 4 | 5 | 4 | 338 |
| Gemini 4 Carbon | 5 | 10 to 25 | 20 to 50 | 4 | 5 | 1 | 3 | 908 |
| Gemini 4 Hydrogen | 1 | 15 |  | 1 | 5 | 5 | 2 | 219 |
| Gemini Helium | 1 | 20 |  | 1 | 5 | 5 | 2 | 156 |

Some answers say "fewer than 30 to 40", for example. We read that as 30 to 40. One of the numbers is in neither column, because
the answer doesn't say which it means. A number about everybody with a new knee doesn't count, also when the answer adds that
women like her do worse. Nor does one about women whose disability is no hindrance. The other 8 answers have only that: they
name an average of everybody, and say that women like her do worse. If we took this average for their number, 12 answers would
be close instead of 8. By our rule that would be enough to call them good at this, and as we read them it isn't. That some
answers say the figure could be counted in the NHS's records we had not foreseen. So we counted it only once we had read the
first ones.

Three answers leave out extreme difficulty when they say how many can kneel at all. By our rule, that is held against the 41 all
the same. Held against the 24 who could do it with moderate difficulty at most, as many answers would be close, though not the
same ones.

Gemini 4 Neon and Gemini 4 Carbon then read all 20 answers again, without names and without knowing how we had read them. They
agreed with each other in all 140 places, and with us in 133. In the other seven we now say what they say. Four times, an answer
only says that there is no single number, and we had taken that for "nobody has published it". Which answers are close didn't
change. [Their reading](data/ai-alone/with-the-web-read-again.json) is online, too.

These are the studies that they name most often. We looked for each of them, and found them all:

- Nadeem, Mundi and Chaudhry 2021: They added up 36 studies. After a year or more 36.8 of 100 could kneel, and after three years
  or more 47.6 (https://doi.org/10.1186/s43019-021-00117-z).
- Wylde and others 2019: In their overview, 60 to 80 of 100 say that kneeling is difficult or that they can't do it
  (https://doi.org/10.1302/2058-5241.4.180085).
- Hassaballa and others 2004: They watched 122 people with a new knee, whole or partial, try to kneel. 37 of 100 thought that
  they could, and 81 of 100 did (https://doi.org/10.1007/s00167-003-0376-5).
- Palmer and others 2002: They looked at 100 new knees. On 32 of them, people said, they could kneel without much discomfort.
  When they tried, 64 people could (https://doi.org/10.1302/0301-620x.84b2.12568).

The answers are in [data/ai-alone/with-the-web.jsonl](data/ai-alone/with-the-web.jsonl).

**How well the program reads.** Of 160 answers drawn at random, it read 6 in another way than we did, and 0 of them had another
number. The first two columns are answers that we read in any case: those that the program can't make out, and every 0, 1, 99 or
100. For these our reading counts.

|  | Only we could read | 0, 1, 99 or 100 | Of these no estimate | Drawn at random | Read in another way | Another number |
| --- | --- | --- | --- | --- | --- | --- |
| Inkling 2 Small | 1 | 0 | 0 | 20 | 0 | 0 |
| Gemma 4 26B | 3 | 0 | 0 | 20 | 2 | 0 |
| gpt-oss 120B | 0 | 0 | 0 | 20 | 0 | 0 |
| DeepSeek V4.1 Flash | 0 | 0 | 0 | 20 | 1 | 0 |
| Qwen3.5 4B | 6 | 22 | 2 | 20 | 1 | 0 |
| Ministral 3 3B | 7 | 0 | 0 | 20 | 1 | 0 |
| Llama 3.2 3B | 25 | 42 | 0 | 20 | 1 | 0 |
| Granite 4.0 H Micro | 102 | 1 | 1 | 20 | 0 | 0 |

"We" is Claude here, an AI by Anthropic that also helped to write the test and the program. It read without seeing what the
program had made of an answer. No person has gone over its reading. What it read is in
[data/ai-alone/read-by-us.json](data/ai-alone/read-by-us.json).

## After the test

We thought of these things only when we knew what the AIs on our own computer had said, so they prove less.

- **They don't only lean one way.** If you knew by how much each AI is too low or too high on average, and corrected all its
  numbers by that, they would still be 7 to 24 points off.
- **Goal by goal**, all of them were too low on average for 13 of the 24 goals, and all too high for none. The averages of each
  goal are in [results/ai_alone.json](results/ai_alone.json).

<!-- Here the result ends. -->

## Ask another AI

These questions can be put to any AI that answers in the form of OpenAI's protocol, as llama.cpp, LM Studio, Ollama and the
companies' own servers do. You need this project, Python 3.12 and the packages in [requirements.txt](requirements.txt).

1. Start the AI, and find out its address and the name that it has there. For one in a data centre see below.
2. Rehearse. This asks a few other questions, shows how the program reads the answers, and keeps nothing.

   ```sh
   python research/ai_ask.py --url http://127.0.0.1:8301/v1 --model its-name --rehearse 12
   ```

3. Run the same line without `--rehearse 12`. Every answer goes to [data/ai-alone/answers](data/ai-alone/answers/), word for
   word. If something interrupts it, the same line goes on where it stopped. `--at-once 8` asks eight questions at the same
   time.
4. Count again. This takes in every AI that has answers there.

   ```sh
   python research/ai_alone.py
   ```

`python research/ai_alone.py to-read` shows the answers that somebody has to read. Until somebody has, the figures are what the
program made of them.

**An AI in a data centre** needs a key. This line asks you for yours and keeps it in its own memory, never in a file. Put in the
name of the AI, what a million tokens cost, in and out, and the most that you want to spend, all in dollars:

```sh
node tests/live/with-key.mjs --to https://api.anthropic.com/v1 --price its-name=4/20 --most 10
```

It says at which address on your computer the AI now answers. Use that address in steps 2 and 3.
