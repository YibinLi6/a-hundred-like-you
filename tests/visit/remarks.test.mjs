// Somebody told the page of a wish that nobody was asked about, and it named the closest question. What they say to that is
// often a remark on it. It is no other wish, so "I heard three things" would be wrong.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openVisit } from "./helpers/world.mjs";

const RIDING = "I've ridden horses all my life. How many people get back in the saddle after a new hip?";
/** The goals after an AI has taken `quote` from `words` for one more wish that nobody was asked about. */
async function after(words, quote = words, closest = ["hip-stand"]) {
  const { visit } = await openVisit({ words: [RIDING] });
  visit.propose({ joint: "hip", unasked: [{ quote: RIDING.slice(5), closest: ["hip-walk"] }] });
  visit.say(words);
  visit.propose({ joint: "hip", unasked: [{ quote, closest }] });
  return visit.goals.map((goal) => goal.quote);
}

test("a remark on the closest question is no other wish, in any of ten languages", async () => {
  for (const words of [
    "Getting on a horse is a lot harder than that",
    "Is that the same as riding though",
    "That's not the same as riding a horse",
    "But that is different",
    "Isn't riding harder than this",
    "Montar a caballo es mucho más difícil que eso",
    "Eso no es lo mismo que montar",
    "Monter à cheval est bien plus dur que ça",
    "Ce n'est pas la même chose",
    "Reiten ist viel schwerer als das",
    "Das ist nicht dasselbe wie Reiten",
    "Andare a cavallo è molto più difficile di quello",
    "Non è la stessa cosa",
    "Montar a cavalo é muito mais difícil do que isso",
    "Isso é diferente",
    "Jazda konna jest o wiele trudniejsza niż to",
    "To nie to samo co jazda",
    "Călăria e mult mai grea decât asta",
    "Nu e același lucru",
    "Ata binmek bundan çok daha zor",
    "Bu aynı şey değil",
    "骑马比这难多了",
    "那和骑马不一样",
  ])
    assert.equal((await after(words)).length, 1, words);
});

test("another wish is still one, also when it is put next to the first", async () => {
  for (const words of [
    "I'd also like to ski again",
    "And what about ice skating",
    "I want to play the cello in an orchestra",
    "I would like to dance the way I did at my wedding",
    "También quiero esquiar",
    "Je voudrais aussi refaire du ski",
    "Ich möchte auch wieder Ski fahren",
    "Vorrei anche tornare a sciare",
    "Também quero voltar a esquiar",
    "Chcę też znowu jeździć na nartach",
    "Vreau și să schiez din nou",
    "Tekrar kayak yapmak da istiyorum",
    "我还想再滑雪",
  ])
    assert.equal((await after(words)).length, 2, words);
});

test("the first thing that somebody says is on the page, whatever it is compared with", async () => {
  const words = "I want to do something harder than that";
  const { visit } = await openVisit({ words: [words] });
  visit.propose({ joint: "hip", unasked: [{ quote: words, closest: ["hip-walk"] }] });
  assert.equal(visit.goals.length, 1);
});
