// A wish the lists have no word for: "I'd love to sing in the choir again", "climb a gate", "I can't get
// to bingo any more". Nobody will ever have a list of all that people miss. How they say it shows that it is
// a wish, and what they would do shows which questions come nearest. English only.

const WHO = "(?:i|we|he|she|they|mum|mom|mam|mummy|dad|daddy|gran|nan|nana|(?:my|our|her|his) (?:\\w+ )?\\w+)";
const LITTLE = "(?:just|only|really|still|also|even|ever|always|actually|simply|honestly|so|much|dearly|most|mostly|mainly|all|do|does|did|would|d|to)";

// "I'd like to", "she wants to", "able to", "get back to", "so I can". What follows is what they want.
// "The foot wants to point at the wall" is not a wish.
const WANTS = new RegExp(`(?<!\\b(?:foot|leg|knee|hip|it|council|nhs|surgeon|doctor|hospital|consultant) )\\b(?:want|wants|wanted|wanting|wanna|hope|hopes|hoping|wish|wishes|longs? to|longing to|(?:would|id|hed|shed|wed|theyd) (?:${LITTLE} )*(?:like|love)(?: is)?|(?:like|likes|liked|love|loves|loved)(?= to )|(?:love|loves|loved)(?= \\w+ing\\b)|dream\\w* (?:of|about)|needs? to be|able to|(?:be|get|gets|getting|go|going) back (?=to |on |out |at |in |with |into |home)|miss|misses|missing|looking forward to|keen to|determined to|intends? to|intending to|desperate to|dying to|must (?=(?:be able to|make|bake|dance|sing|preach|teach|play|ride|feed|milk|plant|harvest|dig|pick|cook|carry|look after|get back to|go (?:to|in|into|up|out on) (?:the|my|our) (?!hospital|doctors?|surgeon|clinic|theatre|toilet|loo|bathroom|dentist|appointment|surgery)) ))(?:(?<=\\bmust )|\\b) ?(?:${LITTLE} )*(?=\\w)|\\b(?:so|that|if|wish|when|till|until) ${WHO} (?:${LITTLE} )*(?:can|could) (?:${LITTLE} )*(?!sit\\b)`, "g");
// "He can't get on the boat any more." "They say I'm never to ride again."
const CANNOT = new RegExp(`\\b(?:(?:never|not) to(?= .*\\b(?:again|any ?more)\\b)|(?:ill|id|hed|shed|will|would|can|could|may) never(?= (?!(?:go|come) (?:back )?(?:there|near)|see |set foot|forg|forget).*\\bagain\\b)|cant|cannot|can not|couldnt|could not|canna|cannae|unable to|no longer|not able to|not manage to|struggle to|struggles to|struggling to|(?:have|has|having) (?:\\w+ )?(?:trouble|difficulty|difficulties|problems)(?: with| in)?(?= \\w+ing\\b)|(?:hard|difficult|painful|agony|murder|impossible|hurts|hurts me|hurts him|hurts her) to|stopped|given up|gave up|giving up|had to stop|had to give up) (?:${LITTLE} |now |anymore |hardly |barely )*`, "g");

// To know, to ask, to have it done: this is about the operation, the doctors and this page, and not about a life with a new joint.
// How somebody wants to feel, "like myself", names nothing that they would do.
const NO_WISH = new RegExp(`^(?:to )?(?:${LITTLE} )*(?:(?:(?:bend|straighten|move|lift|feel|raise|twist|turn|use|shift) (?:it|(?:my|the|his|her|that) (?:\\w+ )?(?:leg|knee|foot|hip|toes))|put (?:any |much |my |full |all my |that )?(?:weight|foot|leg)|feel(?! (?:the|my|his|her|a|an|some|sand|grass|snow|sun)\\b)|(?:shift|move) (?:him|her|them)|know|knows|ask|hear|find|understand|see (?:if|what|how|whether|why|any|that|the point|(?:a|an|the|my|our|her|his|another|some) (?:\\w+ )?(?:doctor|surgeon|gp|specialist|physio\\w*|consultant|nurse|one)|someone|somebody)|talk|speak|tell|say|think|thinking|believe|decide|choose|compare|check|discuss|read|remember|imagine|expect|avoid|be on (?:it|(?:a|the) (?:\\w+ )?list)|wait|waiting|afford|pay|book|cancel|complain|apologi\\w*|thank|die|dying|lose|risk|fail|end up|trust|blame|fault|help|stop|start|begin|try|sell|buy|retire|rest|relax|bother|bothered|worry|hang|manage(?! (?:my|the|her|his|our|a|to|without)\\b)|cope|(?:continue|carry on|go on)(?! (?:a|an|the|my|our|holiday|with (?:the|my|our)|to \\w+|(?!hurting|suffering|limping|hobbling|(?:being|living) (?:in|like))\\w+ing)\\b)|keep (?:going|calm|quiet|it (?:short|simple|brief|clean|dry))|run (?:out of|late|low|short|(?:a|the) (?:temperature|fever|risk))|go through|go ahead|go private|go under|go wrong|recommend|advise|explain|answer|use this|sign|write|type|spell|prepare|plan|understand|stress|put (?:it|this|her|him|them|me|up|off|my)|leave it|have (?:it|this|that|an?|the|my|her|his|to|one|both|another|surgery|operations?|had|any|no|been|time)|get (?:it|this|that|them|one|both|rid|an?|the|through|over|any|some|(?:his|her|my)(?! (?:legs?|foot) (?:over|across|onto|into|in|up)\\b)|him|me|to (?:the bottom|grips|see|speak|talk|know|sleep)|used|better|worse|old|older|fixed|done|sorted|hold|well|help|answers?|information|out of it|on with it|a move|in to see|back in)|take (?:it|this|that|them|any|more|another|much|part in a (?:trial|study)|(?:a|the|my|these|those) (?:tablets?|pills?|medicine|medication|chance|risk))|be (?:in (?:hospital|pain|agony|bed|plaster|the way|a (?:wheelchair|home))|a (?:burden|nuisance|bother|pain|guinea pig)|on (?:the list|tablets|painkillers|morphine)|operated|put|told|seen|sure|rude|honest|quick|brief|nice|kind|gentle|polite|precise|specific|serious|patient|doing|done|fair|clear|careful|able|the one|cut|knocked|asleep|right|true|bothered|warned|given|sent|left|told|here|asked|too|so|very|fobbed|well|over|out of (?:action|it)|laid up)|make (?:it|sure|a decision|up|my mind|sense|him|her|me|things|matters|an appointment|the (?:right|wrong)|head|out)|give (?:it|up|this|me|him|her|them|an?)|work (?:out|it)|do (?:it|this|that|them|anything|nothing|something|everything|much|more|less|the (?:right|wrong)|without|one|both|about)|see|look(?! after\\b)|let|sue|wrap|stay (?:in (?:the |a )?(?:hospital|bed|ward)|overnight|here|there|awake|asleep|away|off|put|over|the (?:night|same)|long|safe|calm|positive|tuned|\\w+ (?:nights?|days?|weeks?))|stand (?:him|her|it|this|that|being|how|when|people|hearing|the (?:thought|idea|\\w+ing))|get there|go for|both (?:knees?|hips?|legs|sides|of them|at once|together|done)|fix(?:ed|ing)?$|(?:go|come|be|do|get|sit|stay|leave)$|bear|face|sleep on it|change (?:my mind|surgeons?|hospitals?|doctors?|gp)|operate|have|want|need|like|and|or|but|because|so|for (?:the best|now|ever)|not|no|never|yet|since|from|when|where|than|as|in|on|at|of|by|is|it|its|this|that|these|those|you|your|a|an|the|my|her|his|our|their|me|him|them|us|\\w+ly)\\b|(?:again|any ?more|at all)?$)`);
// After "I miss", "back to" and "I'd love" a thing will do as well as something they do: "I miss the choir".
const A_THING = /^(?:my|the|our|a|an|his|her|their|being|going|having|getting) (?!(?:operation|op|surgery|knee|hip|joint|replacement|doctor|surgeon|hospital|appointment|point|date|call|letter|results?|scan|x ?ray|injection|time|old|other|second|chance|same|idea|thought|way|life)\b)\w+/;

// The box asks what they want to be able to do again. Whoever begins with such a word answers that.
const DOES = "get|gets|go|work|weed|hike|stroll|potter|be|have|play|ride|carry|hold|make|see|sit|take|keep|put|pick|climb|step|reach|bend|cook|bake|mow|shovel|rake|dig|plant|pop|pull|push|run|sing|serve|wear|tie|cut|clean|fish|sail|row|paddle|throw|kick|jump|hop|spin|twirl|chase|follow|feed|shear|milk|paint|fix|build|visit|travel|tour|explore|attend|join|lead|teach|coach|finish|enjoy|feel|lie|turn|roll|cuddle|shoot|bowl|curl|camp|do|walk|stand|crawl|squat|lift|drive|dance|swim|sleep|kneel|trek|wander|wade|queue|look after|catch|meet|perform|preach|drum|march|fly|cycle|garden|decorate|sew|sweep|mop|scrub|hang(?! on)|load|unload|drag|haul|chop|hammer|lay|deliver|lamb|herd|hunt|stalk|skip|race|train|compete|referee|umpire|golf|busk|conduct|nurse|babysit|mind|collect|fetch|move|return|share|surf|ski|skate|stay";
// "Getting out of the sea", "playing with the grandkids".
const DOING = "getting|going|being|playing|riding|carrying|holding|making|sitting|taking|keeping|putting|picking|climbing|stepping|reaching|bending|cooking|baking|digging|planting|pushing|pulling|running|singing|serving|wearing|tying|fishing|sailing|rowing|throwing|kicking|jumping|hopping|spinning|chasing|following|feeding|painting|fixing|building|visiting|travelling|traveling|joining|leading|teaching|coaching|rolling|cuddling|shooting|bowling|camping|doing|crawling|squatting|queuing|queueing|marching|chopping|having|hanging out|messing about|kneeling|walking|standing|dancing|swimming|sleeping|driving|flying|cycling";
const BARE = new RegExp(`^(?:(?:to|not|just|oh|and|then|please|also|maybe|simply) )*(?:${DOES}|${DOING})\\b(?! (?:i|you|we|they|he|she|comes|came|is|was|has|says|said|people|patients|it (?:hurt|work|take|get|help)|the (?:operation|op|surgery|pain|knee|hip|figures|numbers)|honest|me|us|knows|well soon|real|lost|(?:back|on|away|ahead|again)$|this (?:for|on)|up on(?! (?:the|a|my|our) )|here|on with it|this over|any\\w*|to know|to see (?:a|the|my) (?:doctor|gp|surgeon|specialist))\\b)(?= \\w| *$)`);

// What comes nearest to what they would do. The first that fits counts.
const NEAREST = [
  [/\b(?:toilet|loo|lavatory|bathroom|restroom)\b/, ["stand", "wash"]],
  [/\b(?:myself|normal|human|burd[eo]n|independen\w*|useful|use|burden|my old self|old me|alive|happy|enjoy|life|own (?:home|house|flat|place))\b/, ["better", "work"]],
  [/\b(?:squat|cross legged|sit|sitting|bend|crouch|crawl|floor|ground)\b/, { knee: ["kneel", "stand"], hip: ["stand", "socks"] }],
  [/\b(?:lift|carry|hold|push|pull|manage|look after|mind|babysit|nurse|haul|load|drag|cook|bake|clean|mow|dig|chop|paint|build|fix|teach|milk|serve|help)\b/, ["work", "stand"]],
  [/\b(?:swing|leg over|jump|spin|kick|throw|football|play|match|agility|race|run|hoops|skip|hop)\b/, ["walk", "giveway"]],
  [/\b(?:boat|bike|scooter|cab|van|lorry|truck|tractor|coach|train|trip|travel|cruise|abroad|visit|see|holiday|home|cottage|village|town|city|get to|go to|get on|get into|get in|board|truck)\b/, ["transport", "walk"]],
  [/\b(?:gate|stile|wall|fence|ladder|steps?|climb|hill|mountain|roof|loft)\b/, ["stairs", "walk"]],
];
const ELSE = ["walk", "stand"];

// "I want him back in the pit", "one more time", "I don't want to be a burden".
const MORE_WAYS = /\b(?:want|wants|like|love) (?:\w+ ){1,3}back\b(?! (?:pain|surgery|operation|problems?)\b)(?<! life back)|\b(?:one (?:more|last) time|once more)\b|\b(?:have not|havent|has not|hasnt) (?:gone|been) (?:home|there|out|away|abroad)\b(?! (?:to|in|into) (?:the )?(?:hospital|theatre|doctor))|\bnot (?:\w+ ){0,3}be (?:a |such a )?burd[eo]n\b/;
// An appointment, a letter, a price: business with the hospital or with this page. And what others want from them.
const BUSINESS = /\b(?:appointments?|appt|referral|waiting list|website|web site|leaflets?|refund|insurance|second opinion|phone (?:me|call|number)|nobody|no one)\b|\b(?:wants?|wanted) (?:\w+ ){0,5}?(?:off|from) (?:me|us)\b/;
// "I wish I'd never had it done", "I wish I'd had it done sooner": how it went, and nothing they would do.
const LOOKS_BACK = /\bwish(?:es|ed)? (?:that )?(?:i|he|she|they|we|you)(?:d| had|dnt| hadnt)? (?:(?:never|not|had) )*(?:had|bothered|gone (?:for|through|ahead|in)|let|agreed|listened|waited|signed)\b/;
// "I'm scared the anaesthetic will muddle her": what the operation may do to them. That it might stop them dancing is a wish.
const FEARS = /\ban(?:a|)esthetic\w*\b|\b(?:scared|afraid|frightened|worried|terrified|nervous) (?:that )?(?:the (?:operation|op|surgery|hospital|drugs|tablets|medicine)|this|they) (?:will|would|might|could|may) (?!stop)/;
// "No, the dancing. Hated the dancing", "I keep going over it at night", "What she wants I will ask her", "The taxi can't get in that far".
const NOT_WANTED = /\b(?:taxi|bus|train|cab|ambulance|car|van|lift) (?:cant|cannot|wont|doesnt)\b|\bhated (?:the|doing|every|that)\b|^(?:no|not) the \w+|\bpretend\w* \b|\bgoing over (?:it|this|that|things)\b|\bwhat (?:i|he|she|they) (?:wants?|would like) to do(?: again)?(?: (?:i|he|she|we) (?:will|dont|cant|havent)\b|$)/;

// "Getting it done" is "get it done", for NO_WISH.
const inShort = (clause) => clause.replace(/(?<!\bkeep )\b(gett|putt|go|do|be|hav|tak|mak)ing\b/, (_, stem) => ({ gett: "get", putt: "put", hav: "have", tak: "take", mak: "make" })[stem] ?? stem);
const rest = (find, clause) => [...clause.matchAll(find)].map(({ index, 0: found }) => ({ found, after: clause.slice(index + found.length).trim() }));

/** "Run a shop" and "run the youth club" are work, and no running. */
export const RUNS = "(?:run|runs|running) (?:a|an|the|my|our|his|her|this|that) (?:\\w+ ){0,2}?(?:shops?|business|bakery|pub|bar|cafe|restaurant|salon|farm|company|firm|club|hotel|guest ?house|b and b|school|nursery|garage|workshop|stall|studio|surgery|home|household|office|charity|groups?|courses?|class|classes|meetings?)\\b(?! (?:race|run|marathon|relay|\\d+ ?k)\\b)";
// "I play golf with my friends", and not a word more. Whoever answers the box like that tells what they don't want to lose.
// "I sleep in the chair", "I take the bus" and "I have two cats" answer nothing.
const THEY_DO = new RegExp(`^(?:i|we) (?:(?:still|also|often|always|mostly|usually|sometimes|just|only|like to|love to) )?(?!${RUNS})(?=(?:${[
  "play|ride|climb|kneel|pray|garden|dig|weed|mow|plant|cook|bake|run|jog|sing|fish|sail|row|paddle|surf|skate|ski|build|paint|lead|teach|coach|preach|volunteer|walk|hike|trek|wander|dance|swim|cycle|golf|bowl|sew|milk|shear",
  "look after|care for|work (?:in|on) (?:my|our|the) (?:\\w+ )?(?:garden|allotment|farm)",
  "go (?:\\w+ing|to (?:the |my |our )?(?:\\w+ )?(?:pub|club|church|chapel|mass|temple|mosque|gurdwara|synagogue|match|games?|gym|pool|choir|bingo|allotment|theatre|cinema|football|races))",
].join("|")})\\b)`);
const FEW = 12; // words

/** What a message says that is nothing but such an answer, or null: "play golf with my friends". */
export const answerIn = (message) => (THEY_DO.test(message) && message.split(" ").length <= FEW ? message.replace(THEY_DO, "") : null);

/** Whether a folded clause is a bare answer to what the box asks: "climb a gate". */
export const isAnAnswer = (clause) => BARE.test(clause);

/**
 * The nearest questions for a wish that no list has a word for, or null when the clause is no wish.
 *
 * :param clause: folded text, without punctuation
 * :param isAnswer: whether the clause may be a bare answer to what the box asks, "climb a gate"
 */
export function nearestToAWish(clause, joint, { isAnswer = false } = {}) {
  if ([BUSINESS, LOOKS_BACK, FEARS, NOT_WANTED].some((find) => find.test(clause))) return null;
  const wanted = MORE_WAYS.test(clause) || rest(WANTS, clause).some(({ found, after }) => (after && !NO_WISH.test(after)) || (/\b(?:miss|misses|missing|back|love|like|want|wants) /.test(found) && A_THING.test(after)));
  const missed = !wanted && rest(CANNOT, clause).some(({ after }) => after && !NO_WISH.test(after));
  if (!wanted && !missed && !(isAnswer && BARE.test(clause) && !NO_WISH.test(inShort(clause)))) return null;
  const [, closest] = NEAREST.find(([find]) => find.test(clause)) ?? [null, ELSE];
  return Array.isArray(closest) ? closest : closest[joint];
}
