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
