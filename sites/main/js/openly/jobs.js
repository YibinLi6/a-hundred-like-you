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
  welder window_cleaner zookeeper actor actress ballet_dancer blacksmith bouncer care_assistant care_worker chiropodist curate dinner_lady dressmaker fishmonger gamekeeper glazier gravedigger healthcare_assistant
  imam jockey kitchen_porter line_cook milkman minister nursery_nurse optician pharmacist professional_dancer rabbi ranger roadie school_cook shearer steward stewardess stockman support_worker tattooist traffic_warden trawlerman upholsterer vicar`.trim().replace(/\s+/g, "|").replaceAll("_", " ")})\\b`, "g"));
/** Every trade is this one word in the patterns below. With the whole list in each of them it takes a tenth of a second longer to make them. */
const TRADE = "tradesman";
const THEY = "(?:i|we|he|she|(?:my|our) (?:husband|wife|dad|partner|brother|sister|son))(?: still)?", NOT_AT_HOME = "(?!(?:the|my|our|his|her|their|own|a|it)\\b)";
// What somebody does for money, without the name of a trade: "I drive a school bus", "he fits kitchens", "31 years steel fixing", "330 cows".
const DOES_FOR_MONEY = [
  `(?:\\b${THEY} drives?|^(?:still )?drives) (?:(?:a|an|the) )?(?:(?!my|our|his|her|to|past|by|behind|pickup)\\w+ ){0,2}?(?:bus|buses|taxi|cab|lorry|lorries|trucks?|vans?|coaches|trams?|trains?|minibus|diggers?|forklift|hgv|artic|combine|ambulance|crane|dumper|uber|rig)\\b`,
  `(?:\\b${THEY} |^(?:still )?)(?:fits?|lays?|cleans?|paints?|builds?|cuts?|does|do|installs?|repairs?|fix|fixes|sells?|grooms?|shears?) ${NOT_AT_HOME}(?:\\w+ )?(?:kitchens|bathrooms|carpets|boilers|roofs|roofing|houses|offices|schools|holiday lets|hair|nails|gardens|fences|engines|cars|dogs|horses|sheep|security|deliveries|catering|weddings|funerals|removals|plastering|plumbing|electrics|bricklaying|waxing|massages?)\\b`,
  `\\b${THEY} (?:unloads?|loads?|stacks?|packs?) (?:pallets|lorries|shelves|freight|containers)\\b`, `\\b${THEY} (?:braids?|plaits?) (?!my )(?:\\w+ )?hair\\b|\\b${THEY} (?:braids?|does? braids|does? weaves)\\b`,
  "\\b(?:im|i am|hes|he is|shes|she is|works?|working) in (?:the )?(?:construction|catering|retail|hospitality|trade|(?:building|motor) trade|(?:merchant )?navy|army|raf|air force|marines|military|police|fire service|nursing|education|farming|forestry|security|logistics|haulage|demolition)\\b",
  "\\b(?:(?:i|we|he|she) (?:still )?(?:do|does|work|works)|(?:im|i am|ive been|hes|he is|shes|she is) (?:still |back )?(?:doing|working|on)) (?:the |my |an? )?(?:early|late|night|day|back|twilight|morning|evening|weekend|graveyard|split|double|long) shifts?\\b",
  "\\b\\d+ (?:years?|yrs?) (?:(?:on|in|down|at) the (?:buses|trains|railways?|docks?|pits?|mines?|tools|(?:building )?sites?|roads|trawlers|boats|rigs|shop floor|force|police|fire service|army|navy|wards?|mill|factory)|(?:of )?(?:\\w+ )?(?:fixing|roofing|plastering|bricklaying|labouring|nursing|teaching|welding|scaffolding|farming|mining|decorating|plumbing|hairdressing|landscaping|catering|tiling|carpentry|joinery))\\b",
  "\\b\\d{2,} (?:\\w+ )?(?:cows|ewes|sheep|cattle|sows|pigs|goats|calves|lambs|sucklers?)\\b",
  // It is on their mind most of all when it is at risk: "laid off in March because of it", "I only get paid when I drive".
  "\\b(?:laid (?:\\w+ )?off|made redundant|got the sack|(?:got|been) sacked|(?:lost|lose|losing) (?:my|his|her) job|(?:im|hes|shes|is|am|been|be) out of work|signed off (?:work|sick|since|till|until|for)|get(?:s|ting)? paid|pays? the (?:bills|rent|mortgage))\\b",
  `\\b${THEY} (?:(?:can|could|have to|has to|must) )?(?:start|begin|finish) work(?:ing)?\\b`,
];
const JOB = long(new RegExp(`(?:${[
  ...DOES_FOR_MONEY,
  // "I am vet", "he's still a window cleaner", "barber 41 years", "29 years cabin crew"
  `\\b(?:im|i am|hes|he is|shes|she is|(?:my|our) (?:husband|wife|dad|partner|brother|sister|son) is|working as|works? as) (?:still )?(?:an? |the |self employed )?(?:\\d+ (?:years?|yrs?) old )?(?:(?!not\\b|married\\b|seeing\\b)\\w+ ){0,2}?${TRADE}\\b(?! (?:and )?(?:he |she )?(?:says?|said|told|tells|reckons?|thinks?|knows?)\\b)`,
  `^(?:\\w+ ){0,2}${TRADE} (?:for )?\\d+ years`, `^${TRADE}$`, `\\b\\d+ (?:years|yrs) (?:(?:as|of) )?(?:an? )?(?:\\w+ )?${TRADE}\\b`,
  "\\bfor a living\\b", "\\b(?:my|me|our) (?:boss|employer|shifts?|workplace|trade|crew|customers|clients|pupils|class|classes|round|staff|stall|line manager|manager|supervisor|gaffer|foreman|depot|colleagues|co ?workers|workmates|students|passengers|parishioners|congregation|apprentices?)\\b", "\\bthe rota\\b|\\b(?:tell|told|ring|rang|asked) the (?:depot|foreman|gaffer)\\b", "\\b(?:sick pay|half pay|sick note|off sick|full time|part time)\\b",
  // "I've got a bridal shop", "my business is tiles", "I'm on nights", "playground duty"
  "\\b(?:ive|weve|i have|we have) (?:got )?(?:an? |the |my |our )(?:(?!local|nearest)\\w+ ){0,2}?(?:shop|stall|business|farm|smallholding|salon|restaurant|cafe|workshop|bakery|market garden)\\b", "\\b(?:my|our) (?:(?!local|nearest|corner)\\w+ )?(?:shop|stall|farm|smallholding|salon|bakery)\\b(?! (?:is (?:closed|shut|sold|gone|just|only|far|near|at the)|assistant))", "\\b(?:my|our) business (?:is|sells|needs|does|makes)\\b",
  "\\b(?:im|i am|we are|were|back|working|work) on (?:nights|earlies|lates|days|the (?:night|early|late|day) shift)\\b", "\\b(?:playground|gate|door|yard|lunch|dinner|break|night) duty\\b", "\\b\\d+ (?:hr|hrs|hour|hours) (?:of )?standing\\b",
  "\\b(?:\\d+|\\w+) (?:hrs|hours|hour days?) on my feet\\b", "\\b\\d+ drops\\b(?! of\\b)", "\\b(?:shift|service) on (?:my|his|her) feet\\b", "\\bon my feet (?:(?:all|the whole|every) day|from \\w+ (?:till|until|to) \\w+)\\b", "\\bstand(?:ing)? (?:for )?\\d+ (?:hours|hrs)\\b", "\\bstand(?:ing|s)? (?:\\w+ ){0,4}(?:all|the whole|whole) (?:day|shift)\\b", "\\b(?:do|does|did|in|on|a) (?:\\w+ )?(?:\\d+|\\w+) hour (?:shifts?|days?)\\b",
  `(?:\\b(?:i|we) (?:still )?|^(?:to )?)${RUNS}`, "^(?:(?:my|the|do|doing) )?(?:\\w+ )?(?:hr|hrs|hour|night|day|long|late|early|split) shifts?(?=$| (?:at|in|on|as|again|every|and|with|standing)\\b)", "\\bat work\\b(?! (?:when|out)\\b)", "\\bi (?:still )?(?:clean|teach|sell|deliver|fit|lay|drive) (?:\\w+ ){1,5}(?:every day|all day|for|five days|six days|in the morning|at the)\\b", "\\bi (?:still )?(?:teach|sell|run a(?! (?:\\w+ )?(?:marathon|race|relay|mile|\\d+ ?k|temperature|fever|bath)\\b)|own a|(?:have|got|keep) an? (?:\\w+ )?(?:farm|shop|stall|business|smallholding|restaurant|cafe|salon|garage|workshop)|work (?:in|at|for|as|on|with|full|part|days|nights|doubles|shifts|outside|outdoors))\\b", "\\bstanding (?:till|until)\\b", "\\b(?:i|we|he|she) (?:still )?sells? (?:\\w+ ){1,4}(?:in|at|on) (?:the|a|our|my) (?:\\w+ )?market\\b",
].join("|")})`));
// Somebody else's job, or one that is over.
const NOT_NOW = long(/\b(?:used to|retired|was a|were a|years ago|when i was|before i|worked|had (?:the|a|an) (?:\w+ )?(?:shop|farm|cafe|post office|pub|stall|business)|till they|until they|carers?|caregiver|daughter|son in law|my son|friend|colleague|mate|bloke|woman|lady|girl|girls|nobody|student|did \d+ (?:years?|yrs?)|(?:wife|husband|sister|brother|dad) is an? (?:\w+ ){1,3}(?:and|who) (?:he |she )?(?:says?|said|told|tells|reckons?|thinks?|knows?))\b/);
// "I'm a nurse, and it's for my mother", and not "I'm a vet. My wife says I should only do cats".
const RELATIVE = "(?:mum|mummy|mom|mam|mother|dad|daddy|father|gran|granny|grandma|grandmother|nan|nana|grandad|grandfather|client|patient|neighbou?r|aunt|auntie|uncle|sister|brother|husband|wife|friend|gentleman|lady)";
const FOR_ANOTHER = long(new RegExp(`\\b(?:asking|writing|this is|its|filling (?:this|it) in|doing this|on behalf) (?:\\w+ ){0,2}?(?:for|of) (?!me\\b|myself\\b|work\\b)|^our (?!business|shop|farm)\\w+ (?:has|is|cant|needs|looks|wants|had|does|goes)\\b|\\b(?:for|about|of|with|asking) (?:my|our|a|an|the) (?:\\w+ ){0,2}${RELATIVE}\\b|\\b(?:my|our) (?:\\w+ )?${RELATIVE}s? (?:\\w+ )?(?:knees?|hips?|legs?|needs?|cant|cannot|\\d\\d|is (?:\\d\\d|in pain|waiting|on the)|has (?:a|got|been|both|had)|wants to|would like|walks|struggles)\\b|\\b(?:my|our) (?:boss|gaffer|manager|supervisor|foreman) (?:\\w+ ){0,3}?(?:is \\d\\d|has (?:a|got)|had (?:his|hers|a)|needs)\\b`));
const THEIR_OWN = /\b(?:my|me|mi|this|both my) (?:\w+ ){0,2}(?:knees?|hips?|legs?)\b/;

// "My neighbour swears by hers. She's a midwife."
const ANOTHER = long(/\b(?:(?:a|one|another) (?:\w+ )?(?:friend|mate|pal|neighbou?r|colleague|coworker|lady|man|guy|chap|bloke)|my (?:friend|mate|pal|neighbou?r|colleague|doctor|surgeon|physio))\b/), OF_THEM = /^(?:(?:and|but|so) )?(?:hes|he is|shes|she is)\b/;

const isOver = once((sentence) => NOT_NOW.test(sentence)), hasAnother = once((all) => ANOTHER.test(all)), isForAnother = once((all) => FOR_ANOTHER.test(all)), hasTheirOwn = once((all) => THEIR_OWN.test(all));

/**
 * Whether a folded clause tells of a job that the person with the hip or knee has now.
 *
 * :param clause: folded text
 * :param sentence: the sentence it stands in, folded: "we had the post office, standing all day" is over
 * :param all: the whole message, folded: "I'm a nurse, and it's for my mother" is not about work
 */
export const tellsOfAJob = (clause, sentence = clause, all = sentence) => JOB.test(clause.replace(TRADES, TRADE)) && !isOver(sentence.replace(/\blollipop lady\b/g, TRADE)) && !(OF_THEM.test(clause) && hasAnother(all)) && (!isForAnother(all) || /\b(?:hes|he is|shes|she is)\b/.test(clause) || hasTheirOwn(all));
