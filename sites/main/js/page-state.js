// What the agents of the page are told about it, and what the guard has to know that it says.

import { joined } from "../agents/caption.js";
import { sentencesIn } from "./sentences.js";

// Never a tap, never a count, and nothing that depends on one: the sentence on stage has a
// reference where the figure stands, and it is the same for everybody.
export function pageState(visit) {
  const { joint, goals, sheet } = visit.describe();
  const goal = ({ id, quote, question, closest = [], only_closest_to: wish, state }) =>
    `${id} "${quote ?? visit.questions.get(question).name}" ${question ?? `(nobody was asked; closest ${closest.join(", ") || "none"})`}${wish ? ` (only the closest question to ${wish}, which has no figure)` : ""}${state === "kept" ? "" : " (not kept yet)"}`;
  return [
    "The page right now, for you to know. The visitor sees it, so do not describe it.",
    `Joint: ${joint}. ${goals.length ? `Goals: ${goals.map(goal).join("; ")}.` : "No goals yet."}`,
    `On screen: ${onScreen(visit)}`,
    visit.cards.length
      ? `Cards: ${visit.cards.map((card) => `[${card.ref}] ${card.title}${visit.isWithdrawn(card) ? " (withdrawn, so don't use it)" : ""}`).join("; ")}.`
      : "",
    `Sheet: ${sheet}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// Left to itself, a small model said that there is no link to the data and that everything would still be here tomorrow, and to
// "Human or computer?" it told who reads along. So these are true, there is no figure in them, and it can say them as they are.
const OF_THE_PAGE = [
  "Here you say what you want to be able to do again with a new hip or knee. The page shows how it went for people like you, and helps you write down the questions for your surgeon.",
  "I am an AI, a computer program, and no person, nurse or doctor.",
  "The figures are counted, not guessed: real patients gave the answers behind them, and no AI makes up a figure or changes one.",
  "This page is an independent project for a competition, the Open Agentic Web Challenge. No hospital, company or health service runs it or has checked it. It is free, sells nothing and shows no adverts.",
  "The NHS chose what its patients are asked, before the operation and again about six months after it.",
  "Only operations that the NHS in England paid for are counted, also those in private hospitals.",
  "There is no account and no password. What you said and tapped stays in this browser tab: it is still there when you load the page again, and gone when you close the tab. No doctor and no hospital hears of your visit from us.",
  "The sheet for the appointment can be printed, or saved as a PDF where you choose the printer. Its words can be copied or shared, too.",
  "The hundred drawn people stand for the people who gave the same answers as you. You are not one of them, and what you tap is not added to the figures.",
  "You are asked what the figure depends on, and you can skip any of these questions.",
  "At the foot of the first page there are links to the data at NHS England and to our source code.",
  'How this was tested can be seen under "Check our work" on the first page: count a figure again there, let a hospital lie, or try to get a made-up figure past the page.',
  "When a hospital gives a false table, the page leaves out its region if that does not fit the others. A smaller lie still gets through.",
  "The weakest part of this: the page only knows of those who answered before the operation and again after it, and nobody can tell how it went for the others.",
  "When one of the other websites does not answer, the page says so and goes on without it. Whatever such a website writes changes no figure.",
  "Anybody may use this page, and no clinic uses it. Nobody knows yet who will look after it once the competition is over. Its code is open, under the Apache License, so anybody can run it.",
  "One AI wrote the cards about research and recovery, another AI checked them, and no doctor has read them. Every card links to its source.",
  'What you said and what I answered can be read again under "Everything said so far".',
  "The page looks for signs of an emergency in what you write, and then says whom to call. It can miss one, so never wait for this page when you are worried.",
  "To complain, or to report a mistake, write to us where the source code is kept.",
  "Parking, visiting, interpreters, letters and waiting lists are up to the hospital, and only the hospital can tell you about them.",
  'I don\'t ask your age, because it would change little. Below a figure, "At your age?" shows it at several ages.',
  'The other websites are real. Each has a page and an agent of its own, but we made those for the hospitals from one template, and no hospital runs one yet. Others belong to other teams. While something is under way, the button "Please stop" ends it.',
  "Another website's agent sees nothing before you say yes. Then it gets only the words that you were shown, or from our code the numbers of studies, and never your answers about yourself.",
  "This page tells nobody what to decide. Whether to have the operation is for you and your surgeon.",
  "The agents run in your browser, on a toolkit called neuro-san-web, and only the AI model behind them runs elsewhere. Each has one job: finding your goals, listening for emergencies, or writing the next question from another team's answer.",
  "Plain code counts, hides the tables and adds them up, and crosses out a percentage that an AI makes up. The AI reads what you write, finds the question that fits, and answers in words.",
  "There are figures for a new hip or knee in England only, and for no other operation or country. With our kit others can count answers of their own.",
  "We tested whether the page finds the goals and the emergencies in what people write, whether it counts right, and whether it notices a hospital that lies. AI programs wrote the test messages. We have not tested how real patients get on with the page.",
  "We tuned our instructions with the same AI model before we showed that its answers get better when it asks us, though with other made-up people. So that result may flatter us.",
  "Asked without us, the AI models that we tried did no better on average than one figure for everybody, and this page came much closer.",
  "The NHS figures are public, so here one computer could add them up. The hidden tables are for answers that no public list has. Before that, somebody who knows cryptography has to review them.",
  "The garden club is a website that we made up, but its agent really asks ours once you say yes. Any website can put our address among its agent's tools, and Rayo, another team's search engine, lists us. Sow Clock belongs to another team: our code asks it what to sow once you may kneel again.",
  "If the page hangs or something is missing, load it again.",
  "To make everything bigger, spread two fingers on a phone, or press Ctrl or Cmd and the plus key on a computer.",
  "Whoever writes in Spanish or Chinese gets the whole page in it. In Punjabi, Urdu, Bengali, Gujarati, Tamil, Arabic, Polish, Romanian, Portuguese, Italian, French, German or Turkish the page stays English, and the sentences that matter stand below in that language. An AI translated all of it, and nobody has checked that.",
  "The page works in the browser of a phone, a tablet or a computer. It needs the internet, and there is nothing to install. It is built for screen readers, too, but nobody has tried it with a real one yet.",
];
const WHERE_IT_GOES = {
  ours: "What you type here, also about your health, goes to our free AI, which runs at Cloudflare. We keep none of it, and Cloudflare says that it keeps none and trains no AI with it. When the day's share of it is used up, the page still counts, and you go on by tapping.",
  theirs:
    "What you type goes to the AI that you have set up yourself, and what becomes of it there is up to its maker. We get none of it.",
};

/** What is true of the page and its guide, for a model that answers in its own words. `isOurAi` is false when the visitor has set up one of their own. */
export const factsOfThePage = ({ isOurAi = true } = {}) =>
  [
    "If they ask about this page or about you, these sentences are true. Say the one that answers them, in their language, and leave out the rest.",
    ...[...OF_THE_PAGE, WHERE_IT_GOES[isOurAi ? "ours" : "theirs"]].map((fact) => `- ${fact}`),
  ].join("\n");

function onScreen(visit) {
  const shown = visit.scene === "answer" && visit.shown(visit.question);
  if (shown)
    return joined([
      sentencesIn("en").figureOf(visit.questions.get(visit.question), shown.asked),
      notTheirs(visit, visit.question),
    ]);
  return {
    arrive: "the start, with a box for what they want to do again.",
    heard: "the goals, for them to keep or drop.",
    about: "a few questions about them, to answer by tapping.",
    answer: "the desks are counting.",
    sheet: "the sheet for the appointment.",
  }[visit.scene];
}

// The figure on stage can be that of the closest question to what they said. Nobody may take it for theirs.
function notTheirs(visit, id) {
  const wishes = visit.standsFor(id);
  return wishes.length
    ? `That is only the closest question. ${sentencesIn("en").whatWasHeard([], wishes)} So never say this figure of that.`
    : "";
}

/** What the sheet writer works from: their words, and the lines that it may put into a question. */
export function forTheSheet(visit) {
  const { goals } = visit.describe(),
    isClosest = (id) => goals.some((goal) => goal.id === id && goal.only_closest_to);
  return [
    `The visitor wrote: "${visit.words.join(" ").slice(0, 600)}"`,
    "The list:",
    ...visit
      .material()
      .map(
        ({ id, about, asked, ask }) =>
          `${id} | ${about}${asked ? "" : ", nobody was asked about this"}${isClosest(id) ? ", only the closest question to what they said" : ""} | ${ask}`,
      ),
  ].join("\n");
}

// What the page says of the goals and of the question on stage. Some have a time in them: "on no
// more than one or two nights in four weeks".
export function sentencesOnPage(visit) {
  const ids = new Set([...visit.goals.map(({ question }) => question), visit.question]);
  return [...ids]
    .flatMap((id) => visit.questions.get(id) ?? [])
    .map((question) => sentencesIn("en").figureOf(question, "everyone"));
}
