// A job that somebody has now: "I'm a driving instructor", "14 hours on my feet". Of the people who tell a page
// about hips and knees what they work as, nearly all have their work on their mind. English only, on folded text.

import { long } from "../../agents/phrases.js";
import { once } from "./telling.js";
import { RUNS } from "./wishes.js";

const TRADES = long(new RegExp(`\\b(?:${`accountant architect baker barber barmaid barman bartender beautician binman brickie bricklayer builder butcher cabbie cabin_crew caretaker carpenter
  carpet_layer cashier chef childminder chippy cleaner coach conductor courier crofter decorator dentist docker dog_groomer dog_walker doorman driver electrician engineer farmer farrier firefighter fireman
  factory_worker farm_worker fisherman fitter flight_attendant floor_layer florist gardener groom guard guide hairdresser handyman housekeeper instructor janitor joiner journalist labourer laborer
  landscaper lecturer letter_carrier librarian lifeguard lineman lollipop_lady lollipop_man crossing_guard logger machinist maid mail_carrier mailman mechanic midwife miner musician nanny nurse odd_job_man painter paramedic pastor photographer picker
  pilot plasterer plumber policeman policewoman porter postie postman postwoman potter priest printer publican rancher receptionist roofer sailor salesman saleswoman scaffolder
  seamstress shepherd shop_assistant shopkeeper social_worker soldier sparky stonemason surveyor tailor teacher teaching_assistant tiler trader trucker tutor undertaker vet waiter waitress warehouse_worker warehouseman
  welder window_cleaner zookeeper`.trim().replace(/\s+/g, "|").replaceAll("_", " ")})\\b`, "g"));
/** Every trade is this one word in the patterns below. With the whole list in each of them it takes a tenth of a second longer to make them. */
const TRADE = "tradesman";
const JOB = long(new RegExp(`(?:${[
  // "I am vet", "he's still a window cleaner", "barber 41 years", "29 years cabin crew"
  `\\b(?:im|i am|hes|he is|shes|she is|(?:my|our) (?:husband|wife|dad|partner|brother|sister|son) is|working as|works? as) (?:still )?(?:an? |the |self employed )?(?:\\d+ (?:years?|yrs?) old )?(?:(?!not\\b|married\\b|seeing\\b)\\w+ ){0,2}?${TRADE}\\b(?! (?:says?|said|told))`,
  `^(?:\\w+ ){0,2}${TRADE} (?:for )?\\d+ years`, `^${TRADE}$`, `\\b\\d+ (?:years|yrs) (?:(?:as|of) )?(?:an? )?(?:\\w+ )?${TRADE}\\b`,
  "\\bfor a living\\b", "\\b(?:my|me|our) (?:boss|employer|shifts?|workplace|trade|crew|customers|clients|pupils|class|classes|round|staff|stall)\\b", "\\b(?:sick pay|sick note|off sick|full time|part time)\\b",
  "\\b(?:\\d+|\\w+) (?:hrs|hours|hour days?) on my feet\\b", "\\bon my feet (?:all|the whole|every) day\\b", "\\bstand(?:ing)? (?:for )?\\d+ (?:hours|hrs)\\b", "\\bstand(?:ing|s)? (?:\\w+ ){0,4}(?:all|the whole|whole) (?:day|shift)\\b", "\\b(?:do|does|did|in|on|a) (?:\\w+ )?(?:\\d+|\\w+) hour (?:shifts?|days?)\\b",
  `(?:\\b(?:i|we) (?:still )?|^(?:to )?)${RUNS}`, "^(?:(?:my|the|do|doing) )?(?:\\w+ )?(?:hr|hrs|hour|night|day|long|late|early|split) shifts?(?=$| (?:at|in|on|as|again|every|and|with|standing)\\b)", "\\bat work\\b(?! (?:when|out)\\b)", "\\bi (?:still )?(?:clean|teach|sell|deliver|fit|lay|drive) (?:\\w+ ){1,5}(?:every day|all day|for|five days|six days|in the morning|at the)\\b", "\\bi (?:still )?(?:teach|sell|run a(?! (?:\\w+ )?(?:marathon|race|relay|mile|\\d+ ?k|temperature|fever|bath)\\b)|own a|(?:have|got|keep) an? (?:\\w+ )?(?:farm|shop|stall|business|smallholding|restaurant|cafe|salon|garage|workshop)|work (?:in|at|for|as|on|with|full|part|days|nights|doubles|shifts|outside|outdoors))\\b", "\\bstanding (?:till|until)\\b", "\\b(?:i|we|he|she) (?:still )?sells? (?:\\w+ ){1,4}(?:in|at|on) (?:the|a|our|my) (?:\\w+ )?market\\b",
].join("|")})`));
// Somebody else's job, or one that is over.
const NOT_NOW = long(/\b(?:used to|retired|was a|were a|years ago|when i was|before i|worked|had (?:the|a|an) (?:\w+ )?(?:shop|farm|cafe|post office|pub|stall|business)|till they|until they|carers?|caregiver|daughter|son in law|my son|friend|colleague|mate|bloke|woman|lady|girl|girls|nobody|student)\b/);
// "I'm a nurse, and it's for my mother", and not "I'm a vet. My wife says I should only do cats".
const RELATIVE = "(?:mum|mummy|mom|mam|mother|dad|daddy|father|gran|granny|grandma|grandmother|nan|nana|grandad|grandfather|client|patient|neighbou?r|aunt|auntie|uncle|sister|brother|husband|wife|friend|gentleman|lady)";
const FOR_ANOTHER = long(new RegExp(`\\b(?:asking|writing|this is|its|filling (?:this|it) in|doing this|on behalf) (?:\\w+ ){0,2}?(?:for|of) (?!me\\b|myself\\b|work\\b)|^our \\w+ (?:has|is|cant|needs|looks|wants|had|does|goes)\\b|\\b(?:for|about|of|with|asking) (?:my|our|a|an|the) (?:\\w+ ){0,2}${RELATIVE}\\b|\\b(?:my|our) (?:\\w+ )?${RELATIVE}s? (?:\\w+ )?(?:knees?|hips?|legs?|needs?|cant|cannot|\\d\\d|is (?:\\d\\d|in pain|waiting|on the)|has (?:a|got|been|both|had)|wants to|would like|walks|struggles)\\b`));
const THEIR_OWN = /\b(?:my|me|mi|this|both my) (?:\w+ ){0,2}(?:knees?|hips?|legs?)\b/;

const isOver = once((sentence) => NOT_NOW.test(sentence)), isForAnother = once((all) => FOR_ANOTHER.test(all)), hasTheirOwn = once((all) => THEIR_OWN.test(all));

/**
 * Whether a folded clause tells of a job that the person with the hip or knee has now.
 *
 * :param clause: folded text
 * :param sentence: the sentence it stands in, folded: "we had the post office, standing all day" is over
 * :param all: the whole message, folded: "I'm a nurse, and it's for my mother" is not about work
 */
export const tellsOfAJob = (clause, sentence = clause, all = sentence) => JOB.test(clause.replace(TRADES, TRADE)) && !isOver(sentence.replace(/\blollipop lady\b/g, TRADE)) && (!isForAnother(all) || /\b(?:hes|he is|shes|she is)\b/.test(clause) || hasTheirOwn(all));
