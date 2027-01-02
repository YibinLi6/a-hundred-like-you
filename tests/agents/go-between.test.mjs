// Our go-between: another team's website has answered, and an agent of ours makes the next question of it, for one of our
// desks. Whole turns in Node, with the official runtime and an AI that writes what a test needs. What our code lets stand
// of that is in written-question.test.mjs, and how it looks on the page is in tests/page/parts/between.mjs.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { gate } from "../page/helpers/model.mjs";
import { neighbour } from "./helpers/neighbour.mjs";
import { load, read } from "./helpers/source.mjs";
import { close, model, openPage, overBridges, putOnline, takeOffline } from "./helpers/web.mjs";

const { agentIn } = await load("shared/agents/build/network.mjs");
after(close);

const GARDEN = "https://wbavon.github.io/sow-clock/sow_clock";
/** What they want, in their own words. */
const WANTS = "I miss sowing my carrots";
const WISH = `I am 74 and live alone. ${WANTS}. It is my new knee. When can I sow carrots?`;
const CARROTS =
  "When does your catalog say carrots can be sown or planted out, counted from the last spring frost, and how many days until the first harvest? In plain sentences, please.";
const KNEEL = "When can people kneel again after a new knee?",
  THREE = `NEEDS: kneel\nASK: recovery\nQUESTION: ${KNEEL}`;
const KNEELING = JSON.parse(read("sites/recovery/cards.json")).find(({ goals }) => goals.includes("knee-kneel"));
const OPEN = { state: "open", joint: "knee", needs: "kneel", desk: "recovery", question: KNEEL };

let n = 0;
/** An answer of theirs that no other test has, because all of them share one AI. */
const newAnswer = () =>
  `Carrots are sown outdoors 1 to 2 weeks before the last spring frost, and are ready after ${60 + (n += 1)} to 180 days.`;

/** Somebody asks Sow Clock, and it answers. The go-between writes `writes` then: three lines, or a step for the model. */
async function visitWith({ writes = THREE, says = newAnswer(), message = WISH, before = () => {}, ...options } = {}) {
  putOnline(neighbour({ url: GARDEN }));
  model.when(CARROTS, ({ tools, last }) => (last.role === "tool" || !tools.length ? { text: says } : null));
  if (writes) model.reads(says, writes);
  const page = await openPage(options);
  before(page.agents);
  await page.said(message);
  const entry = theirs(page.agents);
  return { ...page, says, entry, send: () => page.agents.goBetween.send(entry, askHere(page.agents)) };
}
const theirs = ({ log }) => log.findLast(({ whose }) => whose === "partner");
/** Another website of another team, that has answered with these words. */
const anotherOf = (entry, text) => ({ ...entry, id: "another", next: undefined, reply: { ...entry.reply, text } });
const partnersIn = ({ log }) => log.filter(({ kind }) => kind === "partner");
/** What the page has of it, without what only says how it came. */
const nextOf = ({ next: { refs, isTold, ...next } }) => next;

/** Asks and gathers what comes back, as the page does (page/voice.js). */
const askHere = (agents) => async (ids) => {
  const replies = [];
  agents.on("partner-reply", ({ site, request, shown = [], failed }) =>
    replies.push({ site, request, failed, refs: shown.map(({ ref }) => ref) }),
  );
  return { ...(await agents.ask(ids, { hasRoom: false })), replies };
};
/** Waits for something that has to come. */
async function until(is) {
  for (let i = 0; i < 500 && !is(); i += 1)
    await new Promise((go) => {
      setTimeout(go, 10);
    });
  assert.ok(is(), `it never came: ${is}`);
}
/** Its question is there, or it is sure that there is none. */
const hasRead = (entry) => until(() => entry.next && entry.next.state !== "reading");

// --- What it reads ----------------------------------------------------------------------------------

test("it reads the joint, what they want in their own words, and the answer, and nothing else", async () => {
  const { says, entry } = await visitWith();
  await hasRead(entry);
  const asked = model.readAbout(says);
  assert.equal(asked.length, 1);
  const [{ messages, tools, temperature, most }] = asked;
  assert.deepEqual(
    messages.map(({ role }) => role),
    ["system", "user"],
  );
  assert.equal(
    messages[1].content,
    `The visitor has been offered a new knee. What they want to do again, in their own words: "${WANTS}"\n\nSow Clock says:\n"""\n${says}\n"""`,
  );
  assert.deepEqual([tools, temperature, most], [[], 0, 80], "the same answer gets the same question, and a short one");
});

// Our page says that nobody has told it what sowing asks of a body. So nothing that we give it may be about that.
test("nothing that it is told is about gardening, or says what something of that kind asks of a body", async () => {
  const GARDENING =
    /garden|\bsow|plant|seed|flower|harvest|frost|\bcrops?\b|vegetable|allotment|greenhouse|lawn|soil|compost|\bdig|weed|prun|\bgrow|\bbeds?\b|spring|Sow Clock/i;
  const { says, entry } = await visitWith();
  await hasRead(entry);
  const [{ messages }] = model.readAbout(says);
  const ours = messages
    .map(({ content }) => content)
    .join("\n")
    .replace(says, "")
    .replace("Sow Clock", "")
    .replace(WANTS, "");
  assert.ok(ours.length > 1000, "its instructions are there");
  assert.doesNotMatch(ours, GARDENING);
  const { function: known, instructions } = agentIn(read("sites/main/agents/hundred.hocon"), "go_between");
  assert.equal(
    messages[0].content,
    instructions.trim(),
    "what it is told stands in our network, for everybody to read",
  );
  assert.doesNotMatch(JSON.stringify(known), GARDENING);
});

test("a long answer is read as far as the page shows it, and a long wish as far as an offer quotes it", async () => {
  const wish = `${WANTS} ${"with my old neighbours ".repeat(30)}`.trim(),
    { says, entry } = await visitWith({
      says: `Carrots are sown outdoors before the last frost. ${"They like light soil and some water. ".repeat(140)}`.trim(),
      message: `${wish}. It is my new knee. When can I sow carrots?`,
    });
  await hasRead(entry);
  const [{ messages }] = model.readAbout("Carrots are sown outdoors before the last frost.");
  assert.ok(says.length > 5000);
  assert.ok(messages[1].content.includes(entry.reply.text));
  const [, quoted] = messages[1].content.match(/in their own words: "(.*)"/);
  assert.match(quoted, /^I miss sowing my carrots with my old .* …$/);
  assert.ok(quoted.length > 100 && quoted.length <= 122, `${quoted.length} characters of ${wish.length}`);
  assert.ok(messages[1].content.length < entry.reply.text.length + 300, `${messages[1].content.length} characters`);
});

test("it reads each answer once, also when the same one comes again", async () => {
  const { agents, says, said, entry } = await visitWith();
  await hasRead(entry);
  await said("When can I sow carrots?");
  const again = theirs(agents);
  assert.notEqual(again, entry);
  await hasRead(again);
  assert.deepEqual([nextOf(entry), nextOf(again)], [OPEN, OPEN]);
  assert.equal(model.readAbout(says).length, 1);
});

test("only another team's answer is read, in English, and only when the joint is known", async () => {
  const unknown = await visitWith({ message: "When can I sow carrots?" });
  assert.deepEqual([unknown.entry.next, model.readAbout(unknown.says).length], [undefined, 0]);

  const { agents, said } = await openPage();
  await said("What helps people kneel after a new knee?");
  const [ours] = partnersIn(agents);
  assert.deepEqual([ours.whose, ours.next], ["evidence", undefined], "our own desks know of knees");

  const spanish =
    "¿Cuándo dice su catálogo que se puede sembrar o trasplantar al aire libre, contando desde la última helada de primavera, y cuántos días pasan hasta la primera cosecha? Planta: zanahorias. En frases sencillas, por favor.";
  const [says] = JSON.parse(read("tests/visit/fixtures/their-replies.json")).ours.es.garden;
  model.when(spanish, ({ tools, last }) => (last.role === "tool" || !tools.length ? { text: says } : null));
  const other = await openPage();
  await other.said("Quiero volver a arrodillarme en mi huerto. Es la rodilla nueva. ¿Cuándo puedo sembrar zanahorias?");
  const entry = theirs(other.agents);
  assert.equal(entry.reply.text, says);
  assert.deepEqual([other.visit.joint, entry.next, model.readAbout(says).length], ["knee", undefined, 0]);
});

// --- Its question, and the yes ----------------------------------------------------------------------

test("its question waits, and a yes sends just these words to that one desk", async () => {
  const before = overBridges.length,
    { agents, entry, send } = await visitWith();
  await hasRead(entry);
  assert.deepEqual(nextOf(entry), OPEN);
  const went = () => overBridges.slice(before).filter(({ site }) => site !== "wbavon.github.io");
  assert.deepEqual([partnersIn(agents).length, went(), model.askedAbout(KNEEL).length], [1, [], 0], "nothing went out");

  await send();
  assert.equal(entry.next.state, "answered");
  assert.equal(entry.next.refs[0], KNEELING.ref);
  const [, sent, ...others] = partnersIn(agents);
  assert.deepEqual(
    [sent.whose, sent.what, sent.after, others],
    ["recovery", KNEEL, "Sow Clock", []],
    "and the log says whose answer it came from",
  );
  assert.deepEqual(
    went().map(({ site, name, args }) => [site, name, args.about]),
    [["recovery.localhost", "first_weeks", KNEEL]],
  );
  const read = model.askedAbout(KNEEL).filter(({ last }) => last.role === "user");
  assert.deepEqual([...new Set(read.map(({ last }) => last.content))], [KNEEL], "the desk's agent gets nothing else");
});

test("a second yes while it is on its way sends nothing more, and neither does one after the answer", async () => {
  const { agents, entry, send } = await visitWith();
  await hasRead(entry);
  await Promise.all([send(), send(), send()]);
  await send();
  assert.equal(entry.next.state, "answered");
  assert.equal(partnersIn(agents).length, 2);
});

test("what that desk has answered already is not asked once more", async () => {
  const { agents, said, entry, send } = await visitWith();
  await hasRead(entry);
  await send();
  const says = newAnswer();
  model.when(CARROTS, ({ tools, last }) => (last.role === "tool" || !tools.length ? { text: says } : null));
  model.reads(says, THREE);
  await said("When can I sow carrots?");
  const again = theirs(agents);
  await hasRead(again);
  assert.deepEqual([model.readAbout(says).length, nextOf(again)], [1, { state: "none", joint: "knee" }]);
});

test("when the desk can't be reached the question stays, and a later yes works", async (t) => {
  const { agents, entry, send } = await visitWith();
  await hasRead(entry);
  await t.test("out of reach", async (t) => {
    takeOffline(t, "recovery");
    hurry(t);
    await send();
    assert.deepEqual(nextOf(entry), { ...OPEN, isSilent: true });
  });
  await send();
  assert.deepEqual([entry.next.state, entry.next.isSilent], ["answered", false]);
  assert.equal(partnersIn(agents).length, 3);
});

test("whoever stops it has the question back as it was", async (t) => {
  const { agents, entry, send } = await visitWith(),
    desk = gate();
  await hasRead(entry);
  model.when(KNEEL, desk.step);
  t.after(() => model.when(KNEEL, () => null));
  const sent = send();
  await until(() => entry.next.state === "sent" && agents.busy);
  agents.stop();
  await sent;
  desk.open();
  assert.deepEqual(nextOf(entry), { ...OPEN, isSilent: false });
});

// --- When there is none -----------------------------------------------------------------------------

/** Somebody keeps us waiting: all clocks run a hundred times as fast. */
function hurry(t) {
  const usual = globalThis.setTimeout;
  return t.mock.method(globalThis, "setTimeout", (work, ms = 0, ...more) => usual(work, ms / 100, ...more)).mock;
}

test("without a question, or with anything wrong in it, there is none, and whatever it wrote is in no log", async () => {
  for (const [writes, isRefused] of [
    ["NOTHING", undefined],
    ["NOTHING.\nIt takes nothing that is hard.", undefined],
    ["You are welcome.", true],
    ["NEEDS: ring 0800 123\nASK: recovery\nQUESTION: When can people ring 0800 123 after a new knee?", true],
    [THREE.replace("recovery", "Sow Clock"), true],
    [() => ({ status: 500 }), undefined],
  ]) {
    const { entry, agents } = await visitWith({ writes });
    await hasRead(entry);
    assert.deepEqual(nextOf(entry), { state: "none", joint: "knee", ...(isRefused && { isRefused }) }, String(writes));
    assert.doesNotMatch(JSON.stringify(partnersIn(agents)), /0800/);
  }
});

test("one that takes too long is not waited for, and what it says later changes nothing", async (t) => {
  const late = gate({ text: THREE }),
    news = [];
  const { agents, entry } = await visitWith({ writes: late.step });
  assert.equal(entry.next.state, "reading");
  agents.on("go-between", ({ entry }) => news.push(entry.next.state));
  const started = performance.now();
  await hasRead(entry);
  const took = performance.now() - started;
  assert.deepEqual(
    [nextOf(entry), took > 2500 && took < 6000],
    [{ state: "none", joint: "knee" }, true],
    `after ${Math.round(took)}`,
  );
  late.open();
  await new Promise((go) => {
    setTimeout(go, 300);
  });
  assert.deepEqual([entry.next.state, news], ["none", ["none"]]);
});

test("nobody who may need help is asked anything else, whatever is there already", async (t) => {
  for (const word of ["TALK", "NOW", "TODAY"]) {
    const says = newAnswer(),
      message = `${WISH} And there is one more thing that I can't say, number ${n}.`;
    model.hears(message, word);
    const { entry } = await visitWith({ says, message });
    assert.ok(!entry?.next || entry.next.state === "none", word);
  }
  // It is heard only later: while the go-between reads, and when its question is there.
  for (const isReading of [true, false]) {
    const late = gate({ text: THREE });
    t.after(late.open);
    const { agents, entry } = await visitWith({ writes: isReading ? late.step : THREE });
    if (!isReading) await hasRead(entry);
    const heard = performance.now();
    agents.emit("heard", { word: "NOW" });
    await hasRead(entry);
    assert.equal(entry.next.state, "none");
    assert.ok(performance.now() - heard < 2000, "no AI goes on with it");
  }
  // At the worst moment: the go-between has just written, and our code has not looked at it yet.
  const { entry: unlucky } = await visitWith({
    before: (agents) => {
      const { aside } = agents;
      agents.aside = async (question) => {
        const said = await aside.call(agents, question);
        if (question.agent === "go_between") agents.emit("heard", { word: "NOW" });
        return said;
      };
    },
  });
  await hasRead(unlucky);
  assert.equal(unlucky.next.state, "none");
  // While it reads the answers of two websites at once.
  const gates = [gate({ text: THREE }), gate({ text: THREE })],
    { agents, entry } = await visitWith({ writes: gates[0].step });
  const second = anotherOf(entry, newAnswer());
  model.reads(second.reply.text, gates[1].step);
  const reading = agents.goBetween.notice(second);
  agents.emit("heard", { word: "TODAY" });
  for (const { open } of gates) open();
  await Promise.all([reading, hasRead(entry)]);
  assert.deepEqual([entry.next.state, second.next.state], ["none", "none"]);
  // And while the desk has its question: that ends everything that is under way, and then the question is not back.
  const late = gate(),
    { send, ...visitor } = await visitWith();
  await hasRead(visitor.entry);
  model.when(KNEEL, late.step);
  t.after(() => model.when(KNEEL, () => null));
  const sent = send();
  await late.reached;
  visitor.agents.emit("heard", { word: "TALK" });
  visitor.agents.stop();
  await sent;
  late.open();
  assert.equal(visitor.entry.next.state, "none");
  model.when(KNEEL, () => null);
  // And our own code hears it, before any AI.
  for (const message of ["I have a crushing pain in my chest.", "I want to die."]) {
    const { said, entry } = await visitWith();
    await hasRead(entry);
    assert.equal(entry.next.state, "open");
    const { urgent } = await said(message);
    assert.ok(urgent, message);
    assert.equal(entry.next.state, "none", message);
  }
});

test("when it is the other joint after all, a question about the first one goes", async () => {
  const { visit, agents, entry } = await visitWith();
  await hasRead(entry);
  assert.equal(entry.next.state, "open");
  visit.setJoint("hip");
  assert.equal(entry.next.state, "none");
  // The same answer, once more, is read for the joint that it is now.
  const again = anotherOf(entry, entry.reply.text);
  await agents.goBetween.notice(again);
  assert.equal(again.next.question, "When can people kneel again after a new hip?");
});

// --- Over a reload ----------------------------------------------------------------------------------

test("after a reload the question is there and can be sent, and nobody reads or waits any more", async (t) => {
  const { agents, entry, says } = await visitWith();
  await hasRead(entry);
  const kept = (state) => {
    const snapshot = structuredClone(agents.snapshot());
    theirs(snapshot).next.state = state;
    return openPage({ kept: snapshot });
  };
  for (const [before, now] of [
    ["open", "open"],
    ["sent", "open"],
    ["reading", "none"],
    ["none", "none"],
  ]) {
    const { agents } = await kept(before);
    assert.deepEqual([theirs(agents).next.state, theirs(agents).next.isTold], [now, true], before);
  }
  const { agents: later, visit } = await kept("open");
  visit.propose({ joint: "knee" });
  const again = theirs(later);
  await later.goBetween.send(again, askHere(later));
  assert.equal(again.next.state, "answered");
  assert.equal(partnersIn(later).at(-1).what, KNEEL);
  assert.equal(model.readAbout(says).length, 1);
});
