// What people tell in passing. "I sleep in the chair", "he still plays badminton" and "since Ron died" have
// the words of a goal in them, and nobody wants anything there. English only, on folded text.

const SEAT = "(?:chairs?|armchair|settee|sofa|couch|recliner|bench|stool|bed settee)";
const PLACE = `(?:${SEAT}|shops?|market|supermarket|car|van|taxi|bus|bath|shower|garden|toilet|stairs)`;
const PASSING = [
  // Where somebody is, and not what they do there.
  new RegExp(`\\b(?:sit|sits|sitting|sat|sleep|sleeps|sleeping|slept|doz\\w+|nap|naps|napping|wait|waits|waiting|natter\\w*|chat\\w*|liv\\w+|spend\\w*|spent|stuck|offer\\w*|bring\\w*|brought|puts?|putting) (?:\\w+ ){0,4}?(?:in|on|at|by|from|me|him|her|us|outside) (?:(?:the|a|an|my|his|her|our|their|that|this|old|same) ){0,2}(?:\\w+ )?${PLACE}\\b(?: downstairs)?`, "g"),
  /\b(?:drive|drives|drove|driving) (?:a|the) (?:\w+ )?(?:cab|taxi|van|lorry|bus|truck|coach|tractor|hgv)(?: for a living)?\b/g,
  /\b(?:bloke|man|woman|lady|girl|boy|neighbou?rs?|friend|people|flat|couple|(?:mr|mrs|miss|ms) \w+) (?:\w+ )?(?:up|down)stairs\b/g,
  new RegExp(`\\b(?:slip\\w*|slid|fell|fallen|tripp\\w*) (?:\\w+ ){0,4}?(?:in|on|at|by|off|getting|over|down) (?:\\w+ ){0,4}?${PLACE}\\b`, "g"),
  // Work and dates that have a night in them.
  /\b(?:work|works|worked|working|do|does|on) (?:\w+ )?(?:nights|night shifts?)\b|\b(?:last|the other|opening|first|quiz|bingo|movie|stag|hen|monday|tuesday|wednesday|thursday|friday|saturday|sunday) nights?\b|\bnights? (?:shifts?|out|school|classes|nurse|bus)\b|\b(?:at|in|down) (?:\w+ ){1,3}every night\b/g,
  // What works well, what was never a trouble, and what they don't want.
  /^(?:\w+ ){1,8}(?:no problem|no bother|no trouble|no issue|easily)\b(?! with\b)/g,
  /\b(?:dont|doesnt|didnt|do not|does not|did not|not|never|no) (?:\w+ ){0,2}?(?:trouble|problems?|bother|bothered|issues?|difficulty|difficulties)\b.*$/g,
  /\b(?:dont|doesnt|didnt|do not|does not|did not|isnt|not|never) (?:really |even |actually |that |much |all that )?(?:hurt|hurts|hurting|ache|sore|painful|miss|care|bother|mind)\b.*$/g,
  /\b(?:dont|doesnt|didnt|do not|does not|did not|not|never|arent|isnt) (?:really |even )?(?:want|wanting|need|needing|like|liked|looking|asking|trying|expecting|fancy|bothered) (?:to|for|about)\b(?! be (?:a |such a )?burd).*$/g,
  /\b(?:hated|will not miss|wont miss|not (?:\w+ ){1,3}miss)\b.*$/g,
  /^.*\b(?:is|are|was|were|im|s|its|theyre) (?:perfectly |absolutely |quite |all |still |just )?(?:fine|ok|okay|grand|alright|all right|no bother|no problem|no trouble|easy|easier)\b/g,
  /^(?:\w+ ){0,3}\w+s (?:fine|ok|okay|no bother|no problem)$/g,
  /\b(?:i|he|she|we|they|who|mum|mom|dad|husband|wife|brother|sister|friend|neighbour|neighbor|uncle|aunt\w*) (?:can |could |does |do )?still (?:can |could )?(?:(?:go|goes|do|does|play|plays|walk|walks|drive|drives|swim|swims|work|works|run|runs|cycle|cycles|dance|dances|ride|rides|cook|cooks|manage|manages|garden|gardens|get|gets)\b)(?! (?:pain|stiff|sore|stuck|cramp\w*|a lot)\b).*$/g,
  /\b(?:sleeps|sleeping|slept|i sleep|walks|walking|eats|works?|working) (?:fine|well|ok|okay|alright|all right|like a)\b/g,
  /^(?:i|he|she|we) (?:still )?(?:do|does) (?:all |most of )?(?:the|my own|my|his own|her own) (?:own )?(?:cooking|cleaning|housework|shopping|washing|ironing|driving)$/g,
  /\b(?:he|she|they|who|mum|mom|dad|husband|wife|daughter|son) (?:does|do|did|doing|is doing) (?:all |most )?(?:of )?(?:the|my|his|her|our) (?:\w+ )?(?:cooking|cleaning|housework|shopping|washing up|washing|ironing|driving|garden|commode)\b/g,
  // What somebody bought or sold, a cruise that somebody else was on, and somebody else at the wheel.
  /\b(?:bought|sold)\b.*$/g,
  /\b(?:she|he|they|she s|he s|shes|hes|theyve) (?:has |have )?(?:been|went|gone) on (?:a|an|her|his|their)\b.*$/g,
  /\b(?:drives?|drove|driving) (?:me|us|him|her|them|over|round|past)\b.*$/g,
  // What they did for a living once.
  /\bworked (?:as|in|at|for|on|with)\b.*$/g,
  // A death, or something dead. Whether one dies of the operation is another question.
  /^.*\b(?:died|passed away|passed on|has died|have died)\b(?! (?:of|from|during|on|under|after|in) (?:\w+ )?(?:operation|op|surgery|anaesthetic|anesthetic|table|theatre|hospital)\b).*$/g,
  /\bmy late (?:husband|wife|mother|father|mum|mom|dad|brother|sister)\b/g,
];
// "I can't sit in the car" is a trouble, and "I want to sleep in a bed" a wish.
const MATTERS = /\b(?:cant|cannot|can not|couldnt|unable|want|wants|wish|hope|love to|like to|again|without|struggl\w*|hard|difficult|hurts?|pain\w*|get|gets|getting)\b/;
const ONLY_A_PLACE = 3; // the patterns before this one leave what matters alone

/** A folded clause without what it tells in passing. */
export function withoutPassing(clause) {
  return PASSING.reduce((left, find, i) => (i < ONLY_A_PLACE && MATTERS.test(left) ? left : left.replace(find, " ")), clause).replace(/ +/g, " ").trim();
}
