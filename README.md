# A Hundred Like You

**Thinking about a new hip or knee? Say what you want to do again, and see how it went for a hundred people like you.**

![A green page. "12 of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee." Below stand a hundred drawn people, and twelve of them kneel among tulips. At the foot the guide says: “You wrote ‘I live alone’. Shall I ask two other websites?” It holds out two letters, and every word of them can be read.](docs/pictures/answer.png)

**[Open the site](https://a-hundred.like-you.workers.dev)** · [Check our work](https://a-hundred.like-you.workers.dev/check/) · [Run a desk of your own](https://a-hundred.like-you.workers.dev/kit/) · [Watch another website ask ours](https://garden-club.like-you.workers.dev)

"Will I kneel in my garden again?" In [one survey](https://doi.org/10.1097/00003086-200211000-00030) of people with a new knee, kneeling and gardening were among the things that mattered most to them. NHS England's own decision guide for knees gives everyone the same figure: 75 of 100 people felt much better.

The records behind such figures know more. Before the operation, and again about six months after, the NHS asks its patients: Can you kneel? Can you do your own shopping? Does pain bother you in bed at night? NHS England publishes the answers without names, in large tables made for analysts. In ten years the asking has cost NHS hospitals an estimated [£29 to £39 million](https://doi.org/10.1186/s41687-026-01052-x).

Here a patient, or the daughter who is helping, asks those records in her own words. For kneeling, shopping and stairs the answer depends a lot on where you start, for pain less:

| Could kneel down and get up again with little or no difficulty, about six months after a new knee | |
| --- | --- |
| Everyone | 30 of 100 |
| Women with a disability who could not kneel before | 12 of 100 |

The page always says what became of the others. Of a hundred such women, 30 more could kneel, but with more difficulty, and 58 could not. It says what became of the pain: of everyone, 88 of 100 had less than before. And it says what went wrong for some.

Below that it answers what everybody asks next: **why 12 and not 30?** It counts again for everyone who could not kneel before, for people with a disability, for women, for men, at four ages, wherever enough people were alike. Ask the guide "And for men?", and it does the same. It never calls anything a cause.

## Try it in five minutes

No key needed.

1. Open [the site](https://a-hundred.like-you.workers.dev) and tap the first example, "I live alone. I want to kneel in my garden again and sleep through the night." An agent finds the questions that people were really asked, and quotes the words it heard.
2. Tap **Yes, go on** and answer four questions. A hundred people show how it went.
3. After a moment the guide says that it has noticed *I live alone*, and offers to ask two more of our websites. Read the exact words, then press **Ask both**. One of them asks something back.
4. Now ask the guide *Why is my number lower?*, and it counts again: for everyone, for those who started where you do, for women.
5. Open **256 desks, 2 websites** at the top. It tells the story of your visit: what you wrote, what each AI made of it and how long that took, and what the page checked, counted and crossed out. Every word that left the page stands there, too.
6. Ask the guide *What does confidence interval mean?* That is no question for us. After your yes the agent of another team's website, [Endpoint Primer](https://endpoint-primer.pages.dev/), answers it on our page.
7. On [Check our work](https://a-hundred.like-you.workers.dev/check/), add the desks of a region one by one until the noise is gone. Let a hospital lie, and see its region go out. Then play the AI and try to make it lie.
8. Pull a plug, and go through the same visit without [the AI](https://a-hundred.like-you.workers.dev/?pulled=ai), without [the recovery desk](https://a-hundred.like-you.workers.dev/?pulled=recovery), without [twelve hospitals](https://a-hundred.like-you.workers.dev/?pulled=north-east), or with [an AI that writes nonsense](https://a-hundred.like-you.workers.dev/?pulled=nonsense). [What else can fail](docs/ARCHITECTURE.md#what-can-fail), and which test plays it.

We pay for a small amount of AI every day, for all visitors together. When that is used up, the page says so, and these steps still work, all but the sixth. Then code does the agents' part: it matches your words in step 1, and in step 3 it asks our two desks, where code finds the answer. A key of your own or a model on your computer brings the agents back.

Write in Spanish or Chinese instead, such as *Quiero volver a arrodillarme en el huerto* or *我想重新在花园里跪下来干活*, and the page follows. The sheet for the appointment then comes a second time in English, for the surgeon. The guide itself answers in ten languages. An AI made the translations. [Who has checked them](docs/LANGUAGES.md) is written down.

## Why not just ask a chatbot?

![How far off, of 100 people, on average: six AIs on their own 12 to 35, one figure for everyone 9, our page 1. Gemma 4 26B went from 12 to 2 once it could ask us.](docs/pictures/without-us.png)

We asked six AIs how many of 100 women like the one above could kneel again. They said anything from 15 to 80, and in the newest year's records it was 11. Over 96 such questions the best of them was 12 points off on average and the worst 35. Our page had not seen that year either, and was 1 off. When the best one could ask us, it was 2 points off instead of 12. [The questions, the answers, and what this doesn't show](docs/WITHOUT-US.md).

## Why 256 desks, when the records are public?

NHS England protects patients the way many public files do: it blanks them out. Where one to five people share an age band, a sex, a hospital and an operation, their age and sex are gone. That is 16,021 of 121,124 people, and at hospitals with fewer than 30 it is everybody. The file also comes late: operations up to March 2025 were published in April 2026. And it doesn't say whether a new knee was full or partial.

The hospital knows all of that, and may not show it. Alone it couldn't say much either. A typical patient finds 28 people like them at their own hospital, and about 4,600 in England.

So each of the 256 hospitals with such answers in the file has a desk here: an agentic website with a page, a manifest and an agent of its own. A desk hides its table under random numbers that cancel out only when a whole region is added up. On its own each table is noise. **Too few alone, enough together.** With answers that aren't public, hospitals would also blur the total a little. Then nobody has to be blanked out.

**Couldn't NHS England add this up itself?** For this list, yes. It holds every answer, and could publish the sums of the nine regions. We use the list because anyone can check us against it. The desks are for answers that no public list has: another operation, this year's patients, a country without such a list.

**This is a working rehearsal, and we play all the hospitals.** We built the 256 desks from the public file, blanks and all. No hospital runs one or approves of them, and every desk says so. That is what lets anyone check the idea: the hidden sums equal a direct count in all 56,925 cells. A hospital that wants to go further can try [the kit](kit/) with its own answers. No cryptographer has reviewed the code yet, and that has to happen before it is used for answers that aren't public. [What its data protection officer would ask](docs/FOR-HOSPITALS.md) is written down.

**What if a hospital drops out, or some of them get together?** No server holds a key: each desk makes its own. If a desk is missing on the closing day, the sum stays noise, and the others start again without it ([how, and when they must not](kit/README.md#starting-a-group-leaving-it-joining-it)). To open one hospital's table, somebody needs that desk's key, or all the other desks of its region together. [What the hiding protects, and what it does not](kit/README.md#what-the-hiding-protects-and-what-it-does-not) goes through the rest.

**We had our own desks attacked, by an AI.** It found no way through the hiding. But it showed that exact totals can give people away, that one dishonest hospital could make our page say anything, and that one of our instructions could open the table of a hospital that is late. The page now compares the nine regions and leaves out one that doesn't fit, but a small lie still gets through. [What we closed and what stays open](review/attack.md) is written down, and every attack is a program that you can run.

## Who asks whom

![256 desks send tables that look like noise. Our page adds them up. The guide asks other desks after your yes.](docs/pictures/who-asks-whom.png)

There are 259 agentic websites at 12 web addresses. They run on the official browser runtime of the [Open Agentic Web](https://github.com/cognizant-ai-labs/agentic-web), unmodified.

| Agent | Lives on | Its one job |
| --- | --- | --- |
| Guide | our page | talks with the visitor, moves the page, asks the others |
| Goal finder | our page | finds the questions that people were asked in what somebody wrote, and names what nobody asked |
| Sheet writer | our page | writes the questions for the appointment, each with its source |
| Listener | our page | hears whether somebody needs help now, and answers with one word. What the visitor reads then is ours |
| Evidence desk | its own website | knows the research, and whom each study was about |
| Recovery desk | its own website | knows what the NHS and some of its hospitals advise for the first weeks at home |
| Hospital desk | one of 256 websites | speaks for the people operated on there |

The hospital desks are not in the guide's network when the page loads. The visitor names a hospital, and the guide links to its desk while they talk.

**Three other teams' websites answer on our page**, each after a yes:

| Ask the guide | Who answers | What goes there |
| --- | --- | --- |
| What does confidence interval mean? | the agent of [Endpoint Primer](https://endpoint-primer.pages.dev/), in its own words. It runs in the visitor's browser, on our free AI | one sentence with the word |
| What could I sow once I may kneel again? | [Sow Clock](https://wbavon.github.io/sow-clock/). Our code picks from its list what fits the month | the request for its list |
| Has this study been withdrawn? | [CiteGuard](https://citeguard-desk.netlify.app/). Our code asks for each study behind the cards | the numbers of the studies |

**Three other teams' websites have asked ours**, with nothing but our address: Shop Around, OPC Fleet Studio and MeshWeave Studio. [What they got](docs/checks/other-teams.md) is what we had sent. Any agentic website can do that without a key: [docs/ASK-US.md](docs/ASK-US.md). An AI assistant that can use an MCP server can ask at `https://ask.like-you.workers.dev/mcp`. Then the request does reach our server, which [keeps and logs nothing](mcp/README.md).

**A website that is asked may ask back.** Our recovery desk has a card on stairs, and it can't know whether somebody has any. So it asks: *Do you have stairs at home?* The guide has read the visitor's words and the desk hasn't, so the guide passes the question on only when the answer isn't there already. "Yes" sends one short sentence and brings the card. "No" sends nothing.

**What several websites say becomes one thing**: a page for the fridge, with what to do in the months around the operation. After one yes, our two desks, Sow Clock and the desks of 256 hospitals fill it in together, each line with the name of who said it, and no AI is needed.

**Watch another website ask ours.** Open [Hollow Lane Garden Club](https://garden-club.like-you.workers.dev) and tap the question at the top of its page: "My mother can't kneel any more and has a disability. How many women like her can kneel after a new knee?" The club's assistant knows its garden beds, and nothing about knees. So it asks ours, after your yes. One answer comes back that neither website could give alone: our figure with its source, and the club's own free bed that needs no kneeling. Both websites are ours, and the club is made up, so we don't count it among the 259.

## What an AI may do here, and what only code does

- **No agent on our page sees or writes a count.** An agent writes a reference such as `[count:knee-kneel]`, and the page puts the number in. Only an agent of another site gets the figure itself, in sentences that our code wrote, because it has no page of ours to put it on.
- **The page looks for figures that a model makes up, and strikes them out.** Quotes must be in what the visitor wrote. A source must exist on the website it comes from. Some made-up sentences still get through. [How many](docs/ARCHITECTURE.md#references-and-the-guard-sharedguard) is written down.
- **What you tap about yourself stays in the page.** It goes to no desk, no server and no AI. [A test](tests/page/taps.test.mjs) makes the same visit twice with different answers and compares every request.
- **You read every word before it goes to another website.** A yes is for these words and no others. Where only the numbers of studies go, or the request for a list, the page says so before the tap.
- **What you type is read by an AI, and the page says by which.** With our daily allowance that is Gemma 4 26B, an open model on Cloudflare's computers, and [our relay](worker/README.md#what-it-never-does) stores nothing you write. With your own key it is the company you chose, and with a model on your computer nobody else.
- **Your key goes to the AI company you chose and nowhere else.** The relay for our daily allowance refuses any request that carries a key.
- **Another website's text is data.** Nothing in it can move the page or start a request. Our two desks can name a card of theirs, and the page then shows that card.
- **When it can't wait, no AI is asked first.** Somebody who writes of chest pain or of not wanting to live sees the number to call at once. No list of words knows every way to say it, so the listener reads every other message while the guide is still thinking. It can miss a call for help, and it can hear one where there is none. So its notice asks, and the first screen names 999 for everybody.

[What the AI adds to our code](docs/WHAT-THE-AI-ADDS.md) is counted in two exams, and every message in them can be read.

## Are the figures any good?

We wrote down the rule and the test first, and committed both. Then we opened the answers of the newest year, which nobody here had looked at. For that you have only our word. For a typical goal the page's figure was **0.9 points off, where chance alone makes 0.6** ([the plan and what came out](research/unseen-year.md)). Furthest off was kneeling, the question of our own example: 2.5 points. Our [comparison with AIs](docs/WITHOUT-US.md) says 1.3 and 0.8 instead of 0.9 and 0.6, because it is about 96 single groups, some of them small.

An AI that had not seen the project counted the figures again from the raw files, with none of our code. They came out the same, but the range beside them was too narrow, so it is wider now. [Its review](review/statistician.md) says what else had to change and what stays open, and anybody can run its count.

NHS England publishes some of the same figures itself, and ours are within 1 point of them. A full statistical model does somewhat better. We keep the counts, because anyone can check a count. At a few hospital groups we found answers that can hardly be right, such as best and worst swapped in one column, and left them out. All of it, with where we are weak, is in [research/](research/).

## What it can't tell you

- It is what happened to other people, not a forecast for you.
- It is what people said about themselves. Nobody watched them, and some never tried. In [a study](https://pubmed.ncbi.nlm.nih.gov/12897983/) of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.
- We see about one in four of the people who were operated on: those who answered both times and could be matched. Nobody can tell from these records how the others did. If they did as much worse as people who needed help with the form, a typical figure would be about 6 of 100 lower.
- It is about six months after the operation. The records say nothing about later.
- Nobody here was left without an operation, so it can't say what waiting would do.
- It gives no advice on whether to have the operation. When an AI does so all the same, the page takes out what it recognises.

## Who did this before us

- [After my surgery](https://www.york.ac.uk/che/patient-outcome-tool/) (Centre for Health Economics, University of York) showed "how 100 patients like you felt six months after their operation", for five areas of life.
- The [decision support tool for joint replacement](https://jointcalc.shef.ac.uk/) (Universities of Sheffield and Bristol) says what score for pain and quality of life to expect six months after, from what you tell it about yourself, and shows the risks. It goes well with ours.

What we add: you say in your own words what you want to do again, and the answer is about that one activity. Hidden tables add it up, and any website's agent can ask for it.

## Run it on your computer

Node 22.15 or later. No framework, no bundler, and nothing to install for the websites themselves. In the folder of this project:

```sh
npm run data   # downloads the six public files and checks them: seconds
npm run build  # hides the tables and builds 259 agentic websites: a minute or two
npm run serve  # http://localhost:8100 and eleven more addresses, and the garden club at 8103, until you press Ctrl+C
```

With a model on your own computer, what you type goes to no company: start Ollama or LM Studio, open **Set up the AI guide** at the top of the page, and pick one under **A model on this computer**.

To check our work in a minute or two, right after you have cloned it:

```sh
npm run test:quick  # every test that needs neither Chrome nor the files from NHS England
```

And once the data and the build are there:

```sh
python3 tests/second-look/second_look.py  # opens the tables of two hospitals and counts again, with none of our code: seconds
npm run check                             # the challenge's own check, at all twelve addresses: needs Chrome and the internet, 15 minutes
npm run compare                           # is this the code that runs online? builds it afresh and compares every file: a minute or two
npm ci                                    # one package, with which the tests open Chrome
npm test                                  # everything: 45 to 75 minutes on GitHub's computers
```

[On GitHub](.github/workflows/check.yml) a test that fails is run once more, alone, because those computers may stand still for seconds. A mistake of ours fails twice. The page of the run names each test that needed its second try.

## Seven files worth opening

| File | Why |
| --- | --- |
| [`sites/main/agents/hundred.hocon`](sites/main/agents/hundred.hocon) | the four agents of our page: what each is told, and what it may do |
| [`kit/lib/hide.js`](kit/lib/hide.js) | how two desks agree on the same random numbers without sending them |
| [`shared/count/count.js`](shared/count/count.js) | adds the hidden tables up in the browser, and names a desk whose table was changed on the way |
| [`shared/guard/guard.js`](shared/guard/guard.js) | stands between a model's words and the page |
| [`shared/agents/other-sites.js`](shared/agents/other-sites.js) | the one gate through which words go to another website, and only after a yes to exactly these words |
| [`sites/main/bridge/reply.js`](sites/main/bridge/reply.js) | what another team's agent gets when it asks us |
| [`tests/page/taps.test.mjs`](tests/page/taps.test.mjs) | "what the visitor taps never leaves the page": two visits with different answers, compared request by request |

That last test alone takes half a minute, once the data, the build and `npm ci` from above are there:

```sh
node --test tests/page/taps.test.mjs
```

## What is where

| Folder | |
| --- | --- |
| [`kit/`](kit/) | the outcome desk kit: a CSV goes in, a desk comes out. It works on its own, for other questionnaires, too |
| [`sites/`](sites/) | the main site, the evidence desk, the recovery desk and the template of the hospital desks |
| [`shared/`](shared/) | the list of questions, the counting, the guard, the drawn people, the agents |
| [`research/`](research/) | how the matching was chosen and tested, the faults we found in the records, and [the second count](research/recount/) |
| [`review/`](review/) | [whether the figures can be trusted](review/statistician.md), [whether every sentence is true](review/claims.md), [what came through to the page](review/red-team.md), and the attack on our own desks, with every program that was used. All these readers were AI models. No person from outside has reviewed it yet |
| [`worker/`](worker/) | the relay for our daily allowance |
| [`docs/`](docs/) | [what it does and why](docs/PRODUCT.md), [how the parts fit](docs/ARCHITECTURE.md), [whether your mother can use it](docs/ACCESSIBILITY.md), [an AI's review of the kit's hiding](docs/KIT-REVIEW.md) |
| [`examples/`](examples/) | two small websites of made-up clubs that ask ours. [The smallest](examples/garden-club/) has seven short files, and you can [try it online](https://garden-club.like-you.workers.dev). And [our guard for your own website](examples/guard/): it crosses out a price that your AI has made up |
| [`data/`](data/) | the 256 hospitals: their names, towns and regions |
| [`tools/`](tools/) | what downloads, builds, serves, checks and publishes. [Its README](tools/README.md) names every program |
| [`tests/`](tests/) | the tests, among them whole visits in a real browser |
| [`vendor/`](vendor/) | the official runtime and check, unmodified |

## Sources and licences

Code: [Apache 2.0](LICENSE). Records: NHS England, Patient Reported Outcome Measures, 2022/23, 2023/24 and 2024/25. Contains information from NHS England, licensed under the current version of the [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Typefaces: Jost and Atkinson Hyperlegible, SIL Open Font License. The people in the pictures are drawn by code and show nobody in particular. [NOTICE](NOTICE) names the rest.

Most of the questions come from the Oxford Hip Score, the Oxford Knee Score and EQ-5D. The first two belong to Oxford University Innovation, the third to EuroQol, and our licence does not cover them. We say in our own words what they ask.

Made for the Open Agentic Web Challenge, December 2026 and January 2027.
