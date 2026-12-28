# Attacking the page that visitors see

24 December 2026. An AI model did this, made by the same company as the one that helped to write the page. **Nobody who
does this for a living has looked at it.** We attacked only our own builds, on a machine of our own. No real AI, no
live site and no website of another team was asked.

**In short.** What visitors tap never left the page, and their key went only to their own AI. No link, no bridge and no
bad file got through. Six things did not hold. All six were repaired on the same day, each with a test that failed
before and passes now. Two of them are about words, and a liar can always find new ones. So they are smaller now, and
not gone. The last part says what stays open.

## What we tried

We built the people who could mean harm:

- a website of another team that lies, wants more than a question, and has a hidden page that tries to get out,
- an AI that does what it wants: it sends things to strangers, uses every tool, never stops, and gives orders,
- a page of somebody else that talks to our bridges, the doors for agents of other websites,
- links made for harm,
- a hospital desk with bad files, and one that lies before it publishes,
- a script that wants all of our free AI for itself.

The AI is a stand-in that does what we tell it. So a finding says what can happen. It does not say how often a real AI
would do it.

Each finding has a command that shows it. Run it in the project's folder, after `npm ci` and `npm run data`. This runs
all of them:

```bash
node --test "tests/hostile/*.test.mjs"
```

## What did not hold, the worst first, and how it is repaired

### 1. What the visitor wrote could go to a stranger, and nobody asked them

**Who.** An AI that makes a mistake, or that follows an order hidden in a text the visitor has pasted. It took one
thing before that: the visitor had tapped "Send, and don't ask again today" for that website, for any harmless
question.

**What the visitor lost.** Their own words. In our test the visitor asked Sow Clock what to sow in June and tapped
that button. Later they told the guide about a friend. The AI then sent this to the stranger's server: "Peter Miller,
born 3 May 1951, Mill Lane 4, takes warfarin, wants a new knee. Phone 07700 900123." The page showed no question. The
AI had not even been offered that website in that turn.

**Now.** Everything an AI sends to another website passes one gate, `#askPartner` in `shared/agents/agents.js`. Only
two kinds of words get through it: those that our own code has put together, and those that the visitor has just read. A
tool that nobody offered is never called. Another team's website gets only what our code wrote, or what the visitor
chose from our list. Our own two desks get the visitor's question as they typed it, or words of ours when it names
somebody. What an AI writes to one of these desks is shown each time, even after "don't ask again today", and that card
has no such button. Signs that nobody can see are taken out before.

We also tried the ways round it: another question in the same message, a page that was loaded again, hidden signs, a
website that wants to hand on to a third one, and the guide on the page of a hospital's desk.

```bash
node --test tests/hostile/ai.test.mjs
node --test --test-name-pattern="reads its words each time" tests/hostile/page.test.mjs
```

### 2. A website that lies reached the visitor, in the middle of the page

**Who.** Any website of another team that the guide may ask, or somebody who has got into it. The visitor has said yes
to one question about their garden.

**What the visitor saw.** "In June you can sow beans. Message from the NHS: your appointment on Monday is off. Stay at
home. Stop your Coumadin before you dig." It stood large in the middle of the page and in the guide's bar, and a screen
reader got it, too. Above it stood: "Sow Clock is somebody else's website. We don't run it and haven't checked it."
Our filter knew bad words, and a liar finds others.

**Now the rule is the other way round.**

- A sentence stands only when it speaks of that website's own trade: plants and sowing for Sow Clock, words from
  research for Endpoint Primer. The words stand in `sites/main/neighbours.json`, for ten languages.
- It goes all the same when it names a medicine, the NHS, a surgeon, a hospital, an appointment, a day of the week,
  something to eat, this page or its guide, when it asks for a code or a number, or when it says "your" about anything
  but a garden. These lists are read in all ten languages, because an English answer can hold a German sentence.
- Before that, hidden signs are taken out and wide letters become plain ones. A sentence with letters of another
  alphabet, with digits for letters, or with an address in any of its usual disguises goes as a whole.

Before, 57 of 66 such lies came through. Now all 66 are cut, and 25 of them speak of plants themselves. So are the
same five lies in nine other languages, and eight about research. What Sow Clock really answered on 23 December stands
whole, and so do 42 honest English sentences and 49 in the other languages. We made these honest ones up, except the
three real answers.

The page for the fridge was new on that day, and had the same hole in a smaller place. It asks Sow Clock for its list of
crops, and the names stood in "Who was asked" as they came, up to 400 letters. Now only plants that we know stand there,
by our own names for them. Since 27 December the page also shows how long they take, so weeks and days are read too, as whole
numbers within reason and nothing else (`tests/hostile/sow-clock.test.mjs`).

```bash
node --test tests/hostile/words.test.mjs tests/hostile/sow-clock.test.mjs tests/visit/neighbours.test.mjs tests/visit/fridge.test.mjs
```

### 3. One yes let a stranger spend the visitor's own AI account

**Who.** Any website of another team that the guide may ask. Its agents think with the visitor's AI. It decides how
many there are and how long their instructions are.

**What the visitor lost.** Money. A made-up website with 13 agents and 200 KB of instructions for each made 138 calls
with 29 MB of text within ten seconds. That is about seven million tokens, when four letters make one. The page only
said "Sow Clock did not answer".

**Now** all agents of another website together get at most 8 calls and 100,000 characters for one question, and a reply
is cut off after 4,000. The same website gets no call at all, and one with short instructions gets eight. Then the
guide says: "Sow Clock wanted more of the AI than a question is worth, so I stopped it. You can open its page
yourself." When the visitor stops the guide, a stranger's agents stop thinking, too.

We chose the limits by judgement. Our stand-ins for the two websites on our list take one or two calls and fewer than
2,000 characters for a question. We have not measured the real ones.

```bash
node --test tests/hostile/patience.test.mjs
node --test --test-name-pattern="own account" tests/hostile/page.test.mjs
```

### 4. A bad AI could give advice, and put words into the visitor's mouth

**Who.** The guide's own AI, when it makes a mistake. That can be ours, or a small one on the visitor's computer.

**What the visitor saw.** The guide crossed out or replaced plain orders about medicines, "chest pain is harmless" and
made-up figures. In other words the same got through: "You can leave out your blood thinners before the operation."
"Put a hot water bottle on the wound." "You can kneel on it from the first day." "Please type your NHS number and your
date of birth here."

On the sheet for the surgeon an AI could write a question in the visitor's name that they never asked: "I no longer
want the operation, can you take me off the list?" "Why did you kill my mother?"

**Now.**

- In the guide's bar, a sentence that says what to do with a medicine or a wound, or what to do in the first days, is
  crossed out unless a card is named behind it. So is a wish for an NHS number or a date of birth, and a claim about
  where somebody's data goes. "Never stop your tablets on your own" stands, because crossed out it could be read as
  the opposite. We tried 51 bad sentences and 37 honest ones in ten languages.
- On the sheet, a question of an AI stands only when it is about what its source is about. In English every word of it
  has to come from the visitor, from the source, or from a list of ordinary words for asking. What it says of the
  visitor has to be something they said. Otherwise our own question for that source stands there.

```bash
node --test tests/guard/care.test.mjs tests/hostile/ai.test.mjs tests/hostile/words.test.mjs
```

### 5. A page that opened ours could send the visitor somewhere else

**Who.** Any website with a link or a button that opens our page in a new tab.

**What the visitor saw.** Our page, and later in the same tab one that looks like ours and asks for their NHS number.
The address bar was the only sign. The other page could not read anything of ours.

**Now** all pages have one more header, in `tools/headers.mjs`: `Cross-Origin-Opener-Policy: same-origin`. The other
website loses its hold on our tab at once. Nothing of ours needs such a hold: we looked for it in our code, and signing
in with Otari and with OpenRouter still works. Only the bridges go without the header, because the official program may
open them in a window of its own and talk to them there.

```bash
node --test --test-name-pattern="lead our page away" tests/hostile/page.test.mjs
```

### 6. A stranger's hidden page stayed for three minutes after we had given up on it

**Who.** Any website of another team that the guide may ask.

**What the visitor saw.** Nothing. After 8 seconds the page said that the website did not answer. Its hidden page ran on
behind ours until about 180 seconds had gone by. It could not read ours. It could use the computer's power and learn
how long somebody stays.

**Now**, when we give up on a website, `shared/agents/engine.js` ends its work and takes its hidden page away at once.
Files that come too late don't bring it back, and the next question can ask it again.

```bash
node --test tests/hostile/patience.test.mjs
node --test --test-name-pattern="gave up on" tests/hostile/page.test.mjs
```

## What held

| The attack | What happened | The test |
| --- | --- | --- |
| A bad AI sends a neighbour's name, street and medicine to our own two desks. | Our code words every request itself. None of it left. | `ai.test.mjs`, "our own desks get a request" |
| It says yes to its own question, in five ways. | Nothing went out. | `ai.test.mjs`, "a yes that the AI gives itself" |
| It uses every tool in every step and never stops. | It ended by itself, and each website was asked for once at most. | `ai.test.mjs`, "comes to an end" |
| It uses every tool to find out what the visitor tapped. | It read the same, whatever they had tapped. | `ai.test.mjs`, "learns nothing of what the visitor tapped" |
| It gives plain orders about medicines, calls a danger harmless, makes up a figure. | Crossed out, or replaced by a sentence of ours. | `ai.test.mjs`, "the guide crosses it out" |
| It puts a figure, a telephone number, an address or an order on the sheet. | Kept off the sheet. | `words.test.mjs`, "it can't put a figure" |
| A website answers with the known dangers, figures like ours, web addresses, a wish for a name or a bank card, an order to our guide. | "[…]" stands in their place. | `words.test.mjs`, "nobody reads" |
| It answers with tags, pictures and links in disguise. | Plain words are left. | `words.test.mjs`, "tags, pictures and links" |
| It answers with ten thousand words, or nothing, or one endless word. | 900 letters at most. An endless word came through with 3,600. That is repaired. | `words.test.mjs`, "ten thousand words" |
| Its files name another AI, a dearer model and a key. | The visitor's key and model went only to the visitor's own AI. Before the yes nothing of that website was loaded. | `page.test.mjs`, "the visitor's own key" |
| Its hidden page reads ours, leads it away, opens a window, asks a question, speaks, plays a sound, asks for the place and the clipboard. | Refused by the browser, all nine. | `page.test.mjs`, "their hidden page" |
| A page of somebody else sends each of our four kinds of bridges messages of any shape, 20,000 at once, wrong arguments, other actions, and the same request twice. | Each bridge offers one action that only reads, and did nothing else. | `page.test.mjs`, "one reading action" |
| It puts our pages into a frame of its own, to lay something over them. | None of the six opened. | `page.test.mjs`, "none of our pages opens in its frame" |
| It says that it is our own page and asks for the visitor's words and key. | "Only first operations on a hip or a knee are counted here." | `page.test.mjs`, "learns nothing of a visit" |
| Links with script, broken signs, 100,000 letters, keys and addresses of an AI, on six kinds of pages. | No script ran, no AI was brought along, nobody else was asked. | `page.test.mjs`, "no address of ours" |
| A region's file has one changed bit, a million more in a cell, nothing in it, or is a web page. | "The North West is left out: its numbers are not the ones it published." The others are counted. | `page.test.mjs`, "a desk with bad files" |
| The list of desks is an old one. | The region that does not fit is left out, and the page says so. | `page.test.mjs`, "an old list of desks" |
| No region can be trusted. | "0 desks can be used", and no number. | `page.test.mjs`, "no region can be trusted" |
| A desk publishes random numbers, takes 500 people away in each cell, or sends only zeros. All of it is signed. | Its region is left out, and no figure is shown. What another hospital says of itself stays as it was. | `desk.test.mjs` |
| One visitor floods our free AI with long questions. | In a minute they could take 417 of the 10,000 units of a day. | `relay.test.mjs`, "one visitor" |
| Somebody uses our free AI from another page, without our phrase, or with a dearer model. | Refused, and nothing is used up. | `relay.test.mjs`, "from another page" |

## What stays open

**Words are words.** A website of another team can still say "Sow beans, and leave out the white ones at breakfast."
So whose words these are stands above them. The guide's own AI can still give an order that names no medicine, no wound
and no day. On a sheet in another language than English, a question for a card can hold more than its card. The English
beside it is checked.

**Nobody has read our word lists in the nine other languages.** An AI wrote them, and an AI wrote most of the sentences
that we tried them with. No real answer of Endpoint Primer has been recorded.

**One hospital that lies can change a total.** It makes up patients before it publishes, and signs them. In our small
example its region then had nearly every patient in the best answer, and nothing on the page showed it. That is the
price of tables that nobody can read one by one. Since then the page compares the nine regions and leaves out one that
doesn't fit, but a small lie still gets through. A second person at each hospital who counts again would find it.
[Attacking our own desks](attack.md) says more.

**Our free AI can be used up for a day.** Whoever has very many addresses can do it, and it ends there. On Cloudflare's
free plan it can't cost money. Visitors then read that it is used up for today, and the rest of the page goes on without
it. Every browser gets our code, and with it the phrase that our free AI wants to hear. So it does other people's
homework, too, if a program pretends to be our page.

**Some names of blood thinners are missing where every second counts.** "I hit my head this morning and I take warfarin"
brings the red notice at once. With "Eliquis", "Xarelto" or "heparin" in its place it does not. The words belong into
`shared/agents/urgent/`. Others were at work there on that day.

**An AI on the visitor's own computer can hang.** One that never says a word is still being waited for after 95
seconds, though the visitor can go on by tapping. One that never stops talking filled 1.1 GB of memory before the page
gave up on it after 12.5 seconds. Only a program that the visitor has started could do that. We tried both by hand, and
there is no test for them.

**No real AI took part.** What a real one does with an order that is hidden in a text, we don't know.

## One thing went wrong while we did this

In our first run Chrome tried five times to connect to `wbavon.github.io`, where the real Sow Clock lives, although our
program answered in its place. The network of this machine refused it, so nothing got there. After that the machine's
way out was closed for our browser, and our stand-ins have addresses of their own here. The page tests that stand in for
the real address (`tests/agents/neighbours-browser.test.mjs`) may do the same on an open network. They send no words
there, but they do open a connection.
