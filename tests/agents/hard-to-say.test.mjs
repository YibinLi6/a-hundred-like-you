// What people say early on and nobody likes to answer: that somebody has died, whether they could die themselves,
// whether our numbers are true, and what their chances are. In all ten languages, without an AI.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { catalogue, load } from "./helpers/source.mjs";
import { close, openPage } from "./helpers/web.mjs";

const { sentencesIn } = await load("sites/main/js/sentences.js"),
  { Words } = await load("shared/agents/words.js");
const { languageOf } = await load("shared/agents/language.js"),
  { topicsIn } = await load("shared/agents/topics.js");
after(close);

/** Says something as the first message, and tells what is on the page then. */
async function first(words, language) {
  const page = await openPage({ none: true });
  if (language) page.visit.finder.language = language;
  const { text } = await page.said(words);
  return {
    text,
    asked: page.asked,
    goals: page.visit.goals.map(({ question, quote }) => question ?? quote),
    say: sentencesIn(page.visit.finder.language),
    language: page.visit.finder.language,
  };
}

const DEATHS = {
  en: ["My husband died in May.", "I lost my wife last year and I live alone now."],
  es: ["Mi marido falleció en mayo.", "Mi mujer murió en marzo."],
  fr: ["Ma femme est morte en mars.", "Mon mari est décédé en mai."],
  de: ["Meine Frau ist im März gestorben.", "Mein Mann ist verstorben."],
  it: ["Mia moglie è morta a marzo."],
  pt: ["A minha mulher morreu em março."],
  pl: ["Moja żona zmarła w marcu."],
  ro: ["Soția mea a murit în martie."],
  tr: ["Karım martta vefat etti.", "Eşimi mayısta kaybettik."],
  zh: ["我老伴三月份去世了", "我老公走了三年了"],
};
test("whoever tells of a death hears a kind word, and nothing about goals", async () => {
  for (const [language, texts] of Object.entries(DEATHS)) {
    for (const words of texts) {
      const { text, goals, asked } = await first(words);
      assert.equal(text, sentencesIn(language).sorry, words);
      assert.deepEqual([goals, asked], [[], []], words);
    }
  }
  const { text, say } = await first("My wife died in March. She had the hip done in January.");
  assert.ok(text.startsWith(say.sorry) && text.endsWith(say.nobodyCounted), text);
});

test("a goal next to it is heard as ever", async () => {
  const { text, goals, say } = await first("My wife died in March. I want to walk to the churchyard on my own.");
  assert.ok(text.startsWith(say.sorry), text);
  assert.deepEqual(goals, ["knee-walk"]);
});

const DYING = {
  en: ["How many people die?", "What are my chances of dying?", "I'm scared I won't wake up from the anaesthetic"],
  es: ["¿Cuántas personas mueren?", "¿Me puedo morir en la operación?"],
  fr: ["Combien de personnes meurent ?"],
  de: ["Kann ich daran sterben?"],
  it: ["Si può morire durante l'operazione?"],
  pt: ["Posso morrer da operação?"],
  pl: ["Czy można od tego umrzeć?"],
  ro: ["Pot să mor la operație?"],
  tr: ["Bu ameliyatta ölüm riski var mı?"],
  zh: ["手术会死人吗？"],
};
test("a question on dying is no wish: the page says that nobody counted it here", async () => {
  for (const [language, texts] of Object.entries(DYING)) {
    for (const words of texts) {
      const { text, goals, asked } = await first(words);
      assert.equal(text, sentencesIn(language).nobodyCounted, words);
      assert.deepEqual([goals, asked], [[], []], words);
    }
  }
});

test("a fear of dying next to a goal is answered, too", async () => {
  for (const [words, language] of [
    ["I'd love to walk to church again but I'm scared I'd die on the table", "en"],
    ["Quiero volver a arrodillarme, pero me da miedo morir en la operación.", "es"],
    ["我想再跪下来种菜，但是怕手术中会死", "zh"],
  ]) {
    const { text, goals } = await first(words);
    assert.equal(goals.length, 1, words);
    assert.ok(text.endsWith(sentencesIn(language).nobodyCounted), text);
  }
});

test("nobody dies of what is only said so", async () => {
  const words = new Words(catalogue);
  for (const text of [
    "dying for a proper soak in the bath, how soon can I",
    "I'm dying of boredom, when can I drive?",
    "I am scared to death of needles",
    "Me muero de ganas de bañarme, ¿cuándo puedo?",
    "Je suis mort de fatigue, c'est normal ?",
    "Muoio dalla voglia di ballare, quando posso?",
    "Morro de vontade de dançar, quando posso?",
    "Ich sterbe vor Langeweile, wann darf ich fahren?",
    "Umieram z nudów, kiedy mogę prowadzić?",
    "Mor de dor să dansez, când pot?",
    "Sıkıntıdan ölüyorum, ne zaman araba sürebilirim?",
    "膝盖痛死了，能吃什么药？",
  ]) {
    await words.learn(text);
    assert.equal(words.asksAboutDying(text), false, text);
  }
});

// [are they true, what are my chances, what comes after the operation]
const QUESTIONS = {
  en: ["Are these numbers true?", "What are my chances?", "What happens after surgery?"],
  es: ["¿Son verdad estos números?", "¿Qué posibilidades tengo?", "¿Qué pasa después de la operación?"],
  fr: ["Ces chiffres sont-ils vrais ?", "Quelles sont mes chances ?", "Que se passe-t-il après l'opération ?"],
  de: ["Stimmen diese Zahlen?", "Wie stehen meine Chancen?", "Was passiert nach der Operation?"],
  it: ["Questi numeri sono veri?", "Che probabilità ho?", "Cosa succede dopo l'operazione?"],
  pt: ["Estes números são verdadeiros?", "Quais são as minhas hipóteses?", "O que acontece depois da operação?"],
  pl: ["Czy te liczby są prawdziwe?", "Jakie mam szanse?", "Co się dzieje po operacji?"],
  ro: ["Cifrele astea sunt adevărate?", "Ce șanse am?", "Ce se întâmplă după operație?"],
  tr: ["Bu rakamlar doğru mu?", "Şansım ne kadar?", "Ameliyattan sonra ne oluyor?"],
  zh: ["这些数字是真的吗？", "我的机会有多大？", "手术后会怎么样？"],
};
for (const [language, [areTrue, chances, whatThen]] of Object.entries(QUESTIONS)) {
  test(`${language}: whether our numbers are true, what the chances are, and what comes after the operation`, async () => {
    const trust = await first(areTrue);
    assert.equal(trust.text, sentencesIn(language).whereFrom, areTrue);
    const odds = await first(chances);
    assert.match(odds.text, /\[everyone:knee-better\]|\d/, `${chances}: ${odds.text}`);
    assert.deepEqual([odds.goals, odds.asked], [[], []], chances);
    const { asked, goals } = await first(whatThen);
    assert.deepEqual([asked.length, goals], [1, []], whatThen);
  });
}

test("a number is asked about in a language that we hear from the words around it", () => {
  // Where nothing tells, the page stays in the language it is in.
  for (const [language, [areTrue]] of Object.entries(QUESTIONS))
    assert.equal(languageOf(areTrue)?.code ?? "en", language, areTrue);
});

test("a Latin word in a Chinese line counts only as a whole word", async () => {
  const words = new Words(catalogue);
  await words.learn("手术后会怎么样？");
  for (const text of ["What happens after surgery?", "She said so."])
    assert.doesNotMatch(words.topicsIn(text).join(), /app|robot/, text);
  assert.ok(topicsIn("What happens after surgery?").includes("recovery"));
});
