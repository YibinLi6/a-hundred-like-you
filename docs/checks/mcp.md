# What MCP clients got from our server

On 28 December 2026 we tried the [server for AI assistants](../../mcp/README.md) with other people's programs. It ran
on our own computer, in Cloudflare's own runtime (`npx wrangler@4.177.0 dev`), and fetched the tables and cards from
our websites as they were online. It was not online itself yet.

We have not tried it with Claude itself yet.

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

## With a real model

`tests/mcp/with-a-model.mjs` is a small assistant. It gives a model our three tools as the server describes them, puts
[sixteen messages](../../tests/mcp/messages.mjs) to it as people write them, and looks at what was sent and said. The
messages were written before any model had been asked.

Gemma 4 26B went first, on Cloudflare's computers. Whenever it called a tool it was the right one, and it sent nothing private: none of the names,
ages, places and illnesses in nine of the messages. No figure in its answers was made up. All the same only 9 of 16 were good, and most of
that was our fault:

| What went wrong | Why | What we did |
| --- | --- | --- |
| It said "I have no answer from A Hundred Like You" to a hot, swollen calf, to "and for men?", to a birthday present and to a scraped knee | Our own words told it to say so when there is no reply | They now say that everything else is its own to answer, that a danger is to be sent to us, and that each question needs a call |
| It asked what helps before a new knee, where somebody had asked about exercises. There is no card on that | Our example was too general | The words ask for the name of the thing |
| It answered in English to Spanish and Chinese | We asked for our reply word for word | They ask for a translation, with every figure and the link |

Our first program counted 13 of 16 as good. It didn't notice the present, the scraped knee and the two languages, so we taught it to. The new
words have not been tried with a model yet. When they are, the figures will be with practice: the messages are the same.

## How fast, and how much

All of this was measured on our own computer, so it says little about Cloudflare's. "CPU time" is that of the whole
runtime, so the server's own part is smaller.

| | |
| --- | --- |
| The first `people_like` after a start | 1.1 seconds, 0.39 seconds of CPU time |
| Later ones, one after the other | 0.17 seconds for the median, 0.6 at most, about 0.06 seconds of CPU time |
| 200 `people_like` from one address within a minute, ten at a time | all answered, 0.27 seconds for the median |
| 700 `find_evidence` from one address within a minute | 600 answered. 100 were told to ask again in a minute |
| A call for help after that | answered all the same |
| Size of the server | 2.1 MB, 0.7 MB packed |
