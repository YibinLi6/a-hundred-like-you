// Puts all our agentic websites online at Cloudflare. First come those of the 256 hospitals, a few at a time. If that
// stops, the same command goes on where it was. Then the other twelve web addresses are uploaded, and switched over at
// the same moment: see replace.mjs.
//
//   node tools/deploy.mjs --dry-run         builds and checks everything, and sends nothing
//   node tools/deploy.mjs                   builds, checks, sends, and compares what is online
//   node tools/deploy.mjs --only evidence   one web address only. Repeat it for more.
//   node tools/deploy.mjs --only hospitals  the websites of all hospitals, and nothing else. Or one: --only desk-rrf
//   node tools/deploy.mjs --relay           also the relay for our free AI allowance, from worker/
//   node tools/deploy.mjs --ask             also the server for AI assistants, from mcp/
//   node tools/deploy.mjs --check           only compares what is online with a fresh build, that server as well
//   node tools/deploy.mjs --example garden-club   an example from examples/ instead, at its own web address.
//                                           Everything else stays as it is. The first time it needs --relay as
//                                           well, because the relay answers only the web addresses it knows.
//
// You need a Cloudflare account that is signed in on this computer. Its name must be the "account"
// in tools/origins.json, because every website is built with the addresses of the others.

import path from "node:path";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { inParallel } from "../kit/lib/parallel.js";
import { sayWebsites } from "./agentic.mjs";
import { ASK_FOLDER, askOptions, buildAskCleanly, checkAsk } from "./ask.mjs";
import { build, buildExamples } from "./build.mjs";
import { buildDesks } from "./build-desks.mjs";
import { answersAt, checkLive, otherEditions } from "./check-live.mjs";
import { Cloudflare, workerName } from "./cloudflare.mjs";
import { folderHash, inRoot, isStarted, readJson, sha256, writeJson } from "./files.mjs";
import { leftoversIn, readPrivate } from "./leftovers.mjs";
import { missingIn } from "./missing.mjs";
import { hospitalsOf, originsOf, sitesOf, withFreeAi, withoutCopies } from "./origins.mjs";
import { replaceOneByOne, replaceTogether } from "./replace.mjs";

const OUT = inRoot("dist", "prod");
/** Which hospitals' websites have arrived, with a hash of their files. */
const SENT = inRoot("dist", "sent-hospitals.json");
const NEW_ADDRESS = 180_000; // milliseconds until a new address answers everywhere

async function main() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      check: { type: "boolean", default: false },
      only: { type: "string", multiple: true, default: [] },
      relay: { type: "boolean", default: false },
      ask: { type: "boolean", default: false },
      example: { type: "string" },
    },
  });
  const origins = originsOf("prod"),
    { example } = values;
  const hospitals = example ? [] : hospitalsOf(origins, await readJson(inRoot("data", "desks.json"))),
    others = example ? theExample(example, origins) : sitesOf(origins),
    all = { ...others, ...Object.fromEntries(hospitals.map(({ name, origin }) => [name, origin])) };
  const only = new Set(values.only.flatMap((name) => (name === "hospitals" ? hospitals.map((one) => one.name) : name)));
  const unknown = [...only].filter((name) => !all[name]);
  if (unknown.length > 0)
    throw new Error(
      `There is no web address called "${unknown[0]}". There are: ${Object.keys(others).join(", ")}${hospitals.length ? `, hospitals, and each of these alone, such as ${hospitals[0].name}` : ""}.`,
    );

  const some = (isMeant) => Object.fromEntries(Object.entries(all).filter(([name]) => isMeant(name)));
  const chosen = some((name) => only.size === 0 || only.has(name)),
    rest = some((name) => !chosen[name] && others[name]);
  const sites = Object.entries(chosen)
      .filter(([name]) => others[name])
      .map(([name, origin]) => ({ name, origin })),
    chosenHospitals = hospitals.filter(({ name }) => chosen[name]),
    behind = Object.fromEntries(chosenHospitals.map((hospital) => [hospital.name, hospital.behind]));

  const withAsk = values.ask || (values.check && !example && values.only.length === 0);
  await buildCleanly(chosen, origins, { example, withAsk, behind, ours: Object.values(all) });
  const compare = async (patience) =>
    report(
      [
        example ? await checkExample(example, origins, patience) : await checkLive(chosen, OUT, { patience, behind }),
        ...(withAsk ? [await checkAsk(origins, OUT, { patience })] : []),
      ],
      origins,
      example,
    );
  if (values.check) return compare(0);

  const host = new Cloudflare(OUT),
    { origin: relay } = new URL(origins.relay),
    forRelay = relayOptions(origins);
  if (values["dry-run"]) {
    await inParallel([...sites, ...chosenHospitals.slice(0, 1)], 4, (site) => host.tryOut(site)); // they are all alike
    if (values.relay) await host.send([...forRelay, "--dry-run"], relay, inRoot("worker"));
    if (withAsk) await host.send([...askOptions(origins), "--dry-run"], origins.ask, ASK_FOLDER);
    const names = [
      ...sites.map(({ name }) => name),
      ...(chosenHospitals.length ? [`${chosenHospitals.length} hospitals`] : []),
      ...(values.relay ? ["relay"] : []),
      ...(withAsk ? ["ask"] : []),
    ];
    return console.log(`Cloudflare's tool would take ${names.join(", ")}. This was a dry run, and nothing was sent.`);
  }
  if (sites.length > 0) await makeSureTheRestFits(rest);
  await sendHospitals(chosenHospitals, host);
  if (sites.length > 0) await replaceTogether(sites, host);
  if (values.relay) {
    await host.send(forRelay, relay, inRoot("worker"));
    console.log(`The relay is at ${relay}. It also needs a secret, once: see step 4 in worker/README.md.`);
  }
  if (withAsk) {
    await host.send(askOptions(origins), origins.ask, ASK_FOLDER);
    console.log(`AI assistants can ask at ${origins.ask}/mcp.`);
  }
  console.log("\nComparing what is online with what was built.");
  return compare(NEW_ADDRESS);
}

/** Those that have arrived and are still the same are not sent again. */
async function sendHospitals(hospitals, host) {
  if (hospitals.length === 0) return;
  const script = await readFile(inRoot("tools", "hand-on.js"), "utf8");
  const ready = await inParallel(hospitals, 8, async (site) => ({
    ...site,
    content: sha256(`${await folderHash(path.join(OUT, site.name))} ${script}`),
  }));
  let written = Promise.resolve(); // one after the other: several arrive at the same moment
  await replaceOneByOne(ready, host, {
    sent: await readJson(SENT).catch(() => ({})),
    note: (sent) => (written = written.then(() => writeJson(SENT, sent))),
  });
}

/** An example as main() takes our websites: { name: origin }. */
function theExample(name, { examples }) {
  if (examples[name]) return { [name]: examples[name] };
  throw new Error(
    `There is no example called "${name}" with a web address of its own. There are: ${Object.keys(examples).join(", ")}.`,
  );
}

/** An example is small, so every file of it is compared. It also needs a relay that knows its address. */
async function checkExample(name, { relay, examples: { [name]: origin } }, patience) {
  const { checked, problems } = await checkLive({ [name]: origin }, OUT, { patience, sample: 1 });
  if (!(await answersAt(relay, origin, { patience })))
    problems.push(`${name}: our free AI does not answer at ${origin} yet. Start this again with --relay.`);
  return { checked, problems };
}

/** What Cloudflare's tool has to know about the relay that isn't in worker/wrangler.jsonc. */
export const relayOptions = (origins) => [
  "--name",
  workerName(origins.relay),
  "--var",
  `ALLOWED_ORIGINS:${withFreeAi(origins)}`,
];

/** With --only, the other websites stay as they are. Then they have to be of the same edition as this build. */
async function makeSureTheRestFits(rest) {
  const others = await otherEditions(rest, OUT);
  if (others.length > 0)
    throw new Error(
      `These websites are online in another edition than this build: ${others.join(", ")}. All of them name each other's files, so the page would leave out what doesn't fit. Start this again without --only, or with${others.map((name) => ` --only ${name}`).join("")} as well.`,
    );
}

/**
 * Builds everything, because our websites name each other's files, and looks through what is to be sent. An
 * example names only their addresses, so it is built alone.
 */
async function buildCleanly(sites, origins, { example, withAsk, behind, ours }) {
  if (!example) await buildDesks({ strict: true });
  const { problems } = await (example ? buildExamples : build)({ env: "prod" });
  if (problems.length > 0) throw new Error(`The build is not complete:\n${indented(problems)}`);
  const secret = await readPrivate(),
    addresses = [...ours, ...Object.values({ ...sitesOf(origins), ...origins.examples }), origins.relay, origins.ask];
  const leftovers = [];
  for (const name of Object.keys(sites))
    leftovers.push(...(await leftoversIn(path.join(OUT, name), secret, addresses)));
  const missing = await missingIn(sites, OUT, behind);
  if (withAsk) {
    const found = await buildAskCleanly(origins, OUT, secret, addresses);
    leftovers.push(...found.leftovers);
    missing.push(...found.missing);
  }
  const wrong = [
    ...(leftovers.length > 0 ? [`These files must not go online as they are:\n${indented(leftovers)}`] : []),
    ...(missing.length > 0 ? [`Something is still missing:\n${indented(missing)}`] : []),
  ];
  if (wrong.length > 0) throw new Error(wrong.join("\n\n"));
  console.log(
    `Built: ${example ? `the example ${example}` : await sayWebsites(OUT, withoutCopies(Object.keys(sites)))}. Nothing that goes online is private, and every link between ${example ? "its" : "their"} pages leads somewhere.`,
  );
}

const indented = (lines) =>
  [...lines.slice(0, 20), ...(lines.length > 20 ? [`and ${lines.length - 20} more`] : [])]
    .map((line) => `  ${line}`)
    .join("\n");

function report(results, { main, examples }, example) {
  const problems = results.flatMap((result) => result.problems),
    checked = results.reduce((sum, result) => sum + result.checked, 0);
  if (problems.length > 0) throw new Error(`What is online is not what was built:\n${indented(problems)}`);
  const next = example
    ? `Now try it as a visitor: open ${examples[example]} and tap the question at the top.`
    : `Now check it as a stranger: node kit/desk.mjs verify ${main}`;
  console.log(
    `${checked} files were fetched. Every one is the file we built, with the headers we asked for.\n\n${next}`,
  );
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  });
}
