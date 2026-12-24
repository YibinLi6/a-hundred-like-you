// "Has this study been withdrawn?" "Are these studies any good?" "Can I trust that one?" CiteGuard, another team's
// website, can look up whether the studies behind our cards have been withdrawn. Whoever asks is offered that, and one
// tap does it, or a typed yes. Code understands the question and tells what was found, with an AI and without one. The
// words for these questions are the lines "stands" and "sound" of shared/agents/asks.

import { joined } from "../agents/caption.js";
import { fold } from "../agents/quotes.js";
import { nameOf, studiesBehind } from "../agents/studies.js";
import { askedIn, toldIn } from "../agents/words.js";
import { latestWords, wishesMore } from "./route.js";
import { sentencesIn } from "./sentences.js";

// A yes to the offer, in the languages of the guide, as fold() writes them. It has to be the whole message: "Yes, but what
// is that?" is none, and a thank you alone is none either.
const YES = `yes yeah yep ok okay sure please do_it go_ahead look_it_up ask_it ask_them ask_citeguard
  si claro vale adelante por_favor hazlo hagalo preguntale preguntele oui daccord bien_sur volontiers sil_vous_plait allez_y vas_y
  ja gerne gern klar bitte in_ordnung mach_das machen_sie_das certo va_bene volentieri per_favore prego fallo sim pode_ser esta_bem
  pode_perguntar tak dobrze prosze jasne da bine sigur va_rog evet olur tamam lutfen sor sorun`;
const THANKS = "thanks thank_you gracias merci danke vielen_dank grazie obrigado obrigada dziekuje multumesc tesekkurler tesekkur_ederim";
const anyOf = (words) => words.trim().split(/\s+/).join("|").replaceAll("_", " ");
const IS_YES = new RegExp(`^(?=.*\\b(?:${anyOf(YES)})\\b)(?:(?:${anyOf(YES)}|${anyOf(THANKS)})(?: |$))+$`);
const IS_CHINESE_YES = /^(?:好|好的|是|是的|可以|行|要|对|当然|麻烦您?了?|请?您?去?(?:问|查)(?:一下)?|吧|谢谢您?)+$/;
const saysYes = (words) => {
  const { text } = fold(words);
  return IS_YES.test(text) || (IS_CHINESE_YES.test(text.replaceAll(" ", "")) && !/^(?:谢谢您?)+$/.test(text));
};

const sayDay = (at, code) => new Intl.DateTimeFormat(code === "en" ? "en-GB" : code, { day: "numeric", month: "long", year: "numeric" }).format(at).replaceAll("\u00A0", " ");

export class StudiesAsked {
  #visit;
  #meant = []; // the studies that the last question was about
  #offered = null; // the ones that the guide has just offered to have looked up

  constructor(visit) {
    this.#visit = visit;
  }

  /** The visitor has gone on, so a yes is about something else now. */
  forget() {
    this.#offered = null;
  }

  /**
   * What the guide says when the visitor asks whether these studies still count, or whether they are any good: the offer,
   * or what is known already. Null when their last message holds another question or a wish as well, when "they" are
   * something else, or when no study is on the page.
   *
   * :param hints: lists of references, the first of which with a study in it is meant: those in the guide's last answer, and
   *   those on stage
   */
  answer(...hints) {
    const { finder } = this.#visit, words = latestWords(this.#visit), say = sentencesIn(finder.language);
    if (this.#offered && saysYes(words)) return say.isLooking;
    const about = (kind) => askedIn(words).filter((one) => finder.asks(kind, one)), [stands, sound] = ["stands", "sound"].map(about);
    if (stands.length + sound.length === 0 || this.#isAboutMore(words, [...stands, ...sound]) || wishesMore(this.#visit, words)) return null;
    this.#meant = this.#behind(hints);
    if (this.#meant.length === 0) return null;
    const isOpen = this.#meant.some(({ url }) => !this.#visit.saidOf(url));
    return joined([sound.length > 0 ? say.onTheCards : "", isOpen ? say.askCiteGuard : this.told(this.#meant)].filter(Boolean));
  }

  /**
   * Whether a message holds another question than these about the studies, or, when these only say "they", tells of
   * something else that is meant: "My blood tests were in March. Are they still valid?" Small talk is neither: "Great,
   * thanks. Can I ask something? Are they still valid?"
   */
  #isAboutMore(words, questions) {
    const { finder } = this.#visit, asked = askedIn(words), told = toldIn(words);
    const saysThey = questions.every((one) => ["stands", "sound"].some((kind) => finder.isJust(kind, one)));
    const others = saysThey ? [...asked, ...told] : asked.filter((one) => !told.includes(one));
    return others.some((one) => !questions.includes(one) && !finder.isSmallTalk(one) && !finder.isJust("help", one));
  }

  /** Behind the cards of these lists, or behind those about the question on stage or on the paper, or else behind all cards. */
  #behind(hints) {
    const { cards, scene, question, sheet } = this.#visit, onPaper = scene === "sheet" ? sheet?.questions.map(({ source }) => source) ?? [] : [];
    const isIn = (refs) => ({ ref }) => refs.includes(ref);
    const some = [...hints.map(isIn), ({ goals }) => scene === "answer" && goals.includes(question), isIn(onPaper), () => true];
    return some.map((isMeant) => studiesBehind(cards.filter(isMeant))).find((studies) => studies.length > 0) ?? [];
  }

  /** What is left to do for the page after an answer of the guide's: { studies, isAgreed } with those to be looked up, or null. */
  next(text = "") {
    const say = sentencesIn(this.#visit.finder.language), isAgreed = this.#offered !== null && text.endsWith(say.isLooking);
    const studies = isAgreed ? this.#offered : text.endsWith(say.askCiteGuard) ? this.#meant : null;
    this.#offered = isAgreed ? null : studies;
    return studies && { studies, isAgreed };
  }

  /** What CiteGuard has found about some studies. */
  told(studies) {
    const { finder } = this.#visit, say = sentencesIn(finder.language), known = studies.map((study) => ({ study, said: this.#visit.saidOf(study.url) })).filter(({ said }) => said);
    if (known.length === 0) return say.noCiteGuard;
    const gone = known.filter(({ said }) => said.isWithdrawn), cited = known.filter(({ said }) => !said.isWithdrawn && said.bad > 0);
    return joined([
      ...(gone.length > 0 ? gone.map(({ study }) => say.withdrawn(nameOf(study))) : [say.notWithdrawn(known.length, nameOf(known[0].study))]),
      say.lookedOn(sayDay(Math.min(...known.map(({ said }) => said.at)), finder.language)),
      known.some(({ said }) => said.isHalf) ? say.halfLooked : "",
      known.length < studies.length ? say.noWordOn(studies.length - known.length) : "",
      ...cited.map(({ study }) => say.citesWithdrawn(nameOf(study))),
    ].filter(Boolean));
  }
}
