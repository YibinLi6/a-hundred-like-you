// Tells whom each part of a request is about. "My mum looks after my disabled dad and needs a new
// knee" has a disability in it, but it is not hers. A fact counts only for the person the request
// asks about. When several people could be meant, no fact about any of them counts.

import { isCommon } from "./about-what.js";
import { fold } from "./quotes.js";

const PEOPLE = {
  woman:
    "wife|mother|mum|mom|mummy|grandmother|grandma|gran|granny|nan|nana|aunt|auntie|sister|daughter|granddaughter|girlfriend|niece|widow|housewife",
  man: "husband|father|dad|daddy|grandfather|grandad|granddad|grandpa|uncle|brother|son|grandson|boyfriend|nephew|widower",
  either:
    "friend|mate|partner|neighbour|neighbor|member|colleague|cousin|relative|client|patient|resident|visitor|user|caller|customer|guest|parent|child|grandchild|dog|cat",
  helper: "carer|caregiver|doctor|surgeon|nurse|gp|physio|physiotherapist|consultant|therapist|specialist",
};
const ANIMAL = /^(?:dog|cat)$/;
/** Two words for one person: "Mum ... my mother". */
const SAME = {
  mum: "mother",
  mom: "mother",
  mummy: "mother",
  dad: "father",
  daddy: "father",
  grandma: "grandmother",
  gran: "grandmother",
  granny: "grandmother",
  nan: "grandmother",
  nana: "grandmother",
  grandad: "grandfather",
  granddad: "grandfather",
  grandpa: "grandfather",
  auntie: "aunt",
  mate: "friend",
  neighbor: "neighbour",
};
const SEX = { woman: "woman", lady: "woman", female: "woman", man: "man", gentleman: "man", male: "man" };
const SEX_OF = { woman: "woman", man: "man" };
const KIND = new Map(Object.entries(PEOPLE).flatMap(([kind, words]) => words.split("|").map((word) => [word, kind])));

/** "Doreen is 74": a word that starts a sentence and does what only people do is a name. */
const NAME_FIRST =
  /^(?!(?:how|what|who|where|when|why|which|is|are|can|does|do|will|the|an?|this|that|it|its|there|here|hello|hi|(?:i|he|she|we|they|you)(?:m|s|d|ve|re|ll)?|pain|surgery|life|age|mobility|health|sleep|knees?|hips?|disability|(?:every|some|any|no)(?:thing|one|body)|\w+ing)\b)\w+(?= (?:is|has|had|was|can|cant|cannot|could|couldnt|needs|wants|feels|limps|lives|gets|struggles|suffers|walks|climbs)\b)/;
/** "for Margaret", but not "in Leeds", "on Friday" or "Parkinson's". After a colon any word may begin with a capital: "Now: Limps". */
const NAME_INSIDE =
  /(?<=[\p{Ll}\d,;] )(?<!\b(?:in|at|on|to|from|near|since|until|by|the|every|next|last|this) )(?!(?:I|English|British|German|French|Christmas|Easter|God|Parkinson|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|Knee|Hip|Oxford|Doctor|Dr|Mr|Mrs|Ms|Miss)\b)\p{Lu}\p{Ll}{2,}\b(?!['’]s disease)/gu;
const VERB = "(?: (?:be|have|like|love|need|want|get|manage|never|still|probably|been)\\b)";
/** "Many can't do it", "her friends find it easy": several people, and none of them is meant. */
const SEVERAL_DO = "(?= (?:(?:can|cant|cannot|could|couldnt|are|were|have|do|dont|find|struggle|manage|both|all)\\b))";

/** Everything in a text that stands for a person. */
const mentionsWith = (names) =>
  new RegExp(
    [
      `(?<several>(?<!\\bhow )\\b(?:many|some|most|few|everybody|everyone|nobody|(?:(?:my|our|his|her|their) )?(?:friends|neighbours|neighbors|sisters|brothers|parents|children|colleagues|relatives))\\b${SEVERAL_DO}|(?<=\\bfor )(?:many|some|most|all|everybody|everyone)$)`,
      "(?<group>\\b(?:people|women|men|patients|others|those|somebody|someone|anybody|anyone|person|woman|man|lady|gentleman|male|female)\\b)",
      `(?:\\b(?:my|our|his|her|their|whose|your|the|a|an|another|one of (?:my|our|the)) (?:\\w+ ){0,2}?)?\\b(?<word>${[...KIND.keys(), ...names].join("|")})s?(?: in law)?\\b`,
      `(?<i>\\b(?:i|im|ive|id|ill(?=${VERB}))\\b)`,
      "(?<my>\\b(?:my|mine|me)\\b)",
      `(?<she>\\b(?:she|shes|shell|shed(?=${VERB}))\\b)`,
      "(?<her>\\b(?:her|hers)\\b)",
      `(?<he>\\b(?:he|hes|hell|hed(?=${VERB}))\\b)`,
      "(?<his>\\b(?:his|him)\\b)",
      "(?<self>\\b(?:herself|himself)\\b)",
      "(?<they>\\b(?:they|theyre|theyve)\\b)",
      "(?<that>\\bwho\\b)",
    ].join("|"),
    "g",
  );
/** After one of these somebody is not the one the sentence is about: "looks after my dad". */
const BESIDE =
  /\b(?:after|for|with|of|about|like|to|from|than|by|at|and|help\w*|lost|visit(?:s|ed|ing)?|see|told|tells?|ask\w*|loves?)(?: \w+)? $/;
/** "She walks the dog", "he lifts his grandson": the sentence stays with who does it. */
const DOES_TO =
  /\b(?:walk(?:s|ing)?|carr(?:y|ies|ying)|lift(?:s|ing)?|pick(?:s|ing)?(?: up)?|tak(?:e|es|ing)|push(?:es|ing)?|meet(?:s|ing)?|collect(?:s|ing)?|feed(?:s|ing)?|dress(?:es|ing)?|bath(?:e|es|ing)|driv(?:e|es|ing)|hold(?:s|ing)?|hug(?:s|ging)?|chas(?:e|es|ing)|join(?:s|ing)?|mind(?:s|ing)?|play(?:s|ing)? with|keep(?:s|ing)? up with|run(?:s|ning)? after)(?: \w+)? $/;
/** "She has two sons and asthma." */
const COUNTED = /\b(?:two|three|four|five|six|\d|several|both|grown up) (?:\w+ )?$/;
/** "Ron is a member", "the patient is the caller's mother": the same person twice. But not in "how it is for her husband". */
const SAME_ONE = /\b(?:is|am|im|was|been|be|hes|shes|as)(?: (?!(?:for|with|about|after|to|of|by)\b)\w+)?(?: \w+s)? $/;
/** In "I was wondering" and "I help my aunt" the person who writes is not the one it is about. */
const ASKER =
  /^ (?:(?:just|also|really|only|would|was|am|should|must|do|have|been|now|do not|dont) )*(?:wonder\w*|ask\w*|writ\w*|hop(?:e|ing)|know|think|suppose|believe|guess|curious|clarify|mention|say|add|appreciate|popp\w*|check\w*|heard|hear|read|saw|see|looks? after|cares? for|help|worry|worried|(?:want|like|love|need|trying) to (?:know|ask|hear|say|find))\b/;
const DIED = /\b(?:died|dead|passed(?: away| on)?|lost (?:my|her|his|our))\b/;
/** What nobody gets rid of. "Her mother had diabetes" is about somebody who is no more, and tells what runs in the family. */
const HAD_FOR_LIFE =
  /\bhad (?:\w+ ){0,2}?(?:diabetes|asthma|copd|emphysema|angina|hypertension|parkinsons?|multiple sclerosis|epilepsy|dementia|alzheimers?|arthritis|(?:high|raised) blood pressure|(?:heart|lung|kidney|liver) (?:disease|failure|trouble|problems?|conditions?))\b/;
/** "Her husband does the shopping", "my wife puts them on for me": whoever helps is not the one it is about. */
const WORKS =
  /^ (?:(?:always|usually|often|now|still|has to|must|will) )*(?:does|do|helps?|puts?|goes|carries|carry|buys?|fetch(?:es)?|brings?|washes|dresses|pushes|drives|looks? after|cares? for)\b/;
const FOR_THEM = new RegExp(`\\b(?:for|helps?|after) (?:me|him|us|her(?! (?:${[...KIND.keys()].join("|")})\\b))\\b`);
/** "A woman asks about her husband": she is only the one who asks, unless nobody else is named. */
const ASKS_ABOUT =
  /^\s*(?:(?:aged? )?\d+(?: years? old)? )?(?:(?:is|was|has|been|would|now|also|just) )*(?:ask(?:s|ed|ing)?|wonder(?:s|ing)?|(?:wants?|like) to (?:know|ask|find out)|writ(?:es|ing)|[ei]nquir(?:es|ing))\b/;
/** "I'm asking for my mother", "I'd like to know how it is for my mother." But not "I wonder if I can still care for my mother." */
const ASKED_FOR =
  /\b(?:ask\w*|wonder\w*|writ\w*|[ei]nquir\w*|know|hear|find out|questions?)(?: (?:an?|the|some|this|that|it|something|here|today|now|just|only|really|more|questions?))*(?: (?:how|what)(?: \w+){0,5} (?:is|are|was|were|be|goes|go|feels|like))? (?:about|for|on behalf of) $/;
const GOES_ON = /^ (?:who|that|is|has|cant?|cannot|needs|wants)\b/;
/** "Her" without a thing that is hers. */
const ALONE =
  /^(?:$| (?:is|has|can|cant|and|or|to|that|about|with|at|in|on|how|when|because|so|any|too|again|she|shes|shed|he|hes|hed)\b)/;

// Who gets the new joint, and who is meant by the question.
const LIKE =
  /\b(?:(?:people|persons?|others|wom[ae]n|m[ae]n|ladies|patients|members|folks?|some(?:one|body)|any(?:one|body)|those|many) like|(?:how|what) about|as for) (?:me|her|him|(?:my|our|his|her) (?:\w+ )?\w+|\w+)\b/;
const GETS =
  /\b(?:needs?|needing|wants?|having|getting|gets|waiting for|down for|due|booked|consider\w*|thinking (?:of|about)|offered|facing|scheduled|going (?:in )?for|have)\b(?:(?!\b(?:know|how|after|find|hear|tell|ask|see|if|whether|had)\b).)*\b(?:new (?:\w+ )?(?:knees?|hips?|one)|replacements?|replaced|operations?|operated|op|surgery|one|done)\b/;
const HAD_IT =
  /\bhad\b.*\b(?:new|replace\w*|operat\w*|op|surgery|done)\b|\b(?:managed to have|(?:already|just) (?:have|has|got))\b.*\b(?:new|replace\w*|operat\w*|op|surgery|done)\b/;
const ASKED =
  /\b(?:will|can|could|would|should|does|do|is|am|might) (?:i|he|she|(?:my|our|his|her) \w+)\b(?! (?:ask|just|check)\b)/;
const OWN_JOINT = /\b(?:my|her|his) (?!new\b)(?:\w+ )?(?:knees?|hips?)\b/;
const BOTH = /\b(?:both|we|each of us)\b/;

const ME = { id: "me" };
const PEOPLE_ASKED = { id: "people" };
/** Whoever "others can't kneel, either" is about. */
const NOBODY = { id: "nobody" };
/** Whoever "Caller: 40, disabled" is about, without a word for them. */
const WRITER = { id: "writer" };
/** Whose husband "their husband" is. */
const THEM = { id: "them" };
/** "She", before anybody was named. */
const isNameless = (who) => who?.id === "woman" || who?.id === "man";
/** What people do says nothing about whom to count. "People who can't kneel" does. */
const DO =
  /^ (?:(?:else|here|there|also|still|really|actually|(?:of |at )?(?:my|her|his|that|this) age) )*(?:can|cant|cannot|could|couldnt|do|dont|did|didnt|does|doesnt|struggle\w*|manage\w*|find|finds|found|get|gets|got|feel|feels|felt|are|were|will|wont)\b/;

/** "Person can hardly kneel", "A disabled woman finds it very hard." So a model writes about the one who asked it. */
const THE_PERSON =
  /^(?:(?:a|an|the|this) (?:\w+ ){0,6}?|(?:\w+ ){0,2})(?:person|woman|man|lady|gentleman|male|female)$/;
/** "Person: a woman." Behind these labels it says who it is about, and "her sister" is somebody else. */
const WHO_IT_IS = /^(?:person|patient|who|sex|gender)$/;
/** Behind these stands who asks. "Caller: son" is never the one it is about, and "User: a woman" is, unless somebody else is named. */
const WHO_ASKS =
  /^(?:user|visitor|caller|client|customer|asker|asked by|asking|request(?:er|ed by)|enquirer|from|relation(?:ship)?(?: to (?:the )?(?:patient|person))?)$/;
/** And of these it may say something although the request is for somebody else: "The caller has a disability. Person: a man." */
const MAY_BE_ELSE = /^(?:caller|customer|guest|partner)$/;
/** Behind one of ours it is about them again: "Her husband is disabled. Disability: no." */
const OUR_LABEL =
  /^(?:now|today|currently|person|patient|sex|gender|disabled|disability(?: status)?|anxi\w*(?: \w+)*|low mood|other \w+|how long)$/;
/** But not if whoever it is only asks: "A woman wants to know: her husband can hardly kneel." */
const ASKS_FOR =
  /\b(?:ask\w*|wonder\w*|writ\w*|enquir\w*|inquir\w*|know|hear|find out|behalf|cares?|caring|looks? after|call\w*|contact\w*|visit\w*)\b/;

/** "How many can kneel, if they could hardly do it before?", or "if they can't do it now". But "What if I can't kneel afterwards?" is about later. */
const HARD =
  "(?:cant|cannot|can (?:only|hardly|barely|not|no longer)|ha(?:ve|s) (?:no|some|great|a little|a lot of) (?:trouble|difficulty)|finds?|is|are)";
export const IF_TODAY = new RegExp(
  `\\b(?:if|when|given that) (?:they|he|she|i|we|you|people|it|(?:an?|the|this|my|her|his) (?:\\w+ ){0,5}?(?:person|woman|man|lady|gentleman|user|patient|${PEOPLE.woman}|${PEOPLE.man})) (?:(?:could (?:only|hardly|barely|not)|couldnt|had (?:no|some|great|a little|a lot of) (?:trouble|difficulty)|was)\\b.*\\bbefore\\b|${HARD}\\b.*\\b(?:now|today|at the moment|currently|any more|anymore)\\b|(?:now|currently|already) ${HARD}\\b)`,
);

/** What follows a part in its sentence, as far as it takes to see who only asks: "A woman, 70, asks about her husband." */
function nextTo(parts, i) {
  const end = parts.slice(i, i + 2).findIndex(({ isLast }) => isLast);
  return parts
    .slice(i + 1, i + 1 + (end < 0 ? 2 : end))
    .map(({ text }) => text)
    .join(" ");
}

/** Everybody in a request, and which of them it asks about. */
export class Cast {
  #known = []; // everybody mentioned so far, the latest last
  #mentions = new Map(); // part > [{ start, end, who, beside, does, helps }]
  #before = new Map(); // part > whom the words before it are about, or null
  #gone = new Set(); // people who died
  #along = new Set(); // people only mentioned beside the one it is about: "a woman with a disabled son"
  #carers = new Set(); // people who do things for them: "her husband helps her"
  #called = new Map(); // name > the person it was first said of: "a friend of mine, Margaret"
  #askers = new Set(); // people who only ask: "a visitor asks about her husband"
  #askedFor = new Set(); // and whom they ask for
  #remembered = new Set(); // people of whom it only says which illness they had
  #described = new Set(); // people of whom it says what they can do today, or that they get a new joint
  #isAlone; // true when no "Patient:" could be somebody else than who asks
  #first = new Map(); // person > the place of the first part that names them
  #next = ""; // what comes next in the sentence, behind the part that is being read
  #said = ""; // and what it said before that part
  #latest = null; // whom the last word for a person meant: "her husband", and not her
  #able; // tells whether a part says what somebody can do today

  /**
   * :param request: the whole request, as it was written
   * :param parts: [{ text, joined, asks, isLast, fits, goesOn }], the smallest things it says, folded and in order.
   *   `joined` is what stands before it, such as "," or "and". `asks` is true in a sentence that
   *   asks how many people do something, `isLast` for the last part of a sentence, `fits` or
   *   `goesOn` for a part about the activity that was asked for
   * :param able: able(part) gives the place where a part says what somebody can do today, as
   *   [start, end], or null
   */
  constructor(request, parts, able) {
    this.#able = able;
    this.#isAlone = !parts.some(({ heading }) => heading === "patient");
    const names = [
      ...parts.map(({ text }) => NAME_FIRST.exec(text)?.[0]),
      ...Array.from(request.matchAll(NAME_INSIDE), ([name]) => fold(name).text),
    ];
    const pattern = mentionsWith(names.filter((name) => name && !isCommon(name)));
    let about = null;
    for (const [i, part] of parts.entries()) {
      if (OUR_LABEL.test(part.heading)) about = null;
      this.#next = nextTo(parts, i);
      this.#before.set(part, about);
      this.#mentions.set(part, this.#read(part, pattern, about));
      for (const { who } of this.#mentions.get(part)) if (!this.#first.has(who)) this.#first.set(who, i);
      this.#said = part.isLast ? "" : `${this.#said}${part.text} `.slice(-100);
      const died = DIED.exec(part.text);
      const who = died && this.#mentions.get(part).findLast(({ start }) => start < died.index + died[0].length)?.who;
      if (who && who !== ME) this.#gone.add(who);
      const had = this.#ownerAt(part, HAD_FOR_LIFE);
      if (KIND.has(had?.id) && !had.helper) this.#remembered.add(had);
      const main = this.#mentions.get(part).findLast(({ beside }) => !beside);
      const today = able(part);
      for (const who of [today && this.#ownerOf(part, ...today), this.#ownerAt(part, GETS)])
        if (who) this.#described.add(who);
      if (main && !(main.helps && part.isLast)) about = main.who;
      else if (WHO_ASKS.test(part.heading || part.label)) about = part.isLast ? null : this.#writerIn(part);
    }
    const had = parts.map((part) => this.#ownerAt(part, HAD_IT));
    /** The person the request asks about: { id, sex }. Null when several could be meant, undefined when nobody is named. */
    this.patient = this.#findPatient(parts, able, had);
    /** Whether they have a new joint already. Then what they can do today is no start to compare with. */
    this.hadIt = Boolean(this.patient) && had.includes(this.patient);
  }

  /** Whether what stands at a place in a part is about the person, or about the people asked for. */
  isTheirs(part, start, end = start) {
    const who = this.#ownerOf(part, start, end);
    if (who === WRITER) return this.patient === undefined && this.#isAlone;
    return who === PEOPLE_ASKED || (this.patient !== null && (who === null || who === this.patient));
  }

  /** Everybody a part mentions, in order. */
  #read(part, pattern, about) {
    const list = [];
    const latest = this.#known.at(-1);
    for (const { 0: found, index: start, groups: is } of part.text.matchAll(pattern)) {
      if (start + found.length <= part.heading.length && (WHO_IT_IS.test(part.heading) || WHO_ASKS.test(part.heading)))
        continue; // "Patient: mother" is one person
      const place = {
        found,
        is,
        list,
        about,
        ahead: part.text.slice(0, start),
        rest: part.text.slice(start + found.length),
      };
      // "A friend of mine, Margaret", "our neighbour, Mr Aziz": one person.
      const same = list.length
        ? list.at(-1).end === start - 1 && list.at(-1).who
        : part.text.replace(/^(?:mr|mrs|ms|miss) /, "") === found && part.joined === "," && latest;
      if (is.word && !KIND.has(is.word) && same && same !== ME && !this.#called.has(is.word))
        this.#called.set(is.word, same);
      const works = Boolean(is.word) && WORKS.test(place.rest) && !this.#able(part),
        isCarer = works && FOR_THEM.test(place.rest);
      const helps = isCarer || (works && Boolean(part.fits || part.goesOn));
      const [who, { beside = false, does = false, whole = false, owns = false } = {}] = this.#whoIs(place, part);
      if (!who) continue;
      const title = is.word && /\b(?:mr|mrs|ms|miss) $/.exec(place.ahead)?.[0];
      if (title && this.#known.includes(who)) who.sex ??= title === "mr " ? "man" : "woman"; // "Mrs Jones, 70"
      if (helps || (beside && list.some((one) => one.who === PEOPLE_ASKED))) this.#along.add(who);
      else if (!beside) [this.#along, this.#carers].forEach((all) => all.delete(who));
      if (isCarer) this.#carers.add(who);
      if (ASKED_FOR.test(this.#said + place.ahead) && who !== PEOPLE_ASKED && who !== ME) this.#askedFor.add(who);
      list.push({ start: whole ? 0 : start, end: start + found.length, who, beside, does, helps });
      if (!owns) this.#latest = who;
    }
    return list;
  }

  /**
   * Whom one word means: [who, { beside, does, whole, owns }]. `beside` is true for somebody the
   * sentence only mentions, `does` when it goes on with what people in general do, `whole` when all
   * the words before it are about them, too, as in "A disabled man asks about his wife", and `owns`
   * for the user in "the user's mother".
   */
  #whoIs({ found, is, list, about, ahead, rest }, part) {
    const main = list.find(({ beside }) => !beside)?.who;
    const isDoneTo = Boolean(is.word) && DOES_TO.test(ahead) && (Boolean(main) || ANIMAL.test(is.word));
    const beside =
      isDoneTo ||
      (BESIDE.test(ahead) && ahead !== "for ") ||
      (Boolean(is.word) && found.endsWith("s") && COUNTED.test(ahead)); // "For my father it is very hard."
    if (is.several) return [PEOPLE_ASKED, { does: true }];
    if (is.word && found.endsWith("s") && KIND.has(/^ (\w+)/.exec(rest)?.[1]))
      return [this.#named(is.word, found), { beside: true, owns: true }];
    const kin = SEX_OF[KIND.get(is.word)],
      says = ahead.slice(part.heading.length).trimStart();
    const label = part.heading || part.label; // "Patient: a man who can't kneel"
    if (WHO_ASKS.test(label) && !main && (kin || (is.group && SEX[found]))) {
      const who = kin ? this.#named(is.word, found) : this.#seen({ id: "asker", sex: SEX[found] });
      (kin ? this.#gone : this.#askers).add(who);
      return [who, { beside: true, whole: true }];
    }
    // "A son asks. Person: a woman": that is not the son. But in "I can't kneel. Person: a woman" it is who writes.
    const isNew = this.#askedFor.size > 0 || !this.#known.includes(ME);
    if (WHO_IT_IS.test(label) && is.group && SEX[found] && !main && isNew && THE_PERSON.test(says + found))
      return [this.#labelled(SEX[found], label), { whole: true }];
    const isPerson = Boolean(is.group) && !main && THE_PERSON.test(ahead + found),
      sex = isPerson ? SEX[found] : kin,
      latest = this.#latest;
    // "She lives with her sister, a disabled woman", "my mother, a nurse", "a man, the visitor's husband": one person each.
    const isApposed =
      part.joined === "," &&
      (isPerson || (KIND.has(is.word) && (/s $/.test(ahead) || (ahead === "" && /^an? /.test(found)))));
    if (isApposed && latest !== ME && this.#known.includes(latest) && (!sex || (latest.sex ?? sex) === sex)) {
      latest.sex ??= sex ?? null;
      return [latest, { beside: true, whole: true }];
    }
    if (((is.word && !main) || isPerson) && ASKS_ABOUT.test(`${rest} ${this.#next}`)) {
      const who = is.word ? this.#named(is.word, found) : this.#seen({ id: "asker", sex });
      this.#askers.add(who);
      return [who, { beside: true, whole: true }];
    }
    if (is.group) {
      const isForOthers =
        !part.asks && (/^for (?:most|many|some|other|all) $/.test(ahead) || (ahead === "for " && found === "others"));
      return [
        main ?? PEOPLE_ASKED,
        {
          beside: Boolean(main) || (beside && !isForOthers),
          does: isForOthers || (!main && DO.test(rest) && (part.asks || !THE_PERSON.test(ahead + found))),
        },
      ];
    }
    if (is.word) {
      const one = main ?? about;
      if (SAME_ONE.test(ahead) && one) {
        if (kin && this.#known.includes(one) && one !== ME) one.sex ??= kin;
        return [one, { beside: true }];
      }
      return [
        this.#named(is.word, found, /^person $/.test(ahead) || found === part.text),
        { beside: beside && !GOES_ON.test(rest) },
      ];
    }
    if (is.i) return [this.#seen(ME), { beside: ASKER.test(rest) }];
    if (is.my) return [this.#seen(ME), { beside: found !== "my" || ALONE.test(rest) }];
    if (is.she || is.he) return [this.#meantBy(is.she ? "woman" : "man")];
    if (is.her || is.his) {
      const alone = /^h(?:ers|im)$/.test(found) || ALONE.test(rest) || (!part.asks && /^ age\b/.test(rest)); // "people her age can't do it"
      return [this.#meantBy(is.her ? "woman" : "man", alone ? main : undefined), { beside: alone }];
    }
    if (is.self) {
      const one = main ?? about;
      if (this.#known.includes(one) && one !== ME) one.sex ??= found === "herself" ? "woman" : "man";
      return [one ?? NOBODY, { beside: true }];
    }
    if (is.they) {
      const one =
        part.asks || list.length ? undefined : this.#known.findLast((who) => who !== ME && !who.sex && !who.helper);
      return [one ?? PEOPLE_ASKED, { does: !one && !IF_TODAY.test(part.text) }];
    }
    return [list.at(-1)?.who ?? this.#latest ?? this.#known.at(-1)];
  }

  /**
   * Who "Patient: a man" is: the one it was about so far, or somebody new. In "The caller has a disability. Patient: a
   * man" there may be two people, and nothing that is said of the first counts for him.
   */
  #labelled(sex, label) {
    const mayBeElse = (who) =>
      !this.#described.has(who) &&
      (who.helper ||
        (MAY_BE_ELSE.test(who.id) && !who.isMine) ||
        (label === "patient" && (!who.sex || this.#askers.has(who)) && who.id !== label));
    return this.#meantBy(sex, ...this.#known.filter(mayBeElse));
  }

  /** The person that "she" or "him" stands for. */
  #meantBy(sex, ...not) {
    const others = this.#known.filter((who) => who !== ME && !not.includes(who) && !this.#gone.has(who));
    // "A man asks for his brother. He can hardly kneel": that is the brother.
    const askedFor = others.findLast((one) => this.#askedFor.has(one) && (one.sex ?? sex) === sex && !one.helper);
    const who = askedFor ??
      others.findLast((one) => one.sex === sex) ??
      others.findLast((one) => !one.sex && !one.helper) ??
      others.findLast((one) => !one.sex) ?? { id: sex, sex };
    who.sex ??= sex;
    return this.#seen(who);
  }

  /** `isWho` is true where it says who somebody is: "Person: a nurse". That one is no helper. */
  #named(word, found, isWho = false) {
    if (this.#called.has(word)) return this.#seen(this.#called.get(word));
    const id = SAME[word] ?? word;
    const kind = KIND.get(word);
    // After "her sister" a "she" still means the woman whose sister it is.
    const [, whose] = /^(her|his|their|whose) /.exec(found) ?? [];
    const holder =
      whose && (whose === "her" || whose === "his" ? this.#meantBy(whose === "her" ? "woman" : "man") : THEM);
    const who = this.#seen(
      this.#known.find((one) => one.id === id) ?? {
        id,
        holder,
        isMine: /^(?:my|our) /.test(found),
        sex: ["woman", "man"].includes(kind) ? kind : null,
        helper: kind === "helper" && !/\b(?:retired|former)\b/.test(found) && !(isWho && /^an? /.test(found)),
      },
    );
    if (holder && holder !== THEM && !this.#askers.has(holder)) this.#seen(holder);
    return who;
  }

  #seen(who) {
    this.#known = [...this.#known.filter((one) => one !== who), who];
    return who;
  }

  #ownerOf(part, start, end) {
    const list = this.#mentions.get(part);
    const around = list.find((mention) => mention.start <= start && mention.end >= end && mention.end > start);
    if (around) return around.who;
    // "It is very hard for her husband", "... for most people".
    const forWhom = list.find(
      (mention) => /^ for (?:\w+ )?$/.test(part.text.slice(end, mention.start)) && mention.start > end,
    );
    if (forWhom) return forWhom.who === PEOPLE_ASKED && !part.asks ? NOBODY : forWhom.who;
    const near = list.findLast((mention) => !mention.beside && mention.start < start);
    if (near) return near.does ? NOBODY : near.who;
    return WHO_ASKS.test(part.heading || part.label) ? this.#writerIn(part) : this.#before.get(part);
  }

  /** "Caller: a woman, 40, disabled": all of it is about who asks, up to the end of the sentence. */
  #writerIn(part) {
    return this.#mentions.get(part).at(-1)?.who ?? this.#before.get(part) ?? WRITER;
  }

  /** Whom the words are about that a pattern finds in a part. */
  #ownerAt(part, pattern) {
    const found = pattern.exec(part.text);
    return found && this.#ownerOf(part, found.index, found.index);
  }

  /** Whether a part is about the one it asks for, without a word for who that is: "Person: a woman", "She is 74", "Now: with great difficulty". */
  #isOfThem(parts, i) {
    const part = parts[i],
      mentions = this.#mentions.get(part),
      to = parts.findIndex(({ isLast }, k) => k >= i && isLast);
    const isOne = ({ who, beside, end }) =>
      !beside && (isNameless(who) || (who === PEOPLE_ASKED && THE_PERSON.test(part.text.slice(0, end))));
    const isBare =
      OUR_LABEL.test(part.heading) || (mentions.length === 0 && !this.#before.get(part) && this.#able(part));
    return (
      !part.asks &&
      (mentions.some(isOne) || (isBare && mentions.every(({ who }) => who === PEOPLE_ASKED))) &&
      !parts.slice(i, to + 1).some(({ text }) => ASKS_FOR.test(text))
    );
  }

  #findPatient(parts, able, had) {
    const at = (part, pattern) => {
      const found = pattern.exec(part.text);
      return (
        found &&
        this.#mentions
          .get(part)
          .findLast((mention) => mention.start < found.index + found[0].length && mention.end > found.index)?.who
      );
    };
    const getting = parts.filter(({ text }) => GETS.test(text) && !HAD_IT.test(text));
    if (getting.some(({ text }) => BOTH.test(text))) return null;
    // "Person: a woman. Her husband is disabled." But in "Her husband can hardly kneel. Disability: no." it is about him.
    const from = parts.findIndex((_, i) => this.#isOfThem(parts, i)),
      isElse = (who) => from >= 0 && this.#first.get(who) > from && (who.holder === THEM || isNameless(who.holder));
    const mainOf = (part) =>
      this.#mentions
        .get(part)
        .filter(({ beside, helps }) => !beside && !helps)
        .map(({ who }) => who);
    const [named] = parts
      .filter(({ heading }) => WHO_IT_IS.test(heading))
      .flatMap(mainOf)
      .filter((who) => who !== PEOPLE_ASKED);
    if (named) return named; // "Person: my mother."
    const main = parts.flatMap(mainOf),
      onlyAsk = [...this.#askers].filter((who) => !main.includes(who));
    const described = parts
      .flatMap((part) => {
        const place = able(part);
        return [at(part, OWN_JOINT), place && this.#ownerOf(part, ...place)];
      })
      .filter((who) => !had.includes(who));
    const isOnlyRemembered = (who) =>
      this.#remembered.has(who) &&
      !this.#described.has(who) &&
      parts.filter((part) => mainOf(part).includes(who)).length === 1;
    const rules = [
      parts.map((part) => at(part, LIKE)),
      getting.map((part) => this.#ownerAt(part, GETS)),
      parts.map((part) => at(part, ASKED)),
      [...this.#askedFor],
      described,
      [...main, ...onlyAsk],
      this.#known.filter((who) => !this.#along.has(who)),
    ];
    for (const rule of rules) {
      const found = new Set(
        rule.filter(
          (who) =>
            who &&
            who !== PEOPLE_ASKED &&
            who !== NOBODY &&
            !who.helper &&
            !this.#gone.has(who) &&
            !isElse(who) &&
            !isOnlyRemembered(who),
        ),
      );
      // "Her partner worries": that is still about her. But "A woman asks this. Her husband is disabled" could be about him.
      for (const who of found) if (found.has(who.holder) && !onlyAsk.includes(who.holder)) found.delete(who);
      // "Her husband helps her, but can hardly do it himself."
      if (rule === described && [...found].some((who) => this.#carers.has(who))) return null;
      if (found.size > 0) return found.size === 1 ? [...found][0] : null;
    }
    return undefined;
  }
}
