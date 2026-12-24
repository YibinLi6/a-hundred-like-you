// "Why is mine so much lower?" "Is it different for men?" "I'm 82, does that matter?" "So it's hopeless for me?" Whoever
// asks something like this wants the figure counted again for other people. Code finds that out, so nobody waits for
// an AI. How the phrases are written stands in shared/agents/phrases.js.

import { HAN, patternOf, plain } from "../../agents/phrases.js";
import { Reading, sentencesIn } from "../../agents/urgent/reading.js";
import { AGES } from "../../count/ages.js";
import { AGE, FACTS } from "./groups.js";

/**
 * By language:
 *   why        asks for the reason of a figure, wherever it stands
 *   whyAlone   the same, when it is all they wrote but for `fillers`
 *   few        the figure seems low to them
 *   hopeless, hopelessAlone   they have lost hope
 *   asks       how somebody asks whether other people did better. @who and @self are the lines of a fact
 *   asksAlone  the same, when it is all there is
 *   because, whatIf   they want to know the cause, or what would be if
 *   facts      for each fact `who` the people are and `self`, what somebody says of themselves. Next to them the groups
 *              somebody can name, by their value in groups.js
 *   ages, aged how somebody asks about ages, and how they say how old they are. _ is the number
 *   compare    they only want both figures side by side
 *   stick, illness   a thing that nobody was asked about, and one of the illnesses that were only counted
 *   noGoal     words that are the name of a goal elsewhere: "better", "stick"
 */
const LANGUAGES = [
  {
    fillers: `and/but/so/ok/okay/oh/hi/hello/please/then/well/now/just/also/what/that/thats/its/it/is/s/this/the/a/me/for/you/can/could/tell
      | thank you | thanks | can you tell me | i want to know | i would like to know | i wonder | do you know`,
    why: `why … mine/my/me/i/our/we/ours … lower/low/less/fewer/smaller/worse/bad/different/poor/below/higher/high/better/more/so/only/just
      why … so/this/that/such … low/lower/few/little/bad/small/poor/different/high
      why … lower/less/fewer/worse/different/higher/below … than/from/to everyone/everyones/everybody/everybodys/average/others/other/others/people/the
      why … people like me … lower/less/fewer/worse/different/below/only/just/so
      why only/just | why not … more/everyone/higher | why is it/that only/just | why are there only/just | why only _ | why just _
      why … @number and/but/not/instead … @number | why … @number of … hundred/100 | why … is/are/am/do/does/did … @number and/when … @number
      how come … low/lower/few/only/just/less/worse/mine/different
      what makes/explains/causes/caused/made … difference/different/lower/low/worse/mine/it
      what is/s behind … that/it/figure/number/difference | whats behind … that/it/figure/number/difference
      where does/did … difference come from | reason/reasons for … low/lower/difference/figure/number/that/this
      what … brings/bring/brought/pulls/pull/pulled/drags/drag/keeps/makes/make/made/puts … down/lower/low/worse
      what … counts/count/goes/works/speaks … against me | what … wrong with me | what have i done wrong
      what … about me … makes/make/made/is … different/lower/worse | why am i … below/different/worse/lower/less/behind`,
    whyAlone: `why | why me | why us | why so | how come | why is that/it | why that | why is that so | why the difference | why such a difference | whats the reason | what is the reason
      why so few/low/little/bad/poor/small | how so | for what reason | what does that come from | where does that come from | but why | why is this`,
    number: "0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/2*/3*/4*/5*/6*/7*/8*/9*/twelve/thirty/half",
    few: `only/just/merely/barely _ | only a _ | so few/low/little/bad/poor/small | that/thats/thats very/really/awfully low/few/little/awful/terrible/bad/not many | not many | not much`,
    hopeless: `hopeless | no hope | without hope | no chance for/of me | lost cause | no point | what is/s the point | whats the point | whats the use | why bother | why should i bother
      waste of time | not worth it for me | ill never | i will never … again | i wont ever | i am never going to | im never going to | not for me then | give up | giving up | might as well not | doomed`,
    hopelessAlone: "no chance | so no chance | so i cant | so i wont | so never | so its a no | its a no then | never then | i have no chance | i dont stand a chance | then i wont be able to",
    asks: `different/differently/differ/differs/difference/better/worse/lower/higher/same/less/more/easier/harder/fewer/well/bad/badly/high/low/other/others … for/with/among/amongst/between/in/of/from/to @who
      @who … different/differently/differ/differs/difference/better/worse/lower/higher/matter/matters/matteres/count/counts/affect/affects/affected/role/part/blame/fault/reason/same/well/likely/often/fare/fared
      does/do/did/will/would/can/could … @who … change/changes/matter/make/help/hurt/hinder/do/get/manage/kneel/play
      how … do/did/does/are/were/was … @who | how/what about @who | what/how was/is/were/are it/that/they … for/at/with/among @who | same/true … for/of @who
      because/cause/cos/coz/cuz/since … @self | because/cause/cos/coz/cuz … @who | due to @who | down to @who | fault of @who | has … to do with @who | have to do with @who | on account of @who
      compared to/with @who | than … @who | versus/vs @who | against @who | only … @who | just … @who
      if … @self | without … @who | had i … @self
      how many … @who | many … @who | number/figure/result/results/chance/chances/odds … for/of/among/with/at @who | @who … number/figure/result/results/chance/chances/odds
      show/tell/give/count/compare/see … @who | does it matter … @self | does … matter … @self | matter that … @self | matter if … @self | is it … @self that | as @self | being @self`,
    asksAlone: "@who | _ @who | and @who | and _ @who | for/with/in/at/among @who | for/with/in/at/among _ @who | and/about for/with/in/at/among @who | and/about for/with/in/at/among _ @who | and if … @self",
    because: "because/cause/cos/coz/cuz/due/fault/blame/reason/why/caused/causes | down to",
    whatIf: "if | would … better/different/higher/help | had i | without",
    facts: {
      sex: {
        who: "men/women/man/woman/males/females/male/female/ladies/gents/husband/husbands/wife/wives/sex/gender/gentlemen/blokes",
        self: "a woman/man/female/male/lady/bloke | female/male | not … woman/man | born … woman/man/girl/boy",
        man: "men/man/males/male/gents/gentlemen/husband/husbands/blokes/bloke", woman: "women/woman/females/female/ladies/lady/wife/wives",
      },
      disability: {
        who: "disability/disabilities/disabled/handicap/handicapped/stick/cane/walker/frame/wheelchair/crutch/crutches/zimmer/able-bodied",
        self: "disabled/handicapped/registered … disabled | a disability | not disabled | on a stick | use/used/need/needed/have/had/lost/lose/drop/dropped/without/with … stick/cane/walker/frame/wheelchair/crutches/crutch | able bodied",
        no: "without a/any disability/stick | no disability | not disabled | able bodied | isnt/arent/wasnt/werent disabled | lost/lose/losing … stick/cane/walker/frame",
      },
      conditions: {
        who: `diabetes/diabetic/diabetics/illness/illnesses/conditions/health/healthy/healthier/unhealthy/comorbidities/heart/asthma/copd/cancer/stroke/parkinsons/kidney/kidneys/liver/diseases/disease
          | blood pressure | other problems | medical history | poor health | good health`,
        self: "diabetic/healthy/healthier/ill/sick/unwell/asthmatic | diabetes | have/had/ve/got … diabetes/asthma/copd/cancer/illnesses/conditions/illness | heart … trouble/disease/problem/problems/condition/failure/attack | high blood pressure | a stroke | blood pressure",
        0: "healthy/healthier people/person/ones/patients | no/without … illness/illnesses/conditions/disease/diseases | nothing else wrong | if i was/were healthier/healthy",
      },
      anxious: {
        who: "anxiety/anxious/depression/depressed/worried/worriers/nerves/nervous/mood/moods/stress/stressed/mental/unhappy",
        self: "anxious/depressed/worried/nervous/low/down/unhappy/stressed/sad | depression | anxiety | feeling/feel/felt/been … low/down/depressed/anxious/nervous/sad",
        no: "not/arent/isnt/without … anxious/depressed/anxiety/depression/worried/nervous",
      },
      long: {
        who: "years/long/longer/duration | the wait/waiting | waiting so long | length of time",
        self: `waited/wait/waiting/left/leaving/put/putting/suffered/suffering … long/longer/years/late/off | had … long/longer/years/ages/decades | come/came/gone/went/had/have … sooner/earlier/late/later/before | long … had/waited/suffered/lived | for/after so long | too late | so late`,
        yes: "so long | years | longer | too late", no: "sooner/earlier | not … long | short … time",
      },
      now: {
        who: `before the operation/op/surgery | beforehand | started … better/worse/off | start … better/worse/point | starting point | bad … now/before/already/beforehand/today/start | good … before/now/beforehand | worse/better … before/beforehand/now/start
          | could/couldnt/cant/can/cannot … before/beforehand | could already | could still | can still | still could/can | cannot/cant/couldnt … at all | could not … before/at all | fitter | in better shape`,
        self: "could/can still … a/little/bit | could … little/bit/before | can … little/bit/now/still | cant/couldnt/cannot … now/before/anymore/today | so bad | already … bad | bad now/already/before | fitter | in better shape | less bad | not so/as bad | worse/better now/before",
        0: "could not/couldnt/cant/cannot … before/beforehand/already/at all/now/either", 3: "still … little/bit | could … little/bit", 4: "could … easily … before | easily before",
      },
    },
    age: `younger/older/young/old/elderly/age/ages/aged/fifties/sixties/seventies/eighties/nineties/pensioners`,
    ages: `my/his/her/our/their/your/that/this/what/which/different/each/every/certain/by age/ages | people … my age | age … matter/count/affect/difference/role/part/play/reason/change/changes/make/makes | at my/his/her/that age | how old
      because … age/old/young/older/younger/aged | due to … age | too old/young | if i was/were … younger/older | had i been younger/older | when i was younger
      younger/older/young/old/elderly people/ones/patients/men/women/person/folk/folks/persons/age/ages | people … younger/older | the young/elderly/old/younger/older | for … younger/older/elderly/pensioners | pensioners | in … fifties/sixties/seventies/eighties/nineties
      than … younger/older | compared to/with … younger/older | better/worse/different/lower/higher … younger/older/age/ages`,
    aged: "i am _ | im _ | aged _ | at _ | _ years old | _ year old | _ year olds | hes _ | shes _ | he/she is _ | being _ | turning _ | turned _ | over _ | under _ | above _ | below _ | age of _ | age _ | past _ | nearly _ | almost _",
    matters: "matter/matters/count/counts/difference/different/better/worse/lower/higher/same/problem/affect/change/change/changes/normal/usual/why/because/reason/how/what/many/chance/chances/number/figure/result/results/odds/old",
    compare: `people like me … compare/compared/against/than/versus/vs … everyone/everybody/others/average/rest | compare/compared … me … with/to … everyone/everybody/others/average/rest
      how … i/me … compare/compared … everyone/everybody/others/average/rest`,
    stick: "stick/cane/walker/frame/wheelchair/crutch/crutches/zimmer",
    illness: "diabetes/diabetic/diabetics/heart/asthma/asthmatic/copd/cancer/stroke/parkinsons/kidney/kidneys/liver/arthritis/obese/overweight/weight | blood pressure",
    noGoal: "better/worse/best/worst/low/lower/lowest/high/higher/well/stick/cane/walker/frame/crutch/crutches/zimmer/anxious/depressed/healthy/healthier/health/play/help | good/bad … before",
  },
];

const FIRST = 40, LAST = 105; // an age that somebody with a new hip or knee can have
const groupOf = (age) => AGES.findLast(({ from }) => age >= from).id;

const readings = new Map(); // a language > for each fact its phrases, with the lines that every fact shares
function phrasesFor(language, fact) {
  if (!readings.has(language)) readings.set(language, new Map(Object.entries(language.facts).map(([name, lines]) => [name, { ...language, ...lines }])));
  return readings.get(language).get(fact);
}

function ageIn(reading, words) {
  if (!reading.mentions("aged")) return null;
  const ages = (words.match(/\d+/g) ?? []).map(Number).filter((age) => age >= FIRST && age <= LAST);
  return ages.length === 1 ? ages[0] : null;
}

const SHORT = 40; // characters. "At 82?" needs no word that asks
const REMARK = 4; // words. "That's awful. Why?" is about the figure, and "My knee hurts on the stairs. Why?" isn't

/** Whether a line is all that one of the sentences says: "And for my husband? He can still kneel a little." */
const isASentence = (line, sentences, phrases) => sentences.some((sentence) => new Reading([sentence], phrases).isAll(line));

function readIn(language, words) {
  const all = new Reading([words], language), sentences = sentencesIn(words);
  const ending = all.mentions("because") ? "noCause" : all.mentions("whatIf") ? "noPromise" : null;
  if (all.mentions("hopeless") || all.isAll("hopelessAlone")) return { hope: true };
  if (all.mentions("compare")) return { by: "why", isPlain: true };
  const age = ageIn(all, words);
  if (age && (all.mentions("matters") || words.length <= SHORT)) return { by: AGE, value: groupOf(age), ending };
  const asksBy = (fact) => new Reading([words], phrasesFor(language, fact)).mentions("asks") || isASentence("asksAlone", sentences, phrasesFor(language, fact));
  const fact = FACTS.find((one) => one in language.facts && asksBy(one));
  if (all.mentions("ages") && fact !== "sex") return { by: AGE, ending };
  if (fact) {
    const reading = new Reading([words], phrasesFor(language, fact));
    const value = Object.keys(language.facts[fact]).filter((name) => name !== "who" && name !== "self").find((name) => reading.mentions(name)) ?? null;
    const before = fact === "disability" && all.mentions("stick") ? "noStick" : fact === "conditions" && all.mentions("illness") ? "howManyIllnesses" : null;
    return { by: fact, value, ending, before };
  }
  const isRemark = (sentence) => plain(sentence).split(" ").length <= REMARK;
  const isAlone = sentences.some((sentence, i) => new Reading([sentence], language).isAll("whyAlone") && sentences.every((other, j) => i === j || isRemark(other)));
  return all.mentions("why") || isAlone ? { by: "why", few: all.mentions("few") } : null;
}

const patterns = new Map();
/** The words without those that name a goal elsewhere. */
function withoutGoals(language, words) {
  if (!patterns.has(language)) {
    const phrases = patternOf(language.noGoal);
    patterns.set(language, new RegExp(HAN.test(phrases) ? phrases : `(?<= |^)(?:${phrases})(?= |$)`, "gu"));
  }
  return plain(words).replace(patterns.get(language), " ");
}

/**
 * Whom somebody wants the figure counted again for, or null when they ask for something else:
 *   by       "why" for what differs most from everyone's, or one of FACTS in groups.js
 *   value    the group they name, such as "man"
 *   ending, before   sentences that belong to their way of asking (languages/): that nobody knows a cause, or that nobody was asked about a stick
 *   few      they say that the figure is low
 *   isPlain  they only want both figures side by side
 *   hope     they have lost hope, so they hear how many could, and nothing is compared
 *   about    the words without those that only sound like a goal: in "Do men do better?" nobody asks who felt much better
 */
export function comparisonIn(words) {
  for (const language of LANGUAGES) {
    const asked = readIn(language, words);
    if (asked) return { ...asked, about: withoutGoals(language, words) };
  }
  return null;
}
