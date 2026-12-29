# Our answers for AI assistants

A small Cloudflare Worker at `https://ask.like-you.workers.dev/mcp`. An AI assistant that can use an
[MCP](https://modelcontextprotocol.io) server asks it how it went for people like its user, and gets what our
bridges tell any website. Whoever opens the address in a browser gets a page that says how to add it.

| Tool | Answers with |
| --- | --- |
| `people_like` | how many of a hundred people like someone could do a thing again, counted from the tables of nine regions |
| `find_evidence` | our cards with research on what helps |
| `first_weeks` | our cards with advice for getting ready and for the first weeks |

Each figure and each card comes as the finished text of the bridge, and beside it the same in parts, as
`structuredContent`. A danger, such as a hot, swollen calf, gets a call for help and nothing else.

## No code is written twice

`build.mjs` puts the server together from the files of our websites: how the main site answers strangers
(`sites/main/bridge/`), how the tables are fetched, checked and added up (`shared/count/`), the two desks' bridges,
and the words that they read with. Only what speaks the protocol is here, in `src/`:

- `index.js`: the web address, what a browser is told, and how much one message may hold (64 KB)
- `protocol.js`: MCP over HTTP, without sessions and without streams. It speaks the revision of 28 July 2026, and
  for older clients those of November, June and March 2025 and of November 2024
- `tools.js`: the three tools, and the words that tell an assistant when to call them and what never to send
- `tables.js`: reads our tables once for all questions of three minutes. What did not come is asked for again
- `about-us.js`: what the server says about itself, in the place of `shared/agents/about-us.js`. A bridge runs in the
  browser of whoever asks, and this doesn't

The cards and the tables are not in it. It fetches them from our websites, as a visitor's browser does. So it has to
be sent again when code in `shared/` or in a bridge changes, and when the cards change: a copy of the server that is
running keeps the cards that it has.

## What it sees, and what it keeps

**On our website the counting comes to the visitor. Here the question comes to our server.** On the website an AI
reads what somebody types, but their answers about themselves never leave the page, because their own browser counts. An
assistant runs somewhere else, so there is no such browser. The page says so before it says how to add the address,
and every tool says it to the assistant.

- It keeps nothing and logs nothing. Workers logs and traces are switched off in `wrangler.jsonc`. Whoever
  owns the Cloudflare account could watch live requests with `wrangler tail`.
- It asks our own websites for the files it needs, and those addresses name the goal, such as kneeling. No word of
  the request goes there, nor to an AI. It uses none.
- It takes no key, no cookie and no account.
- It lets about 600 questions a minute through from one internet address, in each of the places where
  Cloudflare runs it. The counter gets a hash of the address and the day, as at [our
  relay](../worker/README.md). Many people ask through the same few addresses of their assistant's company, so
  the limit is high.

## Try it

From this folder, on your own computer. It asks our websites as they are online:

```sh
npx wrangler@4.177.0 dev
npx @modelcontextprotocol/inspector --cli http://localhost:8787/mcp --transport http --method tools/list
```

`node --test "tests/mcp/*.test.mjs"` in the main folder needs no network. What we tried it with, and what came
back, is in [docs/checks/mcp.md](../docs/checks/mcp.md).

## Put it online

In the main folder, `node tools/deploy.mjs --only main --ask` builds it and our main website, looks for
anything private, sends both, and compares its page and one answer of each tool with the build. The same line
with `--check` behind it only compares again. It needs no secret and no setting, but you have to be signed in
to Cloudflare (`npx wrangler login`), and it needs the source data (`npm run data`) and the edition of the
desks that is online.

Our websites are Workers of the same account, and Cloudflare doesn't let one Worker fetch from another
unless `global_fetch_strictly_public` is set. It is. On your own computer that makes no difference, so only the
first upload showed that it works.
