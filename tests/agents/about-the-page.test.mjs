// What people ask about the page itself, in the ten languages we have sentences for. A small
// model said yes to "Is this the NHS?", so the page knows these questions by their words.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "./helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { learnAsks } = await load("shared/agents/asks.js");
await learnAsks();

const ASKED = {
  en: {
    owner: ["Is this the NHS?", "Are you from the NHS?", "Is this an official NHS website?", "Does the NHS run this?", "Who made this?", "who is behind this page", "Who runs this site?", "Is this the hospital's own page?", "Is this my hospital's website?", "Is this an official site?", "Are you from the hospital?", "Is this the hospital?"],
    source: ["Where do the numbers come from?", "Where are these figures from?", "Where does this information come from?", "How do you know this?", "What are your sources?", "How old are the numbers?"],
    guide: ["Are you a real person?", "Are you a doctor?", "Who are you?", "Am I talking to a robot?", "are you an AI"],
    page: ["What is this?", "What's this page about?", "What can you do?", "How does this work?", "What can I do here?", "what is this site for", "What does this desk do?"],
  },
  es: {
    owner: ["¿Es esto del NHS?", "¿Son ustedes del NHS?", "¿Quién ha hecho esta página?", "¿Quién está detrás de esto?"],
    source: ["¿De dónde salen los números?", "¿De dónde vienen estas cifras?", "¿Cómo lo sabe?"],
    guide: ["¿Eres una persona?", "¿Es usted médico?", "¿Quién eres?", "¿Estoy hablando con un robot?"],
    page: ["¿Qué es esto?", "¿Qué es esta página?", "¿Para qué sirve esta página?", "¿Cómo funciona esto?"],
  },
  fr: {
    owner: ["C'est le NHS ?", "Est-ce que c'est le site du NHS ?", "Qui a fait cette page ?"],
    source: ["D'où viennent les chiffres ?", "Comment le savez-vous ?"],
    guide: ["Êtes-vous médecin ?", "Êtes-vous une vraie personne ?", "Qui êtes-vous ?"],
    page: ["Qu'est-ce que c'est ?", "C'est quoi ?", "À quoi ça sert ?", "Comment ça marche ?"],
  },
  de: {
    owner: ["Ist das der NHS?", "Ist das eine Seite vom NHS?", "Wer hat das gemacht?", "Wer betreibt diese Seite?"],
    source: ["Woher kommen die Zahlen?", "Woher wissen Sie das?"],
    guide: ["Sind Sie ein Mensch?", "Sind Sie Arzt?", "Wer sind Sie?", "Spreche ich mit einem Roboter?"],
    page: ["Was ist das hier?", "Was ist das?", "Wie funktioniert das?", "Was kann ich hier machen?"],
  },
  it: {
    owner: ["È del NHS?", "Questo è il sito del NHS?", "Chi ha fatto questa pagina?"],
    source: ["Da dove vengono i numeri?", "Come lo sapete?"],
    guide: ["Sei una persona?", "Lei è un medico?", "Chi sei?"],
    page: ["Che cos'è questo?", "Cos'è questa pagina?", "A cosa serve?"],
  },
  pt: {
    owner: ["Isto é do NHS?", "Quem fez esta página?"],
    source: ["De onde vêm os números?", "Qual é a fonte?"],
    guide: ["Você é médico?", "És um robô?", "Quem és?"],
    page: ["O que é isto?", "Como funciona?", "Para que serve isto?"],
  },
  pl: {
    owner: ["Czy to jest NHS?", "Czy to strona NHS?", "Kto to zrobił?", "Kto prowadzi tę stronę?"],
    source: ["Skąd pochodzą te liczby?", "Skąd to wiecie?"],
    guide: ["Czy jesteś człowiekiem?", "Kim jesteś?", "Z kim rozmawiam?"],
    page: ["Co to jest?", "Co to za strona?", "Jak to działa?"],
  },
  ro: {
    owner: ["Este de la NHS?", "Cine a făcut această pagină?"],
    source: ["De unde vin cifrele?", "De unde știți?"],
    guide: ["Ești om?", "Sunteți medic?", "Cine ești?"],
    page: ["Ce este asta?", "Ce e aceasta pagină?", "La ce folosește?"],
  },
  tr: {
    owner: ["Bu NHS mi?", "Burası NHS sitesi mi?", "Bunu kim yaptı?"],
    source: ["Bu sayılar nereden geliyor?", "Bunu nereden biliyorsunuz?"],
    guide: ["İnsan mısın?", "Doktor musunuz?", "Kimsin?"],
    page: ["Bu nedir?", "Bu sayfa ne?", "Nasıl çalışıyor?"],
  },
  zh: {
    owner: ["这是NHS的网站吗？", "这个网站是谁做的？"],
    source: ["这些数字是从哪里来的？", "数据来自哪里？"],
    guide: ["你是谁？", "你是真人吗？", "你是医生吗？"],
    page: ["这是什么？", "这个网站是做什么的？", "怎么用？"],
  },
};

// About something else, although a word or two is the same.
const OTHER = {
  en: ["What is this pain in my knee?", "What does the NHS say about kneeling?", "Is my surgeon from the NHS?", "Who pays for the operation?", "Is that a lot?", "What does this mean?", "What can I do about the pain?", "How does kneeling work after a new knee?", "Where do I get a stick from?", "What is it like to have a new hip?", "Who will look after me?", "How do you know if a wound is infected?", "My daughter is a nurse for the NHS.", "What are the risks?", "What can I do in the first weeks?", "Is this hospital any good?", "Is this the best hospital?", "How did it go at my hospital?"],
  es: ["¿Qué quiere decir esto?", "¿Quién paga la operación?", "¿Quién hace la operación?", "¿Qué puedo hacer para dormir mejor?", "Mi hija es médica."],
  fr: ["Qu'est-ce que ça veut dire ?", "Qui paie l'opération ?", "Que puis-je faire contre la douleur ?"],
  de: ["Was bedeutet das?", "Wer bezahlt die Operation?", "Was ist das für ein Schmerz im Knie?", "Was kann ich gegen die Schmerzen tun?"],
  it: ["Che cosa significa questo?", "Chi paga l'operazione?"],
  pt: ["O que quer dizer isto?", "Quem paga a operação?"],
  pl: ["Co to znaczy?", "Kto płaci za operację?"],
  ro: ["Ce înseamnă asta?", "Cine plătește operația?"],
  tr: ["Bu ne demek?", "Ameliyatı kim ödüyor?"],
  zh: ["这是什么意思？", "谁付手术费？"],
};

const knows = (language) => Object.assign(new Words(catalogue), { language });

for (const [language, kinds] of Object.entries(ASKED)) {
  test(`${language}: a question about the page is known by its words`, () => {
    for (const [what, questions] of Object.entries(kinds)) {
      for (const question of questions) {
        assert.equal(knows(language).asksAboutThePage(question), what, question);
        assert.equal(knows(null).asksAboutThePage(question), what, `${question}, with the language not known yet`);
      }
    }
  });
  test(`${language}: other questions are not about the page`, () => {
    for (const question of OTHER[language]) assert.equal(knows(language).asksAboutThePage(question), null, question);
  });
}

test("what somebody wants to do again is never taken for a question about the page", () => {
  const words = knows("en");
  for (const text of ["I want to kneel in my garden again and sleep through the night. Is a new knee worth it?", "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?", "What helps people kneel?", "How did it go for people at Epsom?", "What should I ask the surgeon?"]) assert.equal(words.asksAboutThePage(text), null, text);
});

// Whether to have the operation is nobody's to say but theirs, so the desks answer that by
// themselves. Every other "should I" is for their agents.
const THE_CHOICE = [
  "Should I have a new knee?", "Should I have it done here?", "Should I have it done or wait?", "Is it worth it?", "Do you think I should have it?", "Would you have it done?", "Shall I go ahead?", "Do I need a new hip?",
  "Am I too old for it?", "Should mum have a new hip?", "Should I say yes to the operation?", "Is the operation a good idea?", "I'm 71. Should I have the operation?",
  "¿Debería operarme?", "¿Vale la pena operarse?", "¿Me opero o espero?", "Dois-je me faire opérer ?", "Est-ce que ça vaut le coup ?", "Soll ich mich operieren lassen?", "Lohnt sich die Operation?", "Vale la pena fare l'operazione?",
  "Devo fazer a operação?", "Czy powinnam się operować?", "Czy warto?", "Ar trebui să mă operez?", "Merită operația?", "Ameliyat olmalı mıyım?", "Değer mi?", "我应该做手术吗？", "值得做吗？",
];
const ANOTHER_QUESTION = [
  "Should I do exercises before the operation?", "Should I lose weight first?", "Should I get a raised toilet seat?", "Should I have physiotherapy after a new knee?", "Should I use a stick at first?", "Is it worth learning to kneel?",
  "Is a partial knee better for kneeling than a full one?", "How long should I wait before driving?", "When should I call 999?", "What should I bring to the hospital?", "I want to kneel in my garden. Should I have a new knee?",
  "¿Debo usar bastón?", "Dois-je faire des exercices avant l'opération ?", "Soll ich vor der Operation Übungen machen?", "Devo usare il bastone?", "Devo fazer exercícios antes da operação?", "Czy powinnam ćwiczyć przed operacją?",
  "Ar trebui să fac exerciții înainte de operație?", "Ameliyattan önce egzersiz yapmalı mıyım?", "手术前应该锻炼吗？",
];

test("whether to have the operation is told from every other question", () => {
  const words = new Words(catalogue);
  for (const text of THE_CHOICE) assert.ok(words.asksWhetherToOperate(text), text);
  for (const text of ANOTHER_QUESTION) assert.ok(!words.asksWhetherToOperate(text), text);
});
