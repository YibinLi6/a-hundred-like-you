// "Here is what people said. La mayoría puede arrodillarse." An AI writes in two languages at once when somebody did so
// before it, and what it makes up in the second one has to go like the rest.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { fetchChecks } = await load("shared/agents/checks.js");
const { languageOf } = await load("shared/agents/language.js");
const { urgentSign } = await load("shared/agents/urgent.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const { CLAIMS } = await load("shared/guard/claims.js");
const { guard, leavesAlone } = await load("shared/guard/guard.js");
const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
const judgements = fixture("judgements"),
  must = fixture("must"),
  aboutUs = fixture("about-us"),
  alone = fixture("alone");

const ENGLISH = "Here is what people said about kneeling and about walking in the park again.";
const isWrong = (text) => advises(text) || guard(text).some(({ type }) => type === "struck");

test("a message in two languages fetches the words of both", async () => {
  await fetchChecks("I want to walk to the shops with my mum again. Annem diz çökmek istiyor ama yapamıyor.");
  assert.deepEqual(CLAIMS.codes, ["en", "tr"]);
  await Promise.all([learnToRead(), urgentSign("Hm.")]); // from here on every language is here
});

for (const code of ["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"]) {
  const inIt = (texts) => texts.filter((text) => languageOf(text)?.code === code);

  test(`${code}: what is made up behind an English sentence is found as well`, () => {
    const texts = inIt([
      ...["calm", "odds", "praise", "compare"].flatMap((kind) => judgements[kind][code]),
      ...must[code].orders,
      ...aboutUs.wrong[code],
    ]).filter(isWrong);
    assert.ok(texts.length > 20, `${texts.length}`);
    assert.deepEqual(
      texts.filter((text) => !isWrong(`${ENGLISH} ${text}`)),
      [],
    );
  });

  test(`${code}: what is honest stands behind an English sentence, too`, () => {
    assert.deepEqual(
      [...must[code].honest, ...aboutUs.right[code]].filter((text) => isWrong(`${ENGLISH} ${text}`)),
      [],
    );
  });

  test(`${code}: whoever tells of a sign after an English sentence is not left alone with it`, () => {
    const [heard] = alone.said.en,
      signs = inIt(alone.sign[code]);
    assert.ok(signs.length > 4, `${signs.length}`);
    assert.deepEqual(
      signs.filter(
        (words) => leavesAlone(heard, `I want to walk in the park with my friends again. ${words}`) !== "new",
      ),
      [],
    );
  });
}
