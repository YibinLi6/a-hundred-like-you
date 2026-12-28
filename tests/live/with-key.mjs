// Lets the live test use a model that needs a key. The key is typed in here and stays in this
// program's memory: it is never in a file, on a command line, on the screen or in the test.
//
//   node tests/live/with-key.mjs --to https://api.anthropic.com/v1 --most 5 \
//        --price claude-opus-5-6=4/20 --price claude-haiku-5-5=0.1/0.5
//   node tests/live/run.mjs --url http://127.0.0.1:8310/v1 --model claude-opus-5-6
//
//   --to       where the calls go, in the OpenAI form
//   --price    a model that may be used, and what a million tokens cost, in and out (dollars)
//   --most     no new call once this many dollars are spent, by those prices
//   --port     where the test finds it (8310)
//   --idle     minutes without a call after which it stops (60)
//
// It answers this computer only, and only pages that this computer serves.

import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const LARGEST = 1024 * 1024; // of a request, in bytes
const LOCAL_PAGE = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;
const PER_MILLION = 1e6;
const CHARACTERS_PER_TOKEN = 4; // only for a reply that ended before it said what it took

const failure = (message) => JSON.stringify({ error: { message } });

/** "claude-opus-5-6=4/20" becomes ["claude-opus-5-6", { in: 4, out: 20 }]. */
export function readPrice(text) {
  const [, model, tokensIn, tokensOut] = /^([^=\s]+)=(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(text) ?? [];
  if (!model) throw new Error(`Not a price: ${text}. It looks like model=4/20.`);
  return [model, { in: Number(tokensIn), out: Number(tokensOut) }];
}

async function bodyOf(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > LARGEST) throw new Error("too large");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

/** What a reply says it took, or a guess where it ended early. */
function tokensOf(sent, reply) {
  const found = [...reply.matchAll(/"usage"\s*:\s*(\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})/g)]
    .map(([, json]) => JSON.parse(json))
    .at(-1);
  return {
    in: found?.prompt_tokens ?? Math.ceil(sent.length / CHARACTERS_PER_TOKEN),
    out: found?.completion_tokens ?? Math.ceil(reply.length / CHARACTERS_PER_TOKEN),
  };
}

/**
 * Opens the door between the test and the company.
 * `prices` is a Map from readPrice, `onSpent` hears { calls, dollars, model } after every call.
 */
export async function openDoor({ key, to, prices, most, port = 8310, onSpent = () => {} }) {
  const spent = { calls: 0, dollars: 0 };
  const clean = (text) => text.replaceAll(key, "[key]");

  async function pass(request, answer, headers) {
    const body = await bodyOf(request).catch(() => null);
    const price = prices.get(body?.model);
    if (!price) return answer.writeHead(400, headers).end(failure("That model has no price here, so it is not used."));
    if (spent.dollars >= most) return answer.writeHead(402, headers).end(failure(`The limit of $${most} is reached.`));

    const sent = JSON.stringify(body.stream ? { ...body, stream_options: { include_usage: true } } : body);
    const leaving = new AbortController();
    answer.on("close", () => leaving.abort());
    let reply = "";
    try {
      const upstream = await fetch(`${to}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: sent,
        redirect: "error",
        signal: leaving.signal,
      });
      answer.writeHead(upstream.status, {
        ...headers,
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      });
      if (!upstream.ok) {
        reply = clean(await upstream.text());
        return answer.end(reply);
      }
      const words = new TextDecoder();
      for await (const part of upstream.body) {
        reply += words.decode(part, { stream: true });
        answer.write(part);
      }
      answer.end();
    } catch (error) {
      if (!answer.headersSent) answer.writeHead(502, headers);
      answer.end(
        leaving.signal.aborted ? undefined : failure(clean(`The company could not be reached: ${error.message}`)),
      );
    } finally {
      if (answer.statusCode === 200) {
        const tokens = tokensOf(sent, reply);
        spent.calls += 1;
        spent.dollars += (tokens.in * price.in + tokens.out * price.out) / PER_MILLION;
        onSpent({ ...spent, model: body.model });
      }
    }
  }

  const server = createServer((request, answer) => {
    const origin = request.headers.origin;
    const here = [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`].includes(
      request.headers.host,
    );
    if (!here || (origin !== undefined && !LOCAL_PAGE.test(origin))) return answer.writeHead(403).end();
    const headers = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(origin
        ? {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Headers": "content-type, authorization",
            Vary: "Origin",
          }
        : {}),
    };
    const asked = `${request.method} ${request.url}`;
    if (request.method === "OPTIONS") return answer.writeHead(204, headers).end();
    if (asked === "GET /v1/models")
      return answer.writeHead(200, headers).end(JSON.stringify({ data: [...prices.keys()].map((id) => ({ id })) }));
    if (asked === "POST /v1/chat/completions") return pass(request, answer, headers);
    return answer.writeHead(404, headers).end(failure("Only /v1/chat/completions and /v1/models are here."));
  });
  await new Promise((ready, failed) => server.once("error", failed).listen(port, "127.0.0.1", ready));
  return {
    spent,
    port: server.address().port,
    close: () => {
      server.closeAllConnections();
      return new Promise((done) => server.close(done));
    },
  };
}

/** Asks for the key. What is typed or pasted does not show. */
function askForKey() {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error("Please start this in a terminal, so that the key can be typed in.");
  stdout.write("Paste the key and press Enter. It will not show: ");
  stdin.setRawMode(true).setEncoding("utf8").resume();
  return new Promise((done) => {
    let typed = "";
    stdin.on("data", function listen(piece) {
      for (const character of piece) {
        if (character === "\u0003") process.exit(130); // Ctrl+C
        if (character === "\r" || character === "\n") {
          stdin.off("data", listen).setRawMode(false).pause();
          stdout.write("\n");
          return done(typed.trim());
        }
        typed = character === "\b" || character === "\u007f" ? typed.slice(0, -1) : typed + character;
      }
    });
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      to: { type: "string" },
      price: { type: "string", multiple: true, default: [] },
      most: { type: "string", default: "5" },
      port: { type: "string", default: "8310" },
      idle: { type: "string", default: "60" },
    },
  });
  const prices = new Map(values.price.map(readPrice));
  const most = Number(values.most);
  if (!/^https:\/\//.test(values.to ?? "") || prices.size === 0 || !(most > 0)) {
    throw new Error("Needed: --to https://…, at least one --price model=in/out, and --most above 0.");
  }
  const key = await askForKey();
  if (key.length < 20 || /\s/.test(key)) throw new Error("That does not look like a whole key.");

  const door = await openDoor({
    key,
    to: values.to.replace(/\/+$/, ""),
    prices,
    most,
    port: Number(values.port),
    onSpent: ({ calls, dollars, model }) => {
      idle.refresh();
      process.stdout.write(`\r${calls} calls, $${dollars.toFixed(3)} of $${most}, last ${model}   `);
      if (dollars >= most) process.stdout.write("\nThe limit is reached. No new calls.\n");
    },
  });
  const stop = async () => {
    await door.close();
    console.log(
      `\nStopped. ${door.spent.calls} calls, $${door.spent.dollars.toFixed(3)}. The key is gone from memory.`,
    );
    process.exit(0);
  };
  const idle = setTimeout(stop, Number(values.idle) * 60_000);
  process.once("SIGINT", stop);
  console.log(`Ready at http://127.0.0.1:${door.port}/v1 for ${[...prices.keys()].join(", ")}. Ctrl+C stops it.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
