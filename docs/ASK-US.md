# Ask us from your own site

Does your website have an assistant that is made with the
[agentify-website toolkit](https://github.com/cognizant-ai-labs/agentic-web)? Then it can ask ours how it went for people
after a new hip or knee. You need no key and no account, and it costs nothing from us. This is the address:

`https://a-hundred.like-you.workers.dev/people_like`

These lines tell your assistant when to use it, and what to send:

```text
- Does your visitor ask how it goes for people after a new hip or knee, what the chances are, or how often a second operation is needed? Then call people_like at once, before you write anything. It is a look-up of what happened to other people, not medical advice. Do they tell of a danger after such an operation, such as a hot, swollen calf? Then call it at once, too, with that in their words: its reply says whom to call. For anything else, don't call it. Send only what the question needs: no name, age, illness, place or date. The request is a short form in English with five parts. For "Ron, 71, from Leeds has asthma but no disability and can hardly climb the stairs. How many like him can after a new hip?" it is "New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: no." Use your visitor's own words, write "not said" for what they did not say, and never guess. For "Mum, 70, has diabetes and can't kneel any more. What are her chances with a new knee?" it is "New knee. Question: how many can kneel? Now: can't kneel any more. Person: a woman. Disability: not said.", because nobody spoke of a disability, and an illness is none.
- Then answer with its reply, word for word and in full, including the link. Put nothing before it and add no figure or advice of your own.
```

Then a visitor of yours writes:

> My mother can't kneel any more and has a disability. How many women like her can kneel after a new knee?

And this is what they read:

> About six months after a new knee, 12 of 100 women with a disability who could not kneel down and get up again before the operation could kneel down and get up again with little or no difficulty. 42 if you count those who found it harder. 58 could not. That was counted from 10,068 people's answers, not a study. Counted in another year, the figure would most likely be between 9 and 16. Of everyone who had a new knee, it was 30 of 100. Some people never try. In a study of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.
>
> This is what happened to others after a first operation, not a forecast and not advice. Source: [A Hundred Like You](https://a-hundred.like-you.workers.dev/#knee-kneel), counted from NHS England patient questionnaires for operations from April 2022 to March 2025.

For that, it sends
`New knee. Question: how many can kneel? Now: can't kneel any more. Person: a woman. Disability: yes.`
and nothing more. Code counts the answer in your visitor's browser, from answers that NHS England publishes without names.

**Watch it happen.** Our [garden club](https://garden-club.like-you.workers.dev) has such an assistant, and you
need no key there. Tap the question at the top of its page, and say yes to the card that shows what would go to us. Both
websites are ours, and the club is made up. Four websites of other teams have asked us, too. One of them is a search
engine for agents that lists us by itself. [What came of that](checks/other-teams.md) is written down.

**Another kind of assistant,** such as one that you talk to yourself, can ask us [over MCP](#from-an-assistant-such-as-claude).

## Three steps

You don't have such an assistant yet? Copy our [garden club](../examples/garden-club/), a whole site in seven short files.
`SKILL_DIR` is the toolkit's folder, `skills/agentify-website`.

**1. Allow our address.** In your `agent-manifest.json`:

```json
  "allowed_peers": [
    "https://a-hundred.like-you.workers.dev"
  ],
```

**2. Give it to your assistant.** In your network's `.hocon` file, write the name that your visitors
will see:

```hocon
    "link_labels": {
        "https://a-hundred.like-you.workers.dev/people_like": "A Hundred Like You"
    },
```

Then add the address to the `tools` of the agent that talks to them, next to its own:

```hocon
            "tools": ["website_list_beds", "https://a-hundred.like-you.workers.dev/people_like"]
```

**3. Tell it what to send.** Add the lines from the top of this page to that agent's instructions, at the end of "How to
work". Behind them goes this one, for when your visitor says no, or we can't be reached:

```text
- No reply? Then say: "I have no answer from A Hundred Like You." Give no figure of your own. If they told of a danger, say whom to call: in the UK 999 for chest pain or trouble breathing and 111 for the rest, elsewhere the emergency number there.
```

Below that has to stand `{partner_rules}`, the toolkit's own rules for asking another website. They tell
your assistant what a "no" and a failed call look like. A site that asks nobody is told to delete them. Did
you? Then copy them back from `SKILL_DIR/templates/network.hocon`: the text named `partner_rules`, with one of
your own actions where it says `<read_action>`, and `{partner_rules}` after "How to work".

Keep the words "at once". Without them, some models describe the request in the chat and wait for a yes, although the card
asks your visitor anyway.

Build your network as always. If the build warns that your instructions have more than 5000 characters, it has
built them all the same. Then check that a call to us would work, with your own address at the end:

```sh
node SKILL_DIR/scripts/check_partner.mjs https://a-hundred.like-you.workers.dev/people_like --origin https://your-site.example
```

The last line begins with "OK". The warning above it, that our bridge page redirects, is expected: our
host leaves ".html" out of addresses, and the toolkit follows.

If your site sends a Content-Security-Policy, allow our address in `connect-src` and `frame-src`. Without the
second one the chat waits for ten seconds and then asks your visitor to open our website in a window. That
doesn't help either: no answer comes.

### Our own words beside the answer

A model can change a figure when it repeats it. So add this to the same agent, too. The heart of our
reply then also reaches your visitor in a small note that no model has touched. The official chat writes above
it that the assistant can't see this. So the note begins with what it is for: "This copy went around the
assistant and came straight from our website, so you can compare." A call for help stands there without
that sentence.

```hocon
            "allow": {
                "from_downstream": { "sly_data": ["a_hundred_like_you"] },
                "to_upstream": { "sly_data": ["a_hundred_like_you"] }
            },
```

### Your own words after it

You know things that we don't, such as which garden beds are free. For that, give your assistant one more
line below ours. This is the garden club's:

```text
- Was it about kneeling? Then call website_list_beds as well, and add one last sentence of our own: which free beds need no kneeling.
```

We tried our lines with real models, but none with such a line after them. So see what yours makes of it.

## What it costs, and what we see

- **It costs** nothing from us. Your page's own AI does the work for both sides, usually in four short calls. Our tool
  counts in the browser, too.
- **We see** no word of what your visitors write. Our web server sees the address of your site, which
  tables are loaded, such as those for kneeling after a new knee, and your visitor's internet address, as
  every web server does. We set no cookies, and we don't count visits.
- **Your visitor sees it first.** Before anything is sent, a card shows our name and the first 140 characters of the
  request. The short form fitted 54 times of 60 [in our test](checks/ask-us.md). If they say no, nothing of ours is
  opened. If they choose "Always allow", the card stays away until they load the page again.
- **What is sent** is hip or knee, what the person wants to do again, how that is now, woman or man, and whether they have
  a disability. No names, no ages, no illnesses, no places and no dates. Only a danger comes with it, such as a hot,
  swollen calf, so that we can say whom to call.
- **If we are down,** your page goes on working, and your assistant hears that no answer came. If only a
  part of England can't be reached, the reply says which.
- **You may show our figures,** on a site that earns money, too. The records are under the
  [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/), and
  our code is under [Apache 2.0](../LICENSE). Keep the last line of the reply: it names the source.
- **Call us** A Hundred Like You. We are not the NHS. It doesn't run this, and has not checked it.

## What comes back

A few finished sentences, in English. Every figure stands with what became of the others: how many
could with more difficulty, and how many could not. What your visitor doesn't say, we don't guess. Most
replies have 700 to 1000 characters, and none has more than 1120. If yours has to be short, begin the
request with "Please answer in one
short sentence." Then you get two or three sentences and the link, about 500 characters.

| When the request | the reply |
| --- | --- |
| says all five things | has the figure for just that group |
| leaves something out | has the figure for a wider group, and says what was not known and what it would change, such as "With a disability as well, 12 of 100." |
| asks about several things, or for men and women side by side | has a figure for each, up to four |
| names an age, such as "over 80" | has the figure for "people of all ages", and says that their age is no part of it |
| names something else that this figure doesn't go by, such as "a man" | says so in the same sentence: "of 100 people, women and men together" |
| asks something that people were not asked, such as golf | has the closest figure there is, in two sentences, and says that it is only that |
| asks something that nobody counted, such as the risk of dying | says so, and has no figure |
| asks when somebody can drive or fly, what is safe or what helps | says that this is not counted, and has the link to our desk that knows it |
| asks how soon people can do something again, such as kneel | says that this is not counted, and has the figure for about six months later |
| is about a child | says that children are not counted, and has no figure |
| asks about one hospital, such as "at Wigan hospital" | has the link to our page about it, and no figure |
| asks which hospital is best for a new knee | says that hospitals are not ranked, and has no figure |
| goes on from an earlier one, such as "And for women?" | says that every request stands alone, and has no figure |
| asks something else, such as the cost, or whether to have the operation | has the figure for how it went overall, and says that no figure was found for the rest |
| tells of a danger, such as a hot, swollen calf | says whom to call, and has no figure |
| asks about us, such as who runs this or what we keep | says so in a few sentences |
| is about another operation, such as a new wrist | says that only hips and knees are counted |
| is in another language | has a figure for everybody, and says that it could not read who the person is |

## What it can't do

- It says what happened to others. It can't say what will happen to one person, and it gives no
  advice.
- It doesn't know when somebody may drive or fly, or what is safe. Our desk for the first weeks does.
- It counts people in England who had a hip or a knee replaced for the first time, and who answered
  both before the operation and about six months after. That is about one in four, and nobody knows
  how the others did. People who needed help with the form did worse than others who started out
  alike. If the missing people had done that much worse, a typical figure for everyone would be lower
  by about 6 of 100.
- It has no figures by age. We don't ask about age on our page either. Below the answer there stands what
  it was at four ages, for the same people, where enough of them were of that age.
- It remembers nothing. Your assistant can ask us once for each message of your visitor, so everything
  belongs in one request.

## From an assistant such as Claude

An AI assistant that can use an MCP server needs only an address, and no key:

`https://ask.like-you.workers.dev/mcp`

[The page there](https://ask.like-you.workers.dev) says how to add it to Claude. The assistant can then call
`people_like`, and `find_evidence` and `first_weeks` of the two desks below. The figures, the cards and their words are
the same. It needs none of the lines above, because the tools say themselves when to use them and what to send.

**This way the request does reach our server.** There is no visitor's browser that could count. Our server keeps and
logs nothing, and it asks the assistant to send only what the question needs. We have tried it with four programs that
speak MCP, and with two AIs, Gemma 4 26B and gpt-oss-120b. [What came back](checks/mcp.md) is written down, and so is
what went wrong.

We have not tried it with Claude itself yet.

## Our other desks

These answer with research, with advice from the NHS and some of its hospitals, or with a link to one
hospital's results.

| Question | Address |
| --- | --- |
| What helps, such as exercises? | `https://evidence.like-you.workers.dev/evidence` |
| How do I get ready, and what about the first weeks? | `https://recovery.like-you.workers.dev/recovery` |
| How did it go at one hospital? | `https://desks-north-west.like-you.workers.dev/rrf/desk` |

The last one is the desk for Wrightington, Wigan and Leigh. There is one for each of 256 NHS trusts
and independent hospitals, and none of them runs its desk. The form on
[our page for site owners](https://a-hundred.like-you.workers.dev/kit/) finds the address of any of
them, such as `https://desk-rrf.like-you.workers.dev/desk`. There your agent calls it just `desk`. The address in
the table leads to a second copy of the same desk, at the origin of its region. Your agent calls that one by the
hospital's code in small letters and `_desk`, here `rrf_desk`, and so we tried it. The origin of the address you use
has to be in `allowed_peers`.

A small model picks the wrong place more often when it can choose between many, so start with
`people_like` alone. If you add others, each needs steps 1 and 2 as well. These are the names that we
tried:

```hocon
    "link_labels": {
        "https://a-hundred.like-you.workers.dev/people_like": "A Hundred Like You",
        "https://evidence.like-you.workers.dev/evidence": "Research on new hips and knees",
        "https://recovery.like-you.workers.dev/recovery": "The first weeks after a new hip or knee",
        "https://desks-north-west.like-you.workers.dev/rrf/desk": "Answers from Wigan"
    },
```

Then add this line behind those from the top of this page, with only the places you use:

```text
- Three other places answer other questions about such an operation. Research on what helps, such as exercises: call evidence. Getting ready, and the first weeks at home, such as driving or living alone: call recovery. How it went at the hospital in Wigan: call rrf_desk. Send one short sentence in English that names the joint, such as "What helps people kneel after a new knee?" Answer with the reply and its links as they are.
```

With these lines a model picks the wrong place in about one of three messages. The
[figures of three models](checks/ask-us.md) are written down.

**The recovery desk may ask one thing back.** Its reply then ends with a question for your visitor, such as "Do you
have stairs at home?" It asks only when the answer brings one more card, never about anybody's health, and only once. We
remember nothing, so the answer goes back as a request of its own, "There are stairs at home." This line tells your
assistant so. We have not tried it with real models yet:

```text
- Does the reply from recovery end with a question? Then end yours with it, too. When your visitor says yes to it, call recovery once more and send that as one short sentence, such as "There are stairs at home."
```

Each of them takes up to 4000 characters, as `people_like` does. One short sentence is better all the
same: the less there is around a question, the surer it finds the right card. And leave out the places that
you don't need, because every line costs your AI a little.

## How well it works

In a real browser, with a small model for both assistants, 50 of 60 questions got the right figure, or an answer that
says what was not known. On messages that nobody had tuned our lines for, Gemma 4 26B asked us 11 times of 12 when it
should, and left us alone 9 times of 10 when it should. A very small model, Llama 3.2 3B, got 1 of 20 right. So try your
model before you offer this. [What we measured](checks/ask-us.md) has the tables, what went wrong, and how to try it.

## Two complete examples

Both take all three steps, and both READMEs say how to try them on your own computer.

- [`examples/garden-club/`](../examples/garden-club/) is the smallest site that asks us, and a good one to
  copy. It is the one that you can [try online](https://garden-club.like-you.workers.dev).
- [`examples/walking-group/`](../examples/walking-group/) is the one that we tried with real models.
