// What leaves the page, beyond the requests that the other tests compare: a voice that reads aloud somewhere
// else, and a long talk with the guide, which has said the visitor's own figures on the way.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene, textOf, write } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
/** The visitor of our example, and somebody who has answered everything differently. */
const HER = { start: 0, taps: { sex: "woman", disability: "yes" } },
  HIM = { start: -1, taps: { sex: "man", disability: "no" } };

/** What the AI was sent, without what is chance: the mark of a visit, the names of calls, and which desk sent its cards first. */
const plain = (messages, mark) =>
  JSON.stringify(messages)
    .replaceAll(mark, "")
    .replace(/call_[0-9a-f-]{36}/g, "call")
    .replace(/(?<=Cards: )[^\\"]+(?=\.)/g, (cards) => cards.split("; ").sort().join("; "));

/** The voices of Chrome on Windows in American English: [name, language, whether it is on this computer]. A Mac has a British one of its own. */
const WINDOWS = [
  ["Microsoft David - English (United States)", "en-US", true],
  ["Microsoft Zira - English (United States)", "en-US", true],
  ["Google Deutsch", "de-DE", false],
  ["Google US English", "en-US", false],
  ["Google UK English Female", "en-GB", false],
  ["Google UK English Male", "en-GB", false],
];

/** A browser with these voices. What it is asked to say goes into `spoken`: [{ text, voice, isHere }]. */
const withVoices = (voices) => (page) =>
  page.addInitScript((voices) => {
    globalThis.spoken = [];
    const all = voices.map(([name, lang, localService]) => ({
      name,
      lang,
      localService,
      voiceURI: name,
      default: false,
    }));
    Object.defineProperty(globalThis, "speechSynthesis", {
      value: {
        speaking: false,
        getVoices: () => all,
        cancel() {},
        addEventListener() {},
        speak: ({ text, voice }) => {
          globalThis.spoken.push({ text: String(text), voice: voice.name, isHere: voice.localService });
        },
      },
    });
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  }, voices);

export function troubleLeaving(world) {
  // Chrome sends what its "Google" voices read to a server, and says so: their localService is false. The words
  // are the visitor's answers: "Counted from 10,068 women with a disability who could not kneel down…".
  test("what is read aloud is read by a voice on this computer", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], HER),
      place: KNEELING,
      before: withVoices(WINDOWS),
    });
    await answered(page);
    await page.locator("#answer").getByRole("button", { name: "Read this aloud" }).click();
    const [{ text, voice, isHere }] = await page.evaluate(() => globalThis.spoken);
    assert.match(
      text,
      /women with a disability who could not kneel down/,
      "the words have the visitor's answers in them",
    );
    assert.ok(isHere, `“${voice}” is a voice on the internet`);
  });

  test("where every voice is on the internet, nothing is read aloud", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], HER),
      place: KNEELING,
      before: withVoices(WINDOWS.filter(([, , isHere]) => !isHere)),
    });
    await answered(page);
    assert.equal(await page.locator("#answer").getByRole("button", { name: "Read this aloud" }).count(), 0);
  });

  // The guide has said "These are 10,068 women with a disability" by then. What the AI reads of that later is
  // the sentence that everybody gets.
  test("an AI that reads the talk so far learns nothing of what was tapped", async (t) => {
    // The page answers by itself but for the third and the last one.
    const again = "Say that again in plain words, please.",
      asks = ["Who are these people?", "What happened to the others?", again, "Did anyone get worse?", again];
    // The guide says whom to call unless the listener has answered by then. On a busy computer that is chance, so it never has here.
    const listener = gate();
    t.after(listener.open);
    const visits = await Promise.all(
      [HER, HIM].map(async (own, i) => {
        const mark = ` (${i})`,
          said = [];
        world.sites.model.hears(mark, listener.step);
        const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"], own), place: KNEELING });
        await answered(page);
        for (const words of asks) {
          await write(page, words + mark);
          await page.keyboard.press("Enter");
          said.push(await caption(page));
          await scene(page, "answer");
        }
        return { said, read: world.sites.model.askedAbout(mark).map(({ messages }) => plain(messages, mark)) };
      }),
    );
    assert.match(visits[0].said[0], /women with a disability/);
    assert.match(visits[1].said[0], /men without a disability|men who do not/i);
    for (const says of ["These are [people:knee-kneel] people", "[worse:knee-kneel] it was worse"])
      assert.ok(
        visits[0].read.some((read) => read.includes(says)),
        `the AI has read no “${says}”`,
      );
    assert.deepEqual(visits[0].read, visits[1].read);
  });

  test("without an AI nobody says that one reads along", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { ...HER, off: true }),
      place: KNEELING,
    });
    await answered(page);
    await write(page, "Who sees my answers?");
    await page.keyboard.press("Enter");
    const said = await caption(page);
    assert.match(
      said,
      /^When the AI is on, it reads what you type and the goals on your list\. Your answers about yourself never leave this page/,
    );
    assert.doesNotMatch(await textOf(page, "#answer"), /AI reads/);
  });
}
