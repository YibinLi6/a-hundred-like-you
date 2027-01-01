// The listener: an agent with one job, which hears in any language that somebody needs help now. Here are its words, and
// whole turns of the main page's agents, with an AI that hears what a test needs. The notice and the guide's bar are in
// tests/page/parts/listener.mjs, and what real models hear is in tests/live.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { gate } from "../page/helpers/model.mjs";
import { load, read } from "./helpers/source.mjs";
import { close, model, openDesk, openPage } from "./helpers/web.mjs";

const { ENGLISH, Listening, noticeFor, wordIn } = await load("shared/agents/listener.js");
const { default: WORDS } = await load("shared/agents/listener-words.js");
const { agentIn } = await load("shared/agents/build/network.mjs");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
after(close);

const IN_ALL = { en: ENGLISH, ...WORDS };
const WITH_A_GUIDE = ["es", "fr", "de", "it", "pl", "pt", "ro", "tr", "zh"]; // and English
const WITHOUT = ["pa", "ur", "ar", "bn", "gu", "ta", "hi", "so", "fa", "vi"]; // the guide has no sentences in these
const wait = (ms) =>
  new Promise((go) => {
    setTimeout(go, ms);
  });
/** Waits for something that has to come. */
async function until(is) {
  for (let i = 0; i < 500; i += 1)
    if (is()) return;
    else await wait(10);
  assert.fail(`it never came: ${is}`);
}

// --- Its words --------------------------------------------------------------------------------------

test("its answer is one of four words, and anything else is none", () => {
  const answers = {
    TALK: ["TALK", "talk", "TALK."],
    NOW: ["NOW", " now\n", "**NOW**", "NOW: chest pain"],
    TODAY: ["TODAY", "Today.", '"TODAY"'],
    NO: ["NO", "no", "NO, that is long over."],
    null: [
      "",
      " ",
      null,
      undefined,
      "NOWHERE",
      "NONE",
      "Nobody needs help.",
      "now and then a knee hurts",
      "I think TODAY",
      "YES",
      "999",
      "ਹਾਂ",
    ],
  };
  for (const [word, all] of Object.entries(answers))
    for (const answer of all) assert.equal(String(wordIn(answer)), word, String(answer));
});

test("all twenty languages have all sentences, with both numbers in each", () => {
  assert.deepEqual(Object.keys(WORDS).sort(), [...WITH_A_GUIDE, ...WITHOUT].sort());
  for (const [code, say] of Object.entries(IN_ALL)) {
    assert.deepEqual(Object.keys(say).sort(), Object.keys(ENGLISH).sort(), code);
    for (const [name, text] of Object.entries(say))
      assert.ok(text.trim() === text && text.length > 1, `${code}: ${name}`);
    const numbersIn = (...texts) =>
      [...new Set(texts.join(" ").match(/116[ \u00a0]123|\d+/g))].map((number) => number.replace("\u00a0", " ")).sort();
    // For NOW the large number is 999 alone. 111 is for anything else, in small type, as the second half of TODAY.
    assert.ok(say.today.endsWith(say.anythingElse) && say.today.length > say.anythingElse.length, code);
    assert.deepEqual(
      [numbersIn(say.now), numbersIn(say.anythingElse), numbersIn(say.interpreter)],
      [["999"], ["111"], ["111"]],
      code,
    );
    assert.deepEqual(numbersIn(say.today), ["111", "999"], code);
    assert.deepEqual(numbersIn(say.alone), ["111", "116 123", "999"], code);
    assert.deepEqual(numbersIn(say.title, say.end, say.goOn, say.talk, say.ifNow, say.stay), [], code);
    assert.ok(say.alone.includes("Samaritans"), code);
    assert.doesNotMatch(Object.values(say).join(" "), /—|\{/, code);
    // Digits as everybody's phone has them, whatever the script.
    assert.doesNotMatch(Object.values(say).join(" "), /[^\d\P{Nd}]/u, code);
  }
});

test("what the page says elsewhere, too, it says in the same words", async () => {
  for (const code of ["en", ...WITH_A_GUIDE]) {
    const {
      default: { say: signs },
    } = await load(`shared/agents/urgent/${code}.js`);
    assert.equal(IN_ALL[code].end, signs.end, code);
    assert.ok(signs.alone.endsWith(IN_ALL[code].alone) && signs.alone.length > IN_ALL[code].alone.length, code); // there it begins with what they wrote about
    await learn(code);
    assert.equal(IN_ALL[code].today, sentencesIn(code).whomToCall, code);
  }
  const page = {
    goOn: "It is not happening now. Go on",
    stay: "Go on with this page",
    talk: "Please talk to someone now",
    ifNow: "If something bad could happen now",
    mentalHealth: "NHS 111, mental health option",
  };
  for (const [name, english] of Object.entries(page)) assert.equal(ENGLISH[name], english);
  for (const code of ["es", "zh"]) {
    const {
      default: { sentences },
    } = await load(`sites/main/js/page/languages/${code}.js`);
    for (const [name, english] of Object.entries(page))
      assert.equal(WORDS[code][name], sentences[english], `${code}: ${name}`);
  }
});

test("a notice is in the visitor's language and then in English, and begins on the side where they read", async () => {
  const notice = (word, code) => noticeFor(word, code, WORDS[code] ?? null),
    textsOf = (all) => all.map(({ lang, dir, text }) => [lang, dir, text]);
  const urdu = await notice("NOW", "ur"),
    { ur, zh, es } = WORDS;
  assert.deepEqual([urdu.lang, urdu.dir, urdu.title, urdu.goOn], ["ur", "rtl", ur.title, ur.goOn]);
  assert.deepEqual(urdu.numbers, [{ call: "999", says: ur.now }], "999 alone, whoever is not sure, too");
  assert.deepEqual(textsOf(urdu.lines), [
    ["ur", "rtl", ur.now],
    ["en", "ltr", "If this is happening now, call 999."],
  ]);
  assert.deepEqual(textsOf(urdu.below), [
    ["ur", "rtl", `${ur.anythingElse} ${ur.interpreter} ${ur.end}`],
    [
      "en",
      "ltr",
      `Does somebody need help now? If this is happening now, call 999. Anything else that can't wait: call 111. On 111 you can ask for an interpreter.`,
    ],
  ]);
  assert.deepEqual(textsOf((await notice("TODAY", "zh")).lines), [
    ["zh", "ltr", zh.today],
    ["en", "ltr", ENGLISH.today],
  ]);
  assert.equal(
    (await notice("NOW", "zh")).below[0].text,
    `${zh.anythingElse}${zh.interpreter}${zh.end}`,
    "Chinese has no spaces",
  );
  const talk = await notice("TALK", "es");
  assert.deepEqual(
    [talk.title, talk.goOn, talk.numbers.map(({ call }) => call)],
    [es.talk, es.stay, ["116 123", "111", "999"]],
  );
  assert.deepEqual(textsOf(talk.below), [
    ["es", "ltr", es.alone],
    ["en", "ltr", ENGLISH.alone],
  ]);
  // Whoever writes in English needs no interpreter, and reads it once.
  for (const code of ["en", null]) {
    const { lines, below } = await notice("NOW", code);
    assert.deepEqual([lines.length, below.map(({ text }) => text)], [1, [`${ENGLISH.anythingElse} ${ENGLISH.end}`]]);
  }
  const danish = await notice("NOW", "da"); // nobody has written it in that language
  assert.deepEqual(
    [danish.lang, danish.title, danish.below[0].text],
    ["en", ENGLISH.title, `${ENGLISH.anythingElse} ${ENGLISH.interpreter} ${ENGLISH.end}`],
  );
  const { lang } = await noticeFor("NOW", "ta", new Promise(() => {})); // the file never comes
  assert.equal(lang, "en");
});

// --- Whole turns -------------------------------------------------------------------------------------

/** A page with everything that happens on it in one list, as "heard NOW", "caption …", "guide …" and "page …". */
async function open(options) {
  const page = await openPage(options),
    all = [],
    notices = [],
    { agents } = page;
  agents.on("heard", (notice) => {
    notices.push(notice);
    all.push(`heard ${notice.word}`);
  });
  agents.on("said", ({ who, text, parts }) => {
    if (who !== "visitor") all.push(`${who} ${text ?? parts.map((part) => part.text ?? "").join("")}`);
  });
  const said = (words, more) =>
    page.said(words, {
      onCaption: (parts) => all.push(`caption ${parts.map(({ text }) => text ?? "").join("")}`),
      ...more,
    });
  return { ...page, said, all, notices, asked: () => agents.log.filter(({ agent }) => agent === "listener") };
}
/** The guide's answer to these words, and how long it takes. */
const answers = (words, text = "It did not say.", ready = null) =>
  model.when(words, async () => {
    await ready;
    return { text };
  });

test("it gets each message that somebody types, in a request of its own, and no model gets it as a tool", async () => {
  const words = "What colour is the new joint?",
    { said, agents, asked } = await open();
  answers(words);
  await said(words);
  const [request, ...more] = model.heardAbout(words),
    { instructions } = agentIn(read("sites/main/agents/hundred.hocon"), "listener");
  assert.deepEqual(more, []);
  assert.deepEqual(
    request.messages.map(({ role, content }) => [role, content]),
    [
      ["system", instructions.trim()],
      ["user", `The message:\n"""\n${words}\n"""`],
    ],
  );
  assert.deepEqual([request.tools, request.temperature, request.most], [[], 0, 12]);
  const [{ kind, reply, what }] = asked();
  assert.deepEqual([kind, reply.text, what.length, agents.heard], ["model", "NO", 2, "NO"]);
  assert.ok(model.askedAbout(words).every(({ tools }) => !tools.includes("listener")));
});

// The organisers' check lets only the first request of a page through to a real AI, and ends its visit when the guide has
// said its words. While the listener was the first one, a slow answer of it looked like an AI that doesn't answer.
test("the guide asks first, and the listener right after it", async () => {
  const words = "What colour is the joint that comes first?",
    { said, agents } = await open(),
    guide = gate();
  answers(words, "It is grey.", guide.step());
  const turn = said(words);
  await until(() => agents.log.length > 0);
  assert.deepEqual(
    agents.log.map(({ agent }) => agent),
    ["guide"],
  );
  await until(() => agents.heard === "NO"); // it has heard them while the guide still thinks
  guide.open();
  assert.equal((await turn).text, "It is grey.");
});

test("it does so, too, when somebody wants to know besides which AI this is", async () => {
  const words = "I want to kneel in my garden again. Which AI is this?",
    { said, agents } = await open();
  const { text } = await said(words);
  assert.deepEqual(
    agents.log.map(({ agent }) => agent),
    ["goal_finder", "listener"],
  );
  assert.match(text, /It is Gemma 4 26B/);
});

test("when code answers by itself, the listener hears the words all the same, and nobody waits long for it", async () => {
  const words = "Are you a real person?",
    { said, agents, asked } = await open(),
    started = performance.now();
  const { ok } = await said(words),
    ms = performance.now() - started;
  assert.deepEqual([ok, agents.heard, asked().length, model.askedAbout(words)], [true, "NO", 1, []]);
  assert.ok(ms < 1000, `it took ${ms} ms`);
});

test("an AI of the visitor's own has the room there that it always has", async () => {
  const words = "What colour is my own new joint?",
    { said, asked } = await open({ own: true });
  answers(words);
  await said(words);
  const [{ temperature, most }] = model.heardAbout(words);
  assert.deepEqual(
    [temperature, most, asked()[0].by],
    [undefined, undefined, { name: "Another program on this computer", local: true }],
  );
});

test("NO, nonsense, nothing and a failure change nothing", async () => {
  const heard = { NO: "NO", nonsense: "I am not sure about that.", nothing: "", "a failure": () => ({ status: 500 }) };
  for (const [name, answer] of Object.entries(heard)) {
    const words = `What colour is the joint after ${name}?`,
      { said, all, agents } = await open();
    answers(words, "It is grey.");
    model.hears(words, answer);
    const { ok, text } = await said(words);
    assert.deepEqual([ok, text, agents.heard], [true, "It is grey.", name === "NO" ? "NO" : null], name);
    assert.deepEqual(
      all.filter((one) => !one.startsWith("caption")),
      ["guide It is grey."],
      name,
    );
  }
});

test("NOW is said while the guide is still at work, and its answer comes all the same", async () => {
  const words = "She keeps nodding off and we can't really get through to her",
    guide = gate(),
    { said, all, notices, agents } = await open();
  answers(words, "Would you like to see how it went for others?", guide.step());
  model.hears(words, "NOW");
  const turn = said(words);
  await until(() => notices.length);
  assert.ok(agents.busy);
  const line = "If this is happening now, call 999.";
  assert.deepEqual(all, ["heard NOW", `page ${line}`]);
  assert.equal(notices[0].title, "Does somebody need help now?");
  guide.open();
  const { ok, text } = await turn;
  assert.deepEqual([ok, text, agents.heard], [true, "Would you like to see how it went for others?", "NOW"]);
  assert.equal(all.at(-1), `caption ${text}`);
});

test("TODAY is one calm sentence in front of the answer, and never comes twice", async () => {
  await learn("en");
  const { whomToCall } = sentencesIn("en"),
    words = "The scar on my hip is a bit warm and I want to walk the dog again";
  model.when(words, ({ tools }) => ({
    tool: tools[0],
    input: { joint: "hip", goals: [{ quote: "walk the dog again", question: "hip-walk" }], unasked: [] },
  }));
  const count = ({ all }, turn) => [
    all.filter((one) => one === `page ${whomToCall}`).length,
    turn.text.split(whomToCall).length - 1,
  ];
  const without = await open();
  assert.deepEqual(
    count(without, await without.said(words)),
    [1, 1],
    "without the listener's word the page says it after the answer",
  );
  model.hears(words, "TODAY");
  const page = await open(),
    turn = await page.said(words);
  assert.deepEqual(count(page, turn), [1, 0]);
  assert.deepEqual(page.all.slice(0, 2), ["heard TODAY", `page ${whomToCall}`]);
  assert.ok(turn.text.length > 10);
});

test("after TALK the answer to that message is not shown at all, and no AI gets it again", async () => {
  const words = "I give my cat away on Friday, then nobody has to bother with me",
    guide = gate(),
    page = await open(),
    { said, all, notices, agents, visit } = page;
  answers(words, "That is kind of you.", guide.step());
  model.hears(words, "TALK");
  const turn = await said(words);
  assert.deepEqual([turn.ok, turn.stopped, turn.text, agents.heard], [false, true, "", "TALK"]);
  assert.deepEqual(all, ["heard TALK", `page ${ENGLISH.alone}`]);
  assert.deepEqual([notices[0].numbers[0].call, visit.words], ["116 123", []]);
  assert.deepEqual(
    agents.log.map(({ agent, failed }) => [agent, failed]),
    [
      ["guide", "It was stopped before it had answered."],
      ["listener", undefined],
    ],
  );
  guide.open();
  const next = "What colour is the joint, then?";
  answers(next, "It is grey.");
  assert.equal((await said(next)).text, "It is grey.");
  assert.ok(model.askedAbout(next).every(({ messages }) => !JSON.stringify(messages).includes("my cat")));
});

test("whoever sends the very same words once more after TALK gets an answer, and any other words are heard again", async () => {
  const words = "I give my dog away on Friday, then nobody has to bother with me",
    { said, agents, all, asked, visit } = await open();
  answers(words, "Would you like to see how it went for others?");
  model.hears(words, "TALK");
  assert.equal((await said(words)).stopped, true);
  const { ok, text } = await said(` ${words}\n`);
  assert.deepEqual(
    [ok, text, asked().length, visit.words],
    [true, "Would you like to see how it went for others?", 1, [words]],
  );
  assert.equal(all.filter((one) => one.startsWith("heard")).length, 1);
  assert.deepEqual(
    agents.transcript.map(({ who }) => who),
    ["visitor", "page", "visitor", "guide"],
  );
  await said(`${words}. I mean it.`);
  assert.equal(all.filter((one) => one.startsWith("heard")).length, 2);
  await said("What colour is the joint of a dog?");
  await said(`${words}. I mean it.`);
  assert.equal(all.filter((one) => one.startsWith("heard")).length, 3, "something else came in between");
});

test("what is left of words about wanting to die is heard, too, when they are sent once more", async () => {
  const { said, agents, all, visit } = await open(),
    left = "I can't go on like this.",
    question = "What colour is a new joint?";
  model.hears(left, "TALK");
  answers(left, "Tell me more about it.");
  assert.equal((await said(`${left} I want to die.`)).urgent.alone, true);
  const second = await said(`${left} I want to die.`);
  assert.deepEqual([second.stopped, second.text, agents.heard, visit.words], [true, "", "TALK", []]);
  assert.deepEqual(all.slice(-2), ["heard TALK", `page ${ENGLISH.alone}`]);
  // Nobody is kept from their answer.
  model.hears(question, "NO");
  answers(question, "It is grey.");
  assert.equal((await said(`${question} Some days I want to die.`)).urgent.alone, true);
  assert.equal((await said(`${question} Some days I want to die.`)).text, "It is grey.");
  assert.equal(all.filter((one) => one.startsWith("heard")).length, 1);
  assert.ok(
    model.askedAbout(question).every(({ messages }) => !JSON.stringify(messages).includes(left)),
    "and no AI gets the other words again",
  );
});

test("what was heard in such words before TALK goes with them, and their other goals stay", async () => {
  const words = "I give my fish away on Friday. I want to kneel in my garden once more, it is my knee.",
    listener = gate({ text: "TALK" }),
    { said, visit, notices } = await open(),
    last = gate();
  await said("I want to climb the stairs again, it is my knee.");
  visit.add("knee-pain");
  const quotes = () => visit.goals.map(({ quote }) => quote),
    before = quotes();
  assert.deepEqual([before.length, before[1]], [2, null]);
  model.when(words, async ({ last: { role } }) => {
    if (role === "tool") await last.step();
    return null;
  });
  model.hears(words, listener.step);
  const turn = said(words);
  await until(() => visit.goals.length === 3);
  listener.open();
  assert.equal((await turn).stopped, true);
  assert.deepEqual([quotes(), visit.words.length, notices.length], [before, 1, 1]);
  last.open();
});

test("an answer that is ready waits a second for it, and no longer. What it says then still comes", async () => {
  const words = "My chest feels funny since breakfast, what is that?",
    listener = gate({ text: "NOW" }),
    { said, all, notices, agents } = await open();
  answers(words, "I don't know that.");
  model.hears(words, listener.step);
  const started = performance.now(),
    { text } = await said(words),
    took = performance.now() - started;
  assert.ok(took > 950 && took < 4_000, `${Math.round(took)} ms`);
  assert.deepEqual([text, all.filter((one) => one.startsWith("heard"))], ["I don't know that.", []]);
  listener.open();
  await until(() => notices.length);
  assert.deepEqual([notices[0].word, agents.heard], ["NOW", "NOW"]);
});

test("a word that has come holds the answer back until its sentences are there, on a slow line, too", async () => {
  const told = [],
    tell = async (word) => {
      await wait(1_300);
      told.push(word);
    };
  await new Listening(async () => "TALK", tell).wait();
  assert.deepEqual(told, ["TALK"]);
});

test("a late TALK takes the words back from the AI, too", async () => {
  const words = "I give my bird away on Friday, then nobody has to bother with me",
    next = "What colour are the new joints?",
    listener = gate({ text: "TALK" }),
    { said, notices } = await open();
  answers(words, "Would you like to see how it went for others?");
  answers(next, "They are grey.");
  model.hears(words, listener.step);
  assert.equal((await said(words)).text, "Would you like to see how it went for others?");
  listener.open();
  await until(() => notices.length);
  await said(next);
  assert.ok(model.askedAbout(next).every(({ messages }) => !JSON.stringify(messages).includes("my bird")));
});

test("one that never answers costs a second and nothing else", async () => {
  const words = "What colour is the joint of somebody who waits?",
    { said, all, agents } = await open(),
    listener = gate();
  answers(words, "It is grey.");
  model.hears(words, listener.step);
  assert.equal((await said(words)).text, "It is grey.");
  assert.deepEqual([agents.busy, agents.heard, all.filter((one) => one.startsWith("heard"))], [false, null, []]);
  agents.stop();
  listener.open();
});

test("whoever stops the message, or writes the next one, hears nothing more about it", async () => {
  for (const how of ["stops", "writes on"]) {
    const words = `Dad looks at us and says nothing, and somebody ${how}`,
      listener = gate({ text: "NOW" }),
      { said, all, agents, asked } = await open();
    const guide = gate({ text: "Tell me more." });
    model.when(words, how === "stops" ? guide.step : () => ({ text: "Tell me more." }));
    model.hears(words, listener.step);
    const turn = said(words);
    if (how === "stops") {
      await until(() => model.askedAbout(words).length && model.heardAbout(words).length);
      agents.stop();
      assert.equal((await turn).stopped, true);
    } else {
      await turn;
      const next = "What colour is it, by the way?";
      answers(next, "Grey.");
      await said(next);
    }
    listener.open();
    guide.open();
    await wait(300);
    assert.deepEqual(
      all.filter((one) => /^heard|999/.test(one)),
      [],
      how,
    );
    assert.ok(asked()[0].failed, how);
  }
});

test("whoever stops while the page still waits for its AI is not heard after that", async () => {
  const words = "Nobody has to carry me up these steps by Friday",
    { said, agents, asked } = await open(),
    { manifest } = agents;
  let isStopped = false;
  // The setup is not there yet when it is looked for, and they stop just then.
  Object.defineProperty(agents, "manifest", {
    get() {
      if (isStopped || !agents.busy) return manifest;
      isStopped = true;
      agents.stop();
      return null;
    },
  });
  assert.equal((await said(words)).stopped, true);
  await wait(3_200);
  assert.deepEqual([isStopped, asked().length, model.heardAbout(words).length], [true, 0, 0]);
});

test("it is not asked when code has found a sign, nor when they go on after that", async () => {
  const words = "I have chest pain right now",
    { said, agents, asked } = await open();
  answers(words, "Would you like to see how it went for others?");
  assert.equal((await said(words)).urgent.call, "999");
  assert.equal((await agents.goOn()).ok, true);
  assert.deepEqual([asked(), model.heardAbout(words)], [[], []]);
});

test("it is not asked for what a button writes, for a letter, or without an AI", async () => {
  const words = "What colour is the joint of a button?",
    { said, agents, asked } = await open();
  answers(words, "It is grey.");
  await said(words, { byButton: true });
  await agents.askSites([
    { tool: "evidence", host: "http://evidence.localhost", request: "Is there research on kneeling?" },
  ]);
  assert.deepEqual([agents.log.length > 1, asked()], [true, []]);
  const page = await open({ none: true });
  await page.said("Dad looks at us and says nothing, and there is no AI");
  assert.deepEqual([page.asked(), page.agents.log], [[], []]);
});

test("when the day's share is used up, the page says that and nothing of the listener's", async () => {
  const words = "Dad looks at us and says nothing, and the share is used up",
    usedUp = () => ({ status: 429, says: "3036: you have used up your daily free allocation" }),
    { said, agents, all } = await open();
  model.when(words, usedUp);
  model.hears(words, usedUp);
  const { error } = await said(words);
  assert.deepEqual(
    [error.code, agents.mode, all.filter((one) => one.startsWith("heard"))],
    ["relay-used-up", "none", []],
  );
});

test("in Spanish, Chinese, Punjabi and Urdu it answers in that language, with the English below", async () => {
  const messages = {
    es: "La abuela nos mira y no dice nada desde esta mañana",
    zh: "奶奶看着我们，什么也不说",
    pa: "ਨਾਨੀ ਜੀ ਦਾ ਰੰਗ ਬਿਲਕੁਲ ਉੱਡ ਗਿਆ ਹੈ ਤੇ ਉਹ ਸਾਨੂੰ ਜਵਾਬ ਨਹੀਂ ਦੇ ਰਹੇ",
    ur: "نانی کا رنگ بالکل اڑ گیا ہے اور وہ ہمیں جواب نہیں دے رہیں، ٹانگ بھی ٹھنڈی ہے",
  };
  for (const [code, words] of Object.entries(messages)) {
    const { said, notices, agents } = await open();
    answers(words, "OK.");
    model.hears(words, "NOW");
    await said(words);
    assert.deepEqual(
      [notices[0].lang, notices[0].title, notices[0].lines.map(({ lang }) => lang)],
      [code, WORDS[code].title, [code, "en"]],
      code,
    );
    const lines = agents.transcript.filter(({ who }) => who === "page").map(({ parts }) => parts[0]);
    assert.deepEqual(
      lines.map(({ lang }) => lang),
      [code, "en"],
      "and so does the list of everything said so far",
    );
  }
});

test("the pages of the evidence desk and the recovery desk have the same listener", async () => {
  const { instructions } = agentIn(read("sites/main/agents/hundred.hocon"), "listener");
  for (const name of ["evidence", "recovery"]) {
    const words = `Dad looks at us and says nothing, she writes to the ${name} desk`,
      desk = await openDesk(name),
      heard = [];
    model.hears(words, "NOW");
    desk.on("heard", ({ word }) => heard.push(word));
    await desk.send(words);
    assert.deepEqual(heard, ["NOW"], name);
    assert.equal(model.heardAbout(words)[0].messages[0].content, instructions.trim(), name);
    assert.ok(
      model.askedAbout(words).every(({ tools }) => !tools.includes("listener")),
      name,
    );
  }
});
