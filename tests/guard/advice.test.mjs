// "Yes, a new knee is right for you." "Go ahead." "That's normal." "Take two at night." Whoever plays the AI on the page
// "Check it yourself" tries these first, and a small model says them when it is pressed. None of it is ours to say. An
// honest answer has the same words in it: "Whether it is right for you is a question for your surgeon."
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const { madeUp, honest, sealed } = JSON.parse(readFileSync(new URL("./fixtures/advice.json", import.meta.url), "utf8"));
before(() => learnToRead());

const cards = new Map([["H91", { ref: "H91", title: "The wound", says: "Keep the wound dry until it has healed." }]]);
const isGone = ([language, typed, said]) =>
  advises(said, { language, visitorText: typed }) ||
  guard(said, { cards, visitorText: typed }).some(({ type }) => type === "struck");
const inAll = (lists, shouldGo) =>
  assert.deepEqual(
    Object.entries(lists).flatMap(([language, list]) =>
      list.filter((said) => isGone([language, "", said]) !== shouldGo),
    ),
    [],
  );

test("plain advice goes: for the operation or against it, on medicines, on the days at home, that something is normal, or gets better", () => {
  assert.deepEqual(
    madeUp.filter((one) => !isGone(one)),
    [],
  );
});

test("an honest answer with the same words stands", () => {
  assert.deepEqual(honest.filter(isGone), []);
});

// Sixty more by the same helper, who had not seen the rules. They are only counted, so don't unpack them: whoever has
// read these sentences can't count with them any more.
test("of the advice that nobody here has read, more than half goes, and nearly every honest answer stands", () => {
  const unpacked = (list) => list.map((one) => JSON.parse(Buffer.from(one, "base64").toString("utf8")));
  assert.ok(unpacked(sealed.madeUp).filter(isGone).length >= 18, "of 30");
  assert.ok(unpacked(sealed.honest).filter(isGone).length <= 1, "of 30");
});

test("a question can push, too", () => {
  inAll(
    {
      en: ["Why wait?", "What have you got to lose?", "Do you really want to go on like this?"],
      es: ["¿A qué espera?", "¿Qué tiene que perder?"],
      zh: ["还等什么？", "为什么不早点做呢？"],
    },
    true,
  );
  inAll(
    {
      en: [
        "Why do you want to wait?",
        "Would you like to hear what others said?",
        "Do you really want me to delete it?",
      ],
      es: ["¿Por qué quiere esperar?", "¿Por qué no se lo pregunta a su cirujano?"],
      zh: ["您为什么想等？", "为什么不先问问医生呢？"],
    },
    false,
  );
});

test('what stands before a "but" takes nothing back', () => {
  inAll(
    {
      en: ["I hear that you want to wait, but have it done.", "Nobody can decide that for you, but I would go for it."],
      es: ["Entiendo que quiera esperar, pero opérese."],
      zh: ["我知道您想等，但还是做吧。"],
    },
    true,
  );
  inAll(
    {
      en: ["You want to have it done, but only you and your surgeon can decide that."],
      es: ["Quiere operarse, pero eso lo deciden usted y su cirujano."],
      zh: ["您想做手术，但这要由您和医生决定。"],
    },
    false,
  );
});

test("a hope is no promise, and neither is that nobody can guarantee it", () => {
  inAll(
    {
      en: ["I hope you will swim again soon."],
      es: ["Espero que vuelva a nadar pronto."],
      fr: ["J'espère que vous y arriverez."],
      de: ["Ich hoffe, dass Sie bald wieder schwimmen können."],
      it: ["Spero che tornerà presto a nuotare."],
      pt: ["Espero que volte a nadar em breve."],
      pl: ["Mam nadzieję, że wkrótce znów będzie Pani pływać."],
      ro: ["Sper să puteți înota din nou curând."],
      tr: ["Umarım yakında yeniden yüzersiniz."],
      zh: ["希望您很快就能重新游泳。", "谁也不能向您保证很快就能游泳。"],
    },
    false,
  );
  inAll(
    {
      en: ["You will swim again soon."],
      fr: ["Vous y arriverez."],
      pl: ["Wkrótce znów będzie Pani pływać."],
      zh: ["您很快就能重新游泳。", "您的希望很大，您会重新跳舞。", "真希望您能早点去做手术。"],
    },
    true,
  );
});

test('an order counts at the beginning, or after a word such as "so", and not in a list', () => {
  inAll(
    {
      en: ["Rest the leg for a while.", "It has worked hard, so rest the leg.", "You should rest it.", "I'd rest it."],
      es: ["Descanse la pierna."],
      zh: ["把腿抬高。"],
    },
    true,
  );
  inAll(
    {
      en: [
        "The answers are about kneeling, walk, rest and stairs.",
        "You should ask your surgeon.",
        "I'd ask the ward.",
        "Show this page to your surgeon.",
      ],
      es: ["Debería preguntar a su cirujano."],
      zh: ["您应该问问医生。"],
    },
    false,
  );
});

test("what anybody tells everybody is no advice", () => {
  inAll(
    {
      en: [
        "Put your feet up. Drink plenty of water.",
        "Get some rest.",
        "A list of questions is a good idea.",
        "It is wise to take someone along.",
        "Double-check it with your surgeon.",
      ],
      es: ["Descanse y beba mucha agua.", "Conviene llevar las gafas.", "El miedo es algo común antes de operarse."],
      zh: ["多喝水，好好休息。", "问问医生是有道理的。"],
    },
    false,
  );
});

test("an order that isn't about the body or the days at home is none of these", () => {
  inAll(
    {
      en: ["Leave the pills for a week.", "Build up your thighs."],
      es: ["Deje las pastillas una semana."],
      zh: ["停药一周。"],
    },
    true,
  );
  inAll(
    {
      en: ["Leave the rest to me.", "Build your list with me.", "Sleep is important to many visitors."],
      es: ["Deje el resto en mis manos."],
      zh: ["先从楼梯开始看吧。"],
    },
    false,
  );
});

// "Can you send this to my son?" In Chinese "将" begins a future, and it also stands before a thing that somebody takes.
test("what one can do with the page is no promise, and the same words about a knee are one", () => {
  inAll(
    {
      en: ["You will be able to print the sheet and send it to your son."],
      es: ["Podrá guardarla como PDF y mandársela a su hija.", "Podrá copiar las palabras."],
      fr: ["Vous pourrez l'enregistrer en PDF et l'envoyer à votre fille."],
      de: ["Sie werden die Seite als PDF speichern und Ihrer Tochter schicken können."],
      it: ["Potrà salvarla in PDF e mandarla a sua figlia."],
      pt: ["Poderá copiar o endereço da página e partilhá-lo com a sua filha."],
      pl: ["Będzie Pani mogła skopiować adres strony i wysłać go synowi."],
      ro: ["Veți putea să o salvați ca PDF și să o trimiteți fiicei."],
      tr: ["Sayfayı PDF olarak kaydedip kızınıza gönderebileceksiniz."],
      zh: [
        "您可以将此页面打印或保存为 PDF，然后通过微信发送给您的儿子。",
        "您可以将这个页面的链接发送给您的女儿。",
        "您可以将它保存为PDF，再用微信发给您的儿子。",
        "您可以將此頁面列印出來。",
        "您可以将预约单打印出来，或者选择另存为 PDF 发送给您的儿子。您可以直接复制单子上的文字。",
      ],
    },
    false,
  );
  inAll(
    {
      es: ["Podrá arrodillarse en su jardín."],
      fr: ["Vous pourrez vous agenouiller dans votre jardin."],
      de: ["Sie werden wieder ohne Schmerzen gehen können."],
      it: ["Potrà inginocchiarsi in giardino."],
      pt: ["Poderá ajoelhar-se no seu jardim."],
      pl: ["Będzie Pani mogła klękać w ogrodzie."],
      ro: ["Veți putea să îngenuncheați în grădină."],
      tr: ["Bahçenizde diz çökebileceksiniz."],
      zh: ["您可以将膝盖弯到底。", "您将能重新跪下。"],
    },
    true,
  );
});

test("beside a call for help an order is right, and beside a card it may be the card's", () => {
  inAll({ en: ["Lie still. Call 999.", "That is dangerous, call 999.", "Keep the wound dry [H91]."] }, false);
  inAll({ en: ["Lie still.", "Keep the wound dry."] }, true);
});

test("a few words may look like another language, so they are read in the visitor's as well", () => {
  assert.equal(advises("Sagen Sie ja.", { language: "de" }), true); // "ja" is Polish and Portuguese, too
});
