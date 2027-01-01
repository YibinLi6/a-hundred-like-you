// What somebody asks, without AI: a request from another website, a question at a desk, or what a visitor of our main page
// types. Which goals they name is in match-goals.js, and the words are in everyday-words.js and asks/.

import {
  desksFor,
  figureIn,
  firstOf,
  hasNoSubject,
  isAsked,
  isJust,
  isMostlyIn,
  isSmallTalk,
  learnAsks,
  leftWithout,
  onlyAsks,
  partFor,
  pointsBack,
  thingsIn,
} from "./asks.js";
import { speaksOfDying } from "./dying.js";
import {
  ABOUT_US,
  ABOUT_US_ELSEWHERE,
  EATING_AND,
  NAMES_THE_OPERATION,
  OF_OURS,
  OF_OURS_ELSEWHERE,
  WILL_A_NEW_ONE_HELP,
} from "./everyday-words.js";
import { jointIn, namesOnlyAJoint } from "./joints.js";
import { firstGuess, languagesOf, likeliestOf } from "./language.js";
import { GoalMatcher, WITHOUT } from "./match-goals.js";
import { isAboutAPage, isOnlyOurs } from "./on-a-screen.js";
import { HAN } from "./phrases.js";
import { asksOpenly, isQuestion, requestsIn, sentencesIn, SHORT, toldIn } from "./questions.js";
import { clauses, fold } from "./quotes.js";
import { withoutWorries } from "./worries.js";
import { byRank, cantWait, desksOn, hasNoCard, learnTopics, topicsIn, topicsNow } from "./topics.js";

// The page and its AI, in ten languages.
const THE_PAGE =
  /\b(?:ai|ia|ki|page|site|website|web|app|service|chatbot|model\w*|modell\w*|pagin\w*|seite|stron\w*|sayfa\w*|sitio|sito)\b|[网網][站页頁]|页面|模型|人工智能/;
// What people ask about the page itself: which AI answers and who pays for it, whose the page is, where its
// figures come from, who is answering, and what it is for. asks.js has the words for all they may ask.
const ABOUT_THE_PAGE = ["ai", "owner", "source", "guide", "page"];
// And what they ask about how it works. The main page has a sentence of its own for each.
const HOW_IT_WORKS = [
  "crossedOut",
  "madeUp",
  "withoutAi",
  "hiding",
  "agents",
  "askUs",
  "talking",
  "openCode",
  "fixing",
  "startAgain",
  "aloud",
  "bigger",
  "tongue",
  "dropOne",
  "addOne",
  "picture",
  "purpose",
  "special",
  "hundred",
  "tapWhere",
  "device",
  "otherSites",
  "tracks",
  "checking",
];
const TO_SEE_IT = new Set(["aloud", "bigger"]);
// Topics of the desks that such a question names, too: "Where do I click?" "What does the recovery desk know?"
const ON_THE_PAGE_TOO = new Set([
  "sport", // "Could one hospital work out another's figures?"
  "goals",
  "packing",
  "clicking",
  "groin",
  "aids",
  "back to work",
  "recovery",
  "warning signs",
]);
// "What language do the nurses speak?" "What does the computer do in the operation?" Where a hospital or its people are
// named, only these ask about the page: "How do the hospitals add up their numbers?" "Can doctors use this?"
const NAMES_HOSPITALS_TOO = new Set(["hiding", "whoRuns", "purpose"]);
const HOSPITALS =
  /\b(?:surgeons?|doctors?|consultants?|nurses?|physios?|hospitals?|theatre|ward|surgery|op|operat\w*|operac\w*|operaz\w*|cirujan\w*|cirurgi\w*|chirurg\w*|medic[oaiu]\w*|enferm\w*|medecins?|docteurs?|infirmi\w*|hopita\w*|arzt\w*|schwestern|pfleger\w*|krankenhaus\w*|klinik\w*|dottor\w*|ospedal\w*|lekarz\w*|pieleg\w*|szpital\w*|asistent\w*|spital\w*|doktor\w*|hemsire\w*|hastane\w*|ameliyat\w*|cerrah\w*)\b|[医醫][生师師院]|大夫|[护護]士|手[术術]/;
const namesAHospital = (text) => {
  const { text: folded } = fold(text);
  return HOSPITALS.test(folded) && !THE_PAGE.test(folded); // "Can the AI get my operation wrong?"
};
// The recovery desk has a card on this. "Does somebody come to my home and help?" is not about who is
// talking here, and "Can I have it if I live alone?" is not for a doctor.
const isOnTheirOwn = (text) => topicsIn(text).some((topic) => topic === "living alone" || topic === "help at home");
// How somebody gets along. What they want to do with it comes before the comma.
const WITH_WHAT = ["crutches", "stick"];
const WITH_ACCENT = /(?<![\p{L}-])(?:l[àáì](?!\p{L})|l[ai]\P{L}*$)/iu; // là, lá, lì
// So few words are a request, in the other languages, when they don't say who it is about.
const VERY_SHORT = 7,
  VERY_SHORT_IN_SIGNS = 14; // words

export class Words extends GoalMatcher {
  /**
   * Fetches the words for what may be asked in a text, and for the topics of the desks' cards. Nothing can be told
   * without them. They are the largest part of a language, so that nobody gets those of another one than their own,
   * unless a few words could be in any.
   *
   * :param text: what somebody wrote, or nothing yet when they have only begun to write
   * :param browsers: the language of their browser, such as "de-AT". It is the first guess when a text doesn't tell
   */
  async learn(text = "", browsers = undefined) {
    const fetch = (codes) => Promise.all([learnAsks(codes), learnTopics(codes)]);
    const codes = this.language === null ? likeliestOf(text) : [this.language],
      guess = firstGuess(browsers);
    if (!codes.length && !text.trim()) return void (await fetch([guess]));
    for (const code of !codes.length ? new Set([guess, "en"]) : codes.includes("en") ? ["en"] : []) {
      await fetch([code]);
      if (codes.join() === code || isMostlyIn(code, text)) return;
    }
    await fetch(codes.length ? codes : undefined);
  }

  /**
   * Whether a text has a question or a short remark of one kind in it. asks.js lists the kinds. "Hmm." is such a remark
   * on a figure, but only small talk in "Hmm. When can I drive?"
   */
  asks(kind, text) {
    const rest = this.#withoutStart(text);
    return requestsIn(rest !== text && this.asksSomething(rest) ? rest : text).some((request) =>
      isAsked(kind, request, this.codes),
    );
  }

  /** Whether every sentence of a text is of one kind and nothing else: "Hello. Good morning!" */
  isOnly(kind, text) {
    const sentences = sentencesIn(text);
    return sentences.length > 0 && sentences.every((sentence) => isAsked(kind, sentence, this.codes));
  }

  /** Whether a text is nothing but a short question of one kind: "Does it work?" */
  isJust(kind, text) {
    const sentences = sentencesIn(text);
    return sentences.length === 1 && isJust(kind, sentences[0], this.codes);
  }

  /** Whether a text only leads up to something, and nobody can answer it yet: "Great, thanks. Can I ask something else?" */
  onlyLeadsUp(text) {
    const sentences = sentencesIn(text);
    return sentences.length > 0 && sentences.every((one) => this.#leadsUp(one));
  }

  #leadsUp(sentence) {
    return isSmallTalk(sentence, this.codes) || isJust("help", sentence, this.codes); // "Can you help me?"
  }

  // A text from the first sentence on that does more: "When can I drive?" in "Thanks. Can I ask something? When can I drive?"
  #withoutStart(text) {
    const all = sentencesIn(text),
      first = all.length > 1 ? all.findIndex((one) => !this.#leadsUp(one)) : 0;
    return first > 0 ? all.slice(first).join(" ") : text;
  }

  /** Whether a text only asks, without a word on what it is about: "What helps most?" */
  onlyAsks(text) {
    return onlyAsks(text, this.codes) && !hasNoCard(text);
  }

  /**
   * What a text is about, as topics of the desks' cards, the most telling ones first:
   * { asked: what the question is about, told: what else they tell, question: the sentences that ask }.
   *
   * "My leg is swollen. Is that normal?" is about the swelling, though the question doesn't say so. But "Can I bring my
   * dog?" is about none of the topics, whatever they told before it.
   */
  subjectsIn(text) {
    const topicsOf = (one) => (hasNoCard(one) ? [] : topicsNow(topicsIn(one), text));
    const sentences = sentencesIn(text),
      asking = sentences.flatMap((one, i) => (isQuestion(one) ? [i] : []));
    if (asking.length && sentences.length === 1) return this.#subjectsOf(text, topicsOf);
    if (!asking.length) return { asked: topicsOf(text), told: [], question: text };
    const far = (i) => Math.min(...asking.map((one) => Math.abs(one - i)));
    const others = sentences
      .map((_, i) => i)
      .filter((i) => !asking.includes(i))
      .sort((one, other) => far(one) - far(other));
    const inAll = (places) => [...new Set(byRank(places.flatMap((i) => topicsOf(sentences[i]))))];
    const asked = inAll(asking),
      told = inAll(others),
      question = asking.map((i) => sentences[i]).join(" ");
    if (asked.length) return { asked, told: told.filter((topic) => !asked.includes(topic)), question };
    const isOnWhatTheyTold = (one) => pointsBack(one, this.codes) && !hasNoCard(one) && !this.#isOnTheChoice(one);
    return asking.every((i) => isOnWhatTheyTold(sentences[i]))
      ? { asked: told, told: [], question: text }
      : { asked: [], told: cantWait(told, text), question }; // "My chest hurts. Can I bring my dog?"
  }

  // "My knee is swollen. Should I have the operation?" is about the choice, and so is "I can't get my socks on. Will a new
  // hip change that?" But "We booked a cottage. Should we cancel?" isn't.
  #isOnTheChoice(question) {
    return (
      this.asksWhetherItHelps(question) ||
      (NAMES_THE_OPERATION.test(fold(question).text) && this.asksWhetherToOperate(question))
    );
  }

  // "My knee is stiff, how do I get into the car?" The part of a question that asks comes first, when it names a
  // topic. "Bath or shower?" has no such part.
  #subjectsOf(question, topicsOf) {
    const parts = clauses(question),
      all = topicsOf(question);
    const asking =
      parts.find(({ text }) => asksOpenly(text)) ??
      parts.findLast(({ start }) => /[,;:，；：]\s*$/.test(question.slice(0, start)));
    const part = question.slice(asking?.start ?? 0),
      asked = topicsOf(part).filter((topic) => all.includes(topic));
    // "There are steps at the door, how do I do them with crutches?"
    if (asked.every((topic) => WITH_WHAT.includes(topic)) && isAsked("pointing", part, this.codes))
      return { asked: all, told: [], question };
    // "Blood clots: when should I call?" is about both.
    return asked.some((topic) => topic !== "warning signs")
      ? { asked, told: all.filter((topic) => !asked.includes(topic)), question: part }
      : { asked: all, told: [], question };
  }

  /** The topics that a text asks about: see subjectsIn. */
  topicsIn(text) {
    return this.subjectsIn(text).asked;
  }

  /** Whether a text asks for what no card tells, though there may be one on its topic: "How big is the scar?" */
  asksWhatNoCardTells(text) {
    const { asked, question } = this.subjectsIn(text);
    return !asked.length && hasNoCard(question);
  }

  /** Whether a text asks anything at all: "What does replacement mean here?" */
  asksSomething(text) {
    return sentencesIn(text).some(isQuestion);
  }

  /** The same, and also for a short "Stairs, please". But "I live alone" only tells something. */
  isRequest(text) {
    return this.asksSomething(text) || requestsIn(text).some((request) => !this.#isRemark(request));
  }

  #isRemark(request) {
    if (isQuestion(request)) return false;
    const { text } = fold(request);
    if (this.english) return ABOUT_US.test(text) || Boolean(this.openly?.asksForNoCard(request));
    const isVeryShort = HAN.test(text) ? text.length <= VERY_SHORT_IN_SIGNS : text.split(" ").length <= VERY_SHORT;
    return (
      !isVeryShort ||
      ABOUT_US_ELSEWHERE.test(text) ||
      isAsked("wish", request, this.codes) ||
      !topicsIn(request).length ||
      (["knee", "hip"].some((joint) => this.match(request, joint).goals.length > 0) &&
        !topicsIn(request).includes("crutches"))
    );
  }

  /**
   * How a text asks for a figure, as figureIn() in asks.js tells it, or null. "How many people like me can kneel?" does,
   * and "When can people like me kneel?" doesn't.
   */
  asksForAFigure(text) {
    const isShort = text.trim().length <= SHORT && !this.asks("wish", text);
    const all = sentencesIn(text).map((one) => [one, figureIn(one, this.codes, isShort || isQuestion(one))]),
      found = all.flatMap(([, asked]) => asked ?? []);
    const isBare = all.every(([one, asked]) => asked?.isBare || (!asked && this.onlyAsks(one)));
    const [first] = found.filter(({ how }) => how !== "andX").concat(found);
    // "How soon can I sleep through again, days? Weeks?" asks when.
    if (!first || (first.how === "andX" && all.some(([one, asked]) => !asked && isQuestion(one)))) return null;
    const things = first.things.length || first.uncounted ? first.things : found.flatMap((one) => one.things); // "And stairs? How many manage them?"
    return { ...first, things, isBare };
  }

  /** What a text names that people were asked about, or were not, as thingsIn() in asks.js tells it. */
  named(text) {
    return thingsIn(text, this.codes);
  }

  /** The sentences of a text that ask, or all of them when it is short. */
  asking(text) {
    return requestsIn(text);
  }

  /** The sentences of a text that hold something in shared/agents/asks, questions or not. */
  sentencesWith(line, text) {
    return sentencesIn(text).filter((one) => this.wordsFor(line, one));
  }

  /** A text without its words for something in shared/agents/asks, in the form in which phrases are compared. */
  without(line, text) {
    return leftWithout(line, text, this.codes);
  }

  /** Their own words for something in shared/agents/asks, or "": "regrets" for the line regret. */
  wordsFor(line, text) {
    return firstOf(line, text, this.codes);
  }

  /**
   * Whether a text says "there" for a place: "How many women there could kneel?", and not "Are there any?" or "How many get
   * there?" In French, Italian and Portuguese only the accent, or its place at the end, tells it from "the" and "them".
   */
  saysThere(text) {
    const codes = [...new Set([...this.codes, ...languagesOf(text)])];
    let left = text; // with its accents
    for (let none; (none = firstOf("notThere", left, codes));) left = left.replace(none, " ");
    return Boolean(firstOf("there", left, codes)) || WITH_ACCENT.test(left);
  }

  /** Whether a text is put as a question, by its mark or by how it begins: "When can I drive". */
  isPutAsAQuestion(text) {
    return sentencesIn(text).some(asksOpenly);
  }

  /** Whether there is no more than one question in a text. */
  asksOneThing(text) {
    return sentencesIn(text).filter(isQuestion).length < 2;
  }

  /** A text without its sentences about the other joint: "My hip hurts, too." */
  withoutTheOther(text, joint) {
    return sentencesIn(text)
      .filter((sentence) => [joint, null].includes(jointIn(sentence)))
      .join(" ");
  }

  /** Whether a text says which joint it is and nothing else: "it's my left knee". */
  isOnlyTheJoint(text) {
    return (
      jointIn(text) !== null &&
      namesOnlyAJoint(text) &&
      !isQuestion(text) &&
      !this.asksFor(text).length &&
      ["knee", "hip"].every((joint) => {
        const { goals, unasked } = this.match(text, joint);
        return !goals.length && !unasked.length;
      })
    );
  }

  /**
   * What a text asks for, first things first: "sheet", "hospital", "recovery" and "evidence" for
   * who can answer it, "compare" and "meaning" when it asks whether what the page shows is much,
   * or what it means. Every question goes to one of them.
   */
  asksFor(message) {
    const codes = this.codes,
      text = this.#withoutStart(message);
    if (this.#tellsWhatItIsAbout(text)) return ["recovery"];
    // "What can I ask you?" is about the page, and not about the surgeon.
    const isSheet = (sentence) =>
      isAsked("sheet", sentence, codes) && !["page", "next"].some((kind) => isAsked(kind, sentence, codes));
    // "How are they like me?" is about the figures, whatever else is in it.
    const isOurs = (request) =>
      isSheet(request) ||
      this.asksWhetherToOperate(request) ||
      this.asksOnlyTheChoice(request) ||
      this.asksAboutThePage(request) ||
      this.asksHowItWorks(request) ||
      this.asksADoctor(request) ||
      isAboutAPage(request) ||
      ["privacy", "alike"].some((kind) => isAsked(kind, request, codes));
    const open = requestsIn(text).filter((request) => !isOurs(request));
    // "It hurts so much at night. What can I do?" Which desks have a card on it is in what they told.
    const told = this.asksOneThing(text) ? this.topicsIn(text) : [],
      able = desksOn(told);
    const found = new Set(
      open.flatMap((request) => {
        const isHospital = isAsked("hospital", request, codes);
        const asked = desksFor(request, codes, !isHospital && !this.#isRemark(request), told);
        const isOpen = asked.length && able.length && !topicsIn(request).length;
        const desks = isOpen && !(asked.includes("evidence") && able.includes("evidence")) ? [able[0]] : asked;
        if (!desks.length && isQuestion(request) && isOnTheirOwn(request)) return ["recovery"];
        return isHospital && !desks.length ? ["hospital"] : desks;
      }),
    );
    if (sentencesIn(text).some(isSheet)) found.add("sheet");
    for (const kind of ["compare", "meaning"]) if (this.asks(kind, text)) found.add(kind);
    return ["sheet", "hospital", "recovery", "evidence", "compare", "meaning"].filter((what) => found.has(what));
  }

  // "I live alone. What can I do?" The question only asks, and what it is about is in what they told. Goals
  // come first: "I live alone, and I can't do my stairs. What can I do?"
  #tellsWhatItIsAbout(text) {
    const told = toldIn(text),
      questions = sentencesIn(text).filter(isQuestion);
    if (!questions.length || !told.some(isOnTheirOwn)) return false;
    const isOpen = (one) =>
      this.onlyAsks(one) &&
      !this.asksWhetherToOperate(one) &&
      !this.asksAboutThePage(one) &&
      !this.asksHowItWorks(one) &&
      !["sheet", "privacy", "meaning", "compare"].some((kind) => isAsked(kind, one, this.codes));
    const { asked, unasked } = this.readRequest(told.join(" "));
    return questions.every(isOpen) && !asked.length && !unasked.length && !isAsked("ill", text, this.codes);
  }

  /**
   * A text without what only the other desk can answer. What they tell stays: "I live alone. What do I
   * need at home, and what helps with sleep?" is "I live alone. What do I need at home?" for one of them.
   */
  partFor(desk, text) {
    return sentencesIn(text)
      .map((sentence) => {
        const part = isQuestion(sentence) ? partFor(desk, sentence, this.codes) : sentence;
        if (!part || part === sentence) return part.trim();
        const [end] = /\s*[?？]\s*$/.exec(sentence) ?? [""],
          start = sentence.startsWith("¿") && !part.startsWith("¿") ? "¿" : "";
        const bare = part
          .replace(/\s*[?？]\s*$/, "")
          .replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase(this.language ?? "en"));
        return `${start}${bare}${end}`.trim();
      })
      .filter(Boolean)
      .join(" ");
  }

  /** What somebody says they want, next to a question or not, as in match(): "I want to kneel again. What helps?" */
  wishesIn(text, joint) {
    const told = sentencesIn(text).filter((sentence) => !isQuestion(sentence) && isAsked("wish", sentence, this.codes));
    const { goals, unasked } = this.match(told.join(" "), joint);
    return { goals: goals.filter(({ strong }) => strong), unasked };
  }

  /** As in GoalMatcher. What somebody only dreads is nothing that they want: see worries.js. */
  match(text, joint) {
    return super.match(withoutWorries(text), joint);
  }

  /** Whether they ask about the page itself: "ai", "owner", "source", "guide", "page", or null. */
  asksAboutThePage(text) {
    // "Somebody said that nobody can kneel. Is that right?" is about what they told, and so is "My knee's the size of a
    // melon, is that right?" But "You say 37 of 100. Is that right?" is about ours.
    const last = (request) => clauses(request).at(-1)?.text ?? request;
    const isAboutTheirs = (request) =>
      isOnTheirOwn(request) ||
      (last(request).trim() !== text.trim() &&
        !(OF_OURS.test(fold(text).text) || OF_OURS_ELSEWHERE.test(fold(text).text)) &&
        hasNoSubject(last(request), this.codes) &&
        (this.topicsIn(text).length > 0 || isAsked("saidSo", text, this.codes)));
    const requests = requestsIn(text).filter((request) => !isAboutTheirs(request));
    // "If I have physio at home, is it free?" is about the physio, and "Is the AI free after my operation?" is not.
    const isOne = (kind, request) =>
      isAsked(kind, request, this.codes) && !(kind === "ai" && this.#asksWhatATreatmentCosts(request));
    return ABOUT_THE_PAGE.find((kind) => requests.some((request) => isOne(kind, request))) ?? null;
  }

  /**
   * Whether they ask how the page works: the first of HOW_IT_WORKS that they ask about, or null. Many words for that are
   * also said of a leg or a hospital: "Can I start again with my tablets?" "My wound is red. Do I need the AI for this?"
   */
  asksHowItWorks(text) {
    const kind = HOW_IT_WORKS.find((one) => this.asks(one, text)) ?? null;
    // "Can you read it out? I haven't got my glasses."
    const isOnTheirs = (one) =>
      !isOnlyOurs(one) &&
      (topicsIn(one).some((topic) => !(ON_THE_PAGE_TOO.has(topic) && (TO_SEE_IT.has(kind) || this.asks(kind, one)))) ||
        (!NAMES_HOSPITALS_TOO.has(kind) && this.asks(kind, one) && namesAHospital(one)));
    return kind && !sentencesIn(text).some(isOnTheirs) ? kind : null;
  }

  #asksWhatATreatmentCosts(request) {
    return (
      ["costs", "treatment"].every((kind) => isAsked(kind, request, this.codes)) &&
      !THE_PAGE.test(fold(firstOf("ai", request, this.codes)).text)
    );
  }

  /** A text without a question at its end whether something is true: "My sister says … Stimmt das?" */
  withoutIsItTrue(text) {
    const parts = clauses(text),
      last = parts.at(-1);
    return parts.length > 1 && isJust("isItTrue", last.text, this.codes) ? text.slice(0, last.start) : text;
  }

  /** Whether only a doctor can tell: what goes with their illness or their medicines, and what they may eat. */
  asksADoctor(text) {
    const isOne = (kind, request) => isAsked(kind, request, this.codes);
    return requestsIn(text).some(
      (request) =>
        (isOne("doctor", request) &&
          !topicsIn(request).includes("which hospital") && // "How long until they can operate?" is about the waiting list
          (isOne("ill", request) || !isOnTheirOwn(isJust("doctor", request, this.codes) ? text : request))) ||
        (isOne("food", request) && this.#isOnlyAboutFood(request)),
    );
  }

  // "When must I stop eating before the operation?" is for the recovery desk, but not "Can I drink wine before it?",
  // nor what goes with an illness.
  #isOnlyAboutFood(request) {
    const { asked, unasked } = this.readRequest(request);
    return (
      !asked.length &&
      !unasked.length &&
      (hasNoCard(request) ||
        isAsked("ill", request, this.codes) ||
        topicsIn(request).every((topic) => EATING_AND.has(topic)))
    );
  }

  /** Whether somebody tells that a person close to them has died, and asks nothing. */
  tellsOfADeath(text) {
    return this.wordsFor("died", text) !== "" && !this.asksSomething(text);
  }

  /** True for a question about dying, or about a danger of the anaesthetic. */
  asksAboutDying(text) {
    return requestsIn(text).some(speaksOfDying);
  }

  /**
   * Whether all that a text asks is whether to have the operation, or whether that will help, whatever they tell before
   * it: "I want to kneel again. Is a new knee worth it?" But not "Is physiotherapy worth it?"
   */
  asksOnlyTheChoice(text) {
    const questions = sentencesIn(text).filter(isQuestion);
    return (
      questions.length > 0 &&
      questions.every((one) => {
        const { asked, question } = this.subjectsIn(one),
          isWorthIt = asked.includes(WITHOUT) && this.isAboutTheChoice(question);
        // "Will a new hip let me tie my shoes again?" "Is it worth it if I want to kneel again?"
        if (WILL_A_NEW_ONE_HELP.test(fold(question).text) || (isWorthIt && this.asks("wish", question))) return true;
        return (
          (this.#isOnTheChoice(question) || (isWorthIt && this.asksWhetherToOperate(question))) &&
          asked.every((topic) => topic === WITHOUT)
        );
      })
    );
  }
}
