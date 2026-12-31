// "What about people my age?" She wrote at the start that she is 74. Once she was shown all four ages and had to look for hers.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { toldAge } = await load("sites/main/js/compare/told-age.js");
const { comparisonAsked } = await load("sites/main/js/route/figures.js");
const { learn } = await load("sites/main/js/sentences.js");

// The question, what they wrote before, and the group of the age that is meant.
const ASKED = [
  [
    "What about people my age?",
    ["74, widow. My knee keeps me awake. Is it worth having it done at my age?"],
    "70 to 79",
  ],
  ["E per gli uomini della mia età?", ["Ho 69 anni e da mesi non riesco più a mettermi le calze da solo."], "60 to 69"],
  ["What about people my age?", ["I'm 82 and I want to kneel"], "80 or over"],
  ["What about people my age?", ["I am seventy-four and live alone"], "70 to 79"],
  ["People my age?", ["I'm a 71 year old widow"], "70 to 79"],
  ["My age?", ["Aged 58. I want to run"], "under 60"],
  ["¿Y la gente de mi edad?", ["Tengo 74 años y quiero arrodillarme"], "70 to 79"],
  ["Et les gens de mon âge ?", ["J’ai 81 ans et je veux jardiner"], "80 or over"],
  ["Und Leute in meinem Alter?", ["Ich bin 67 und möchte wieder knien"], "60 to 69"],
  ["Und Leute in meinem Alter?", ["Ich bin 67 Jahre alt."], "60 to 69"],
  ["E as pessoas da minha idade?", ["Tenho 77 anos e quero ajoelhar-me"], "70 to 79"],
  ["A ludzie w moim wieku?", ["Mam 74 lata i chcę klękać"], "70 to 79"],
  ["Dar oamenii de vârsta mea?", ["Am 72 de ani și vreau să îngenunchez"], "70 to 79"],
  ["Peki benim yaşımdakiler?", ["74 yaşındayım, diz çökmek istiyorum"], "70 to 79"],
  ["Yaşıtlarım nasıl?", ["74 yaşındayım"], "70 to 79"],
  ["我这个年纪的人呢？", ["我74岁，想跪下种花"], "70 to 79"],
  ["我这么大年纪的人呢？", ["今年82岁，膝盖疼"], "80 or over"],
  ["What about men his age?", ["My dad is 83 and wants to climb his stairs. I'm 52."], "80 or over"],
  ["What about people my age?", ["My dad is 83 and wants to climb his stairs. I'm 52."], "under 60"],
  ["What about people my age?", ["My mum was 84 when she had hers. I want to kneel"], null],
  ["What about people her age?", ["My mum is 84 years old"], "80 or over"],
  ["What about people my age?", ["I was a nurse for 40 years. I want to kneel."], null],
  ["What about people my age?", ["I had it done 45 years ago"], null],
  ["What about people my age?", ["I can walk 60 metres"], null],
  ["What about people my age?", ["I'm 60 kilos"], null],
  ["What about people my age?", ["My knee bends to 90 degrees"], null],
  ["What about people my age?", ["They told me 82 of 100. I'm 74."], "70 to 79"],
  ["What about people my age?", ["40 years a nurse, and now this"], null],
  ["What about older people?", ["I'm 74"], null],
  ["And by age?", ["I'm 74"], null],
  ["What about people my age?", ["I want to kneel"], null],
  ["What about people my age?", ["I'm 74", "I'm nearly 85"], null],
  ["What about people my age?", ["I'm nearly 85"], "80 or over"],
  ["What about people my age?", ["I'm nearly 60 and want to run"], null],
  ["What about people my age?", ["I'm 74 years old and live alone. My husband is 81."], "70 to 79"],
  ["What about men his age?", ["I'm 74 years old and live alone. My husband is 81."], "80 or over"],
  ["What about people my age?", ["Because I'm 74, they won't hurry"], "70 to 79"],
  ["What about people my age?", ["82 year old widow, can't kneel"], "80 or over"],
  ["What about people my age?", ["My pain score is 74"], null],
  ["Et les autres ?", ["J'ai 81 ans"], null],
  ["What about people my age?", ["I swim, 60 lengths, twice a week"], null],
  ["E per gli uomini della mia età?", ["Mio marito ha 81 anni. Voglio camminare"], null],
  ["What about people my age?", ["I'm 58, my husband's 71"], "under 60"],
  ["What about people my age?", ["My surgeon says I'm 81 and too old. I want to kneel"], "80 or over"],
  ["What about people my age?", ["As I said, I'm 74"], "70 to 79"],
  ["What about people my age?", ["About me: I'm 74, a widow"], "70 to 79"],
  ["What about people my age?", ['My dad calls it "the op". I am 74.'], "70 to 79"],
  ["What about people my age?", ["I'm 74 years and I still work"], "70 to 79"],
  ["¿Y la gente de mi edad?", ["Tengo 74 años quiero arrodillarme"], "70 to 79"],
  ["Et les gens de mon âge ?", ["J'ai 81 ans je veux jardiner"], "80 or over"],
  ["Und Leute in meinem Alter?", ["Ich bin 67 Jahre und möchte wieder knien"], "60 to 69"],
  ["A ludzie w moim wieku?", ["Mam 74 lata chcę klękać"], "70 to 79"],
  ["我这个年纪的人呢？", ["我74岁了，和80岁的老伴一起住"], "70 to 79"],
  ["Peki benim yaşımdakiler?", ["Annem 81 yaşında, ben 55 yaşındayım"], "under 60"],
  ["她这个年纪的人呢？", ["我80岁的妈妈想再跪下来种花"], "80 or over"],
  ["她这个年纪的人呢？", ["82岁高龄的母亲想跪下"], "80 or over"],
];

test("an age that they told counts for people their age, and no other number does", () => {
  for (const [question, before, age] of ASKED) assert.equal(toldAge(question, before), age, `${before} ${question}`);
});

/** A question for people their own age in each language, and what tells of another age than theirs now. */
const NOT_THEIRS = {
  en: [
    "What about people my age?",
    "My husband, 81, helps me with my socks. I want to kneel again.",
    "Mum, 82, had both done.",
    "My mum (84) had hers done.",
    "My daughter, 48, does my shopping",
    "My neighbour Edna, 79, can kneel after hers.",
    "My mother-in-law, 91, had it",
    "My wife, aged 78, had it",
    "I have a son who's 45 years old",
    "My mam 82 had it done",
    "My surgeon is 45.",
    "I don't want to wait until I'm 80",
    "I was told to wait until I'm 60",
    "What if I'm 80 by then?",
    "By the time I'm 80 I can't",
    "I feel like I'm 90",
    "I want to walk like I was 40",
    "I had my first knee at 62",
    "I had my hip done when I was 62 years old",
    "I'll be 80 next month",
    "I live at 74, High Street",
    "Mum says: I'm 81 and I want to kneel in my garden again.",
    "My mum says I'm 81 and I want to walk",
    "Mum wrote this:\nI'm 81 and I want to kneel.",
    'My mum wrote "I want to kneel. I\'m 81."',
    "My mum’s words: “I want to kneel. I’m 81 and live alone.”",
    "I'm 50 years with my husband",
    "I'm 45 years married",
    "I'm 42 years a nurse",
  ],
  es: [
    "¿Y la gente de mi edad?",
    "Mi marido, 81 años, me ayuda.",
    "Mi marido tiene 81 años.",
    "Mi hija, 48, vive conmigo",
    "No quiero esperar hasta los 80",
    "Me operaron cuando tenía 62 años",
    "Me siento como si tuviera 90 años",
    "Tengo 45 años trabajando en el campo",
    "Tengo 50 años casada",
    "Mi madre dice: tengo 81 años y quiero arrodillarme",
  ],
  fr: [
    "Et les gens de mon âge ?",
    "Mon mari, 81 ans, m'aide.",
    "Ma fille, 48 ans, vit avec moi",
    "Mon mari a 81 ans.",
    "Je ne veux pas attendre d'avoir 80 ans",
    "On m'a opérée quand j'avais 62 ans",
    "J'ai 45 ans de mariage",
    "J'ai 42 ans d'expérience",
    "Ma mère écrit : « J'ai 81 ans et je veux jardiner »",
  ],
  de: [
    "Und Leute in meinem Alter?",
    "Mein Mann, 81, hilft mir.",
    "Meine Tochter, 48, wohnt bei mir",
    "Mein Mann ist 81.",
    "Ich will nicht warten, bis ich 80 bin",
    "Wenn ich 80 bin, ist es zu spät",
    "Als ich 62 war, bekam ich das erste Knie",
    "Ich bin 45 Jahre verheiratet",
    "Ich bin 42 Jahre bei der Bahn",
    "Meine Mutter schreibt: Ich bin 81 und will wieder knien",
  ],
  it: [
    "E per gli uomini della mia età?",
    "Mio marito, 81 anni, mi aiuta.",
    "Mia figlia, 48 anni, vive con me",
    "Non voglio aspettare finché non ho 80 anni",
    "Quando avevo 62 anni mi hanno operato",
    "Ho 42 anni di servizio",
    "Mia madre scrive: ho 81 anni e voglio inginocchiarmi",
  ],
  pt: [
    "E as pessoas da minha idade?",
    "O meu marido, 81 anos, ajuda-me.",
    "A minha filha, 48 anos, vive comigo",
    "Não quero esperar até ter 80 anos",
    "Quando tinha 62 anos fui operada",
    "Tenho 45 anos trabalhando no campo",
    "A minha mãe diz: tenho 81 anos e quero ajoelhar-me",
  ],
  pl: [
    "A ludzie w moim wieku?",
    "Mój mąż, 81 lat, mi pomaga.",
    "Moja córka, 48 lat, mieszka ze mną",
    "Mama ma 82 lata.",
    "Nie chcę czekać, aż będę mieć 80 lat",
    "Kiedy miałam 62 lata, miałam operację",
    "Mam 42 lata stażu",
    "Mama pisze: mam 81 lat i chcę klękać",
  ],
  ro: [
    "Dar oamenii de vârsta mea?",
    "Soțul meu, 81 de ani, mă ajută.",
    "Fiica mea, 48 de ani, stă cu mine",
    "Nu vreau să aștept până am 80 de ani",
    "Când aveam 62 de ani m-au operat",
    "Am 45 de ani de căsnicie",
    "Mama scrie: am 81 de ani și vreau să îngenunchez",
  ],
  tr: [
    "Peki benim yaşımdakiler?",
    "Kocam, 81, bana yardım ediyor.",
    "Annem 82 yaşında.",
    "80 yaşına kadar beklemek istemiyorum",
    "62 yaşındayken ameliyat oldum",
    "Annem yazıyor: “81 yaşındayım, diz çökmek istiyorum”",
  ],
  zh: [
    "我这个年纪的人呢？",
    "老伴81岁，帮我穿袜子",
    "儿子45岁，和我住",
    "我妈82岁，膝盖疼",
    "82岁的妈妈想跪下",
    "我不想等到80岁",
    "等我80岁就太晚了",
    "我62岁时做了第一个膝盖",
    "我觉得自己像90岁",
    "我80岁的妈妈想再跪下来种花",
    "我82岁老父亲想走远一点",
    "我是80岁老人的女儿",
    "妈妈说：我81岁，想跪下",
  ],
};

test("somebody else's age, one to come and one long gone are no age of theirs, in ten languages", () => {
  for (const [question, ...before] of Object.values(NOT_THEIRS))
    for (const said of before) assert.equal(toldAge(question, [said]), null, said);
});

test("an age behind somebody is that person's, and nobody else's", () => {
  for (const [question, said, age] of [
    ["What about men his age?", "My husband, 81, helps me. I'm 74.", "80 or over"],
    ["What about people her age?", "Mum, 82, wants to kneel.", "80 or over"],
    ["What about people her age?", "My mum wants to kneel. I'm 52, she's 81", "80 or over"],
    ["What about men his age?", "Dad's 77. Mum's 86, both bad knees", "70 to 79"],
    ["What about men his age?", "My wife is 74. My brother wants to know.", null],
    ["What about people her age?", "My wife is 74. My mother-in-law is 91.", null],
    ["What about people her age?", "My mum wants to kneel. My sister, 58, asks for her.", null],
    ["What about people her age?", "I'm 52. My mum wants to kneel.", null],
    ["Und Leute in seinem Alter?", "Mein Mann, 81, will wieder knien.", "80 or over"],
    ["¿Y la gente de su edad?", "Mi marido, 81 años, quiere arrodillarse", "80 or over"],
    ["他这个年纪的人呢？", "老公81岁，想跪下", "80 or over"],
  ])
    assert.equal(toldAge(question, [said]), age, `${said} ${question}`);
});

/** Somebody with a figure on the page, who asks this next. */
async function asking(before, question) {
  const { visit } = await openVisit({ words: [before] });
  await visit.finder.learn(before);
  visit.add("knee-kneel");
  tapAll(visit);
  const { show_answer, compare } = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
  await show_answer({ question: "knee-kneel" });
  visit.say(question);
  await Promise.all([learn(visit.finder.language), visit.finder.learn(question), visit.compared()]);
  return { visit, compare };
}

test("they get their own age first, as if they had named it, and without an age all of them", async () => {
  const told = async (before, question) => {
    const { visit } = await asking(before, question);
    const { by, value, match } = comparisonAsked(visit, ["count:knee-kneel"]);
    return match ?? { [by]: value };
  };
  const [WITH, WITHOUT] = ["74, widow. I want to kneel in my garden again.", "I want to kneel in my garden again."];
  assert.deepEqual(await told(WITH, "What about people my age?"), await told(WITHOUT, "What about people aged 74?"));
  assert.deepEqual(await told(WITH, "What about people my age?"), { age: "70 to 79" });
  assert.deepEqual(await told(WITH, "What about women my age?"), await told(WITHOUT, "What about women aged 74?"));
  assert.deepEqual(await told(WITHOUT, "What about people my age?"), { age: null });
  assert.deepEqual(await told(WITH, "What about older people?"), { age: null });
});

test("so do they in a language in which an AI has to understand the question", async () => {
  const said = async (before) => {
    const { visit, compare } = await asking(before, "E per gli uomini della mia età?");
    return { report: (await compare({ by: "age" })).report, open: visit.comparison.open };
  };
  const { report, open } = await said("Ho 69 anni e da mesi non riesco più a inginocchiarmi.");
  assert.match(report, /\[everyone:knee-kneel:60-to-69\]/);
  assert.doesNotMatch(report, /70-to-79/);
  assert.equal(open.value, "60 to 69");
  assert.match((await said("Da mesi non riesco più a inginocchiarmi.")).report, /60-to-69.*70-to-79/s);
});
