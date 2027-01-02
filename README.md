# A Hundred Like You

**Thinking about a new hip or knee? Say what you want to do again, and see how it went for a hundred people like you.**

![A green page. "12 of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee." Below stand a hundred drawn people, and twelve of them kneel among sunflowers. At the foot the guide says: “You wrote ‘get down to plant my sunflowers’ and ‘there’s nobody in the house to help me up’. Shall I ask three other websites?” It holds out three letters, to the recovery desk, the evidence desk and Sow Clock, another team’s website, and every word of them can be read.](docs/pictures/answer.png)

**[Open the site](https://a-hundred.like-you.workers.dev)** · [See a finished answer](https://a-hundred.like-you.workers.dev/?example) · [Watch one visit, 100 seconds](https://a-hundred.like-you.workers.dev/visit/) · [Check our work](https://a-hundred.like-you.workers.dev/check/) · [Run a desk of your own](https://a-hundred.like-you.workers.dev/kit/) · [Watch another website ask ours](https://garden-club.like-you.workers.dev)

For whoever reads the code: [who asks whom](#who-asks-whom) · [run it](#run-it-on-your-computer) · [what is where](#what-is-where) · [nine files worth opening](#nine-files-worth-opening) · [what it can't tell you](#what-it-cant-tell-you)

"Will I kneel in my garden again?" In [one survey](https://doi.org/10.1097/00003086-200211000-00030) of people with a new knee, kneeling and gardening were among the things that mattered most to them. NHS England's own decision guide for knees gives everyone the same figure: 75 of 100 people felt much better.

The records behind such figures know more. Before the operation, and again about six months after, the NHS asks its patients: Can you kneel? Can you do your own shopping? Does pain bother you in bed at night? NHS England publishes the answers without names, in large tables made for analysts. In ten years the asking has cost NHS hospitals an estimated [£29 to £39 million](https://doi.org/10.1186/s41687-026-01052-x).

Here a patient, or the daughter who is helping, asks those records in her own words. For kneeling, shopping and stairs the answer depends a lot on where you start, for pain less:

| Could kneel down and get up again with little or no difficulty, about six months after a new knee | |
| --- | --- |
| Everyone | 30 of 100 |
| Women with a disability who could not kneel before | 12 of 100 |

That gap is common. For kneeling, stairs, shopping or putting on socks, more than half of all patients get a number that is 10 or more away from everyone's. Over all 24 goals, it is 34 of 100 ([how we counted](docs/WHY-PEOPLE-LIKE-YOU.md)).

The page always says what became of the others. Of a hundred such women, it is 42 if you count those who found it harder, and 58 could not. It says what became of the pain: of everyone, 88 of 100 had less than before. And it says what went wrong for some.

Below that it answers what everybody asks next: **why 12 and not 30?** It counts again for everyone who could not kneel before, for people with a disability, for women, for men, at four ages, wherever enough people were alike. Ask the guide "And for men?", and it does the same. It never calls anything a cause.

## Try it in five minutes

1. Open [the site](https://a-hundred.like-you.workers.dev). Under **You could say**, tap "My knee won't let me get down to plant my sunflowers any more. And if I do get down, there's nobody in the house to help me up." It never says "kneel" or "alone", and the agent hears both: it finds the question that patients were really asked, and quotes the words it heard.
2. Tap **Yes, go on** and answer three short questions. A hundred people show how it went.
3. The guide has noticed *get down to plant my sunflowers* and *there's nobody in the house to help me up*, and offers to ask three other websites: two of ours, and Sow Clock, a garden website of another team. Read the exact words, then press **Ask all three** (on a phone, tap *Ask three other websites* first). One of them asks something back.
4. Sow Clock knows nothing of knees. So an agent of ours has read its answer, and below it stands the next question: *When can people kneel again after a new knee?* Press **Ask**, and our recovery desk answers in the same place.
5. Below that card, press **Make my plan for the fridge** and choose February: May then says when to try to kneel, from our recovery desk, and when to sow, from that website, and to have somebody there in case it doesn't work yet. Choose March, and the plan says that May is too early for you to kneel, so somebody else sows.
6. Ask the guide *Why is my number lower?*, and it counts again: for everyone, for those who started where you do, for people with a disability, for women.
7. Open **Who did what** at the top. It tells the story of your visit: what you wrote, what each AI made of it and how long that took, and what the page checked, counted and crossed out.
8. On [Check our work](https://a-hundred.like-you.workers.dev/check/), add the tables of a region's hospitals one by one until the noise is gone. Let one hospital lie, and see its region left out. Play the AI, and try to get a made-up figure past the page.
9. Pull a plug, and go through the same visit without [the AI](https://a-hundred.like-you.workers.dev/?pulled=ai), without [the recovery desk](https://a-hundred.like-you.workers.dev/?pulled=recovery), without [twelve hospitals](https://a-hundred.like-you.workers.dev/?pulled=north-east), or with [an AI that writes nonsense](https://a-hundred.like-you.workers.dev/?pulled=nonsense). [What else can fail](docs/ARCHITECTURE.md#what-can-fail), and which test plays it.

We pay for a small amount of AI every day, for all visitors together. When that is used up, the page says so, and code does the agents' part: it matches your words, and at our two other websites code finds the answer. Some questions that you type have to wait then, and so do the agents of other teams' websites, which need an AI. A key of your own or a model on your computer brings the agents back.

Write in Spanish or Chinese instead, such as *Quiero volver a arrodillarme en el huerto* or *我想重新在花园里跪下来干活*, and the page follows. The sheet for the appointment then includes an English copy for the surgeon. Write in Punjabi, Urdu, Bengali, Gujarati, Tamil, Arabic, Polish, Romanian, Portuguese, Italian, French, German or Turkish, and the page stays in English, but the sentences that matter stand below it in your language, too: the question people were asked, its answers, and how it went. The guide itself answers in ten languages. An AI made the translations, and no person has checked them. [Who has checked them](docs/LANGUAGES.md) is written down.

## Who asks whom

![On the left our page, with the visitor, the goal finder, the listener, the sheet writer and the guide. After a yes the guide asks the evidence desk, our website on research, the recovery desk, our website on recovery, and Sow Clock, by another team. Below that, one answer becomes the next question: Sow Clock says 0 to 2 weeks after the last spring frost, the go-between makes of it "When can people kneel again after a new knee?", and after a yes this goes to the recovery desk. At the foot another website asks ours how many women with a disability who can't kneel now can, after a new knee, and our agent answers: 12 of 100.](docs/pictures/who-asks-whom.png)

There are 259 agentic websites: ours, the evidence desk, the recovery desk and the 256 hospital desks. Each has a web address of its own, and at nine more stand the code that the desks of a region share and a second copy of their tables. All of them run on the official browser runtime of the [Open Agentic Web](https://github.com/cognizant-ai-labs/agentic-web), unmodified.

| Agent | Lives on | Its one job |
| --- | --- | --- |
| Guide | our page | talks with the visitor, moves the page, asks the others |
| Goal finder | our page | finds the questions that patients were asked in what somebody wrote, and names what nobody asked |
| Listener (on the page: "Safety check") | our page | notices a call for help, and answers with one word. Then the page shows whom to call, in words written beforehand |
| Sheet writer | our page | writes the questions for the appointment, each with its source |
| Go-between | our page | reads what another team's website has answered, and writes the next question of it, for one of our two desks |
| `people_like` | our page, for other websites | hands our figures to their agents |
| Evidence desk | its own website | knows the research, and whom each study was about |
| Recovery desk | its own website | knows what the NHS and some of its hospitals advise for the first weeks at home |
| Hospital desk | one of 256 websites | speaks for the people operated on there |

The hospital desks are not in the guide's network when the page loads. The visitor names a hospital, and the guide links to its desk while they talk.

**The agents of other teams' websites answer on our page.** Somebody who wants to kneel in the garden again can ask our guide *When can I plant sunflowers?* We don't know that. [Sow Clock](https://wbavon.github.io/sow-clock/), a website of another team, does: its agent runs in the visitor's browser, on the same AI as our guide, looks into its own list of plants and [answers in its own words](docs/checks/other-teams.md#sow-clock-with-an-agent-of-its-own). [Endpoint Primer](https://endpoint-primer.pages.dev/) explains the words of research in the same way. From such an answer the go-between makes the next question for one of our two desks: Sow Clock says when to sow, and it asks when people can kneel again. Two lists our code asks for, without an AI: [CiteGuard](https://citeguard-desk.netlify.app/) says whether a study was withdrawn, and Sow Clock what can still be sown once somebody may kneel again. All this happens only after a yes, and nothing about the visitor goes there.

**Four other teams' websites have asked ours, and one of them lists us by itself.** [Rayo](https://akshit9162.github.io/rayo/) is a search engine for agentic websites. On 31 December we searched there for [how many women with a disability who can't kneel now can kneel after a knee replacement](https://akshit9162.github.io/rayo/?q=how+many+women+with+a+disability+who+can%27t+kneel+now+can+kneel+after+a+knee+replacement#board). Of the 810 agent networks that it knew, it showed four, all of them ours. After a tap and a yes, Rayo's assistant, on an AI that the visitor has to bring, had asked ours and showed the same 12 of 100 as our page, in seven visits out of seven. [It depends on the words](docs/checks/other-teams.md#rayo-which-lists-ours-by-itself): of six ways to ask about her, two got through to our agent. We gave Shop Around, OPC Fleet Studio and MeshWeave Studio our address, as any visitor can. Every figure that the four showed [was one that we had sent](docs/checks/other-teams.md). Any agentic website can do that without a key: [docs/ASK-US.md](docs/ASK-US.md). An AI assistant that can use an MCP server can ask at `https://ask.like-you.workers.dev/mcp`. Then the request does reach our server, which [keeps and logs nothing](mcp/README.md).

**A website that is asked may ask back.** Our recovery desk has a card on stairs, and it can't know whether somebody has any. So it asks: *Do you have stairs at home?* The guide has read the visitor's words and the desk hasn't, so the guide passes the question on only when the answer isn't there already. "Yes" sends one short sentence and brings the card. A "No" to this one sends nothing. [One visit, word for word](docs/checks/one-visit.md) has all that the agents sent each other.

**What several websites say becomes one thing**: a page for the fridge, with what to do in the months around the operation. After one yes, our two desks, the desks of 256 hospitals and, for a gardener who wants to kneel and has asked what can be sown, Sow Clock fill it in together, each line with the name of who said it.

**Watch another website ask ours.** Open [Hollow Lane Garden Club](https://garden-club.like-you.workers.dev) and tap the question at the top of its page. The club's assistant knows its garden beds, and nothing about knees. So it asks ours, after your yes. One answer comes back that neither website could give alone: our figure with its source, and the club's own free bed that needs no kneeling. Both websites are ours, and the club is made up, so we don't count it among the 259.

## Why 256 desks, when the records are public?

NHS England protects patients the way many public files do: it blanks them out. Where one to five people share an age band, a sex, a hospital and an operation, their age and sex are gone. That is 16,021 of 121,124 people, and at hospitals with fewer than 30 it is everybody. The file also comes late: operations up to March 2025 were published in April 2026.

The hospital knows all of that, and may not show it. Alone it couldn't say much either. A typical patient finds 28 people like them at their own hospital, and about 4,600 in England.

So each of the 256 hospitals with such answers in the file has a desk here: a small agentic website with a page, a manifest and an agent of its own. A desk publishes its table hidden under random numbers that cancel out only when a whole region is added up. Your browser fetches a table from each of the 256 websites and adds them up. On a slow line, or when a website is silent, it takes the second copy, which has to be the same to the byte. It asks no agent for that, and no server in the middle sees a table. **Too few alone, enough together.**

![256 hospital websites in nine regions, each with a table that looks like noise. Your browser adds up the tables of a region, the noise cancels out, and real numbers are left, such as 104 of 743 in the first. The nine regions add up to 1,258 of 10,068 women like you, or 12 of 100, who could kneel with little or no difficulty.](docs/pictures/adding-up.png)

In short: ECDH on P-256 between every two desks of a region, HKDF-SHA-256 and AES-CTR for the random numbers, sums modulo 65,536, signed desks, and [an `epoch.json`](docs/ARCHITECTURE.md#hidden-tables) from which the page can check the hash of every table, card and list that it fetches. [The protocol](kit/PROTOCOL.md) has every byte of it. What a desk's agent says about its hospital comes from another file, which the desk publishes openly: one figure for all its patients together, where at least 30 answered.

**This is a working rehearsal, and we play all the hospitals.** We built the 256 desks from the public file, blanks and all. No hospital runs one or approves of them, and every desk says so. So the hiding is only practice here, and anyone can check it: the hidden sums equal a direct count in all 56,925 cells. It is meant for answers that no public list has: another operation, this year's patients, a country without such a list. No cryptographer has reviewed the code yet.

[Trust and limits](docs/TRUST-AND-LIMITS.md) goes on from here. Couldn't NHS England do this itself? What if a hospital drops out, or lies? What did our own attack find? A hospital that wants to go further can try [the kit](kit/) with its own answers, and [what its data protection officer would ask](docs/FOR-HOSPITALS.md) is written down. The same kit turns one table of answers into a website with an agent of its own, such as [the one about varicose veins](https://veins.like-you.workers.dev).

## Why not just ask a chatbot?

![How far off, of 100 people, on average: eight AIs on their own 9 to 35, one figure for everyone 9, our page 1. Gemma 4 26B went from 12 to 2 once it could ask us.](docs/pictures/without-us.png)

We asked eight AIs how many of 100 women like the one above could kneel again. They said anything from 6 to 80. In the newest year's records it was 11, and our page, which had to do without that year, said 13. Over 96 such questions the best AI was 9 points off on average, which is no closer than one figure for everyone. The worst was 35 off, and our page 1. When Gemma 4 26B could ask us, its error fell from 12 points to 2. (We had tuned our instructions with it before.) [The questions, the answers, and what this doesn't show](docs/WITHOUT-US.md).

An AI that searches the web has to guess, too. We put the first question to four of them. It took them 2 to 18 minutes. Of their 20 answers, 8 came within 10 points of the truth, 4 were further off, and 8 had no number for women like her. The studies that they found are about everybody with a new knee, so those 12 numbers are guesses.

## What an AI may do here, and what only code does

- **No agent on our page sees or writes a count.** An agent writes a reference such as `[count:knee-kneel]`, and the page puts the number in. Only an agent of another site gets the figure itself, in sentences that our code wrote, because it has no page of ours to put it on.
- **The page looks for figures that a model makes up, and blots them out** before anybody can read them. Quotes must be in what the visitor wrote. A source must exist on the website it comes from. Some made-up sentences still get through. [How many](docs/ARCHITECTURE.md#references-and-the-guard-sharedguard) is written down.
- **Your answers to our short questions never leave the page.** They go to no desk, no server and no AI. [`taps.test.mjs`](tests/page/taps.test.mjs) makes the same visit twice with different answers, and compares every request.
- **You read every word before it goes to another website.** A yes is for these words and no others. Where only the numbers of studies go, or the request for a list, the page says so before the tap.
- **What you type is read by an AI, and the page says by which.** With our daily allowance that is Gemma 4 26B, an open model on Cloudflare's computers, and [our relay](worker/README.md#what-it-never-does) stores nothing you write. With your own key it is the company you chose, and with a model on your computer nobody else.
- **Your key goes to the AI company you chose and nowhere else.** The relay for our daily allowance refuses a request when it sees a key in it.
- **Another website's text is data.** Nothing in it can move the page or start a request. The go-between reads it and writes a question, but our code lets through only words that it knows, and only your tap sends them. Our two desks can name one of their cards, which are short texts with a source each, and the page then shows that card.
- **When it can't wait, no AI is asked first.** Somebody who writes of chest pain or of not wanting to live sees the number to call at once. No list of words knows every way to say it, so the listener reads all other messages while the guide is still thinking. It can miss a call for help, and it can hear one where there is none. So its notice asks, and the first screen names 999 for everybody, with or without an AI.

[What the AI adds to our code](docs/WHAT-THE-AI-ADDS.md) is counted in three exams, and every message in them can be read.

## Run it on your computer

Node 22.15 or later. No framework, no bundler, and nothing to install for the websites themselves. In the folder of this project:

```sh
npm run data   # downloads the six public files and checks them: seconds
npm run build  # hides the tables and builds 259 agentic websites: a minute or two
npm run serve  # http://localhost:8100 and eleven more addresses, where the desks of a region share one, and the garden club at 8103, until you press Ctrl+C
```

With a model on your own computer, what you type goes to no company: start Ollama or LM Studio, open **Set up the AI guide** at the top of the page, and pick one under **A model on this computer**.

To check our work right after you have cloned it, in two minutes with 16 processors and in more with fewer:

```sh
npm run test:quick  # every test that needs neither Chrome nor the files from NHS England
```

And once the data and the build are there:

```sh
python3 tests/second-look/second_look.py  # opens the tables of two hospitals and counts again, with none of our code: seconds
npm run check                             # the challenge's own check, for ours and one hospital in each region: needs Chrome and the internet, 15 minutes
npm run compare                           # is this the code that runs online? builds it afresh and compares every file but the hidden tables: a minute or two
npm ci                                    # one package, with which the tests open Chrome
npm test                                  # everything, more than 6,000 tests: 70 to 100 minutes on a computer like GitHub's
```

[On GitHub](.github/workflows/check.yml) four computers share these tests, and one that fails is run once more, alone, because those computers may stand still for seconds. A mistake of ours fails twice. The page of the run names each test that needed its second try.

## What is where

| Folder | |
| --- | --- |
| [`kit/`](kit/) | the outcome desk kit: a CSV goes in, and a hidden table comes out, ready to be added up with those of others. It works on its own, for other questionnaires, too |
| [`sites/`](sites/) | the main site, the evidence desk, the recovery desk and the template of the hospital desks |
| [`shared/`](shared/) | the list of questions, the counting, the guard, the drawn people, the agents |
| [`research/`](research/) | how the matching was chosen and tested, the faults we found in the records, and [the second count](research/recount/) |
| [`review/`](review/) | [whether the figures can be trusted](review/statistician.md), [whether every sentence is true](review/claims.md), [what came through to the page](review/red-team.md), and the attack on our own desks, with every program that was used. All these readers were AI models |
| [`worker/`](worker/) | the relay for our daily allowance |
| [`mcp/`](mcp/) | the server that AI assistants can ask |
| [`docs/`](docs/) | [what it does and why](docs/PRODUCT.md), [how the parts fit](docs/ARCHITECTURE.md), [how far one can trust it](docs/TRUST-AND-LIMITS.md), [why "people like you"](docs/WHY-PEOPLE-LIKE-YOU.md), [whether your mother can use it](docs/ACCESSIBILITY.md), [an AI's review of the kit's hiding](docs/KIT-REVIEW.md) |
| [`examples/`](examples/) | two small websites of made-up clubs that ask ours. [The smallest](examples/garden-club/) has seven short files, and you can [try it online](https://garden-club.like-you.workers.dev). And [our guard for your own website](examples/guard/): it crosses out a price that your AI has made up |
| [`data/`](data/) | the 256 hospitals: their names, towns and regions |
| [`tools/`](tools/) | what downloads, builds, serves, checks and publishes. [Its README](tools/README.md) names every program |
| [`tests/`](tests/) | the tests, among them whole visits in a real browser |
| [`vendor/`](vendor/) | the official runtime and check, unmodified |

## Nine files worth opening

| File | Why |
| --- | --- |
| [`sites/main/agents/hundred.hocon`](sites/main/agents/hundred.hocon) | the five agents of our page: what each is told, and what it may do |
| [`sites/main/js/route.js`](sites/main/js/route.js) | who gets a message: an agent, another website, or code that can answer for sure |
| [`shared/agents/other-sites.js`](shared/agents/other-sites.js) | the one gate through which words go to another website, and only after a yes to exactly these words |
| [`shared/guard/guard.js`](shared/guard/guard.js) | stands between a model's words and the page |
| [`shared/count/count.js`](shared/count/count.js) | adds the hidden tables up in the browser, and names a desk whose table was changed on the way |
| [`kit/lib/hide.js`](kit/lib/hide.js) | how two desks agree on the same random numbers without sending them |
| [`sites/main/bridge/reply.js`](sites/main/bridge/reply.js) | what another team's agent gets when it asks us |
| [`mcp/src/tools.js`](mcp/src/tools.js) | the same for an AI assistant, over MCP |
| [`tests/page/taps.test.mjs`](tests/page/taps.test.mjs) | two visits with different answers, compared request by request |

## What it can't tell you

It is what happened to other people, about six months after the operation, and not a forecast for you. It is what they said about themselves, and some of them never tried. The page gives no advice on whether to have the operation. Three limits matter most:

- **Three in four are missing.** We see only about one in four of those who were operated on. If the others did as much worse as people who needed help with the form, a typical figure would be about 6 of 100 lower, and the 30 of 100 for kneeling would be 25.
- **Kneeling, the question of our own example, is our weakest.** On a year that nobody here had looked at, a typical figure was **0.9 points off, where chance alone makes 0.6**, and kneeling was 2.5 off. It goes down a little every year, so the range beside it is wider than most. We made each range so wide that it held for at least 95 of 100 people in both years that we could try. We had seen those years by then, so [the next one](research/NEXT-YEAR.md) will be the real test.
- **A hospital can still lie a little.** The page leaves out a region that doesn't fit the others, but a smaller lie gets through. And our totals are exact. With answers that aren't public, hospitals would have to blur them a little, because exact totals can give people away.

[Trust and limits](docs/TRUST-AND-LIMITS.md) has the rest, with the two tools of universities that did something like this before us.

## Sources and licences

Code: [Apache 2.0](LICENSE). Records: NHS England, Patient Reported Outcome Measures, 2022/23, 2023/24 and 2024/25. Contains information from NHS England, licensed under the current version of the [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Typefaces: Jost and Atkinson Hyperlegible, SIL Open Font License. The people in the pictures are drawn by code and show nobody in particular. [NOTICE](NOTICE) names the rest.

Most of the questions come from the Oxford Hip Score, the Oxford Knee Score and EQ-5D. The first two belong to Oxford University Innovation, the third to EuroQol, and our licence does not cover them. We say in our own words what they ask.

Made for the Open Agentic Web Challenge, December 2026 and January 2027.
