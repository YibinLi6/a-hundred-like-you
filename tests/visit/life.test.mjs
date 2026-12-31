// What the page notices beside somebody's goals: that they live alone, or sleep upstairs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { KINDS, learnLife, lifeIn, ruledOut } = await load("sites/main/js/life.js");
const { ABOUT_THEIR_LIFE, PROPOSE_GOALS } = await load("sites/main/js/action-list.js");
const { Words } = await load("shared/agents/words.js");

/** What a message tells, as { kind: quote }. also: what the goal finder's model noticed in it. */
async function told(text, also) {
  const words = new Words(catalogue);
  words.hear(text);
  await learnLife(words, text);
  return Object.fromEntries(lifeIn(words, text, also));
}
const kindsIn = async (text, also) => Object.keys(await told(text, also));

test("it hears nine things people tell about their life, in their own words", async () => {
  for (const [text, kind, quote] of [
    ["My knee is worn out. I live on my own now, so I do worry.", "alone", "I live on my own now"],
    ["I'm a widow and there's nobody at home to help me.", "alone", "I'm a widow"],
    ["I look after my husband, he has Parkinson's.", "caring", "I look after my husband"],
    ["My daughter will stay with me for the first week.", "helped", "My daughter will stay with me for the first week"],
    ["My bed is upstairs and so is the bathroom.", "upstairs", "My bed is upstairs"],
    ["We're on the third floor and there's no lift.", "upstairs", "We're on the third floor"],
    ["I have to drive to work every day.", "drives", "I have to drive to work every day"],
    ["I'm a postman, on my feet all day.", "works", "I'm a postman"],
    ["I've been waiting for eleven months.", "waits", "I've been waiting for eleven months"],
    ["My operation is on the 14th of March.", "planned", "My operation is on the 14th of March"],
    ["Codeine makes me terribly sick.", "tablets", "Codeine makes me terribly sick"],
  ])
    assert.equal((await told(text))[kind], quote, text);
  assert.deepEqual(
    KINDS.toSorted(),
    Object.values(ABOUT_THEIR_LIFE).toSorted(),
    "the goal finder has a name for each of them",
  );
});

test("it hears them in ten languages", async () => {
  for (const [text, kinds] of [
    ["Tengo mal la rodilla. Vivo sola en un cuarto piso sin ascensor.", ["alone", "upstairs"]],
    ["Me operan de la cadera el 3 de marzo y mi hija se quedará conmigo.", ["helped", "planned"]],
    ["J'ai mal au genou. Je vis seule et ma chambre est à l'étage.", ["alone", "upstairs"]],
    ["Mon genou est usé. Je m'occupe de mon mari, qui est malade.", ["caring"]],
    ["Mein Knie tut weh. Ich pflege meine Mutter und muss jeden Tag mit dem Auto fahren.", ["caring", "drives"]],
    ["Ich wohne allein. Mein Schlafzimmer ist oben.", ["alone", "upstairs"]],
    ["Ho male al ginocchio. Vivo da sola al terzo piano senza ascensore.", ["alone", "upstairs"]],
    ["Aspetto l'operazione da otto mesi e la morfina mi fa stare male.", ["tablets", "waits"]],
    ["Dói-me o joelho. Moro sozinha e trabalho numa loja.", ["alone", "works"]],
    ["Boli mnie kolano. Mieszkam sama na czwartym piętrze bez windy.", ["alone", "upstairs"]],
    ["Mă doare genunchiul. Locuiesc singură și lucrez în picioare toată ziua.", ["alone", "works"]],
    ["Dizim ağrıyor. Yalnız yaşıyorum, yatak odam üst katta.", ["alone", "upstairs"]],
    ["我膝盖疼。我一个人住，家里没有电梯。", ["alone", "upstairs"]],
  ])
    assert.deepEqual((await kindsIn(text)).toSorted(), kinds, text);
});

test("a wish, a memory and somebody's garden are none of them", async () => {
  for (const text of [
    "I want to walk to the shops on my own again.",
    "I can't put my socks on by myself any more.",
    "The pain drives me mad.",
    "I used to be a nurse.",
    "I'm 72 and retired after years as a builder.",
    "I'd love to look after my garden again, and my grandchildren.",
    "I want to climb the stairs without holding on.",
    "My neighbour had her hip done and she is dancing.",
    "I can't take the pain any more.",
    "Quiero volver a caminar sola hasta el mercado.",
    "Quiero cuidar de mi jardín.",
    "Je voudrais faire mes courses toute seule.",
    "Ich möchte mich wieder um meinen Garten kümmern.",
    "Früher war ich Lehrerin.",
    "Vorrei passeggiare da sola e curare il mio orto.",
    "Quero voltar a cuidar da minha horta.",
    "Chcę znowu pracować w ogrodzie.",
    "Vreau să lucrez iar în grădină.",
    "Bahçemle ilgilenmek istiyorum.",
    "我想再照顾花园。",
  ])
    assert.deepEqual(await kindsIn(text), [], text);
});

test("whoever doesn't drive is no driver, in ten languages", async () => {
  for (const [drivers, others] of [
    [
      [
        "I drive to work every day.",
        "My wife doesn't drive, so I have to drive her.",
        "I don't drive at night, but I need the car.",
        "I can't manage without my car.",
      ],
      [
        "I don't drive.",
        "I don't drive at all, and my knee hurts.",
        "I no longer drive.",
        "I never learned to drive.",
        "We don't have a car.",
        "I manage without a car.",
        "My husband drives me to work.",
      ],
    ],
    [
      ["Conduzco todos los días.", "Mi mujer no conduce, así que conduzco yo.", "Con esta rodilla ya no conduzco."],
      [
        "No conduzco.",
        "Tengo la rodilla mal y no conduzco.",
        "Yo ya no manejo.",
        "Nunca conduzco.",
        "No tengo coche.",
        "Vivo sin coche.",
      ],
    ],
    [
      [
        "Ich fahre jeden Tag mit dem Auto.",
        "Meine Frau fährt kein Auto, aber ich brauche mein Auto.",
        "Ich komme ohne Auto nicht zurecht.",
      ],
      [
        "Ich fahre kein Auto.",
        "Ich fahre nicht mehr Auto.",
        "Ich fahre schon lange nicht mehr selbst Auto.",
        "Ich lebe ohne Auto.",
        "Ich brauche kein Auto.",
        "Mein Mann fährt mich jeden Tag mit dem Auto.",
      ],
    ],
    [
      ["Je conduis tous les jours.", "Ma femme ne conduit pas, alors je conduis."],
      ["Je ne conduis pas.", "Je conduis pas.", "Je ne conduis plus.", "Je vis sans voiture."],
    ],
    [
      ["Io guido ogni giorno.", "Mia moglie non guida, quindi io guido."],
      ["Io non guido.", "Non guido mai al lavoro.", "Vivo senza macchina."],
    ],
    [
      ["Conduzo todos os dias.", "A minha mulher não conduz, por isso conduzo eu."],
      ["Não conduzo.", "Eu já não dirijo.", "Nunca dirijo.", "Vivo sem carro."],
    ],
    [
      ["Jeżdżę samochodem do pracy.", "Żona nie prowadzi samochodu, więc muszę jeździć samochodem."],
      ["Nie jeżdżę samochodem.", "Nie prowadzę samochodu.", "Żyję bez samochodu."],
    ],
    [
      ["Conduc în fiecare zi.", "Soția mea nu conduce, așa că eu conduc mașina."],
      ["Nu conduc mașina.", "Nu mai conduc.", "Trăiesc fără mașină."],
    ],
    [
      ["Her gün araba kullanıyorum.", "Karım araba kullanmıyor, ben her gün araba kullanıyorum."],
      ["Araba kullanmıyorum.", "Artık araba kullanmıyorum.", "Hiç araba kullanmadım.", "Arabasız yaşıyorum."],
    ],
    [
      ["我每天开车上班。", "我老婆不开车，都是我开车。", "我膝盖疼，不能开车了。"],
      ["我不开车。", "我不會開車。", "我已经不开车了。", "我从来没开过车。", "我没有车。"],
    ],
  ]) {
    for (const text of drivers) assert.ok((await told(text)).drives, text);
    for (const text of others) assert.equal((await told(text)).drives, undefined, text);
  }
  assert.deepEqual(
    await told("I don't drive. My son takes me.", [{ quote: "I don't drive", about: "has to drive" }]),
    {},
    "whatever a small model makes of it",
  );
});

/** What they say against stairs at home, against a job to go back to, and against a car that they drive. */
async function against(text) {
  const words = new Words(catalogue);
  words.hear(text);
  await learnLife(words, text);
  return ["upstairs", "works", "drives"].map((kind) => ruledOut(words, text, kind));
}

test("who has no stairs, no job and no car says so in ten languages, and isn't taken for somebody who has", async () => {
  for (const all of [
    ["I live alone in a bungalow", "I'm 72 now, long retired", "I've never driven"],
    ["We're in a ground floor flat", "I'm a retired teacher", "I don't have a car"],
    ["There are no stairs at home", "I'm unemployed", "I don't drive any more"],
    ["Vivo sola en una casa de una planta", "Me jubilé hace años", "Yo no conduzco"],
    ["En mi casa no hay escaleras", "Soy pensionista", "No tengo coche"],
    ["Ich wohne allein im Erdgeschoss", "Ich bin seit Jahren Rentnerin", "Ich fahre kein Auto"],
    ["Wir haben keine Treppen im Haus", "Ich bin seit zehn Jahren in Rente", "Ich habe kein Auto"],
    ["Je vis seule dans une maison de plain-pied", "Je suis à la retraite", "Je ne conduis pas"],
    ["Vivo da sola al piano terra", "Sono in pensione da anni", "Io non guido"],
    ["Moro sozinha numa casa térrea", "Já estou reformada", "Eu não conduzo"],
    ["Não tenho escadas em casa", "Sou aposentado", "Não tenho carro"],
    ["Mieszkam sama na parterze", "Jestem na emeryturze", "Nie mam prawa jazdy"],
    ["Nu am scări în casă", "Sunt pensionară", "Eu nu conduc"],
    ["Evimde merdiven yok", "Emekliyim", "Araba kullanmıyorum"],
    ["我一个人住平房", "我早就退休了", "我不开车"],
    ["我家没有楼梯", "我退休了", "我没有车"],
  ])
    for (const [place, text] of all.entries()) {
      assert.deepEqual(
        (await against(`${text}.`)).map(Boolean),
        all.map((_, i) => i === place),
        text,
      );
      assert.deepEqual(
        (await kindsIn(`${text}.`)).filter((kind) => kind !== "alone"),
        [],
        text,
      );
    }
  assert.deepEqual(
    await against("I'm retired, I don't drive, and I live alone in a bungalow."),
    ["I live alone in a bungalow", "I'm retired", "I don't drive"],
    "their own words",
  );
});

test("who has stairs at home says so in ten languages, too", async () => {
  for (const text of [
    "I have stairs at home.",
    "There are stairs in our house.",
    "The toilet is on the ground floor, but I sleep upstairs.",
    "Tengo escaleras en casa.",
    "El baño está en la planta baja y duermo arriba.",
    "Ich habe Treppen im Haus.",
    "J'ai un escalier à la maison.",
    "Ho le scale in casa.",
    "Tenho escadas em casa.",
    "Mam schody w domu.",
    "Am scări în casă.",
    "Evimde merdiven var.",
    "我家里有楼梯。",
    "厕所在一楼，我睡二楼。",
  ])
    assert.deepEqual([await kindsIn(text), await against(text)], [["upstairs"], [null, null, null]], text);
});

test("nothing is ruled out by what others have or don't, by a wish, by a no to the no, or just for now", async () => {
  for (const text of [
    "My husband is retired.",
    "My sister lives in a bungalow.",
    "My daughter doesn't drive.",
    "I'd love to live in a bungalow.",
    "I don't live in a bungalow.",
    "I'm not retired yet.",
    "I'm nearly retired.",
    "I don't drive at night.",
    "I don't drive at the moment.",
    "I can't drive with this knee.",
    "The bathroom is on the ground floor.",
    "I can climb no stairs with this hip.",
    "The bedroom is upstairs and there is no lift.",
    "Three years to retirement, and I work in a shop.",
    "Do I have to be retired?",
    "I'd like to climb the stairs again.",
    "Mi marido no conduce.",
    "Ahora no conduzco.",
    "Con esta rodilla ya no conduzco.",
    "No vivo en la planta baja.",
    "El baño está en la planta baja.",
    "Todavía no estoy jubilada.",
    "Meine Frau fährt kein Auto.",
    "Zurzeit fahre ich kein Auto.",
    "Ich kann keine Treppen mehr steigen.",
    "Das Bad ist im Erdgeschoss.",
    "Ich bin noch nicht in Rente.",
    "En ce moment je ne conduis pas.",
    "Je n'habite pas au rez-de-chaussée.",
    "Je ne suis pas encore à la retraite.",
    "Al momento non guido.",
    "Non abito al piano terra.",
    "Non sono ancora in pensione.",
    "Neste momento não conduzo.",
    "Não moro no rés do chão.",
    "Ainda não estou reformada.",
    "Obecnie nie prowadzę samochodu.",
    "Nie mieszkam na parterze.",
    "Nie jestem jeszcze na emeryturze.",
    "Momentan nu conduc.",
    "Nu locuiesc la parter.",
    "Nu sunt încă la pensie.",
    "Şu anda araba kullanmıyorum.",
    "Banyo giriş katında.",
    "Seneye emekli olacağım.",
    "我现在不开车。",
    "我住的不是平房。",
    "我住十一楼。",
    "我还没退休。",
  ])
    assert.deepEqual(await against(text), [null, null, null], text);
});

test("a question tells nothing, but what comes before it does", async () => {
  assert.deepEqual(await kindsIn("When can I drive again? What if somebody lives alone?"), []);
  assert.deepEqual(await told("I live alone, can I still have it done?"), { alone: "I live alone" });
});

test("what the goal finder noticed counts when our words have nothing on it, and nothing speaks against it", async () => {
  const noticed = (text, quote, about) => told(text, [{ quote, about }]);
  const text = "It's my left knee. The cat and I manage somehow, just the two of us.";
  assert.deepEqual(await noticed(text, "the cat and I manage somehow", "lives alone"), {
    alone: "The cat and I manage somehow",
  });
  assert.deepEqual(
    await noticed(text, "I live by myself in a big house", "lives alone"),
    {},
    "that is not what they wrote",
  );
  assert.deepEqual(await noticed(text, "the cat and I manage somehow", "something else"), {});
  assert.deepEqual(
    await noticed("I live on my own.", "I live on my own", "looks after somebody"),
    { alone: "I live on my own" },
    "our words know better",
  );
  assert.deepEqual(
    await noticed(
      "I can't put my socks on by myself any more. It's my hip.",
      "can't put my socks on by myself",
      "looks after somebody",
    ),
    {},
    "it is one of the goals",
  );
  assert.deepEqual(await noticed("72, retired teacher, left knee bone on bone.", "retired teacher", "has a job"), {});
});

test("a quote is short enough for a button", async () => {
  const { alone } = await told(`I live on my own ${"in the old house at the end of the lane ".repeat(5)}`);
  assert.ok(alone.startsWith("I live on my own") && alone.endsWith("…") && alone.length <= 81, alone);
});

test("a model that leaves the list out still finds goals", () => {
  assert.deepEqual(PROPOSE_GOALS.inputSchema.required, ["goals", "unasked", "also"]);
});

// A goal finder's model ticks "has to drive" at any word about getting about.
test("who rides with others is no driver because an AI ticks it, in ten languages", async () => {
  const ticked = async (text, quote = text) => (await told(text, [{ about: "has to drive", quote }])).drives;
  for (const [text, quote] of [
    ["I've given up on the bus into town because I can't get up the step.", "bus into town"],
    ["I can't manage the bus any more."],
    ["I miss taking the coach to see my sister."],
    ["I need to catch the train to town."],
    ["Getting on the tram is beyond me."],
    ["The tube is too much for this knee."],
    ["I take a taxi to the shops now."],
    ["I rely on a lift from my son.", "a lift from my son"],
    ["My neighbour gives me a lift to town.", "gives me a lift to town"],
    ["I'm always getting lifts off friends."],
    ["My daughter drives me to the bus station.", "the bus station"],
    ["Ya no puedo subir al autobús."],
    ["Je ne peux plus prendre l'autobus."],
    ["Ich komme nicht mehr in den Bus."],
    ["Non riesco più a salire sul treno."],
    ["Já não consigo apanhar o autocarro."],
    ["Nie mogę wsiąść do autobusu."],
    ["Nu mai pot urca în autobuz."],
    ["Artık otobüse binemiyorum."],
    ["我现在上不了公交车。"],
  ])
    assert.equal(await ticked(text, quote), undefined, text);
  for (const [text, quote] of [
    ["I drive the bus."],
    ["I gave up the bus and drive now.", "gave up the bus"],
    ["I used to get the bus but now I drive.", "get the bus"],
    ["The bus is no good, so I drive myself to town.", "bus is no good"],
    ["I drive a taxi."],
    ["I drive to the train every morning.", "to the train"],
    ["Dejé el autobús y ahora conduzco.", "Dejé el autobús"],
    ["Ich nehme nicht mehr den Bus, ich fahre selbst.", "nicht mehr den Bus"],
    ["The car is how I get to work.", "car is how I get to work"],
    ["Getting about without wheels is hard.", "without wheels"],
  ])
    assert.ok(await ticked(text, quote), text);
});

test("whoever wants to do their job again has one, also when they ask it", async () => {
  for (const text of [
    "Will I be able to do my job again if I have it replaced?",
    "I'm 58 and drive a delivery van. Will I be able to do my job again?",
    "Can I get back to work?",
    "When will I be able to work again?",
    "I want to do my work again",
    "I'd love to work again",
    "Could she do her job again?",
    "Will he get back to his job?",
    "Will I ever get back to my work?",
    "How soon can I return to work?",
    "I want my job back",
    "¿Podré volver a hacer mi trabajo?",
    "Pourrai-je reprendre mon travail ?",
    "Kann ich wieder arbeiten?",
    "Potrò tornare al lavoro?",
    "Vou poder voltar a trabalhar?",
    "Czy wrócę do pracy?",
    "Mă întorc la serviciu?",
    "Tekrar çalışabilir miyim?",
    "我还能重新工作吗？",
  ])
    assert.ok((await told(text)).works, text);
  for (const text of [
    "Will my knee work again?",
    "Will it work?",
    "Will the new hip work for me?",
    "I hope the tablets work again.",
    "I want to do my housework again",
    "¿Cuándo puedo volver a trabajar en el huerto?",
    "Will I be able to work in my garden again?",
    "Can people get back to work?",
    "Can my daughter get back to work?",
    "I'm retired. Will I be able to work again?",
    "Will the surgeon do a good job?",
    "Is it a big job?",
    "I want to do my exercises again",
  ])
    assert.equal((await told(text)).works, undefined, text);
});
