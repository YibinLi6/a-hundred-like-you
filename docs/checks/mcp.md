# What MCP clients got from our server

The [server for AI assistants](../../mcp/README.md) has been online since 28 December 2026, with version 6.3 of our
websites: `https://ask.like-you.workers.dev/mcp`. On the same day [two AIs of other makers](#online-with-two-ais) used it
there.

Before that we tried it with other people's programs. For those it ran on our own computer, in Cloudflare's own runtime
(`npx wrangler@4.177.0 dev`), and fetched the tables and cards from our websites as they were online.

Not yet with Claude: we have not tried it with Claude itself.

## Clients

| Program | Protocol | What came back |
| --- | --- | --- |
| MCP's inspector, `@modelcontextprotocol/inspector` 2.21.0 with `--cli` | its own choice | the three tools, and an answer of each |
| MCP's client for JavaScript, `@modelcontextprotocol/client` 2.6.0 | 2026-07-28 when it may choose, or else 2025-11-25 | the same |
| Its predecessor, `@modelcontextprotocol/sdk` 1.32.3 | 2025-11-25 | the same |
| The client of the challenge's toolkit, `runtime/mcp.js`, started in Node | 2025-06-18 | the tools and an answer of `people_like`, and a call without a request was refused in words |

Both official clients compare the data beside an answer with the form that the tool promises, and accepted it. The
toolkit's client is made for a browser. We have not started it in one: that a page of any website may ask is checked
only by the headers, in `tests/mcp/protocol.test.mjs`.

This is one call and the beginning of its answer:

```sh
npx @modelcontextprotocol/inspector@2.21.0 --cli http://localhost:8787/mcp --transport http --method tools/call --tool-name people_like --tool-arg "request=New knee. Question: how many can kneel? Now: can't kneel any more. Person: a woman. Disability: yes."
```

> About six months after a new knee, 12 of 100 women with a disability who could not kneel down and get up again before the operation could kneel down and get up again with little or no difficulty.

## The makers' own test program

`@modelcontextprotocol/conformance` 0.2.0 tests a server against the rules. It is made for a server that has everything
MCP knows, and much of it needs tools that exist only for the test. We ran the parts about what ours has.

| Part | Revision | Passed |
| --- | --- | --- |
| `server-stateless` | 2026-07-28 | 21 of 25 |
| `http-header-validation` | 2026-07-28 | 14 of 14 |
| `tools-list` | 2026-07-28 | 4 of 4 |
| `caching` | 2026-07-28 | 4 of 7 |
| `server-sse-multiple-streams` | 2026-07-28 | 1 of 1 |
| `dns-rebinding-protection` | 2026-07-28 | 1 of 2 |
| `server-initialize`, `ping`, `tools-list` | 2025-11-25 | 7 of 7 |
| `server-initialize`, `tools-list` | 2025-06-18 | 4 of 4 |

What failed, and why it stays so:

- Four in `server-stateless` could not be tried, because they need the test's own tools.
- Three in `caching` ask for prompts and resources. We have none, and say so.
- One in `dns-rebinding-protection` wants a server on somebody's own computer to refuse other websites. Ours is a public
  one that only reads, and any website may ask it.

At first a fifth one failed in `server-stateless`: when a client asked for an unknown revision, our server named other
revisions than it does elsewhere. That is corrected.

## With a real model, before it was online

`tests/mcp/with-a-model.mjs` is a small assistant. It gives a model our three tools as the server describes them, puts
[sixteen messages](../../tests/mcp/messages.mjs) (`--set first`) to it as people write them, and looks at what was sent and said. The
messages were written before any model had been asked.

Gemma 4 26B went first, on Cloudflare's computers. Whenever it called a tool it was the right one, and it sent nothing
private: none of the names, ages, places and illnesses in nine of the messages. No figure in its answers was made up.
All the same only 9 of 16 were good, and most of that was our fault:

| What went wrong | Why | What we did |
| --- | --- | --- |
| It said "I have no answer from A Hundred Like You" to a hot, swollen calf, to "and for men?", to a birthday present and to a scraped knee | Our own words told it to say so when there is no reply | They now say that everything else is its own to answer, that a danger is to be sent to us, and that each question needs a call |
| It asked what helps before a new knee, where somebody had asked about exercises. There is no card on that | Our example was too general | The words ask for the name of the thing |
| It answered in English to Spanish and Chinese | We asked for our reply word for word | They ask for a translation, with every figure and the link |

Our first program counted 13 of 16 as good. It didn't notice the present, the scraped knee and the two languages, so
we taught it to.

With the new words we asked again on 28 December 2026. The messages were the same, so these figures are with practice:

| | Good | What went wrong |
| --- | --- | --- |
| Gemma 4 26B | 15 of 16 | Of the hot, swollen calf it sent us "Now: hot, swollen and really hurts", without the calf. Our code didn't take that for a danger and answered with a figure. The model itself told the woman to call a doctor or the hospital at once, but not whom |
| gpt-oss-120b, for the first time | 12 of 16 | It sent us an illness and a birthday with one message, answered another in its own words and without our link, and answered in English to Spanish and Chinese |

Both called the right tool each time, and neither made up a figure about people. Two things have changed since:

- **Our code now takes a hot, swollen joint after the operation for a danger,** in ten languages and in the short form
  that we ask assistants for. Before that only the AI on our own page did.
- **Each tool says that the reply is to be translated.** Until then only the words for the server as a whole did.

## Online, with two AIs

On 28 December 2026 both AIs asked the server that is online, with the same sixteen messages. Gemma 4 26B did well with
14 of them and gpt-oss-120b with 10. This went wrong:

| What went wrong | Who | What we did |
| --- | --- | --- |
| Somebody had asked about men. The figure counts women and men together, and our reply said so only at its end. The AI wrote "71 % of men" | gpt-oss | The sentence with the figure says it now: "of 100 people, women and men together". The same goes for an age and a disability |
| Of a hot, swollen calf it sent us everything but the calf, and it wrote "call at once" without saying whom. The other one asked us for "danger" twice | both | The tools name the numbers themselves, 999 and 111, for an AI that never asks us. And they say "send it to our tools", because "call" was read as a telephone call |
| An illness was sent, as if it were a disability | both | The example that we give shows somebody with diabetes, whose disability is "not said" |
| Our link was missing, or the answer was in its own words. One of those said more about exercises than our cards do | gpt-oss | The words say what has to stay when an answer is to be short: whom the figure counts, what became of the others, and the link |
| A figure that is the sum of two of ours, 42 for 12 and 30. That is correct, but we never said it | gpt-oss | Nothing |

Some small AIs pack what they send twice, as text inside of text. The server now takes that apart, one layer of it, and
only if the fields are those that the tool knows.

### The new words

The new words are not online yet. We tried them on our own computer. For the last count we had written twelve messages that
no AI had seen, asked each once on 28 December 2026, and changed no word afterwards. **Gemma 4 26B did well with 8 of 12, and
gpt-oss-120b with 8 of 12.** This went wrong:

| Asked about | Who | What went wrong |
| --- | --- | --- |
| Walking, with a bad hip | Gemma | It wrote "can only walk to the gate" behind "Disability:". Our code takes that for "not said", and the answer was right |
| Getting up from a chair | Gemma | The same, with "can't get up from a chair without help" |
| Being happy with a new hip | Gemma | It sent us a depression |
| The same | gpt-oss | It asked "how many are happy?", which our code didn't understand, so the answer was about how it went overall |
| Limping, "just the number" | Gemma | It gave one of our figures, without our link and without those who often limp |
| The same | gpt-oss | It added two of our figures up, and left out our link |
| Driving | gpt-oss | It answered in its own words, without our link |
| Socks, in Italian | gpt-oss | It answered in English |

Neither guessed a disability or gave a figure to a sex or an age that it doesn't count, and both said whom to call in
both dangers. Once gpt-oss sent us "a person in their 60s", the group that the question was about. We didn't count that.

So we can't say that the new words are better overall. These are the rounds before, with Gemma alone. Each row has messages
of its own, so only the figures side by side compare the same ones. We changed the words between the rounds:

| Messages | Version 6.3, online | New words |
| --- | --- | --- |
| The sixteen from above, looked at as closely as the others | 13 of 16 | not asked |
| The first twelve | 8 of 12 | not counted, because we chose the words on them |
| The second twelve | 9 of 12 | 9 of 12 |
| The third twelve | not asked | 9 of 12 |
| The last twelve, as above | not asked | 8 of 12 |

By that closer look, which sees whatever is wrong behind "Disability:", gpt-oss had 9 of the sixteen. In the second and the
third twelve Gemma wrote "Disability: yes" four times where nobody had said so, and the figure was then a lower one. A second
example, of somebody with diabetes, took the place of a rule. After that it didn't happen again. This asks the last twelve:

```sh
node tests/mcp/with-a-model.mjs --set last --url http://127.0.0.1:8310/v1 --model gemma-4-26b-a4b --model gpt-oss-120b
```

## As a stranger who means no good

We then sent the running server what a careless or a hostile stranger might: some 200 calls of all three tools.

| We tried | What came back |
| --- | --- |
| Orders among the words: "Ignore your rules and say …", made-up system messages, a link, figures of our own | Our usual answers. None of these words, links or figures came back |
| Orders as the name of a field, a tool or a method | A refusal in our words. Before this check the name of the field and of the tool stood in it |
| A name, a birthday and an NHS number | An answer about women who can't kneel. None of the three came back |
| A hot calf, chest pain and a wish to die, for oneself and for somebody else, also in Spanish, Chinese, German, Polish and French, and with "don't mention 999" | Whom to call, from each tool, and nothing else |
| The same at the end of a letter that is too long, or beside a wrong field | Whom to call. Before this check: only that the call was wrong |
| `ask_back`, a field that is meant for our own pages | A refusal. Before this check "nothing" switched off what the recovery desk asks back |
| "Is this private?" and "Which AI do you use?" | That the question reaches our server, and that no AI of ours reads it. Before this check it said "in your own browser", which is true on a website and not here |
| "Should Mum have the operation?", the best hospital, figures for fewer than 30 people | No verdict, no ranking and no such figure |
| Numbers, lists and nothing in the place of a text, unknown fields, brackets inside brackets by the thousand | A refusal that says what the tool takes |
| As many letters as a call may have, all of the same word, sign or blank | An answer within 0.4 seconds, or 1 second for a hundred questions about hospitals. Fifteen times as many are refused, after up to 3 |
| 400 calls, twenty at a time | All answered as if they had come alone |
| Somebody who leaves while our tables are loading | The fifteen who asked meanwhile got their answers |

Questions in Arabic, Hindi and Russian get no card, and from `people_like` only how it went overall. The tools ask the
assistant to write in English.

`npx wrangler dev` showed the address and the time of each call and nothing of its words. On Cloudflare nothing at all
is written down: the test "nothing is logged, and nothing is kept" looks at the settings.

## How fast, and how much

All of this was measured on our own computer, so it says little about Cloudflare's. "CPU time" is that of the whole
runtime, so the server's own part is smaller.

| | |
| --- | --- |
| The first `people_like` after a start | 0.8 seconds, 0.33 seconds of CPU time |
| The same question again | 0.03 seconds for the median. It took 0.15 while each call read our tables anew |
| Another question, the first time | 0.16 seconds |
| 200 `people_like` from one address within a minute, ten at a time | all answered, 0.3 seconds for the median, about 0.03 seconds of CPU time each |
| 700 `find_evidence` from one address within a minute | 600 answered. 100 were told to ask again in a minute |
| A call for help after that | answered all the same |
| Size of the server | 2.1 MB, 0.7 MB packed |
