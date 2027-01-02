# A Hundred Like You: what it does and why

> Thinking about a new hip or knee? Say what you want to do again, and see how it went for a hundred
> people like you.

This file says what the product does and why. [`ARCHITECTURE.md`](ARCHITECTURE.md) says how the parts
fit together. Where one of them and the code disagree, fix one of them in the same change.

## Who it is for

A person in England who has been offered a first hip or knee replacement and has to decide, and the
daughter, husband or friend who helps them. Many are about 70. Many use a phone or an old laptop. Most
are worried, and some speak little English.

They ask what leaflets seldom answer. Will I kneel in my garden again? Will I sleep? Can I manage the
stairs on my own? NHS England's decision aid for knee osteoarthritis, last updated in May 2024, names the same
questionnaires among its sources, from an earlier year. It gives one figure for everybody: 75 of 100 people
felt much better. It doesn't say how many could kneel or climb stairs, or how it went for people who
started out badly.

## Why it needs many desks

The NHS asks its patients the same questions before the operation and about six months after. The
answers belong to 256 NHS trusts and independent hospitals. A typical patient finds 28 people like them
at their own hospital, and about 4,600 in all of England. So each hospital gets a **desk**: a small
website with an agent of its own that speaks for the patients who answered there.

A desk shows figures only for all its people together. Its table, the one that knows who started out
like you, it publishes hidden behind random numbers. They cancel out only when a whole region's desks are
added up. Too few alone, enough together.

We made all 256 desks ourselves, from records that NHS England publishes. So anybody can check that the
hidden sum equals the direct count. What comes next is the point: answers that nobody publishes, such as
another operation, this year's patients, or whether a new knee was full or partial. The kit is made for
them, too. But no cryptographer has reviewed it yet, and that has to happen first.

## Why now, and beyond England

England shows what such answers can do, because NHS England publishes them record by record. In the
United States hospitals have had to collect the same kind of answers from Medicare patients since July
2024, before and about a year after a new hip or knee. The first results go public in 2027
([American Academy of Orthopaedic Surgeons](https://www.aaos.org/registries/quality-collaborations/iqr-resources)),
as one figure for each hospital. A patient will then see how many people gained enough points on a score, and
still not know whether people like them managed the stairs. The answers will sit in thousands of
hospitals that can't simply hand them over. That is the gap the kit is made for. Its questions are a
file, so another questionnaire, another country or another operation needs a new list and no new code.

## Three rules

1. **AI finds the words. Code does the counting.** Every number comes from a count or from a card with a
   source. Agents pass *references* in square brackets, and code fetches, checks and shows what they
   stand for. When an AI makes up a figure or a medical claim all the same, the page scribbles over what it
   recognises, so that nobody can read it, and says why. Some of it still gets through, and
   [`ARCHITECTURE.md`](ARCHITECTURE.md#references-and-the-guard-sharedguard) says how much.
2. **What you tap stays with you.** The AI reads what you type and the goals on your list. Your answers
   about yourself never leave the page: they go to no desk, no server and no AI.
3. **We show what happened to other people.** We don't say what will happen to you, or whether to have
   the operation. When an AI does so all the same, the page takes out what it recognises.

## The visit

One page, and the same hundred people on it all the time.

### Say what you want to do again

"Before you say yes, meet a hundred people like you." The hundred stand left and right of one question:
*What do you want to do again?* The visitor writes in any language, taps one of three examples, or taps
*My knee* or *My hip* and then pictures. Below, the page says where the numbers come from, why it takes
256 websites, and that it isn't the NHS. To visitors, those we add up are
called *hospitals*, and *desk* is only ever one website by its name.

One woman in the crowd holds up an example: she can't kneel now, and 12 of 100 women like her,
with a disability, could kneel again. *See her answer* (`/?example`) opens it finished, without a question first and
without an AI, counted from the desks as every other. It is a visit in her words, so everything works in it, and the page says "her" where it would say "you".
A white line at the top says the whole time whose it is, and leads back to one's own words.

While somebody writes, a few people near the box act out what they read there: they kneel and plant sunflowers, or
lift a foot for the stairs. The page finds these wishes itself, as it does without an AI, and nothing is sent for it.

While the AI reads, the two halves of the crowd walk towards each other and meet.

### "I heard two things"

Each thing stands there in the visitor's own words, with the question the NHS asked under it. Code checks
that the words are really theirs. Everything is in already: one tap leads on, and *Not this* takes a thing out.

If nobody was ever asked about something, such as dancing at a wedding, the page says so and offers the
closest question. The wish itself goes on the page for the appointment.

Somebody who writes about their mother is asked about her. "Answer for your mother" stands above each question,
and the figure is of a hundred people like her.

### A few short questions

What changes the answer most: how it is now, a disability, being a woman or a man, and more.
One at a time, with large buttons, and each can be skipped. Then it says how many others said the same.
"Your answer stays on this page."

### The answer

> **12 of 100 people like you** could kneel down and get up again with little or no difficulty, about six
> months after a new knee. 42 if you count those who found it harder. 58 could not. Some never try it.

Twelve people in colour kneel and plant sunflowers, thirty pale ones kneel, and the others stand.

- **Who that is.** "Counted from 10,068 women with a disability who could not kneel down and get up again
  before the operation." Every word on a slip can be tapped and changed.
- **How sure.** "Give or take a few: 9 to 16 of 100." *How sure is
  this?* says how we got the range and what isn't known of the others, and leads to the page that counts it again.
- **Everyone.** One tap, and 30 kneel. Then back.
- **The pain.** Nearly everybody had it before the operation, so it stands under the other answers, too: 88 of 100
  with a new knee had less than before.
- **Why 12 and not 30?** Below the hundred, the figure is counted again: for everyone, for people who
  could not kneel before either, for people with a disability, for women, and last for people like the
  visitor. A tap puts one of these groups on the stage. The page calls nothing a cause. It says: "Nobody
  can say what caused it. Compare each row with the first one." Sorted by size, the rows would look like
  steps that add up, so they stand in the order in which the visitor was asked. On a phone they wait
  behind one line.
- **Why 256 hospitals?** *Who did what*, on top of the answer, opens a window, and from there a button leads here. On average, about 39 women like her had their operation at one hospital. They stand beside all 10,068, drawn
  equally large. With so few, chance alone could make her figure 3 of 100, or 23. Added up, it is 9 to 16. Some
  lines of one hospital's table have very few people, so each desk hides its table, and only a region's sum can be read.
  The last line there leads to the page where anybody can add up all 256.
- **And for men? Over 80?** The guide counts again for whomever somebody asks about, with an AI or without,
  and goes there with them.
- **Your age.** We don't ask. *At your age?* shows the same people at each of four ages.
- **If you can do it now,** the page says that first, and then how many could not afterwards, or not as
  well.

Below that the visitor finds how easily it went, what else went well and what went wrong, and their own
hospital's figure with what would be usual there. That one is about everybody who answered there. So the page
says "This is everyone there, not only people like you", and where a hospital's figure has the stage to itself,
the one for people like the visitor stands right below it. *Read this aloud* reads the answer, with a voice that
is on the visitor's own computer. A voice on the internet would get to know what they tapped.

*What might help?* is a question for our evidence desk. Its letter stands there with the exact words, and one
tap sends it. What the desk sends back takes the letter's place. A link below the number leads there, but not while
the guide offers to ask that desk, because the same would stand there twice. Which of the two it is, is settled before the
number comes, and nothing moves without a tap. After a "No" or "Something else" the link is there, on a phone on a line of its own, and whoever
reads below keeps their place. **Nothing from another website is on the page
before somebody has asked for it.** Only the signs that need a call are open to everybody.

### A page for the appointment

One sheet of paper for the visitor and the surgeon: the goals in the visitor's words, the counts, a few
questions with room to write down the answers, and where each figure comes from. Visitors who write in
another language get each question in that language and in English. If our two desks haven't been asked about
these goals, one part of the page offers it, and their questions come onto the sheet. That part isn't printed.

Behind those questions stand studies. *Ask CiteGuard* has another team's website look up whether one of them has
been withdrawn. We send it only the numbers of the studies. The page says what came back, and the question of a
withdrawn study leaves the sheet.

### A page for the fridge

What do I have to do, and when? One printed page says it for the months around the operation, from the month
before it to half a year after. Each line is one short instruction with a box to tick, and at its end stands
the website that said it.

Several websites fill it in together. The visitor reads the words that would go out and taps once. Whoever has told
our recovery desk that there are stairs at home finds that in them. Then our recovery desk and our evidence desk
answer, the desks of 256 hospitals say how it went for people like the visitor, and whoever wants to kneel and has
asked before what they can sow also gets a line from Sow Clock, a website of another team. Nobody else gets it, and
the page doesn't ask Sow Clock for them. The line
names what they asked about or said they want to sow, in the next month in which it goes in: April before the
last frost, May after it. It says *Within 2 weeks after the last frost, sow sunflowers.* When that is sooner than
three months after the operation, a line of our own stands below it: *It's too early for you to kneel, so let somebody
else do it.* That line has the box to tick then, and the sowing has none. Later than that our own line says *Have somebody
there who can do it if you can't kneel yet*, because six months after a new knee most people like the visitor still couldn't
kneel easily. So with an operation in February, May has both the kneeling and the sowing; with one in March the sowing
comes first. Who named no plant reads the best known ones, in the first April or May in which they may kneel again. The
name of that website has a frame, because we don't run it and haven't checked it. No AI is needed: code words the
request, and code answers it.

When to call 999 and 111 stands at the foot of the page before anybody has been asked. A website that does not
answer is left out, the page says so, and it is good without it. Somebody who tells the month of the operation
reads *February* and *June* instead of *before it* and *3 months*.

### In another language

Somebody who writes in Spanish or Chinese gets the page in that language from then on, and the sheet a
second time in English, for the surgeon. The cards of our two other websites are translated, too, with the English one tap away. "English" is one tap away on every screen. The guide itself answers in
ten languages. An AI translated the page, and no person has read it yet. The page says so.

In thirteen more languages, from Punjabi and Urdu to Polish and Turkish, the page stays in English. But below the few sentences
that matter the same one stands in the visitor's language: the question that patients were asked, our short questions with their
answers, the sentence with the number, what became of the others, and the notice with 999 or 111. Every number in it comes from our
code. Each screen says in both languages that an AI translated this and that no person has checked it. Everything else,
such as the cards, the sheet and the links, is in English.

[`LANGUAGES.md`](LANGUAGES.md) says how to correct a sentence and which language comes next.

### When it can't wait

If somebody writes of chest pain, a leaking wound or not wanting to live, no AI is asked first. The number
to call fills the window, or there stand those of people to talk to, and a tap dials it.

No list of words knows every way to say it, and ours are in ten languages. So every other message that somebody
types goes to an agent with this one job, the listener, while the guide reads it. (*Who did what* calls it the
safety check.) It reads whatever language they write in, and answers with one word. What the visitor sees then are
sentences of ours, in twenty languages and always in English, too:

- *Does somebody need help now?* A notice with 999 and 111 comes in front of the page, while the guide goes on
  behind it. "It is not happening now. Go on" leads to the guide's answer.
- Whoever writes of wanting to die sees who is there to talk to. "Go on with this page" only closes that notice: the guide
  doesn't answer, and what they wrote stands in the box again. If they meant something else, they can send it once more.
- When a nurse or a doctor should hear of it today, one calm line above the guide's answer says whom to call.

The listener can be wrong in both directions: it can miss a call for help, and it can hear one where there is
none. So the first screen names 999 for everybody.

## The agents

| Agent | Where it lives | Its one job |
| --- | --- | --- |
| Guide | our page | talks with the visitor, moves the page, asks the other websites |
| Goal finder | our page | finds the questions that people were asked in what somebody wrote |
| Sheet writer | our page | writes the questions for the appointment |
| Go-between | our page | reads what another team's website has answered, and writes the next question of it, for one of our two desks |
| Listener (on the page: "Safety check") | our page, the evidence desk and the recovery desk | hears whether somebody needs help now, in whatever language they write |
| Evidence desk | its own website | picks research cards, and says whom each was tried on |
| Recovery desk | its own website | picks advice from the NHS and some of its hospitals for the first weeks at home |
| Your hospital's desk | one of 256 websites | speaks for the patients who answered there |

**The guide asks by itself.** Somebody writes "My knee won't let me get down to plant my sunflowers any more. And if
I do get down, there's nobody in the house to help me up." Next to the answer the guide says: *You wrote "get down to
plant my sunflowers" and "there's nobody in the house to help me up". Shall I ask three other websites? We send only
these words.* Three letters show the words, for the recovery desk, the evidence desk and Sow Clock, a website of another
team. The third goes only to whoever says that they want to sow or plant something that Sow Clock knows and has kept a
goal to kneel, and only while there is an AI. Nothing goes without a yes. On a phone a button says what one gets and who
would be asked (*Ask three other websites*), and the tap on it shows the words first.
Whoever reads on down the page finds the offer folded to one quiet line. When all have answered, the visitor
sees them hand over their papers, on a wide window side by side. On a wide window each of the three has a column of its own: its
desk, then how many cards it has sent and the words that it got, then its papers. On a smaller window the names stand
side by side above the papers, with the same, and with what CiteGuard has found. Whoever has read on meanwhile isn't
taken there, and finds a button.

**One website's answer becomes the next one's question.** Sow Clock says when sunflowers are sown, and knows nothing of
knees. An agent of ours reads that answer and works out what it asks of the visitor's body. Right below it the guide says:
*Will your knee be ready by then? For this you'd have to kneel. Sow Clock knows nothing of knees. Shall I ask our
recovery desk?* On a slip stands the question that this agent has written, *When can people kneel again after a new
knee?*, and below it who has written it. One tap sends these words and nothing else. The desk's card comes into the same
place, and below it stands a way to the page for the fridge, which shows whether the two fit.

Nothing in this is made for gardens: the agent reads whatever a website of another team has answered, as long as the
visitor writes in English. When it finds nothing to ask, when it takes more than 4 seconds or there is no AI, the page
says there what it can say by itself: when to sow, that our recovery desk knows when people can try to kneel, and that
the plan shows whether the two fit. Somebody who may need help is asked nothing there. Because that agent has read the
words of strangers, [our code checks every word](ARCHITECTURE.md#agents-and-tools) of its question.

**Another team's tool can check the studies.** Where the evidence desk's answer names its studies, one link
stands below them, *Have another team's tool check these studies*, and beside it, small, what would be sent and
to whom: CiteGuard gets only the numbers of the studies. Only a tap asks it.

**And one of them asks something back.** The recovery desk has a card on stairs, but it can't know whether somebody
has any: *Do you have stairs at home?* Our guide has read the visitor's words, so it passes the question on only
when the answer isn't there already. *Yes* sends "There are stairs at home." and brings the card. *No* sends nothing.

*Who did what* keeps the whole list: which desks, what was sent, what came back, and how much the AI read
and wrote.

**It asks other teams, too.** Beside the advice on kneeling stands a question: *My operation is in February. What
could I sow once I may kneel again?* One tap asks Sow Clock, a website of another team, for its list of what
can be sown when. Then the plants for that month stand there, drawn, with the days until the first harvest and
the months in which they would be ready. Those months are our own sum, and the page says so. Nothing about the
visitor goes there, and nothing of that website is loaded before the tap. It needs no AI, and the guide answers
the same question when it is typed. The list is about spring. So for an operation from March to December the page
says that there is nothing on it for the month in question, and whoever types the question hears about the next April.

The guide can also ask the agents of other teams' websites: Sow Clock's when a single plant can be sown, and
Endpoint Primer's what a term from research means. Such an answer stands under that website's name, and code
takes out what it recognises as talk about health, as figures about people or as orders. In unusual words some
of it can still get through.

**Other websites can ask ours.** Any agent can put the same question to `people_like` for its own visitor,
without a key. Our code counts in that visitor's browser. [`ASK-US.md`](ASK-US.md) says how. We tried it
at [four other teams' sites](checks/other-teams.md).

## Without an AI

There is a small amount of AI for every day, for all visitors together, so nobody needs a key to begin. When it is
used up, the page says so. Then the page works by tapping, and what somebody types, in English or in plain words in nine
other languages, is matched by the words the page knows. The figures are the same, because no AI ever counts.

The guide still offers to ask our evidence desk and our recovery desk, in the same words and only after a
yes. A question typed for one of them goes there, too. But no agent takes part then: code on our page
sends the words, and code on the desk's side finds the cards. *Who did what* says so. The same way is
taken when an AI fails after the yes, so the visitor gets an answer and not an error. The agents of other
teams' websites need an AI, so the guide doesn't offer them then. But what can be sown once the visitor may
kneel again needs none, and the page for the fridge works in full: for both the page asks Sow Clock for nothing but
its list of plants, and code can do that.

The desks still answer on their own pages, and a hospital's desk still asks the others. Visitors can also use
a key of their own, which goes straight to the company it belongs to, or a model on their own computer.

## Look

Our people follow Isotype: Otto and Marie Neurath and Gerd Arntz drew statistics as people, so that
anybody could read them. Ours are older people in ordinary clothes, each a little different, and the
crowd is the same from the first screen to the last. Every goal has a colour that fills the window.

- Large type: Jost. Text: Atkinson Hyperlegible, made for people who see badly. Both are free, and
  they come from our own address.
- Nearly all text is 20 px or more, with a contrast of 7:1. Notes on the two pages to print, the card on the first
  screen and the scale of a range are smaller. Buttons are 56 px high or more, apart from some inside a sentence.
- Everything works by keyboard, and stands still for those who ask their computer for less movement. It is
  written for screen readers, too, but no person has tried it with one yet.
- The guide speaks in captions under the picture, like subtitles. What it said before is one tap away.

## Voice

Words a 70-year-old reads once and understands. Short sentences. "People" rather than "patients". When we
don't know something, we say so.

## What the page says about its limits

- These people answered both times and could be matched to their hospital record: about one in four of
  those operated on. Nobody knows how the others did. People who needed help with the form did worse than
  others who started out alike. If the missing people did worse by as much, the number for everyone who was
  asked about kneeling would be 25 of 100, not 30. The page says this number for each goal
  ([`who_answers.json`](../research/results/who_answers.json)). In a study of 2009/10, younger people, people
  from poorer areas and people who are not white answered less often.
- The answers are from about six months after surgery. The records say nothing about later.
- Everybody here had the operation. So this can't say what happens if you wait.
- We don't ask about age. The page shows what the figure was at four ages, as long as all regions are
  counted. Where the files don't tell
  the age, it says of how many people that is so.
- It was the first time that this joint was replaced. The records don't say whether a knee was full or
  partial.
- The kneeling question doesn't ask on what ground or for how long. So it isn't a question about
  gardening.
- Some people seem to have misread the walking question, so that figure is probably about one point too
  low. The figure for hip pain is probably a few points too low, for a similar reason.
- Some answers were recorded wrongly at some hospitals. We leave out those we found
  ([`quality.json`](../research/results/quality.json)).
- It is what happened to others, not a forecast.

## What it doesn't do

It ranks no hospital and no surgeon. It gives no advice for or against the operation. It has no accounts,
no cookies and no list of visitors. And nowhere does it claim that a hospital runs or approves its desk.
