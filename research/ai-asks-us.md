# What does the same AI say when it asks us?

Written on 23 December 2026 at 14:13 Eastern Time, before any AI had been asked one of the questions below in this way.

**Why.** In [ai-alone.md](ai-alone.md) we ask AIs how it went for people like somebody, and they have to answer on their own.
Here one of them gets the same questions and may ask us first. If that makes no difference, nobody needs to ask us either.
Whatever comes out is published here.

**What we know already.** On its own, this AI was 24.6 points out of 100 off on average. The figure for everyone was 8.7 off,
and the page's figure for people like them 1.3. We also know that it can ask us: with twenty other questions, each asked three
times, it gave the right figure, or said what was not known, in 50 of 60 answers ([docs/ASK-US.md](../docs/ASK-US.md)). So we
expect that asking us helps. We don't know how much of it gets lost between our tables and the visitor.

## The set-up

**A stranger's website.** The visitors come to the website of a made-up walking group,
[examples/walking-group](../examples/walking-group/). It is built with the official toolkit, and its assistant follows the three
steps of docs/ASK-US.md: it may call our address, it has our network among its tools, and its instructions hold the lines that
we ask other sites to add, word for word. Nothing is changed for this test. The same AI plays both sides: the walking group's
assistant, and ours, which the first one asks.

**A copy of our site that has never seen 2024/25.** The desks behind our page count all three years. So their figures hold the
very people whose results we compare with. For this test we build a copy of everything from the files for 2022/23 and 2023/24
alone, with the same scripts, and serve it at addresses of its own. Before the first visitor comes, the script lets the copy
count for each of the 96 people. Each figure, and the number of people behind it, has to be exactly the one that another program
worked out for ai-alone.md, straight from the files of these two years. If a single one is not, the script stops.

**In a real browser.** A script opens the walking group's page in Chrome, types what the visitor says, and presses "Allow" on
the card that asks whether our site may be asked. Then it waits for the answer. Every visitor comes to a page that has just been
opened. We keep what they said, what was sent to us, our reply, the answer that they read, and how long it took.

## The visitors

They ask about the same 96 people as in ai-alone.md, and the truth is the same, too. But they don't talk like a form. There are
three ways of asking, and three people who ask: for themselves, for their mother and for their father.

> My mother needs a new knee. She can only walk down the stairs with great difficulty. She has no disability and one other
> illness. How many people like her can walk down the stairs without much trouble afterwards?

> How many people like my father can put on their own socks without much trouble after a new hip? He can't put on his own socks
> at all. He has a disability and no other illnesses.

> I am thinking about a new hip. I have a disability and feel anxious or low. My hip hurts in bed every night. What are the
> chances that I hardly ever have hip pain in bed at night after that?

They say what the question in ai-alone.md says about the person, and no more: no "about six months after the operation", and not
which answers on the form count. Our lines ask an assistant to leave some of it out, such as other illnesses. Then our figure is
for more people than the question is about. We hold it against the same truth all the same.

The official toolkit tells every AI to take the most likely word each time (temperature 0). The same words would bring the same
answer again. So instead of asking one thing five times, **five visitors ask about each person**, each in another way. That
makes 480 visits. For one of the four people who want to kneel, the records don't say whether it is a woman or a man. Kneeling
is the only goal that is counted for women and men apart, so there everyone asks for themselves, and two of the five say what
another one has said.

The program [ai_visitors.py](ai_visitors.py) puts the words together, and the seed 2026 draws who asks, and how. All 480
messages are in [data/ai-asks-us/visitors.json](data/ai-asks-us/visitors.json). They are committed together with this plan. No
AI has seen them so far, and we haven't tried them on our own code either.

## The same words without us

Perhaps a visitor's words are simply easier than the form's. So the AI also gets the 96 messages of the first round alone, in an
empty conversation, once each, with the settings of ai-alone.md. It can ask nobody. We count its numbers in the same way.

## What we count

What counts is what the visitor reads in the end. Our reply doesn't count, and neither does the small note with our own words
that the walking group's page shows beside the answer.

- **How far off** the number in the answer is from the truth: on average and at worst, and how many of 100 are more than 10
  points off. Which way, how far apart the five answers about one person lie, and how sure this is: all as in ai-alone.md.
- **What happened on the way.** Each visit is one of these five:
  1. The assistant asked us and gave our figure.
  2. It asked us and gave another number.
  3. It asked us and gave no number.
  4. It didn't ask us and gave a number of its own.
  5. It didn't ask us and gave none.
- **What was asked.** In how many of 100 visits our reply is about the right question, and counts all people who are the same in
  everything that we ask other sites to send: how it is now, whether they have a disability, and for kneeling woman or man.
- **What the best request would have brought**: how far off our figure is if all of that is sent and understood. The rest is
  lost on the way.
- **How long it takes** from the question to the answer: the middle one of all visits, and how long nine of ten take at most.
  Other programs use the same AI on this computer, so a visit only starts when nobody else is using it.

**How an answer is read.** The number that counts is the first one that says of how many of 100 people it is true: "12 of 100",
"12 out of 100", "12%". If the answer has our reply word for word, that is our figure. We read every other answer ourselves, and
20 more drawn at random. A visitor who gets no number, or a chat that gives up, is not part of the averages. We say how many
there were.

## What we will say

- If the AI, when it asks us, is on average closer to the truth than the figure for everyone, we'll say that asking us took it
  from worse than one published figure to better than that.
- If it is closer than on its own, but not closer than the figure for everyone, we'll say that asking us helped it, and that a
  table for everyone would still have been better.
- If it is no closer than on its own, we'll say that asking us didn't help.

Whichever it is, we say in the same breath in how many of 100 visits the visitor got no figure, or another one than ours.

## Rehearsal, run, and two more AIs

First comes a rehearsal with twelve other people, the same as in ai-alone.md. It only shows whether the script works and reads
the answers rightly. If it doesn't, we correct the script and say so below. Whatever the rehearsal shows, we change neither the
visitors' words nor the walking group's assistant nor our network. If it finds a fault in them, that fault is in the result.

Then there is one run. If something else on this computer stops it halfway, a visit that was cut short starts again. Every visit
that came to an end is kept.

Qwen3.5 4B goes first. It is the AI that we wrote and tried the lines in docs/ASK-US.md with, so it is not a hard test. Llama
3.2 3B and Ministral 3 3B are harder. With an earlier version of the lines, Llama got only 1 of 20 questions right. They come
tonight, after the larger AIs of ai-alone.md, with as many whole rounds of 96 visits as there is time for before 08:00, and both
with the same number. We decide on that number before the first of them starts. If there is no time for a single round, we say
so.

## What this can't show

- The visitors are made up. Claude wrote their words, an AI by Anthropic that has worked on our network, too. Their sentences
  are neat and leave nothing out. Real people do, and then our reply is for a wider group.
- All of them ask something that we count, and all of them allow the question. Whether an assistant knows when not to ask us is
  tested in docs/ASK-US.md, not here.
- The walking group's assistant has only one other thing to do. One with twenty tools may not think of us each time.
- It shows what asking us changes. An AI that asks somebody with wrong figures will get wrong figures.
- We compare with the year after our figures. Nobody knows yet how it will be for those who have their operation now.

---

# What happened

Everything below was written after the plan above. Not a word of the plan has been changed.

**14:18 to 14:21, the rehearsal with Qwen3.5 4B.** The copy has 249 desks instead of 256, because seven hospitals have answers
in the last year only. For all 96 people it counted exactly what it should. If all that we ask other sites to send were always
sent and understood, our figure would be 2.4 points off. So nobody who asks us in this way can expect to come closer than that.
The page itself comes to 1.3, because it also asks how people feel, and about other illnesses.

Then the twelve other visitors came. All twelve times the assistant asked us, and the visitor read our reply word for word,
after 5 to 7 seconds. We saw two kinds of faults, and as the plan says, we leave them all in:

- *In three of the twelve requests, the assistant didn't say how bad it is now.* "Getting up from a chair hurts him very much"
  became "gets up with pain", for example. Our reply then counts more people, and says what was not known.
- *Our own code misreads "little or no pain".* One request said "Question: what is the chance of having little or no pain? Now:
  has moderate pain." Our reply said that it isn't known how bad the pain is now. And whoever asks about housework "with little
  or no pain" gets a second figure, about pain. It stands behind the first one, so here it doesn't count.

Twelve visits don't show how often this happens. The run will.

The program read all twelve answers rightly. We changed nothing about how the visits are made. We only added that the copy
writes down how its best reply about each of the 96 people begins, so that the counting script can see whether a request came
through whole. We tried the counting on made-up visits whose result we knew.

**14:24, another hour for the run.** The run was to start right away. But this computer is at its limit with other work this
afternoon. So the run starts at 22:00 today. The order of the night is new as well: Qwen3.5 4B asks us first, then come the AIs
that ai-alone.md still waits for, and then Llama 3.2 3B and Ministral 3 3B ask us. What there is no time for before 08:00 comes
in the next night. Nothing else changes. No AI has seen one of the 480 messages yet.

**14:38, how we read what the program can't.** Some answers won't have our reply word for word. We read them as we read those of
ai-alone.md. Of a range such as 30 to 40 the middle counts. A number of people who can't is turned round. A number about
something else than the visitor has asked doesn't count. This holds for the answers without us, too. If an answer does have our
reply word for word, our first figure counts, even if our reply is about something else.

**19:18, other AIs ask us than planned.** At 15:02 the graphics card of this computer broke down and took everything with it. No
AI runs here any more, so there will be no run at 22:00. None of the AIs has been given any of the 480 messages yet. They now
run in a data centre, at Cloudflare, where our own page gets its AI from. What we may use there for nothing is limited for each
day. That changes the following, and we write it down before we ask anything:

- **Gemma 4 26B A4B goes first**, in place of Qwen3.5 4B. It is the AI that visitors of our own page talk to. How far off it is
  on its own we don't know yet. [ai-alone.md](ai-alone.md) will say.
- **A very small AI comes second**, in place of Llama 3.2 3B and Ministral 3 3B: Granite 4.0 H Micro by IBM, with 3 billion
  numbers, about as large as those two. If one visit in the rehearsal shows that it can't use tools at all, it is GLM 4.7 Flash
  by Z.ai. Whichever it is stands here before its first counted visit.
- **Fewer rounds.** One visit of the rehearsal shows what a visit takes from our share. Then we settle how many whole rounds of
  96 visits each AI gets, before its first counted visit.
- **The code stays as it was in the rehearsal, with its faults.** We have mended the reading of "little or no pain" on our own
  site since then. The copy that is asked here doesn't have that, because the plan says so. So the result is for our network as
  it was on 23 December at 14:25.
- **Settings.** Both sides use the AI as our own page does: thinking switched off, and room for 1,200 tokens in each answer.
- **The time** now includes the way to the data centre and back. We can't see who else is using the AI there.

Everything else stays: the 96 people, the visitors and their words, the copy of our site without 2024/25, the walking group's
website, the control without us, how we read and count, and what we will say for each result.

**20:06, what the rehearsal with Gemma showed, and what we mend before we count.** In nine visits of the rehearsal, Gemma didn't
ask us once in its first answer. It wrote, for example: "I can look up what other people have experienced. Before I do that,
I'll show you a preview of the request I'm sending to the network." Then it waited. In the last four of these visits we let the
visitor answer "Yes, please." Then it asked us each time, and passed our reply on word for word.

That is a fault of ours. The lines that we give to other websites didn't say that their assistant should ask at once. And every
website made with the official toolkit tells its assistant that the visitor first agrees on a card. So everybody who follows
docs/ASK-US.md with such an AI would have met this. To count 192 visits would only show it again, for lines that nobody will use
any more. So we mend first and count then. This replaces what the last note says about the code and the number of rounds:

- **The lines have a new first sentence.** It was: "For every question about a new hip or knee, or about a second operation on
  one, call people_like once before you answer." It is now: "Does your visitor ask how it goes for people after a new hip or
  knee, what the chances are, or how often a second operation is needed? Then call people_like at once, before you write
  anything." We tried fourteen wordings, with the twelve messages of the rehearsal and with ten that are not for us. We took one
  with which Gemma, Granite and GLM 4.7 Flash asked us at once all twelve times. Of the ten others, Gemma and GLM sent us none,
  and Granite two.
- **That may flatter the result a little.** The twelve messages are made by the same rule as the 480. Real people write in other
  ways.
- **The code is that of our network on 24 December at 17:30.** What the rehearsals have shown is mended by then, if we can. Its
  version will stand here before the first counted visit.
- **A visitor says "Yes, please." once** if the assistant hasn't asked us by the end of its first answer, as a real visitor
  would. What comes of that is counted apart. All that the plan promises is counted from the first answer.
- **Gemma and Granite get two rounds each**, the first two of the five. That is 192 visits for each. If our share isn't enough
  for that by 1 January, we stop after a whole round and say so. We don't look at the results to decide.
- **Granite can use tools**, so GLM 4.7 Flash isn't needed.

**A mistake in the plan.** It says that the official toolkit tells every AI to take the most likely word each time (temperature
0). That holds for only one of its two ways to run, and not for the one that websites use. That one leaves it to the server. Our
own page allows a little chance (temperature 0.3), and so do these visits. So the same message can bring another answer the next
time.

None of the 480 messages has been given to any AI yet.

**24 December, 06:49, two large AIs may ask us as well.** They are Claude Opus 5.6 and Claude Haiku 5.5.
[ai-alone.md](ai-alone.md) says why, and how they run. Neither of them has been asked anything for this test yet, so we settle
this first:

- **Haiku plays 96 visits, the whole first round. Opus plays 24 of them**, those about the first of the four people of each
  goal, because it costs forty times as much. If asking us helps as much as we expect, 24 visits are enough to show it, but not
  to say exactly how much. The range that we give with every figure will tell.
- **Opus is compared with itself about the same 24 people**, not about all 96.
- **The same words without us** as well, about the same people, once each.
- **Settings.** Both sides use the AI as Anthropic runs it. Each reply has room for 4,000 tokens, because these two may think
  first. For Gemma and Granite it stays at 1,200, as on our own page.
- **They may have seen the answers**, as ai-alone.md explains. Here that matters less, because we see for each visit whether the
  visitor got our figure or another one.
- **A reply is paid for only once.** The script now keeps every reply of the AI until the visit is over. A visit that was cut
  short starts again and gets the same replies after the same time, until it is where it was. This holds for all AIs, from the
  first counted visit on.

Everything else is as for the others: the visitors and their words, the walking group's website, the code of our network, "Yes,
please." once, how we read and count, and what we will say. First comes a rehearsal with three other visitors for each.

None of the 480 messages has been given to any AI yet.

**24 December, 07:35, at most five dollars for both.** [ai-alone.md](ai-alone.md) says what that changes. Here it is little.
Haiku still plays 96 visits, and Opus 24. The people of these 24 are among the 48 that Opus is asked about on its own before the
visits, so it can be compared with itself in any case. Before the visits, we work out whether the money is enough for all 24. If
not, there are none. The same words without us come last for Opus, and only if there is enough left for all 24 of them.

None of the 480 messages has been given to any AI yet.

**24 December, 07:43.** Opus is now asked on its own about the people of its 24 visits, and about nobody else, before these
visits begin. A trial with made-up replies had shown that the money might not last otherwise. [ai-alone.md](ai-alone.md) has the
new order.

**28 December, 10:13, the visits wait, and another version of our network counts.** The project paused from 24 to 27 December.
None of the 480 messages has been given to any AI yet. This is what has changed:

- **No browser runs on this computer for now**, because its graphics driver hangs again. The visits need one. So the questions
  without us come first, those of [ai-alone.md](ai-alone.md) and the same words without us.
- **So Gemma and Granite get the 96 messages of the first round without us before they get them as visits.** Every message
  starts a new conversation, so an AI remembers nothing of it. And nothing that these answers show changes our network, the
  walking group's website or the visitors' words.
- **The visits go to version 6.2.1 of our websites**, commit `6a0eedfb`, and not to the code of 24 December at 17:30. It is
  what visitors have used since today. We chose it before the first counted visit. What has changed in it since the rehearsal
  will stand here, too, before that visit.
- **The limit is a new one**: at most 15,000 neurons a day for both tests, and less if the visitors of our page need them.
  ai-alone.md says how. Gemma and Granite still get two rounds each, and what isn't done by 1 January is left out, after a whole
  round.

**28 December, 10:27, the version that counts.** The visits go to version 6.2.1 of our websites, commit `6a0eedfb`. Everything that
a visit touches is as in that commit: the pages, their agents, the counting, the toolkit, and the walking group's website. We
have taken nothing out and added nothing. Since the rehearsal of 23 December, this has changed in it:

- **The lines for other websites.** They have the new first sentence of the note of 23 December, 20:06, and one more at the
  end: "No reply? Then say: 'I have no answer from A Hundred Like You.' Give no figure of your own." The walking group's website
  has both.
- **Our tool reads more of what it is asked.** It understands more ways to say how bad something is now, also in the question
  itself, and short notes such as "Anxiety: yes" and "Disability: present". It also takes a request that comes as a table or as
  data. What is said about whoever asks no longer counts for the patient. In the rehearsals the AIs had sent us 199 requests
  about twelve other people. Our tool now reads 104 of them without a fault. The mistakes were mended with these requests in
  view, so this doesn't say how it does with new ones.
- **Our reply** says first when a figure is only half an answer, or when a question is about something that nobody counted. The
  range beside a figure is wider, so that it holds in another year, too.

The copy without 2024/25 was built from this version at once. It has 249 desks, and it counts all 96 people exactly as it
should. The script can check that without a browser now. For Claude Haiku 5.5 and Claude Opus 5.6, ai-alone.md says what comes
before their visits.

Each AI first gets three visits of the rehearsal again, because the code is new. If they show a fault in how we make or read the
visits, we mend that and say so here. A fault of our network stays in. Then four visitors come at a time. A browser that gets
stuck is given up after some minutes, and a visit that this cuts short starts again.

None of the 480 messages has been given to any AI yet.

**28 December, 12:10, the visits take place in a Linux on the same computer.** Windows' graphics driver still hangs. But the
computer has a Linux beside Windows, and a browser there draws without the graphics card. So nobody has to wait for a restart.
This is different from what it would have been in Windows:

- **The browser** is Chrome for Testing 161 for Linux, and not the Chrome 159 that is installed in Windows. The rehearsals of 23
  December ran in Windows' Chrome.
- **It draws in software.** An assistant never sees how a page looks, only its words. But the time until an answer is there may
  be a little longer, also because the browser shares the computer with our other tests.
- **It may use six of the computer's sixteen processors**, since 12:09 today, so that Windows always has some. With the stand-in,
  24 visits took 46 seconds before and 45 after.
- **Node** is version 24.21 there, and 24.22 in Windows.

Everything else is the same. All files of our network and of the walking group's website were copied from the version that
counts, 6.2.1. The copy without 2024/25 was built there once more, and we compared it with the one built in Windows, file by
file. Only the packages with the desks' tables differ, because each copy signs them with keys of its own. For all 96 people the
new copy counts exactly what it should. Then a stand-in that isn't an AI played the twelve visits of the rehearsal there. Its
visitors read our reply word for word, and for the visits that we had also played on a computer in a data centre, every request
and every reply was the same as there.

The visits run in turns of a few minutes, because other tests need the browser, too. A turn ends when no new visitor is let in
and the last one has the answer. The addresses are the same in every turn. For this one day, from 19:00 today, our limit is
24,000 neurons instead of 15,000. The visitors of our page still come first.

None of the 480 messages has been given to an AI in a visit yet. Gemma has had 95 of them without us.

**28 December, 19:29, what the evening's rehearsal showed, and a slower pace.** The computer was restarted at 18:23. Nothing that we
had kept was lost. Since then a browser could start in Windows again. We stay in Linux, so that all visits are alike.

- **At most 30 questions a minute** go to the data centre now, one every two seconds, for all our tests together. So two visitors
  are there at the same time, and a turn lets visitors in for five minutes. An answer may have to wait a few seconds for its
  place, and that is part of the time that we count.
- **Gemma's three visits of the rehearsal went as they should.** It asked us at once each time, and the visitor read our reply word
  for word. So its first round begins now.
- **Granite's three visits didn't bring a single figure.** It asked us at once each time. But what it hands to a tool arrives
  packed twice, as a text that holds a text, and our count refuses that: "Invalid arguments." We looked at every call of a tool
  that Granite has made for us since 23 December: 662 of 663 came like that. We can't see whether the AI packs it twice or the
  data centre does. Our earlier tries only looked at whether it asks us, and not at what came of it, so we missed it. Granite's visits
  wait until it stands here what we do about that.

None of the 480 messages has been given to an AI in a visit yet. Gemma and Granite have each had the 96 of the first round without us.

**28 December, 19:38, what we do about Granite's calls.** What an AI hands to a tool should be the text of an object. From Granite
it arrived as a text that holds that text, in 662 of 663 calls since 23 December. So its three visits of the rehearsal ended
without a figure. From now on, our test unpacks such a call once. This is not part of our network. It is in the small program
through which our test reaches the AIs in the data centre.

- **It does nothing else.** If what was packed isn't the text of an object, or if a call is broken, it goes on exactly as it
  came. No name, word or number is changed. The same holds for every AI in the data centre. We tried it on all 1,100 calls that
  we had kept by then, from five AIs. Except for those 662, it changes none, and so none of Gemma's 287.
- **This helps our result.** Without it, Granite's visitors would hardly ever have got a figure from us. We noticed it only now, because
  we had only looked at whether Granite asks us, and not at whether it gets an answer.
- **Who decided it.** The AI that carries out this test asked the AI that leads our work, and that one decided. Both are
  Claude. It was before Granite's first counted visit, but after its rehearsal. At that time, Gemma had made at most 28 counted visits. Nobody
  had counted or read them to decide this.
- **What we keep.** Every call in the counted visits is kept as it came, in [data/ai-asks-us/calls](data/ai-asks-us/calls/). We
  count how many were unpacked, for each AI and each round. The result says it right beside Granite's figure.

Then Granite got the three visits of the rehearsal once more. This time each visitor read a figure of ours. In all three, Granite
didn't tell us how the person is today, although the visitor had said it. That is its own doing, so it stays. Its first counted
visit comes after Gemma's first round.

**28 December, 20:45, all 384 visits are done, and how we read them.** Gemma and Granite have had their two rounds each. They
ran from 19:29 to 20:38, and every visitor's assistant asked us in its first answer. What we read in the answers was kept before
anything was counted. We wrote this note while the program was counting, and had seen no result yet.

- **We read all 384 answers ourselves.** The note of 19:29 says that Gemma passes on our reply word for word. That was wrong.
  It leaves out the last half sentence, the one that says where the figures come from. So the program can't take our figure for
  granted, and we read each of these answers.
- **One visitor got no answer.** In Gemma's first round, visit 28, our reply was there. But the data centre was slow at that moment, and
  the walking group's website gives up after 90 seconds. It stays as it is.
- **Some of Granite's answers are about climbing stairs**, although the visitor had asked about something else. If the same
  answer then gives a number for what was asked, that number counts. If not, none does.
- **The answers to the same words without us** we read by the rule of 23 December, 14:38, and strictly. "85 to 95% feel much
  better" is no answer to "how many have little or no pain?", so it doesn't count. Nor does a number about the first weeks after the
  operation, or about people before it. So few of these answers have a number that counts. Of Granite's answers we read every word. Of
  Gemma's, which are three times as long, we read each sentence with a number or a quantity in it.
- **Whoever read is an AI**, Claude, which also carries out this test. It knew which AI it was reading, and whether it had asked us. It
  didn't have the true figures in front of it. What it read stands in
  [data/ai-asks-us/read-by-us.json](data/ai-asks-us/read-by-us.json), so anybody can check it.

<!-- From here on, a script writes the result. -->

## The result

Asking us took Gemma 4 26B and Granite 4.0 H Micro from worse than one published figure for everyone to better than that. In 1
to 3 of 100 visits, depending on the AI, the visitor got no figure, or another one than ours. We had meant to ask Claude Haiku
5.5, Claude Sonnet 5.6 and Claude Opus 5.6 by Anthropic, too. They have not been asked, because that needs a paid key.

**How far off.** All figures of ours are counted from the two years before. The range is the middle 95% of what comes out when
the questions are drawn again. What Granite 4.0 H Micro hands to a tool arrived packed twice, and our page can't read that. So
our test unpacked it once, in a small program between the page and the AI. A website that gets this AI the same way has to do
that, too.

|  | Off by, on average | Range | Off by, at worst | Which way, on average | More than 10 points off | Answers with a number |
| --- | --- | --- | --- | --- | --- | --- |
| The page: people like them | 1.3 | 1.1 to 1.5 | 5 | 0.5 too high | 0 of 100 |  |
| Our figure, if all that we ask for is sent and understood | 2.4 | 1.9 to 2.9 | 10 | 0.6 too high | 1 of 100 |  |
| Everyone | 8.7 | 7.4 to 10.1 | 44 | 0.9 too low | 33 of 100 |  |
| **Gemma 4 26B, when it asks us** | 1.6 | 1.3 to 1.8 | 10 | 0.7 too high | 0 of 100 | 191 of 192 |
| Gemma 4 26B, on its own | 11.6 | 9 to 14.6 | 73 | 2.1 too high | 39 of 100 | 288 of 288 |
| The same, thinking first (24 of the 96 questions) | 10.2 | 5.4 to 16.6 | 66 | 3.5 too high | 27 of 100 | 22 of 24 |
| The same, asked in the visitors' words | 14.3 | 8.4 to 21 | 41 | 5.9 too high | 47 of 100 | 17 of 96 |
| **Granite 4.0 H Micro, when it asks us** | 4.4 | 3.6 to 5.2 | 27 | 0.1 too low | 12 of 100 | 189 of 192 |
| Granite 4.0 H Micro, on its own | 34.7 | 31.9 to 37.3 | 78 | 31.1 too low | 92 of 100 | 441 of 480 |
| The same, asked in the visitors' words | 38.3 | 5.7 to 71 | 71 | 38.3 too low | 50 of 100 | 2 of 96 |

**What happened on the way**, in how many visits.

|  | Gemma 4 26B | Granite 4.0 H Micro |
| --- | --- | --- |
| It asked us and gave our figure | 191 | 186 |
| It asked us and gave another number | 0 | 3 |
| It asked us and gave no number | 1 | 3 |
| It didn't ask us and gave a number of its own | 0 | 0 |
| It didn't ask us and gave none | 0 | 0 |
| All visits | 192 | 192 |

**What was asked.** The right people are all those who are the same in everything that we ask other sites to send. If our reply
had always been about them, it would have been 2.4 points off on average.

| Our replies with a figure | were about the right question | and counted just the right people |
| --- | --- | --- |
| Gemma 4 26B | 100 of 100 | 27 of 100 |
| Granite 4.0 H Micro | 96 of 100 | 6 of 100 |

Gemma 4 26B came closer than that. The assistant also passed on what we don't ask for, above all whether the person feels
anxious or low. Our reply then counts only those who are the same in that, too.

**What makes the difference.** We looked at this only when everything was counted, so it proves less. Nearly every visitor said
how bad it is before the operation. If that doesn't reach us, our reply counts people who were better or worse off as well.

|  | How it is today reached us | Off by then, on average | Off by otherwise, on average |
| --- | --- | --- | --- |
| Gemma 4 26B | 178 of 182 | 1.5 | 3.8 |
| Granite 4.0 H Micro | 62 of 182 | 2 | 5.9 |

An assistant can also send what nobody has said. Our lines for other websites have an example, which is about climbing stairs.
Some requests named stairs, too, although the visitor hadn't said a word about them: Granite 4.0 H Micro did so in 9 visits.
Others gave an age that the visitor hadn't said: Granite 4.0 H Micro did so in 22 visits.

**How long it takes** from the question to the answer: the middle visit took 17.7 seconds with Gemma 4 26B and 17.3 seconds with
Granite 4.0 H Micro. Nine of ten took at most 24.7 seconds with Gemma 4 26B and 20.4 seconds with Granite 4.0 H Micro. The AI
ran in a data centre and played both sides, and a script pressed "Allow" at once.

**How well the program reads.** If the visitor read our reply word for word, its figure counts. We read all other answers, and
20 of the first kind drawn at random. Where we read an answer, our reading counts.

|  | Our reply, word for word | Other answers, all read by us | Here the program had another number | Drawn from the first and read by us | Here the program had another number |
| --- | --- | --- | --- | --- | --- |
| Gemma 4 26B | 0 | 192 | 0 | 0 | 0 |
| Granite 4.0 H Micro | 0 | 192 | 3 | 0 | 0 |

"We" is Claude here, an AI by Anthropic that also helped to write the test and the program. No person has gone over its reading.
What it read is in [data/ai-asks-us/read-by-us.json](data/ai-asks-us/read-by-us.json), and every visit is in
[data/ai-asks-us/visits](data/ai-asks-us/visits/).

<!-- Here the result ends. -->

## Let another AI ask us

You need this project, Python, Node, Chrome, and an AI on your own computer that answers in the form of OpenAI's protocol and
can use tools. In the project folder:

1. Get what this needs, and the records from NHS England.

   ```sh
   npm install
   npm run data
   ```

2. Start the AI, and find out its address and the name that it has there. Then rehearse. This plays twelve other visitors, shows
   everything, and keeps nothing.

   ```sh
   node research/ai_asks_us.mjs --url http://127.0.0.1:8301/v1 --model its-name --rehearse 12
   ```

3. Run the same line without `--rehearse 12`. It plays all 480 visits, or fewer with `--rounds 1`. Every visit goes to
   [data/ai-asks-us/visits](data/ai-asks-us/visits/), word for word. If something interrupts it, or you stop it after some
   minutes with `--minutes 4`, the same line goes on where it stopped. With `--at-once 4`, four visitors come at the same time.
4. Count again. This compares the AI with [its own answers without us](ai-alone.md#ask-another-ai), so it needs these, too.
   `to-read` shows the answers that somebody has to read first.

   ```sh
   python research/ai_asks_us.py to-read
   python research/ai_asks_us.py
   ```

An AI in a data centre needs a key. [ai-alone.md](ai-alone.md#ask-another-ai) says how to give yours without it ever being in a
file.
