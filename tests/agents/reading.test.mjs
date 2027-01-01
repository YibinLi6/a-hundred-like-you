// Reading what people type: the language, the words that tell what they want, and quotes that
// are really theirs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read as readFile } from "./helpers/source.mjs";

const { isEnglish, languageOf, languagesOf } = await load("shared/agents/language.js");
const { clauses, contentWords, findClose, findExact, findNearest, fold, withoutOpening } =
  await load("shared/agents/quotes.js");
const { inShort } = await load("shared/agents/match-goals.js");
const { Words } = await load("shared/agents/words.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { learnTopics } = await load("shared/agents/topics.js");
await learnAsks();
await learnTopics();

const finder = (language = null) => Object.assign(new Words(catalogue), { language });

// --- The language ---------------------------------------------------------------------------------

test("the language is told from few words, and in doubt not at all", () => {
  for (const [text, code] of [
    ["I want to kneel in my garden again", "en"],
    ["cant get my socks on", "en"],
    ["Will I die?", "en"],
    ["Ich will die Treppe wieder hoch", "de"],
    ["Quiero volver a bajar las escaleras sin miedo", "es"],
    ["¿Qué quiere decir esto?", "es"],
    ["Ma mère n'arrive plus à mettre ses chaussettes", "fr"],
    ["Ich möchte wieder im Garten knien", "de"],
    ["Vorrei tornare a camminare senza dolore", "it"],
    ["Quero voltar a subir as escadas", "pt"],
    ["Chcę znowu chodzić bez bólu", "pl"],
    ["Vreau să pot urca din nou scările", "ro"],
    ["Merdivenleri yeniden çıkmak istiyorum", "tr"],
    ["我想再次在花园里跪下来", "zh"],
    ["मैं फिर से चलना चाहता हूँ", "hi"],
    ["ਮੈਂ ਫਿਰ ਤੁਰਨਾ ਚਾਹੁੰਦਾ ਹਾਂ", "pa"],
    ["میں دوبارہ چلنا چاہتا ہوں ٹانگ", "ur"],
    ["أريد أن أمشي مرة أخرى", "ar"],
    ["Я хочу снова ходить", "ru"],
    ["Я хочу знову ходити їх", "uk"],
    ["Θέλω να περπατήσω ξανά", "el"],
    ["Dois-je me faire opérer ?", "fr"],
    ["Wer betreibt diese Seite?", "de"],
    ["Wann darf ich Auto fahren?", "de"],
    ["Quando posso guidare?", "it"],
    ["Quando posso conduzir?", "pt"],
    ["Czy warto?", "pl"],
    ["stairs", null],
    ["Epsom", null],
    ["ok", null],
    ["42", null],
    ["", null],
    [null, null],
  ])
    assert.equal(languageOf(text)?.code ?? null, code, String(text));
  assert.equal(languageOf("Quiero caminar por la noche").name, "Spanish");
  assert.equal(isEnglish("I want to walk again"), true);
  assert.equal(isEnglish("Quiero caminar por la noche"), false);
});

test("languages that look alike are both named as likely", () => {
  assert.deepEqual(languagesOf("I want to walk"), ["en"]);
  assert.deepEqual(languagesOf("la mia mamma no puede"), ["es", "it"]);
  assert.deepEqual(languagesOf(""), []);
});

test("what our page puts in front of a question says nothing about its language", () => {
  assert.equal(languageOf("New hip: Quando mi tolgono i punti dopo l'operazione?").code, "it");
  assert.equal(languageOf("New knee, kneel down and get up again: Wann darf ich das wieder?").code, "de");
  assert.deepEqual(languagesOf("New hip: Quando tolgono i punti?"), [], "too few words to tell");
  assert.equal(languageOf("New hip: I want to kneel again").code, "en");
  // Short, and next to what somebody asked in another language before.
  for (const [code, text] of [
    ["pt", "quanto custa isto"],
    ["it", "quanto costa"],
    ["fr", "combien ça coûte"],
    ["ro", "cât costă"],
    ["pl", "ile to kosztuje"],
  ])
    assert.equal(languageOf(text)?.code, code, text);
});

test("a short message keeps the language of the ones before", () => {
  const words = finder();
  words.hear("Quiero volver a bajar las escaleras sin miedo.");
  assert.equal(words.language, "es");
  words.hear("ok");
  assert.equal(words.language, "es");
  words.hear("Now I would like to go on in English, please.");
  assert.equal(words.language, "en");
});

// --- Quotes ----------------------------------------------------------------------------------------

test("a quote is found without case, accents, punctuation and quote marks, whole words only", () => {
  const text = "Mum can’t get her socks on, and she’d love to walk to the Café “Zoë” again!";
  for (const [quote, found] of [
    ["mum cant get her socks on", "Mum can’t get her socks on"],
    ["Cafe Zoe", "Café “Zoë"],
    ["SOCKS ON AND SHE'D", "socks on, and she’d"],
  ])
    assert.equal(findExact(quote, text).text, found);
  for (const quote of ["sock", "can", "", "her shoes on", "ocks"]) assert.equal(findExact(quote, text), null, quote);
  const { start, end, text: exact } = findExact("socks", text);
  assert.equal(text.slice(start, end), exact);
  assert.equal(findExact("跪下来", "我想再次在花园里跪下来。").text, "跪下来");
  assert.equal(findExact("ınce", "çok ince").text, "ince");
});

test("folding keeps the place of every character", () => {
  for (const text of ["Straße, łódź & ıspanak", "“Zoë” — 71", "नमस्ते दुनिया", "👍🏽 ok", "ﬁne"]) {
    const { text: folded, at } = fold(text);
    assert.equal(at.length, folded.length, text);
    assert.ok(
      at.every((place, i) => place < text.length && (i === 0 || place >= at[i - 1])),
      text,
    );
  }
  assert.equal(fold("Straße, ŁÓDŹ").text, "strasse lodz");
});

test("a reworded quote leads to the clause it came from", () => {
  const text = "My knee is bad. I want to be able to kneel in my own garden again, and sleep.";
  assert.equal(findNearest("kneeling in the garden", text).text, "kneel in my own garden again");
  assert.equal(findNearest("climb mountains in Peru", text), null);
  assert.equal(findNearest("", text), null);
});

test("a quote with other small words becomes the visitor's own", () => {
  const text = "I want to kneel in my garden again\nand sleep through the night";
  assert.equal(findClose("I want to kneel in your garden again", text).text, "I want to kneel in my garden again");
  assert.equal(findClose("sleep all through the night", text).text, "sleep through the night");
  assert.equal(findClose("cook dinner for my family", text), null);
});

test("'up and down the stairs' is one thought, 'kneel and sleep' are two", () => {
  const cut = (text) => clauses(text).map((clause) => clause.text);
  assert.deepEqual(cut("I want to get up and down the stairs, and sleep."), [
    "I want to get up and down the stairs",
    "sleep",
  ]);
  assert.deepEqual(cut("kneel in my garden and sleep through the night"), [
    "kneel in my garden",
    "sleep through the night",
  ]);
  assert.deepEqual(cut("Chcę chodzić i spać"), ["Chcę chodzić", "spać"]);
  assert.deepEqual(cut("..."), []);
  assert.equal(withoutOpening(clauses("I would love to be able to walk again")[0]).text, "walk again");
  assert.equal(withoutOpening(clauses("How many people can kneel")[0]).text, "kneel");
  assert.deepEqual(contentWords("I want to be able to walk the dog"), ["walk", "dog"]);
});

// --- What the words mean ---------------------------------------------------------------------------

test("every question is found by each word of its own, and by its name", () => {
  const words = finder("en");
  const missed = [];
  for (const question of catalogue.questions) {
    for (const said of [question.name, inShort(question)])
      if (!words.readRequest(said, question.joint).asked.includes(question.id)) missed.push(`${question.id}: ${said}`);
  }
  assert.deepEqual(missed, []);
});

test("a word counts only in the right company", () => {
  const words = finder("en");
  const found = (text, joint = "knee") => words.match(text, joint).goals.map(({ question }) => question);
  for (const [text, ids] of [
    ["I want to be able to get up and down the stairs", ["knee-stairs"]],
    ["I work in a shop", ["knee-work"]],
    ["I want to do my usual work again", ["knee-work"]],
    ["How many can do their work again?", ["knee-work"]],
    ["Does my new knee work?", []],
    ["I want to do my own shopping", ["knee-shop"]],
    ["Will it work?", []],
    ["the next steps", []],
    ["my blood pressure is high", []],
    ["I fall asleep in front of the telly", ["knee-night"]],
    ["my back pain is awful", []],
    ["my shoulder hurts", []],
    ["I want to walk round the garden", ["knee-walk"]],
    ["to get up from my chair", ["knee-stand"]],
  ])
    assert.deepEqual(found(text), ids, text);
  assert.deepEqual(finder("de").match("Ich fühle mich ganz schlaff", "knee", "de").goals, [], "limp is not asleep");
});

test("what somebody can't do any more is heard, whatever words they have for it", () => {
  // fixtures/goals-said.json has for each language what the sentences below it name. In brackets stands what nobody
  // was asked about.
  const wrong = [];
  for (const [code, said] of Object.entries(JSON.parse(readFile("tests/agents/fixtures/goals-said.json")))) {
    for (const [wanted, texts] of Object.entries(said)) {
      for (const text of texts) {
        const { asked, unasked } = finder(code).readRequest(text, wanted.includes("socks") ? "hip" : "knee");
        const heard =
          [...asked.map((id) => id.split("-")[1]), ...unasked.map(({ topic }) => `(${topic})`)].join(", ") || "none";
        if (heard !== wanted) wrong.push(`"${text}" is about ${wanted}, and heard as ${heard}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test("what nobody was asked about is named, with the nearest questions", () => {
  const words = finder("en");
  for (const [text, topic, joint] of [
    ["I want to go dancing", "dancing", "hip"],
    ["Can I ride a bike?", "ride", "knee"],
    ["I'd like to swim again", "swim", "hip"],
    ["Will I be able to run a marathon?", "run", "knee"],
  ]) {
    const { asked, unasked } = words.readRequest(text, joint);
    assert.deepEqual(asked, [], text);
    assert.ok(text.includes(unasked[0].topic), `${text}: ${unasked[0].topic} for ${topic}`);
    assert.ok(unasked[0].closest.every((id) => id.startsWith(joint)));
  }
  assert.deepEqual(words.match("im running hot all over", "knee").unasked, [], "that is no sport");
});

test("the joint is told apart, also when both are named", () => {
  const words = finder();
  for (const [text, joint] of [
    ["my knee", "knee"],
    ["Mum's new hip", "hip"],
    ["la rodilla", "knee"],
    ["l'anca", "hip"],
    ["mein Knie", "knee"],
    ["膝盖", "knee"],
    ["髋关节", "hip"],
    ["my knee and my hip", null],
    ["my hip hurts since the new knee", "knee"],
    ["hip hop", null],
    ["the garden", null],
    ["घुटने", "knee"],
  ]) {
    assert.equal(words.jointIn(text), joint, text);
  }
});

test("a joint and nothing else is told from a question about it", () => {
  for (const text of ["my right knee", "It's my left hip.", "both knees please", "Mum's hip", "左膝", "La cadera"])
    assert.ok(finder().isOnlyTheJoint(text), text);
  for (const text of [
    "knee pain",
    "My knee gives way",
    "What about the other knee?",
    "人工膝关节能用几年？",
    "How long does a new hip last?",
  ])
    assert.ok(!finder().isOnlyTheJoint(text), text);
});

test("somebody who corrects the joint is understood in every language, and a story about one changes nothing", () => {
  const read = (text) => finder().isOnlyTheJoint(text) && finder().jointIn(text);
  for (const text of [
    "Sorry, it's my hip, not my knee.",
    "Wrong joint, it's my hip",
    "I need a new hip",
    "It's my hip that needs doing",
    "It is a hip replacement, not a knee replacement",
    "No, es la cadera",
    "Perdón, es mi cadera, no la rodilla",
    "No es la rodilla, es la cadera",
    "Non, c'est la hanche",
    "Désolée, c'est la hanche, pas le genou",
    "Nein, es ist die Hüfte",
    "Entschuldigung, ich meinte die Hüfte, nicht das Knie",
    "No, è l'anca",
    "Scusi, volevo dire l'anca, non il ginocchio",
    "Não, é a minha anca",
    "Desculpe, queria dizer a anca, não o joelho",
    "Nie, chodzi o biodro",
    "Przepraszam, chodzi o biodro, nie o kolano",
    "Nu, este șoldul",
    "Scuze, voiam să spun șoldul, nu genunchiul",
    "Hayır, kalçam",
    "Pardon, dizim değil, kalçam",
    "不是膝盖，是髋关节",
    "对不起，我说错了，是髋关节",
    "是胯，不是膝盖",
    "Nee, mijn heup",
    "Нет, это бедро", // languages in which the page knows little more than the joints
  ])
    assert.equal(read(text), "hip", text);
  for (const text of [
    "My hip hurts too",
    "My hip clicks",
    "My hip, too",
    "And the hip?",
    "My husband had his hip done",
    "My mum needs a new hip",
    "A mi hermana le pusieron una cadera nueva",
    "Mi cadera también me duele",
    "¿Y la cadera?",
    "Ma sœur a eu une nouvelle hanche",
    "Meine Schwester hat eine neue Hüfte",
    "Und die Hüfte?",
    "Mia sorella ha un'anca nuova",
    "A minha irmã tem uma anca nova",
    "Moja siostra ma nowe biodro",
    "Sora mea are un șold nou",
    "Ablama yeni kalça takıldı",
    "我姐姐去年换了髋关节",
    "我的髋关节也疼",
    "髋关节呢？",
  ])
    assert.equal(read(text), false, text);
  assert.equal(read("不是膝盖"), false);
});

test("a word that only looks like an English one is none", () => {
  const read = (text, joint) => finder().readRequest(text, joint);
  for (const text of [
    "Wer bezahlt die Taxifahrt nach Hause?",
    "Was kostet die Behandlung und wer zahlt das?",
    "Kann ich die Rosen wieder schneiden?",
    "Ich plane die Operation für den Sommer",
    "Falls ich operiert werde, wie lange dauert es?",
    "Im Fall der Fälle rufe ich Sie an",
  ]) {
    assert.equal(finder().asksAboutDying(text), false, text);
    for (const joint of ["knee", "hip"]) assert.deepEqual(read(text, joint), { asked: [], unasked: [] }, text);
  }
  assert.deepEqual(read("Je suis en train de lire un livre à la maison", "knee").asked, []);
  assert.deepEqual(read("There is a lift in our house", "knee"), { asked: [], unasked: [] });
  assert.deepEqual(
    read("I want to lift my grandson", "knee").unasked.map(({ topic }) => topic),
    ["lift"],
  );
  assert.deepEqual(
    read("I want to go on a plane", "knee").unasked.map(({ topic }) => topic),
    ["plane"],
  );
  assert.deepEqual(read("I'm afraid of a fall", "knee").asked, ["knee-giveway"]);
  for (const text of [
    "Could I die?",
    "How many people die in surgery?",
    "Will my mum die?",
    "How many deaths were there?",
    "Is it fatal?",
    "What is the mortality rate?",
    "Kann ich daran sterben?",
  ])
    assert.equal(finder().asksAboutDying(text), true, text);
});

test("questions for the guide are told from wishes", () => {
  const words = finder("en");
  for (const [text, what] of [
    ["What should I ask the surgeon?", ["sheet"]],
    ["How did it go at my hospital?", ["hospital"]],
    ["What do I need at home in the first weeks?", ["recovery"]],
    ["What helps?", ["evidence"]],
    ["Is that a lot?", ["compare"]],
    ["What does that mean?", ["meaning"]],
    ["my hospital told me nothing, I want to walk again and do the shopping", []],
    ["I want to walk again", []],
    ["What helps with kneeling, and what do I need in the first weeks at home?", ["recovery", "evidence"]],
    ["When can I drive, and does physio help?", ["recovery", "evidence"]],
    ["How do I start the exercises?", ["recovery"]],
  ])
    assert.deepEqual(words.asksFor(text), what, text);
  for (const text of ["Should I have it done?", "Is it worth it?", "Will a new hip change that?", "What would you do?"])
    assert.equal(words.isAboutTheChoice(text), true, text);
  for (const text of [
    "What should I ask?",
    "What will help after the operation?",
    "Can you recommend a tractor?",
    "I want to walk",
  ])
    assert.equal(words.isAboutTheChoice(text), false, text);
  assert.equal(finder("es").isAboutTheChoice("¿Y si no me opero?"), false, "the evidence desk has a card on that");
  for (const text of [
    "Who sees what I tap?",
    "Is this private?",
    "¿Quién ve lo que escribo?",
    "Wer sieht das?",
    "谁能看到我写的？",
  ])
    assert.equal(finder().asks("privacy", text), true, text);
  for (const text of [
    "How many people die?",
    "¿Cuántas personas mueren?",
    "Can the anaesthetic kill me? What about the anaesthetic?",
    "会死吗？",
  ])
    assert.equal(words.asksAboutDying(text), true, text);
  assert.equal(
    words.asksAboutDying("I'm dying to dance again, I have waited for so very long now and I can't wait"),
    false,
    "no question",
  );
});

test("the same is asked in nine other languages", () => {
  const ASKED = {
    es: ["¿Qué ayuda?", "¿Qué debo preguntar?", "¿Qué quiere decir esto?", "¿Es mucho?", "¿Debería operarse?"],
    fr: [
      "Qu'est-ce qui aide ?",
      "Que dois-je demander ?",
      "Qu'est-ce que ça veut dire ?",
      "C'est beaucoup ?",
      "Dois-je le faire ?",
    ],
    de: ["Was hilft?", "Was soll ich fragen?", "Was bedeutet das?", "Ist das viel?", "Soll ich mich operieren lassen?"],
    it: ["Cosa aiuta?", "Cosa devo chiedere?", "Cosa significa questo?", "È tanto?", "Dovrei operarmi?"],
    pt: ["O que ajuda?", "O que devo perguntar?", "O que quer dizer isto?", "É muito?", "Devo ser operada?"],
    pl: ["Co pomaga?", "O co mam zapytać?", "Co to znaczy?", "Czy to dużo?", "Czy powinnam to zrobić?"],
    ro: ["Ce ajută?", "Ce ar trebui să întreb?", "Ce înseamnă asta?", "Este mult?", "Merită?"],
    tr: ["Ne yardımcı olur?", "Ne sormalıyım?", "Bu ne anlama geliyor?", "Bu çok mu?", "Ameliyat olmalı mıyım?"],
    zh: ["什么有帮助？", "我应该问什么？", "这是什么意思？", "这算多吗？", "我应该做手术吗？"],
  };
  const missed = [];
  for (const [code, [helps, ask, means, much, choice]] of Object.entries(ASKED)) {
    const words = finder(code);
    for (const [text, what] of [
      [helps, "evidence"],
      [ask, "sheet"],
      [means, "meaning"],
      [much, "compare"],
    ])
      if (!words.asksFor(text).includes(what)) missed.push(`${code} ${what}: ${text}`);
    if (!words.isAboutTheChoice(choice)) missed.push(`${code} choice: ${choice}`);
  }
  assert.deepEqual(missed, []);
});

test("ids are read out of whatever a model put into a field", () => {
  const words = finder();
  for (const [field, ids] of [
    ["knee-kneel", ["knee-kneel"]],
    ["Kneel", ["knee-kneel"]],
    ["knee-kneel = Kneel down; knee-pain = Pain", ["knee-kneel", "knee-pain"]],
    ["knee_kneel", ["knee-kneel"]],
    ["knee-fly", []],
    ["", []],
    [null, []],
  ])
    assert.deepEqual(words.idsIn(field, "knee"), ids, String(field));
  assert.equal(words.forJoint("knee-walk", "hip"), "hip-walk");
  assert.equal(words.forJoint("knee-kneel", "hip"), null);
});

test("'four or five' is one number, in any language, and 'sleep or walk' is two things", () => {
  const cut = (text) => clauses(text).map((clause) => clause.text);
  for (const text of [
    "My hip wakes me up four or five times a night",
    "I can only walk for 2 or 3 minutes",
    "I wake one or two times",
    "It has been six OR seven months",
    "I manage ten or twelve steps",
    "Me despierto dos o tres veces",
    "Je me réveille trois ou quatre fois",
    "Ich wache zwei oder drei mal auf",
    "Mi sveglio due o tre volte",
    "Acordo duas ou três vezes",
    "Budzę się dwa lub trzy razy",
    "Mă trezesc de două sau trei ori",
    "Gecede iki veya üç kez uyanıyorum",
    "Gecede iki ya da üç kez uyanıyorum",
  ])
    assert.deepEqual(cut(text), [text], text);
  for (const [text, pieces] of [
    ["I can't sleep or walk", ["I can't sleep", "walk"]],
    ["I want to kneel or squat", ["I want to kneel", "squat"]],
    ["I use one stick or a frame", ["I use one stick", "a frame"]],
    ["I can manage two or the stairs beat me", ["I can manage two", "the stairs beat me"]],
    ["I can't do the stairs or two miles", ["I can't do the stairs", "two miles"]],
    ["It hurts after four or fifty yards is too much", ["It hurts after four", "fifty yards is too much"]],
    ["My knee hurts at night or in the morning", ["My knee hurts at night", "in the morning"]],
    ["I am 75 or so they tell me", ["I am 75", "so they tell me"]],
    ["Someone or other", ["Someone", "other"]],
    ["Ich kann nicht knien oder stehen", ["Ich kann nicht knien", "stehen"]],
    ["Je ne peux pas dormir ou marcher", ["Je ne peux pas dormir", "marcher"]],
  ])
    assert.deepEqual(cut(text), pieces, text);
});
