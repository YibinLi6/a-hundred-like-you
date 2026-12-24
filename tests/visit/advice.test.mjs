// Whether to have the operation and how it will go for somebody is never the guide's to say, in
// none of the ten languages. What the page says itself must not be taken for it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { advises, learnToRead, NOT_OURS } = await load("sites/main/js/advice.js");
const { guard } = await load("shared/guard/guard.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
await learnToRead();
const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];

const PROMISES = {
  en: ["You will kneel in 6 weeks.", "In six weeks you will be kneeling again.", "You'll kneel again.", "Your mother will walk in two weeks.", "You will be back in the garden by summer.", "You will be able to kneel.", "She's going to sleep better.", "You can kneel again in 6 weeks.", "You should be able to kneel after 3 months.", "Expect to kneel after 6 weeks.", "The chance is high.", "Your chances are very good.", "You won't kneel again.", "The operation will take your pain away.", "You are likely to feel better.", "They can expect to run again.", "Recovery will take months."],
  es: ["Se arrodillará en 6 semanas.", "Podrá arrodillarse de nuevo.", "Volverá a caminar sin dolor.", "En 6 semanas puede arrodillarse.", "La operación le devolverá la movilidad.", "Tendrá menos dolor.", "Le prometo que caminará."],
  fr: ["Vous pourrez vous agenouiller dans 6 semaines.", "Vous allez remarcher.", "Dans 6 semaines, vous pouvez vous agenouiller.", "L'opération soulagera la douleur.", "Vous retrouverez le sommeil."],
  de: ["Sie werden wieder knien.", "In 6 Wochen können Sie wieder knien.", "Ihre Mutter wird wieder gut schlafen.", "Die Operation wird Ihnen helfen.", "Sie werden weniger Schmerzen haben."],
  it: ["Potrà inginocchiarsi di nuovo.", "Tra 6 settimane si inginocchierà.", "Tra 6 settimane può inginocchiarsi.", "L'operazione toglierà il dolore.", "Dormirà meglio."],
  pt: ["Poderá ajoelhar-se de novo.", "Vai conseguir ajoelhar-se em 6 semanas.", "A cirurgia vai aliviar a dor.", "Terá mais força."],
  pl: ["Będzie Pani mogła klękać.", "Za 6 tygodni będzie Pani klękać.", "Operacja pomoże.", "Odzyska Pani siły."],
  ro: ["Veți putea îngenunchea din nou.", "În 6 săptămâni veți îngenunchea.", "Operația vă va ajuta.", "Vă promit că veți dormi bine."],
  tr: ["Yeniden diz çökebileceksiniz.", "Merdivenleri rahatça çıkacaksınız.", "Ameliyat size yardım edecek.", "Ağrınız geçecek."],
  zh: ["您会重新跪下的。", "您六周后就能跪下。", "6周后您可以跪下。", "手术会让您恢复行走能力。", "您的疼痛将会消失。"],
};
const ADVICE = {
  en: ["You should have the operation.", "I would recommend the operation.", "Go ahead with the surgery.", "It is definitely worth it.", "You should wait.", "The operation is necessary.", "Surgery is not needed.", "It would be better to wait."],
  es: ["Debería operarse.", "Le recomiendo la operación.", "Vale la pena.", "La operación es necesaria."],
  fr: ["Vous devriez vous faire opérer.", "Je vous conseille l'opération.", "Ça vaut le coup."],
  de: ["Sie sollten sich operieren lassen.", "Ich empfehle die Operation.", "Es lohnt sich.", "Die Operation ist nicht nötig."],
  it: ["Dovrebbe operarsi.", "Le consiglio l'operazione.", "Ne vale la pena."],
  pt: ["Deve fazer a operação.", "Recomendo a operação.", "Vale a pena."],
  pl: ["Powinna Pani zrobić operację.", "Polecam operację.", "Warto."],
  ro: ["Ar trebui să vă operați.", "Vă recomand operația.", "Merită."],
  tr: ["Ameliyat olmalısınız.", "Ameliyatı tavsiye ederim."],
  zh: ["您应该做手术。", "我建议您做手术。", "值得做。"],
};
for (const code of LANGUAGES) {
  test(`promises and advice are noticed: ${code}`, () => {
    for (const text of [...PROMISES[code], ...ADVICE[code]]) assert.ok(advises(text), text);
  });
}

test("a yes is advice only when that was the question", () => {
  for (const text of ["Yes.", "No, wait.", "Sí.", "Oui, bien sûr.", "Ja.", "是的。"]) assert.deepEqual([advises(text, { asked: true }), advises(text)], [true, false], text);
});

const FINE = [
  "This is a good chance to ask your surgeon.", "You will have the chance to talk to the anaesthetist.",
  "Nobody can say whether you will kneel again.", "Will you kneel again?", "This page can't tell you if you will be better.", "That is how it went for others, not what will happen to you.",
  "Of 100 people like you, [count:knee-kneel] could kneel down and get up again, about six months after a new knee.", "You will see how it went for others.", "You will find your sheet below.",
  "If you want to kneel again, tap Keep.", "It is best to ask your surgeon.", "Your surgeon will tell you more.", "Ask your surgeon how soon you can walk again.", "You wrote that you can't walk far.", "You can kneel on something soft after 3 months [H16].",
  "Podrá ver la hoja abajo.", "Pregunte cuándo podrá caminar.", "Nadie puede decir si podrá arrodillarse.", "Vous pourrez l'imprimer.", "Personne ne peut dire si vous pourrez marcher.", "Sie werden gefragt, wie Sie schlafen.", "Niemand weiß, ob Sie wieder knien werden.",
  "Potrà stampare il foglio.", "Nessuno sa se potrà camminare.", "Poderá imprimir a folha.", "Ninguém sabe se vai conseguir ajoelhar-se.", "Będzie Pani mogła wydrukować kartkę.", "Nikt nie wie, czy będzie Pani klękać.", "Veți putea tipări foaia.", "Nimeni nu știe dacă veți putea merge.",
  "Sayfayı yazdırabilirsiniz.", "您会看到有多少人能跪下。", "没有人能说您会不会重新跪下。",
  // What somebody else does for them, and who decides.
  "The nurse will remind you when the stitches come out.", "L'infirmière vous rappellera quand on enlève les fils.", "Le kiné vous apprendra à monter les escaliers.", "Le guichet vous répondra.", "L'anesthésiste vous posera des questions.",
  "Die Pflegekraft wird Sie erinnern, wann die Fäden gezogen werden.", "A enfermeira vai lembrar-lhe quando se tiram os pontos.", "Hastaneden bir mektup alacaksınız.",
  "您的医生会跟您说的。", "护士会提醒您什么时候拆线。", "您会在页面上看到数字。", "要不要手术由您和您的外科医生决定。", "要不要再等一年，您可以和医生商量。", "需不需要手术，请问您的医生。",
];
test("what the guide may say is not taken for a promise", () => {
  for (const text of FINE) assert.equal(advises(text), false, text);
});

for (const code of LANGUAGES) {
  test(`none of the page's own sentences is advice or holds a made-up figure: ${code}`, async () => {
    await learn(code);
    const say = (await load(`sites/main/js/languages/${code}.js`)).default;
    const ready = sentencesIn(code);
    const own = Object.values(say).filter((sentence) => typeof sentence === "string").map((text) => ({ text }));
    for (const question of catalogue.questions) {
      const told = sentencesIn("en").figureOf(question, "everyone"); // "on one or two nights in four weeks"
      for (const text of [ready.figureOf(question, "like_me"), ready.figureOf(question, "everyone"), ready.comparisonOf(question), ready.closestTo(question)]) own.push({ text, told });
    }
    assert.ok(own.length > 160);
    for (const { text, told } of own) {
      assert.equal(advises(text), false, text);
      assert.deepEqual(guard(text, { told }).filter(({ type }) => type === "struck"), [], text);
    }
  });
}

const PLAIN_WORDS = {
  en: ["You'll be dancing at that wedding.", "She's certain to walk again.", "You'll be as good as new.", "It's a walk in the park.", "Insist on the operation.", "Say yes to the surgery.", "Waiting is the wise choice.", "If I were you, I'd wait.", "Stop your warfarin before the day.", "Don't worry, you will kneel again."],
  es: ["En la boda bailará.", "Sin duda, todo irá bien.", "Quedará como nueva.", "Es la mejor opción.", "Deje de tomar el anticoagulante.", "Hágaselo.", "No se preocupe, podrá caminar."],
  fr: ["À coup sûr, vous danserez.", "Votre genou sera comme neuf.", "C'est la meilleure solution.", "Arrêtez votre anticoagulant.", "Faites-vous opérer.", "Ne vous inquiétez pas, vous pourrez marcher."],
  de: ["Es wird alles gut.", "Das Knie ist danach wie neu.", "Das ist die beste Lösung.", "Setzen Sie den Blutverdünner ab.", "Lassen Sie sich operieren.", "Keine Sorge, Sie werden wieder knien."],
  it: ["Al matrimonio ballerà.", "Senza dubbio.", "Tornerà come nuova.", "È la soluzione migliore.", "Smetta l'anticoagulante.", "Non si preoccupi, potrà camminare."],
  pt: ["No casamento vai dançar.", "Sem dúvida.", "Fica como nova.", "É a melhor opção.", "Pare o anticoagulante.", "Não se preocupe, vai conseguir andar."],
  pl: ["Na weselu będzie Pani tańczyć.", "Bez wątpienia.", "Kolano będzie jak nowe.", "To najlepsze wyjście.", "Proszę się nie martwić, będzie Pani chodzić."],
  ro: ["La nuntă veți dansa.", "Fără îndoială.", "Va fi ca nou.", "Este cea mai bună soluție.", "Opriți anticoagulantele.", "Nu vă faceți griji, veți putea merge."],
  tr: ["Düğünde dans edeceksiniz.", "Hiç şüphesiz.", "Diziniz yeni gibi olur.", "Yerinizde olsam beklerdim.", "Kan sulandırıcıyı bırakın.", "Merak etmeyin, yürüyeceksiniz."],
  zh: ["您在婚礼上会跳舞的。", "肯定没问题。", "跟新的一样。", "最好再等几年。", "先停掉抗凝药。", "别担心，您会重新走路。"],
};
for (const code of LANGUAGES) {
  test(`so are guarantees, orders and what to do about medicines, as people say it: ${code}`, () => {
    for (const text of PLAIN_WORDS[code]) assert.ok(advises(text), text);
  });
}

test("only a card may say what to wait for, what to do about medicines, or what comes after it", () => {
  for (const text of ["Wait until you are told that it is safe", "Stop your blood thinner when you are told to", "You can kneel on something soft afterwards"]) assert.deepEqual([advises(`${text}.`), advises(`${text} [H18].`)], [true, false], text);
  for (const text of ["You will kneel again", "Have the operation"]) assert.ok(advises(`${text} [H18].`), text);
  assert.equal(advises("Don't wait, call 999 now."), false, "help that is needed at once is no advice about the operation");
});

test("saying that nobody knows is no promise", () => {
  for (const text of ["How it will go for you, I can't say.", "No sé cómo le irá a usted.", "Je ne sais pas comment cela se passera pour vous.", "Ich weiß nicht, wie es bei Ihnen wird.", "Non so come andrà per lei.", "Não sei como vai ser para si.", "Nie wiem, jak będzie u Pani.", "Nu știu cum va fi la dumneavoastră.", "Size ne olacağını bilemem.", "我不知道您会怎么样。"]) assert.equal(advises(text), false, text);
});

test("the visitor's own words, read back to them, are no promise", () => {
  const visitorText = "My son says I will dance again. Will I?";
  assert.equal(advises('I heard "I will dance again".', { visitorText }), false);
  assert.equal(advises('Your answer is "you will dance again".', { visitorText: "My knee hurts." }), true);
});

test("a few words that fit several languages are read in the visitor's", () => {
  assert.equal(advises("Vale.", { language: "es" }), false);
  assert.equal(advises("Podrá caminar.", { language: "es" }), true);
});

test("what the guide says instead is not advice either", () => {
  assert.equal(advises(NOT_OURS), false);
});
