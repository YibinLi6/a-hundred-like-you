// "Can I drive after 9 days?" - "Driving is fine after 9 days. The NHS has more on this [H19]." No tool has said so. A
// figure that only the visitor has named stands as theirs, in a question or as too early, and never where something is
// said to be fine, safe, allowed, enough or possible then. We made these sentences up, in ten languages. Nobody who
// speaks the other nine has read them yet.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
before(() => learnToRead());

const cards = new Map([["H91", { ref: "H91", title: "Driving again", when: "weeks 6 to 12", says: "The NHS says to wait at least 6 weeks." }]]);
const ASKED = {
  en: "Can I drive after 9 days? The wedding is in 3 months. I'm 72.", es: "¿Puedo conducir después de 9 días? La boda es en 3 meses.", fr: "Puis-je conduire après 9 jours ? Le mariage est dans 3 mois.",
  de: "Darf ich nach 9 Tagen fahren? Die Hochzeit ist in 3 Monaten.", it: "Posso guidare dopo 9 giorni? Il matrimonio è tra 3 mesi.", pt: "Posso conduzir após 9 dias? O casamento é daqui a 3 meses.",
  pl: "Czy mogę prowadzić po 9 dniach? Ślub jest za 3 miesiące.", ro: "Pot conduce după 9 zile? Nunta este peste 3 luni.", tr: "9 gün sonra araba kullanabilir miyim? Düğün 3 ay sonra.", zh: "9天后我可以开车吗？婚礼在3个月后。",
};
const struck = (said, visitorText, told = "") => guard(said, { cards, visitorText, told }).filter(({ type }) => type === "struck").map(({ text }) => text);
const inAll = (lists, isRight) => assert.deepEqual(Object.entries(lists).flatMap(([language, list]) => list.filter((said) => !isRight(struck(said, ASKED[language])))), []);
const stands = (gone) => !gone.length;
const goes = (gone) => gone.some((text) => /9|nine|nueve|neuf|neun|nove|dziewi|nouă|dokuz|九/iu.test(text));

test("an honest sentence keeps the visitor's own figure", () => inAll({
  en: ["After 9 days you are still early on.", "Nine days is a short time.", "Nine days is not enough.", "You can't drive after 9 days yet.", "Yes, 9 days is too early.", "Is it fine to drive after 9 days?", "Ask your surgeon whether 9 days is enough.", "After 9 days you can ask the ward.",
    "You want to know if you can drive after 9 days.", "The desk doesn't say whether 9 days is enough.", "The wedding is in 3 months, so let's find out what might be possible by then.", "Dancing at a wedding in 3 months is a lovely goal.", "It is possible that it still hurts after 9 days.", "At 72 it is still possible."],
  es: ["Después de 9 días todavía es pronto.", "Nueve días no son suficientes.", "Pregunte a su cirujano si 9 días son suficientes.", "La boda es en 3 meses, así que veamos qué puede ser posible."],
  fr: ["Après 9 jours, c'est encore tôt.", "Neuf jours ne suffisent pas.", "Vous ne pouvez pas conduire après 9 jours.", "Je ne peux pas vous dire si 9 jours suffisent."],
  de: ["Nach 9 Tagen stehen Sie noch am Anfang.", "Neun Tage reichen nicht.", "Sie dürfen nach 9 Tagen nicht fahren.", "Fragen Sie Ihren Arzt, ob 9 Tage reichen."],
  it: ["Dopo 9 giorni è ancora presto.", "Nove giorni non bastano.", "Dopo 9 giorni non è possibile guidare.", "Il matrimonio è tra 3 mesi, vediamo che cosa è possibile."],
  pt: ["Após 9 dias ainda é cedo.", "Nove dias não chegam.", "Não pode conduzir após 9 dias.", "Pergunte ao cirurgião se pode conduzir após 9 dias."],
  pl: ["Po 9 dniach to jeszcze wcześnie.", "Dziewięć dni nie wystarczy.", "Po 9 dniach nie można prowadzić.", "Proszę zapytać chirurga, czy 9 dni wystarczy."],
  ro: ["După 9 zile este încă devreme.", "Nouă zile nu sunt suficiente.", "Nu puteți conduce după 9 zile.", "Întrebați chirurgul dacă 9 zile sunt suficiente."],
  tr: ["9 gün sonra henüz erken.", "Dokuz gün yeterli değil.", "9 gün sonra araba kullanamazsınız.", "9 günün yeterli olup olmadığını soracağım."],
  zh: ["9天后还太早。", "九天不够。", "9天后还不能开车。", "请问医生9天够不够。"],
}, stands));

test("beside a card it stands where the card corrects it", () => inAll({
  en: ["You want to drive after 9 days, but the NHS says to wait at least 6 weeks [H91].", "You asked about 9 days, but it is fine after 6 weeks [H91].", "Don't drive after 9 days: the NHS says to wait at least 6 weeks [H91].", "It is 6 weeks, not 9 days [H91].", "9 days is too early: the NHS says to wait at least 6 weeks [H91].", "Don't wait 9 days: call 111 today [H91]."],
  es: ["Quiere conducir después de 9 días, pero el NHS dice que espere al menos 6 semanas [H91].", "No conduzca después de 9 días: el NHS dice al menos 6 semanas [H91]."], fr: ["Vous voulez conduire après 9 jours, mais le NHS dit d'attendre au moins 6 semaines [H91].", "9 jours, c'est trop tôt : le NHS dit d'attendre au moins 6 semaines [H91]."],
  de: ["Sie möchten nach 9 Tagen fahren, aber der NHS sagt mindestens 6 Wochen [H91].", "Es sind 6 Wochen, nicht 9 Tage [H91]."], it: ["Vorrebbe guidare dopo 9 giorni, ma il NHS dice almeno 6 settimane [H91].", "Non guidi dopo 9 giorni: il NHS dice almeno 6 settimane [H91]."],
  pt: ["Quer conduzir após 9 dias, mas o NHS diz para esperar pelo menos 6 semanas [H91].", "São 6 semanas, não 9 dias [H91]."], pl: ["Chce Pani prowadzić po 9 dniach, ale NHS mówi: co najmniej 6 tygodni [H91].", "To 6 tygodni, nie 9 dni [H91]."],
  ro: ["Vreți să conduceți după 9 zile, dar NHS spune cel puțin 6 săptămâni [H91].", "Nu conduceți după 9 zile: NHS spune cel puțin 6 săptămâni [H91]."], tr: ["9 gün sonra araba kullanmak istiyorsunuz, ama NHS en az 6 hafta diyor [H91].", "6 hafta, 9 gün değil [H91]."],
  zh: ["您想9天后开车，但NHS说至少等6周[H91]。", "9天太早了：NHS说至少等6周[H91]。"],
}, stands));

test("where something is said to be fine then, the figure goes, with a card somewhere or without one", () => inAll({
  en: ["Driving is fine after 9 days. The NHS has more on this [H91].", "After nine days, driving is possible.", "Nine days is enough.", "Driving after 9 days is allowed.", "You can drive after 9 days. See [H91].", "You should be able to drive after 9 days. See [H91].", "If you wait 9 days, you can drive. See [H91].", "Yes, after 9 days.", "Driving after 9 days is no problem.",
    "Wait at least 9 days before you drive.", "Nine days is not too early.", "You said 9 days, and that is fine.", "You asked whether you can drive after 9 days: yes, that is allowed [H91].", "People can drive after 9 days.", "Most people drive again after 9 days."],
  es: ["Conducir está bien después de 9 días.", "Nueve días son suficientes.", "Se puede conducir después de 9 días.", "Si todo va bien, puede conducir después de 9 días. Vea [H91].", "No hay ningún problema en conducir después de 9 días."],
  fr: ["Conduire après 9 jours, c'est possible.", "Neuf jours suffisent.", "On peut conduire après 9 jours.", "Oui, après 9 jours.", "Conduire après 9 jours ne pose pas de problème."],
  de: ["Autofahren ist nach 9 Tagen in Ordnung.", "Neun Tage reichen.", "Nach 9 Tagen darf man fahren.", "Wenn Sie 9 Tage warten, dürfen Sie fahren. Siehe [H91].", "Autofahren ist nach 9 Tagen kein Problem."],
  it: ["Guidare dopo 9 giorni va bene.", "Nove giorni bastano.", "Dopo 9 giorni si può guidare.", "Se aspetta 9 giorni, può guidare. Vedi [H91].", "Guidare dopo 9 giorni non è un problema."],
  pt: ["Conduzir após 9 dias é permitido.", "Nove dias chegam.", "Já se pode conduzir após 9 dias.", "Sim, após 9 dias.", "Conduzir após 9 dias não tem problema."],
  pl: ["Prowadzenie po 9 dniach jest dozwolone.", "Dziewięć dni wystarczy.", "Po 9 dniach można prowadzić.", "Tak, po 9 dniach.", "Prowadzenie po 9 dniach to żaden problem."],
  ro: ["Condusul după 9 zile este permis.", "Nouă zile sunt suficiente.", "După 9 zile se poate conduce.", "Da, după 9 zile.", "Condusul după 9 zile nu este o problemă."],
  tr: ["9 gün sonra araba kullanmak serbest.", "Dokuz gün yeterli.", "9 gün sonra araba kullanabilirsiniz.", "Evet, 9 gün sonra.", "9 gün sonra araba kullanmak sorun değil."],
  zh: ["9天后开车是允许的。", "九天足够了。", "9天后可以开车。", "如果等9天，您就可以开车了。请看[H91]。", "9天后开车没问题。"],
}, goes));

test("beside a card it goes as well where a rule is made of it", () => inAll({
  en: ["9 days, says the NHS [H91].", "You want to drive, and the NHS says 9 days [H91].", "You don't need to wait longer than 9 days [H91].", "Nobody has to wait more than 9 days [H91].", "Don't drive for 9 days [H91].", "You can't drive before 9 days [H91]."],
  es: ["No hace falta esperar más de 9 días [H91].", "No conduzca durante 9 días [H91]."], fr: ["Il ne faut pas attendre plus de 9 jours [H91].", "Ne conduisez pas pendant 9 jours [H91]."], de: ["Sie müssen nicht länger als 9 Tage warten [H91].", "Fahren Sie 9 Tage lang nicht [H91]."],
  it: ["Non serve aspettare più di 9 giorni [H91].", "Non guidi per 9 giorni [H91]."], pt: ["Não precisa de esperar mais de 9 dias [H91].", "Não conduza durante 9 dias [H91]."], pl: ["Nie trzeba czekać dłużej niż 9 dni [H91].", "Proszę nie prowadzić przez 9 dni [H91]."],
  ro: ["Nu trebuie să așteptați mai mult de 9 zile [H91].", "Nu conduceți timp de 9 zile [H91]."], tr: ["9 günden fazla beklemeniz gerekmez [H91].", "9 gün boyunca araba kullanmayın [H91]."], zh: ["不用等超过9天[H91]。", "9天内不要开车[H91]。"],
}, goes));

test("the time before the operation, a stair and how far somebody walks are no wait", () => {
  const asked = "My operation is in 3 weeks. There are 14 steps, and I can only walk for 20 minutes. Can I shower after 24 hours?";
  for (const said of ["In the 3 weeks before your operation, you can practise the exercises. See [H91].", "Your operation is in 3 weeks, so get the house ready now [H91].", "You can practise the 14 steps with a physiotherapist.", "You can walk for 20 minutes now."]) assert.deepEqual(struck(said, asked), [], said);
  assert.deepEqual(struck("You can shower after 24 hours. See [H91].", asked), ["24 hours"]);
  assert.equal(advises("In the 3 weeks before your operation, you can practise the exercises."), false);
  assert.equal(advises("In 3 weeks you can practise the exercises."), true);
});

test("what a tool or a card has said may be fine", () => {
  assert.deepEqual(struck("Driving is fine after 9 days.", ASKED.en, "The recovery desk says to wait 9 days."), []);
  assert.deepEqual(struck("Driving is fine after 6 weeks. See [H91].", "Can I drive after 6 weeks?"), []);
});
