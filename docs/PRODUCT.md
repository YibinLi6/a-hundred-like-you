# A Hundred Like You: product spec

> Thinking about a new hip or knee? Say what you want to do again, and see how it went for a
> hundred people like you.

This file says what we build and why. `ARCHITECTURE.md` says how the parts fit together. When
the two disagree with the code, fix one of them in the same change.

## Who it is for

A person in England who has been offered a first hip or knee replacement and has to decide,
and the daughter, husband or friend who is helping them. Typical age: about 70. Often on a
phone or an old laptop, often anxious, sometimes with little English.

What they ask is not what the leaflets answer. The person asks "will I be able to kneel in my
garden?", "will I sleep?", "can I manage the stairs on my own?" NHS England's decision aid for knee
osteoarthritis (July 2022, made with experts in explaining risk) drew on these same records. It
gives one figure for everybody: 75 of 100 people felt much better. It doesn't say how many could
kneel or climb stairs, or how it went for people who started out badly.

## Why it needs many desks

The NHS asks every patient the same questions before the operation and about six months after.
The answers sit with 256 NHS trusts and independent hospitals. One hospital alone usually has
too few people like you to say anything fair (the typical patient has 28 there, and about 4,600
across England). So each hospital gets its own **desk**. A desk never shows its table. It
publishes the table hidden behind random numbers that cancel out only when a whole region's
desks are added up. Too few alone, enough together.

Today every desk is built by us from records NHS England already publishes. That lets anyone
check that the hidden sum equals the direct count. The point of the design is what comes next:
a hospital can run the same kit on answers it has never published.

## Why now, and beyond England

England shows what these answers can do because NHS England publishes them record by record. In
the United States hospitals have had to collect the same kind of answers from Medicare patients
since July 2024, before and about a year after a new hip or knee. The first results go public in
summer 2027, as one figure for each hospital. A patient will then see how many people gained enough
points on a score, and still not know whether people like them managed the stairs. The answers will
sit in thousands of separate hospitals that can't simply hand them over. That is the gap the kit is
made for. Its list of questions is a file, so another questionnaire, another country or another
operation needs a new list and no new code.

## Three rules the product never breaks

1. **AI finds the words, code does the counting.** No number and no medical claim on the page
   is written by a language model. Agents pass *references* in square brackets. Code fetches
   what a reference stands for, checks it and shows it.
2. **What you tap stays with you.** The answers about yourself are used in the page only. They
   go to no desk, no server and no AI.
3. **We show what happened to other people. We do not say what will happen to you, and never
   whether to have the operation.**

## The visit

One page, five scenes. The same hundred people are on stage all the time.

### 1. Arrive

*Thinking about a new hip or knee?* **Before you say yes, meet a hundred people like you.** The
crowd walks in and leaves a place free among them. There the page asks its question over one large
text box: *What do you want to do again?* Below stand three examples the visitor can tap. Each is
sent as it stands there:

- "I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee
  right for me?"
- "My mum can't get her socks on any more. Will a new hip help?"
- "¿Podré volver a bajar las escaleras con una rodilla nueva?"

Under the box, for people who don't want to type or have no AI set up: *Or tap*, *My knee* or
*My hip*, then pictures of the things people were asked about. A tap counts from the first picture
on: until the page is whole, `js/early.js` keeps the last one and says so.

### 2. "Here is what I heard"

The goal finder splits the visitor's paragraph into goals. Each card quotes the visitor's own
words and shows the question the NHS really asked. The code checks that the quote is in what
the visitor wrote. The visitor keeps or drops each card.

Things nobody ever asked about get a card too: *"dance at my granddaughter's wedding": nobody
asked about dancing. The closest questions were walking and standing up.* The visitor can use
a closest question instead. The unasked goal still goes on the sheet as a question for the
surgeon.

### 3. "Three quick taps about you"

Only the traits that change the answer for the chosen goals, at most three per goal, one per
screen, big buttons, always a Skip. The first is usually the same thing before the operation
("Can you kneel down and get up again now?"). A line says why we ask and that the tap stays in
the page.

### 4. The answer

The crowd fills region by region as the desks answer. Then the figures move: those who could
do it do it, the others don't. Full-bleed colour, one colour world per goal.

- **12 of 100 people like you could kneel down and get up again** about six months after a new knee.
- Counted from 10,068 people who started out like you: women with a disability who could not kneel
  before. With many more people the figure would most likely land between 11 and 14.
- Everyone: 30 of 100. A switch moves the crowd between "people like you" and "everyone".
- When someone can already do it, the answer says so, and how many lost it: of 100 people who could
  kneel before, 35 no longer could, or not as easily.
- *More like you* / *more people*: step the group narrower or wider, with its size shown.
- *How easily?*: the five answer levels.
- *What might help*: cards from the evidence desk.
- *Ask your hospital's desk*, *Add to my sheet*, *Next goal*, *Read this aloud*.

### 5. The sheet

One printed page for the appointment: the goals in the visitor's words, the counts, the
questions to ask, where each comes from, and space for the answers. If the visitor writes in
another language, each question appears in that language and in English.

## The agents

| Agent | Where it runs from | Its one job |
| --- | --- | --- |
| Guide | our page | talks with the visitor, moves the page, asks the others |
| Goal finder | our page | turns a messy paragraph into questions the NHS asked, and says which were never asked |
| Sheet writer | our page | writes the questions for the appointment, each tied to a source |
| Evidence desk | its own site | picks research cards that fit the goal and says whom they apply to |
| Recovery desk | its own site | the first weeks at home: living alone, stairs, driving, when to call for help |
| Your hospital's desk | one of 256 websites | speaks for the patients who answered there |

Every request to another site is shown word for word before it goes, and the visitor can say no.
*Who was asked* keeps the full list: which desks, what was sent, what came back, what it cost.

## Without an AI key

Everything in scenes 2 to 5 works by tapping, with no AI at all. Typed English text is matched
by keywords, and the page says so. *Watch an example* plays a recorded conversation with a
made-up person (Margaret, 72) through the live page: recorded words, live counts, labelled as
such. If our free AI allowance is available the guide works without a key; when it runs out,
the page says so and carries on by tapping.

## Look and feel

Pictograms in the tradition of Isotype (Otto and Marie Neurath, Gerd Arntz), who drew
statistics as people so that anyone could read them. Ours are older people in ordinary clothes,
the same hundred in every scene, each a little different. Flat colour, full-bleed grounds, no
cards on white, no gradients, no glass, no emoji.

- Display type: Jost. Text: Atkinson Hyperlegible. Both self-hosted (OFL).
- Body text 20 px or more, 7:1 contrast for text, touch targets 56 px or more.
- Works by keyboard and screen reader, honours reduced motion, reads answers aloud.
- The guide speaks in captions under the stage, like subtitles, with the full transcript one
  tap away. The stage is the product, the chat is not.

## Voice

Plain English a 70-year-old reads once and understands. Short sentences. Sentence case. No
em dashes, no exclamation marks, no "unlock", "empower", "journey" or "seamless". Say "people"
rather than "patients" where possible. Say what we don't know.

## What we say about limits, wherever a number is shown

- These are people who answered both times and could be matched to their hospital record: about
  one in four of those operated on. People who did badly may have answered less, or more. We can't
  tell. Younger people, people from poorer areas and people who are not white answered less often.
- About six months after surgery. Many people go on improving after that.
- Nobody here was left without surgery, so this can't say what waiting would do.
- It was the first time that joint was replaced. The records don't say whether a knee was full or
  partial.
- The kneeling question asks about kneeling down and getting up again. It doesn't ask on what
  ground or for how long, so it isn't a question about gardening.
- Some people seem to have misread the walking question, so that figure is probably about one point
  too low. The figure for hip pain is probably a few points too low, for a similar reason.
- Some answers were recorded wrongly at some hospitals. Those we found are left out
  (`research/results/quality.json`).
- It is what happened to others, not a forecast for you.

## Not in the product

Rankings of hospitals or surgeons. Advice to operate or not. Accounts, analytics, cookies,
a database of visitors. Any claim that a hospital runs or approves its desk.
