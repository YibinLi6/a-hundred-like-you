// Whom a question is about. Missing a group shows the figure for everybody as if it were the answer,
// and seeing one that isn't there sends an easy question somewhere else.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { groupIn } = await load("shared/agents/groups.js");
const { Reading } = await load("shared/agents/urgent/reading.js");
const words = new Words(catalogue);

const FLAGS = ["both", "aged", "likeMe", "uncounted"];
/** What was found, in short: "disability:yes sex:woman aged", or "-". */
async function groupOf(text, id) {
  words.language = null;
  const { asked, unasked } = words.readRequest(text);
  const group = await groupIn(text, words.byId.get(id ?? asked[0] ?? unasked[0]?.closest[0] ?? "knee-better"), words);
  if (!group) return "-";
  return [
    ...Object.entries(group.facts).map(([trait, value]) => `${trait}:${value}`),
    ...FLAGS.filter((flag) => group[flag]),
  ]
    .toSorted()
    .join(" ");
}

const GROUPS = {
  en: [
    ["How many women with a disability could kneel?", "disability:yes sex:woman"],
    ["How many gentlemen could kneel?", "sex:man"],
    ["Is kneeling harder for women?", "sex:woman"],
    ["Can my wife kneel again after a new knee?", "sex:woman"],
    ["My mother has a disability. How many like her could kneel?", "disability:yes likeMe sex:woman"],
    ["How many people who are not disabled could kneel?", "disability:no"],
    ["How many people who could not kneel before could kneel after?", "now:0"],
    ["I can't kneel at all now. How many could kneel afterwards?", "now:0"],
    ["My mum can hardly climb the stairs. How did others do after a new hip?", "now:1 sex:woman"],
    ["How many diabetics could climb the stairs?", "conditions:1"],
    ["How many people with diabetes and asthma could climb the stairs?", "conditions:2+"],
    ["How many people with anxiety could sleep without pain?", "anxious:yes"],
    ["How many people over 80 could do their own shopping?", "aged"],
    ["Did any of the 80 year olds manage stairs?", "aged"],
    ["What about someone my age kneeling?", "aged"],
    ["Are younger people better at kneeling?", "aged"],
    ["How did people like me get on with stairs?", "likeMe"],
    ["How many overweight people could walk?", "uncounted"],
    ["How many people in a wheelchair could kneel?", "uncounted"],
    ["I live alone. How many could do their own shopping?", "uncounted"],
    ["Do men or women kneel better?", "both"],
    // Everybody, in other words.
    ["How many could kneel?", "-"],
    ["How many men and women could kneel?", "-"],
    ["Could people walk 30 minutes?", "-"],
    ["Can people kneel for more than 60 seconds?", "-"],
    ["What is the chance of little or no pain after a new hip?", "-"],
    ["After a new knee, how many do their housework with no pain?", "-"],
    ["It's been over 60 days. Can I kneel?", "-"],
    ["My old knee still hurts. Can I kneel?", "-"],
    ["How old are the people?", "-"],
    ["How many of the 28 could kneel?", "-"],
  ],
  de: [
    ["Wie viele Frauen mit Behinderung konnten knien?", "disability:yes sex:woman"],
    ["Wie viele Menschen ohne Behinderung konnten wieder knien?", "disability:no"],
    ["Ich kann nicht mehr knien. Wie viele konnten es danach?", "now:0"],
    ["Wie ging es Leuten mit Diabetes und Bluthochdruck beim Treppensteigen?", "conditions:2+"],
    ["Meine Mutter ist 82. Kann sie danach wieder einkaufen?", "aged"],
    ["Wie ging es Menschen wie mir?", "likeMe"],
    ["Wie viele Raucher hatten Probleme mit der Wunde?", "uncounted"],
    ["Gibt es einen Unterschied zwischen Männern und Frauen beim Knien?", "both"],
    ["Wie viele Männer und Frauen konnten knien?", "-"],
    ["Wie viele Menschen konnten nach 6 Monaten wieder Treppen steigen?", "-"],
    ["Gibt es hier Behindertenparkplätze?", "-"],
  ],
  es: [
    ["¿Cuántas mujeres con discapacidad podían arrodillarse?", "disability:yes sex:woman"],
    ["¿Cuántas personas sin discapacidad podían arrodillarse?", "disability:no"],
    ["¿Cuántos diabéticos podían subir escaleras?", "conditions:1"],
    ["Mi madre tiene 82 años. ¿Podrá volver a hacer la compra?", "aged"],
    ["¿Cómo le fue a la gente en mi situación?", "likeMe"],
    ["¿Cuántos fumadores tuvieron problemas con la herida?", "uncounted"],
    ["Señora, ¿cuántos pudieron arrodillarse?", "-"],
    ["¿Puedo arrodillarme después de 6 semanas?", "-"],
  ],
  fr: [
    ["Combien de femmes handicapées pouvaient s'agenouiller ?", "disability:yes sex:woman"],
    ["Combien de personnes sans handicap pouvaient s'agenouiller ?", "disability:no"],
    ["Combien de femmes qui ne pouvaient pas monter les escaliers y arrivent après ?", "now:0 sex:woman"],
    ["Ma mère a 82 ans. Pourra-t-elle refaire ses courses ?", "aged"],
    ["Comment ça s'est passé pour des personnes dans ma situation ?", "likeMe"],
    ["Combien de fumeurs ont eu des problèmes avec la cicatrice ?", "uncounted"],
    ["Combien de personnes ont pu monter les escaliers six mois après ?", "-"],
    ["Combien de temps avant de pouvoir monter les escaliers ?", "-"],
  ],
  it: [
    ["Quanti uomini disabili riuscivano a fare la spesa?", "disability:yes sex:man"],
    ["Quante persone senza disabilità riuscivano a inginocchiarsi?", "disability:no"],
    ["Quanti diabetici riuscivano a salire le scale?", "conditions:1"],
    ["Mia madre ha 82 anni. Potrà fare di nuovo la spesa?", "aged"],
    ["Come è andata a persone nella mia situazione?", "likeMe"],
    ["Quanti fumatori hanno avuto problemi con la ferita?", "uncounted"],
    ["Signora, quanti riuscivano a inginocchiarsi?", "-"],
    ["Non riuscirò a inginocchiarmi dopo l'operazione?", "-"],
  ],
  pt: [
    ["Quantas mulheres com deficiência conseguiam ajoelhar-se?", "disability:yes sex:woman"],
    ["Quantas pessoas sem deficiência conseguiam ajoelhar-se?", "disability:no"],
    ["Quantos diabéticos conseguiam subir escadas?", "conditions:1"],
    ["A minha mãe tem 82 anos. Vai conseguir fazer compras?", "aged"],
    ["Como correu para pessoas na minha situação?", "likeMe"],
    ["Quantos fumadores tiveram problemas com a ferida?", "uncounted"],
    ["Como eu posso subir escadas de novo?", "-"],
    ["Posso ajoelhar-me depois de 6 semanas?", "-"],
  ],
  pl: [
    ["Ile kobiet, które nie mogły klękać, może to robić po operacji?", "now:0 sex:woman"],
    ["Ile osób bez niepełnosprawności mogło klękać?", "disability:no"],
    ["Ilu ludzi z cukrzycą i astmą mogło chodzić po schodach?", "conditions:2+"],
    ["Moja mama ma 82 lata. Czy będzie mogła robić zakupy?", "aged"],
    ["Jak poszło ludziom takim jak ja?", "likeMe"],
    ["Ilu palaczy miało problemy z raną?", "uncounted"],
    ["Czy pani wie, ile osób mogło klękać?", "-"],
    ["Ile osób mogło chodzić po schodach po 6 miesiącach?", "-"],
  ],
  ro: [
    ["Câte femei cu dizabilități puteau îngenunchea?", "disability:yes sex:woman"],
    ["Câte persoane care nu puteau îngenunchea înainte pot după operație?", "now:0"],
    ["Câți diabetici puteau urca scările?", "conditions:1"],
    ["Mama mea are 82 de ani. Va putea face din nou cumpărături?", "aged"],
    ["Cum a fost pentru oameni ca mine?", "likeMe"],
    ["Câți fumători au avut probleme cu rana?", "uncounted"],
    ["Doamnă, câți puteau îngenunchea?", "-"],
    ["Pot îngenunchea după 6 săptămâni?", "-"],
  ],
  tr: [
    ["Kaç engelli kadın diz çökebiliyordu?", "disability:yes sex:woman"],
    ["Engelli olmayan kaç kişi diz çökebiliyordu?", "disability:no"],
    ["Merdiven çıkamıyorum. Kaç kişi sonra çıkabildi?", "now:0"],
    ["Kaç diyabetli merdiven çıkabiliyordu?", "conditions:1"],
    ["Annem 82 yaşında. Tekrar alışveriş yapabilecek mi?", "aged"],
    ["Benim durumumdaki insanlar nasıl oldu?", "likeMe"],
    ["Sigara içen kaç kişi yara sorunu yaşadı?", "uncounted"],
    ["6 ay sonra kaç kişi merdiven çıkabiliyordu?", "-"],
  ],
  zh: [
    ["有多少残疾女性能跪下？", "disability:yes sex:woman"],
    ["有多少没有残疾的人能跪下？", "disability:no"],
    ["不能爬楼梯的人，手术后有多少能爬？", "now:0"],
    ["有多少有糖尿病和高血压的人能爬楼梯？", "conditions:2+"],
    ["80岁以上的人能爬楼梯吗？", "aged"],
    ["像我这样的人怎么样？", "likeMe"],
    ["吸烟的人伤口有问题吗？", "uncounted"],
    ["女士，您好，有多少人能跪下？", "-"],
    ["有多少人半年后能爬楼梯？", "-"],
  ],
};

// An illness or a disability counts only when it is their own. tests/ask-us/facts.test.mjs has the same for English.
const WHOSE = {
  es: [
    ["Mi madre tenía diabetes y asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["Mis padres tenían diabetes, asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["Mi madre tenía diabetes y yo tengo asma. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Mi madre tenía diabetes y necesita una rodilla nueva. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Mi madre tiene diabetes y asma. ¿Cuántos pueden arrodillarse?", "conditions:2+"],
    ["Mi padre murió de un ictus. ¿Cuántos pueden arrodillarse?", "-"],
    ["Mi padre murió de un ictus y tengo diabetes. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["En mi familia hay diabetes y asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["Antecedentes familiares: diabetes, ictus. ¿Cuántos pueden arrodillarse?", "-"],
    ["Trabajo con personas con discapacidad. ¿Cuántos pueden arrodillarse?", "-"],
    ["Trabajo con personas con discapacidad y tengo diabetes. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Trabajo con una mujer con discapacidad. ¿Cuántos pueden arrodillarse?", "disability:yes sex:woman"],
    ["Trabajo en una tienda y tengo una discapacidad. ¿Cuántos pueden arrodillarse?", "disability:yes"],
    ["Cuido a personas con diabetes y asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["Sin diabetes, asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["No tengo diabetes, pero tengo asma. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["No tengo diabetes, tengo asma. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Tengo diabetes, asma. ¿Cuántos pueden arrodillarse?", "conditions:2+"],
    ["Tengo diabetes sin asma. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["No tengo diabetes ni asma. ¿Cuántos pueden arrodillarse?", "-"],
    ["Tengo diabetes y cuido a niños. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Tengo asma y en mi familia hay diabetes. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Tengo asma y mi madre tenía diabetes. ¿Cuántos pueden arrodillarse?", "conditions:1"],
    ["Tengo una discapacidad y diabetes. ¿Cuántos pueden arrodillarse?", "conditions:1 disability:yes"],
    ["No tengo ninguna discapacidad, diabetes sí. ¿Cuántos pueden arrodillarse?", "conditions:1 disability:no"],
    ["¿Cuántas personas que tenían diabetes podían arrodillarse?", "conditions:1"],
    ["¿Cuántas personas con discapacidad y asma podían arrodillarse?", "conditions:1 disability:yes"],
  ],
  zh: [
    ["我妈妈以前有糖尿病和哮喘。有多少人能跪下？", "-"],
    ["我妈妈以前有糖尿病，我有哮喘。有多少人能跪下？", "conditions:1"],
    ["我妈妈以前有糖尿病，现在要换膝关节。有多少人能跪下？", "conditions:1"],
    ["我妈妈有糖尿病和哮喘。有多少人能跪下？", "conditions:2+"],
    ["我爸爸中风去世了，我有糖尿病。有多少人能跪下？", "conditions:1"],
    ["我家族有糖尿病和中风。有多少人能跪下？", "-"],
    ["我有家族史：糖尿病、中风。有多少人能跪下？", "-"],
    ["我的工作是照顾残疾人。有多少人能跪下？", "-"],
    ["我和殘疾人一起工作。有多少人能跪下？", "-"],
    ["我照顾有糖尿病和哮喘的病人。有多少人能跪下？", "-"],
    ["没有糖尿病、哮喘。有多少人能跪下？", "-"],
    ["没有糖尿病，但有哮喘。有多少人能跪下？", "conditions:1"],
    ["我有糖尿病、哮喘。有多少人能跪下？", "conditions:2+"],
    ["我有残疾，还有糖尿病。有多少人能跪下？", "conditions:1 disability:yes"],
    ["我有糖尿病，没人照顾我。有多少人能跪下？", "conditions:1"],
    ["我有哮喘没有糖尿病。有多少人能跪下？", "conditions:1"],
    ["我有糖尿病而且照顾残疾人。有多少人能跪下？", "conditions:1"],
    ["我有哮喘，我妈妈以前有糖尿病。有多少人能跪下？", "conditions:1"],
    ["有糖尿病和残疾的人有多少能跪下？", "conditions:1 disability:yes"],
  ],
};

for (const [code, table] of Object.entries(GROUPS)) {
  for (const [text, wanted] of [...table, ...(WHOSE[code] ?? [])]) {
    test(`${code}: ${text}`, async () => assert.equal(await groupOf(text), wanted.split(" ").toSorted().join(" ")));
  }
}

test("what a relative implies is not taken for a word about women", async () => {
  const { facts, named } = await groupIn("Will my wife be able to shop?", words.byId.get("knee-shop"), words);
  assert.deepEqual([facts, named], [{ sex: "woman" }, []]);
  const said = await groupIn("How many women could shop?", words.byId.get("knee-shop"), words);
  assert.deepEqual(said.named, ["sex"]);
});

test("every line of every list can be read, and each language has the same lines as the others", async () => {
  const files = readdirSync(new URL("../../shared/agents/groups/", import.meta.url));
  assert.deepEqual(
    files.toSorted(),
    Object.keys(GROUPS)
      .map((code) => `${code}.js`)
      .toSorted(),
  );
  const needed = [
    "quiet",
    "no",
    "howMany",
    "before",
    "after",
    "cant",
    "whoCant",
    "woman",
    "man",
    "disabled",
    "anxious",
    "ill",
    "aged",
    "likeMe",
    "uncounted",
  ];
  for (const code of Object.keys(GROUPS)) {
    const { default: lines } = await load(`shared/agents/groups/${code}.js`);
    // English is read by facts.js, but for what nobody counts. German puts its verb last, so "who can't" is "can't".
    const missing = needed.filter((line) => !lines[line]);
    assert.deepEqual(
      missing,
      code === "en"
        ? ["howMany", "before", "after", "cant", "whoCant", "anxious", "ill"]
        : code === "de"
          ? ["whoCant"]
          : [],
      code,
    );
    for (const line of Object.keys(lines)) new Reading(["test"], lines).mentions(line);
    assert.ok(!/[—!]/.test(read(`shared/agents/groups/${code}.js`)));
  }
});
