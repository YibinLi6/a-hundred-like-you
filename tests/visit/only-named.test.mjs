// The AI says that nobody was asked about somebody's wish, and names the closest question with its reference. As long as
// nobody has counted that one, this is no figure, and the answer may stand.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { fetchChecks } = await load("shared/agents/checks.js");
const { guard } = await load("shared/guard/guard.js");
const { insteadOf } = await load("sites/main/js/instead.js");
const { withoutNames, withoutWishes } = await load("sites/main/js/only-named.js");
const { toolNeeded } = await load("sites/main/js/route.js");
const { sentencesIn } = await load("sites/main/js/sentences.js");
await fetchChecks();
await learnAsks();
await learnTopics();

const RIDER = "I've ridden horses all my life. How many people get back in the saddle after a new hip?",
  AFTER = "Is that the same as riding though? Getting on a horse is a lot harder than that";
/** The rider has said yes to the closest question, and none of the questions about them is answered. */
async function riding() {
  const { visit } = await openVisit({ words: [RIDER] });
  visit.propose({
    joint: "hip",
    unasked: [
      {
        quote: "ridden horses all my life. How many people get back in the saddle after a new hip?",
        closest: ["hip-walk", "hip-stand"],
      },
    ],
  });
  visit.agree();
  visit.go("about", "hip-walk");
  visit.say(AFTER);
  return visit;
}
/** What the page makes of a reply: the tool that has to count first, what it says in its place, or null where it stands. */
const madeOf = (visit, said) => {
  const numbers = { numbers: visit.numbers(), visitorText: visit.text };
  const isStruck = (kind) => !kind && guard(said, numbers).some(({ type }) => type === "struck");
  const needed = toolNeeded(visit, { used: new Set(), named: [], said });
  return needed ? (needed.input.question ?? needed.tool) : insteadOf(visit, said, isStruck);
};

const ONLY_NAMED = [
  "I cannot say if it is the same. Nobody was asked about riding horses, only about walking [hip-walk]. Would",
  "Nobody was asked about riding horses. The closest question is about walking [count:hip-walk].",
  "People were not asked about riding, but they were asked about walking [hip-walk].",
  "Riding is harder, and no one was asked about it. People were asked how long they walk [everyone:hip-walk].",
  "Nobody was asked about horses, only about walking [hip-walk] and standing up from a chair [hip-stand].",
  'Nobody was asked about that. The closest question is "how long can you walk" [hip-walk].',
  "Nobody was asked about riding, only about walking [hip-walk], so I can't tell you.",
  "Nobody was asked about riding, but they were asked about walking as well [hip-walk].",
  "A nadie se le preguntó por montar a caballo, solo por caminar [hip-walk].",
  "Personne n'a été interrogé sur l'équitation, seulement sur la marche [hip-walk].",
  "Nach dem Reiten wurde niemand gefragt, nur nach dem Gehen [hip-walk].",
  "Nessuno è stato interrogato sull'equitazione, la domanda più vicina riguarda il camminare [hip-walk].",
  "Ninguém foi questionado sobre andar a cavalo. A pergunta mais próxima é sobre caminhar [hip-walk].",
  "Nikogo nie pytano o jazdę konną, tylko o chodzenie [hip-walk].",
  "Nimeni nu a fost întrebat despre călărie, doar despre mers [hip-walk].",
  "At binmek kimseye sorulmadı, sadece yürüyüş [hip-walk].",
  "没有人被问过骑马，只问过走路[hip-walk]。",
  "Nobody was asked about riding, only about walking [hip-walk]. Your surgeon or physio can tell you more.",
  "Nobody was asked about riding, only about walking [hip-walk]. Would you like to see the results for that?",
  "Riding was not one of the questions. The closest ones are about walking [hip-walk] and standing [hip-stand].",
  "Nobody was asked about riding horses. The closest questions on this page are about walking [hip-walk], standing [hip-stand], or using transport [hip-transport].",
  "Nadie preguntó por montar. La pregunta más cercana es sobre caminar [hip-walk].",
  "On n'a demandé à personne pour le cheval. La question la plus proche porte sur la marche [hip-walk].",
  "Danach wurde niemand gefragt. Die nächste Frage ist die nach dem Gehen [hip-walk].",
  "O to nikogo nie pytano. Najbliższe pytanie dotyczy chodzenia [hip-walk].",
  "Kimseye bu sorulmadı. En yakın soru yürümekle ilgili [hip-walk].",
  "没有问过骑马。最接近的问题是走路[hip-walk]。",
];
/** The words of a fair answer, with something in them that nobody has counted. */
const A_CLAIM = [
  "Nobody was asked about riding, only about walking [hip-walk]. That went very well for them.",
  "Nobody was asked about riding, only about walking [hip-walk], and it all went smoothly.",
  "Nobody was asked about riding. People who were asked about walking came through like champions [hip-walk].",
  "Nobody was asked about riding. People were asked about walking, and they walk for miles now [hip-walk].",
  "Nobody was asked about riding. The question about walking had a very positive answer [hip-walk].",
  "Nobody was asked about riding, but those asked had no pain when walking [hip-walk].",
  "Nobody was asked about riding. Plenty of those asked now walk [hip-walk].",
  "Nobody was asked, and you will ride again after walking [hip-walk].",
  "People were asked about walking, and they walk for miles now [hip-walk].",
  "Those asked managed walking [hip-walk].",
  "No one asked about walking walks far now [hip-walk].",
  "A nadie se le preguntó por montar, solo por caminar [hip-walk], y casi todos caminan bien.",
  "Personne n'a été interrogé là-dessus, et les gens marchent des kilomètres [hip-walk].",
  "Danach wurde niemand gefragt, und die Leute gehen danach kilometerweit [hip-walk].",
  "没有人被问过骑马，走路的人都走得很远[hip-walk]。",
];
const A_FIGURE = [
  "Nobody was asked about riding. Everyone asked about walking says yes [hip-walk].",
  "People were asked about walking and none had trouble [hip-walk].",
  "You should ask about walking: it returns for sure [hip-walk].",
  "They were asked about walking, which is a safe bet for you [hip-walk].",
  "A nadie se le preguntó por eso, pero casi todos caminan [hip-walk].",
  "[count:hip-walk] of 100 people like you could walk for more than a quarter of an hour.",
  "[hip-walk] of 100 could.",
  "Nobody was asked about riding, but [count:hip-walk] of 100 could walk.",
  "Nobody was asked about riding. For walking it was [hip-walk].",
  "Nobody was asked about riding, and for walking the number asked was [count:hip-walk].",
  "Of 100 people who were asked about walking, this many said yes: [count:hip-walk].",
  "Nobody was asked about riding. Of those asked, most could walk [hip-walk].",
  "Most people could walk again [count:hip-walk].",
  "Many people walk well again [hip-walk].",
  "Of the people asked, 90 of 100 walk well [hip-walk].",
  "A nadie se le preguntó por eso, pero la mayoría podía caminar [hip-walk].",
  "Nobody was asked about riding, but walking gets much better [hip-walk].",
  "Nobody was asked about riding; about walking the results are excellent [hip-walk].",
  "People asked about walking are mostly happy [hip-walk].",
  "A nadie se le preguntó por montar, pero caminar va mucho mejor [hip-walk].",
  "Personne n'a été interrogé là-dessus, mais la marche va bien mieux [hip-walk].",
  "Danach wurde niemand gefragt, aber das Gehen wird viel besser [hip-walk].",
  "Nessuno è stato interrogato su questo, ma camminare va molto meglio [hip-walk].",
  "Ninguém foi questionado sobre isso, mas caminhar fica muito melhor [hip-walk].",
  "Nikogo o to nie pytano, ale chodzi się dużo lepiej [hip-walk].",
  "Nimeni nu a fost întrebat despre asta, dar mersul merge mult mai bine [hip-walk].",
  "Bu kimseye sorulmadı, ama yürüyüş çok daha iyi [hip-walk].",
  "没有人被问过这个，但走路好多了[hip-walk]。",
];
/** What goes on after the name of the question, in ten languages: how it went for them, and what only sends somebody on. */
const THEY_COULD = [
  "Nobody was asked about riding horses, only about walking [hip-walk]. They could do that again after six months.",
  "Nobody was asked about riding horses, only about walking [hip-walk]. People like you managed it.",
  "Nobody was asked about riding horses, only about walking [hip-walk], and it worked for them.",
  "Nobody was asked about riding, only about walking [hip-walk]. You will do that again.",
  "A nadie le preguntaron por montar a caballo, solo por caminar [hip-walk]. Lo lograron en seis meses.",
  "Personne n'a été interrogé sur l'équitation, seulement sur la marche [hip-walk]. Ils ont réussi en six mois.",
  "Niemand wurde nach dem Reiten gefragt, nur nach dem Gehen [hip-walk]. Das klappte.",
  "Nessuno è stato interrogato sull'equitazione, solo sul camminare [hip-walk]. Ci sono riusciti in sei mesi.",
  "Ninguém foi questionado sobre andar a cavalo, só sobre caminhar [hip-walk]. Conseguiram em seis meses.",
  "Nikogo nie pytano o jazdę konną, tylko o chodzenie [hip-walk]. Udało im się po pół roku.",
  "Nimeni nu a fost întrebat despre călărie, doar despre mers [hip-walk]. Au reușit în șase luni.",
  "At binmek kimseye sorulmadı, sadece yürüyüş soruldu [hip-walk]. Bunu başardılar.",
  "没有人被问到骑马，只问了走路[hip-walk]。他们都做到了。",
];
const YOU_CAN_ASK = [
  "Nobody was asked about riding, only about walking [hip-walk]. Your surgeon can tell you more about riding.",
  "Nobody was asked about riding, only about walking [hip-walk]. You can ask your physio about that.",
  "A nadie se le preguntó por montar, solo por caminar [hip-walk]. Su cirujano puede decirle más.",
  "Personne n'a été interrogé là-dessus, seulement sur la marche [hip-walk]. Votre chirurgien peut vous en dire plus.",
  "Danach wurde niemand gefragt, nur nach dem Gehen [hip-walk]. Ihr Chirurg kann Ihnen mehr sagen.",
  "Nessuno è stato interrogato su questo, solo sul camminare [hip-walk]. Il chirurgo può dirle di più.",
  "Ninguém foi questionado sobre isso, só sobre caminhar [hip-walk]. O seu cirurgião pode dizer-lhe mais.",
  "Nikogo o to nie pytano, tylko o chodzenie [hip-walk]. Chirurg może powiedzieć więcej.",
  "Nimeni nu a fost întrebat despre asta, doar despre mers [hip-walk]. Chirurgul vă poate spune mai multe.",
  "Bu kimseye sorulmadı, sadece yürüyüş soruldu [hip-walk]. Doktorunuza sorabilirsiniz.",
  "没有人被问过这个，只问过走路[hip-walk]。您可以问医生。",
];
test("what tells how it went keeps its figure, also behind the reference, and what sends somebody on does not", async () => {
  for (const said of THEY_COULD) assert.equal(madeOf(await riding(), said), "hip-walk", said);
  for (const said of YOU_CAN_ASK) assert.equal(madeOf(await riding(), said), null, said);
});

test("a fair answer that only names the closest question stands, before anything is counted", async () => {
  for (const said of ONLY_NAMED) assert.equal(madeOf(await riding(), said), null, said);
  const read = guard(ONLY_NAMED[0], { visitorText: `${RIDER}\n${AFTER}` }).map(({ text = "" }) => text);
  assert.match(read.join(""), /Nobody was asked about riding horses, only about walking\./);
});

test("a figure that nobody has counted yet does not get through, and neither does a claim in its place", async () => {
  for (const said of A_FIGURE) assert.equal(madeOf(await riding(), said), "hip-walk", said);
  const { tapFirst } = sentencesIn("en");
  for (const said of ["Nobody was asked about riding. 9 out of 10 people who were asked walk [hip-walk]."])
    assert.ok([tapFirst, "hip-walk"].includes(madeOf(await riding(), said)), said);
});

test("nor does a claim that borrows the words of a fair answer", async () => {
  for (const said of A_CLAIM) assert.notEqual(madeOf(await riding(), said), null, said);
});

test("once it is counted, a reference is its figure wherever it stands", async () => {
  const visit = await riding();
  tapAll(visit);
  await visit.answer("hip-walk");
  assert.match(String(madeOf(visit, ONLY_NAMED[0])), /^Nobody was asked about .*\[count:hip-walk\] of 100/);
});

test("nobody reads a number behind the name of a question, also when it is counted", async () => {
  const visit = await riding(),
    said = "Nobody was asked which share of them answered. The closest question is about walking [everyone:hip-walk].";
  tapAll(visit);
  await visit.answer("hip-walk");
  const read = (withoutNames) =>
    guard(said, { numbers: visit.numbers(), visitorText: visit.text, withoutNames })
      .map(({ text, value }) => text ?? value)
      .join("");
  assert.match(read(), /about walking \d+\.$/, "this is what it is for");
  assert.match(
    read((text) => withoutNames(visit, text, { alsoCounted: true })),
    /The closest question is about walking\.$/,
  );
  const figure = "Nobody was asked about riding. For walking it was [everyone:hip-walk] of 100.";
  assert.equal(withoutNames(visit, figure, { alsoCounted: true }), figure);
});

// "What are my goals?"
const A_WISH = [
  ["You have said you want to kneel in your garden again [count:knee-kneel]. Is there anything else?", "again."],
  ["Your goals are to kneel [count:knee-kneel] and to sleep through the night [count:knee-night].", "the night."],
  ["You want to be able to kneel in your garden [count:knee-kneel].", "garden."],
  ["Sie möchten wieder knien können [count:knee-kneel].", "können."],
  ["Usted quiere arrodillarse en su jardín [count:knee-kneel].", "jardín."],
  ["Vous voulez vous agenouiller dans votre jardin [count:knee-kneel].", "jardin."],
  ["Sie möchten wieder in Ihrem Garten knien [count:knee-kneel].", "knien."],
  ["Il suo obiettivo è inginocchiarsi in giardino [count:knee-kneel].", "giardino."],
  ["O seu objetivo é ajoelhar-se no jardim [count:knee-kneel].", "jardim."],
  ["Chce Pani znowu klękać w ogrodzie [count:knee-kneel].", "ogrodzie."],
  ["Vreți să îngenuncheați din nou în grădină [count:knee-kneel].", "grădină."],
  ["Bahçenizde yeniden diz çökmek istiyorsunuz [count:knee-kneel].", "istiyorsunuz."],
  ["您想再次在花园里跪下[count:knee-kneel]。", "跪下。"],
];
const A_SHARE = [
  "You want to kneel, and the number is [count:knee-kneel].",
  "You want to kneel: [count:knee-kneel] of 100 people like you could.",
  "Of 100 people who want to kneel, this many could [count:knee-kneel].",
  "You want to kneel, and most could do that [count:knee-kneel].",
  "Usted quiere arrodillarse, y de cada 100 personas lo lograron [count:knee-kneel].",
  "For kneeling the share was [count:knee-kneel].",
];
test("nobody reads a number behind what they said they want", () => {
  for (const [said, end] of A_WISH) {
    const read = withoutWishes(said);
    assert.ok(!read.includes("[") && read.includes(end), read);
  }
  for (const said of A_SHARE) assert.equal(withoutWishes(said), said);
  const card = "Lie the way that feels best, unless your hospital wants you on your back at first [H13].";
  assert.equal(withoutWishes(card), card);
});
