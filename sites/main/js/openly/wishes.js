// A wish the lists have no word for: "I'd love to sing in the choir again", "climb a gate", "I can't get
// to bingo any more". Nobody will ever have a list of all that people miss. How they say it shows that it is
// a wish, and what they would do shows which questions come nearest. English only.

import { long } from "../../agents/phrases.js";
import { PASTIMES } from "./english.js";

const WHO = "(?:i|we|he|she|they|mum|mom|mam|mummy|dad|daddy|gran|nan|nana|(?:my|our|her|his) (?:\\w+ )?\\w+)";
const LITTLE = "(?:just|only|really|still|also|even|ever|always|actually|simply|honestly|so|much|dearly|most|mostly|mainly|all|do|does|did|would|d|to)";

// "I'd like to", "she wants to", "able to", "get back to", "so I can". What follows is what they want.
// "The foot wants to point at the wall" is not a wish.
const WANTS = long(new RegExp(`(?<!\\b(?:foot|leg|knee|hip|it|council|nhs|surgeon|doctor|hospital|consultant) )\\b(?:want|wants|wanted|wanting|wanna|hope|hopes|hoping|wish|wishes|longs? to|longing to|(?:would|id|hed|shed|wed|theyd) (?:${LITTLE} )*(?:like|love)(?: is)?|(?:like|likes|liked|love|loves|loved)(?= to )|(?:love|loves|loved)(?= \\w+ing\\b)|dream\\w* (?:of|about)|needs? to be|able to|(?:be|get|gets|getting|go|going) back (?=to |on |out |at |in |with |into |home)|miss|misses|missing|looking forward to|keen to|determined to|intends? to|intending to|desperate to|dying to|must (?=(?:be able to|make|bake|dance|sing|preach|teach|play|ride|feed|milk|plant|harvest|dig|pick|cook|carry|look after|get back to|go (?:to|in|into|up|out on) (?:the|my|our) (?!hospital|doctors?|surgeon|clinic|theatre|toilet|loo|bathroom|dentist|appointment|surgery)) ))(?:(?<=\\bmust )|\\b) ?(?:${LITTLE} )*(?=\\w)|\\b(?:so|that|if|wish|when|till|until) ${WHO} (?:${LITTLE} )*(?:can|could) (?:${LITTLE} )*(?!sit\\b)`, "g"));
// "He can't get on the boat any more." "They say I'm never to ride again."
const CANNOT = long(new RegExp(`\\b(?:(?:never|not) to(?= .*\\b(?:again|any ?more)\\b)|(?:ill|id|hed|shed|will|would|can|could|may) never(?= (?!(?:go|come) (?:back )?(?:there|near)|see |set foot|forg|forget).*\\bagain\\b)|cant|cannot|can not|couldnt|could not|canna|cannae|unable to|no longer|not able to|not manage to|struggle to|struggles to|struggling to|(?:have|has|having) (?:\\w+ )?(?:trouble|difficulty|difficulties|problems)(?: with| in)?(?= \\w+ing\\b)|(?:hard|difficult|painful|agony|murder|impossible|hurts|hurts me|hurts him|hurts her) to|stopped|given up|gave up|giving up|had to stop|had to give up) (?:${LITTLE} |now |anymore |hardly |barely )*`, "g"));

const NOT_TO_FETCH = "op|operation|surgery|surgeon|doctors?|gp|nurse|hospital|date|letter|results?|appointment|referral|knees?|hips?|joint|leg|weight|pain|swelling|infection|jab|injections?|stitches|staples|drip|tube|answers?|figures?|numbers?|truth|money|insurance|ball|all|green|go"; // "get the bins out" is a wish, "get the stitches out" none
const TO_CLIMB = "gates?|stiles?|styles?|walls?|fences?|hedges?|ditch|stream|brook|kerbs?|curbs?|steps?|doorstep|threshold|rocks?|logs?|bridge|hills?|dunes|hurdles?|barriers?|railings?|side|top|net"; // to get over a gate is a wish, to get over an operation none
// To know, to ask, to have it done: this is about the operation, the doctors and this page, and not about a life with a new joint.
// How somebody wants to feel, "like myself", names nothing that they would do.
const NO_WISH = long(new RegExp(`^(?:to )?(?:${LITTLE} )*(?:(?:(?:bend|straighten|move|lift|feel|raise|twist|turn|use|shift) (?:it|(?:my|the|his|her|that) (?:\\w+ )?(?:leg|knee|foot|hip|toes))|put (?:any |much |my |full |all my |that )?(?:weight|foot|leg)|feel(?! (?:the|my|his|her|a|an|some|sand|grass|snow|sun)\\b)|(?:shift|move) (?:him|her|them)|know|knows|ask|hear|find|understand|see (?:if|what|how|whether|why|any|that|the point|(?:a|an|the|my|our|her|his|another|some) (?:\\w+ )?(?:doctor|surgeon|gp|specialist|physio\\w*|consultant|nurse|one)|someone|somebody)|talk|speak|tell|say|think|thinking|believe|decide|choose|compare|check|discuss|read|remember|imagine|expect|avoid|be on (?:it|(?:a|the) (?:\\w+ )?list)|wait|waiting|afford|pay|book|cancel|complain|apologi\\w*|thank|die|dying|lose|risk|fail|end up|trust|blame|fault|help|stop|start|begin|try|sell|buy|retire|rest|relax|bother|bothered|worry|hang|manage(?! (?:my|the|her|his|our|a|to|without)\\b)|cope|(?:continue|carry on|go on)(?! (?:a|an|the|my|our|holiday|with (?:the|my|our)|to \\w+|(?!hurting|suffering|limping|hobbling|(?:being|living) (?:in|like))\\w+ing)\\b)|keep (?:going|calm|quiet|it (?:short|simple|brief|clean|dry))|run (?:out of|late|low|short|it|this|that|by|(?:a|the|my) (?:temperature|fever|risk|numbers?|figures?|tests?|sums?|search))|go through|go ahead|go private|go under|go wrong|recommend|advise|explain|answer|use this|sign|write|type|spell|prepare|plan|understand|stress|put (?:it|this|her|him|them|me|up|off|my)|leave it|have (?:it|this|that|an?|the|my|her|his|to|one|both|another|surgery|operations?|had|any|no|been|time)|get (?:it|this|that|them|one|both|rid|an?|the(?! (?:(?!(?:${NOT_TO_FETCH})\\b)\\w+ ){1,6}(?:open|out|in|up|down)\\b)|through|over(?! (?:\\w+ ){0,3}(?:${TO_CLIMB})\\b)|any|some|(?:his|her|my)(?! (?:legs?|foot) (?:over|across|onto|into|in|up)\\b)|him|me|to (?:the bottom|grips|see|speak|talk|know|sleep)|used|better|worse|old|older|fat|fatter|thin|thinner|heavier|weaker|stiff|stiffer|ill|sick|tired|bored|lost|confused|depressed|frustrated|angry|upset|scared|dizzy|infected|nowhere|fixed|done|sorted|hold|well|help|answers?|information|out of it|on with it|a move|in to see|back in)|take (?:it|this|that|them|any|more|another|much|part in a (?:trial|study)|(?:(?:a|the|my|these|those|more|fewer|less) )?(?:tablets?|pills?|painkillers?|medicines?|medication|morphine|chances?|risks?))|be (?:dead|old|older|scared|afraid|frightened|terrified|nervous|anxious|worried|ill|sick|tired|depressed|lonely|bored|blind|deaf|fat|overweight|obese|diabetic|disabled|stiff|sore|swollen|dizzy|confused|angry|upset|desperate|dependent|reliant|housebound|rich|richer|famous|tall|taller|loved|a (?:millionaire|star)|in (?:hospital|pain|agony|bed|plaster|the way|a (?:wheelchair|home))|a (?:burden|nuisance|bother|pain|guinea pig)|on (?:the list|tablets|painkillers|morphine)|operated|put|told|seen|sure|rude|honest|quick|brief|nice|kind|gentle|polite|precise|specific|serious|patient|doing|done|fair|clear|careful|able|the one|cut|knocked|asleep|right|true|bothered|warned|given|sent|left|told|here|asked|too|so|very|fobbed|well|over|out of (?:action|it)|laid up)|make (?:it|sure|a decision|up|my mind|sense|him|her|me|things|matters|an appointment|the (?:right|wrong)|head|out)|give (?:it|up|this|me|him|her|them|an?)|work (?:out|it)|do (?:it|this|that|them|anything|nothing|something|everything|much|more|less|the (?:right|wrong)|without|one|both|about)|see(?! (?:the (?:world|sea|mountains|countryside|sights|northern lights|pyramids)|(?:my|our) (?:\\w+ )?(?:family|sisters?|brothers?|sons?|daughters?|parents|mother|mum|mam|mom|dad|father|friends?|mates|grand\\w+|kids|children|cousins?|aunt|uncle)(?! (?:as|because|suffer|like this)\\b))\\b)|look(?! after\\b)|let|sue|wrap|stay (?:in (?:the |a )?(?:hospital|bed|ward)|overnight|here|there|awake|asleep|away|off|put|over|the (?:night|same)|long|safe|calm|positive|tuned|\\w+ (?:nights?|days?|weeks?))|stand (?:him|her|it|this|that|being|how|when|people|hearing|the (?:thought|idea|\\w+ing))|get there|go for|both (?:knees?|hips?|legs|sides|of them|at once|together|done)|fix(?:ed|ing)?$|(?:go|come|be|do|get|sit|stay|leave)$|bear|face|sleep on it|change (?:my mind|surgeons?|hospitals?|doctors?|gp)|operate|have|want|need|like|and|or|but|because|so|for (?:the best|now|ever)|not|no|never|yet|since|from|when|where|than|as|in|on|at|of|by|is|it|its|this|that|these|those|you|your|a|an|the|my|her|his|our|their|me|him|them|us|\\w+ly)\\b|(?:again|any ?more|at all)?$)`));
// After "I miss", "back to" and "I'd love" a thing will do as well as something they do: "I miss the choir".
const A_THING = /^(?:my|the|our|a|an|his|her|their|being|going|having|getting) (?!(?:operation|op|surgery|knee|hip|joint|replacement|doctor|surgeon|hospital|appointment|point|date|call|letter|results?|scan|x ?ray|injection|time|old|other|second|chance|same|idea|thought|way|life)\b)\w+/;

// The box asks what they want to be able to do again. Whoever begins with such a word answers that.
const DOES = "get|gets|go|work|weed|hike|stroll|potter|be|have|play|ride|carry|hold|make|see|sit|take|keep|put|pick|climb|step|reach|bend|cook|bake|mow|shovel|rake|dig|plant|pop|pull|push|run|sing|serve|wear|tie|cut|clean|fish|sail|row|paddle|throw|kick|jump|hop|spin|twirl|chase|follow|feed|shear|milk|paint|fix|build|visit|travel|tour|explore|attend|join|lead|teach|coach|finish|enjoy|feel|lie|turn|roll|cuddle|shoot|bowl|curl|camp|do|walk|stand|crawl|squat|lift|drive|dance|swim|sleep|kneel|trek|wander|wade|queue|look after|catch|meet|perform|preach|drum|march|fly|cycle|garden|decorate|sew|sweep|mop|scrub|hang(?! on)|load|unload|drag|haul|chop|hammer|lay|deliver|lamb|herd|hunt|stalk|skip|race|train|compete|referee|umpire|golf|busk|conduct|nurse|babysit|mind|collect|fetch|move|return|share|surf|ski|skate|stay|transfer|dress up";
// "Getting out of the sea", "playing with the grandkids".
const DOING = "getting|going|being|playing|riding|carrying|holding|making|sitting|taking|keeping|putting|picking|climbing|stepping|reaching|bending|cooking|baking|digging|planting|pushing|pulling|running|singing|serving|wearing|tying|fishing|sailing|rowing|throwing|kicking|jumping|hopping|spinning|chasing|following|feeding|painting|fixing|building|visiting|travelling|traveling|joining|leading|teaching|coaching|rolling|cuddling|shooting|bowling|camping|doing|crawling|squatting|queuing|queueing|marching|chopping|having|hanging out|messing about|kneeling|walking|standing|dancing|swimming|sleeping|driving|flying|cycling";
const BARE = long(new RegExp(`^(?:(?:to|not|just|oh|and|then|please|also|maybe|simply) )*(?:${DOES}|${DOING})\\b(?! (?:i|you|we|they|he|she|comes|came|is|was|has|says|said|people|patients|it (?:hurt|work|take|get|help)|the (?:operation|op|surgery|pain|knee|hip|figures|numbers)|honest|me|us|knows|well soon|real|lost|(?:back|on|away|ahead|again)$|this (?:for|on)|up on(?! (?:the|a|my|our) )|here|on with it|this over|any\\w*|to know|to see (?:a|the|my) (?:doctor|gp|surgeon|specialist))\\b)(?= \\w| *$)`));

// What comes nearest to what they would do. The first that fits counts.
const NEAREST = [
  [/\b(?:toilet|loo|lavatory|bathroom|restroom)\b/, ["stand", "wash"]],
  [/\btransfer\b/, ["stand", "transport"]],
  [/(?<!\bby )\bmyself\b|\b(?:normal|human|burd[eo]n|independen\w*|dependent|(?:rely\w*|depend\w*|lean\w*) on|not need|freedom|useful|use|burden|my old self|old me|alive|happy|enjoy|life|own (?:home|house|flat|place))\b/, ["better", "work"]],
  [/\b(?:squat|cross legged|sit|sitting|bend|crouch|crawl|floor|ground|oven|freezer|(?:bottom|low|lower) (?:\w+ )?(?:drawers?|cupboards?|shel(?:f|ves)))\b/, { knee: ["kneel", "stand"], hip: ["stand", "socks"] }],
  [/\b(?:lift|carry|hold|push|pull|manage|look after|mind|babysit|nurse|haul|load|drag|cook|bake|clean|mow|dig|chop|paint|build|fix|teach|milk|serve|help)\b/, ["work", "stand"]],
  [/\b(?:swing|leg over|jump|spin|kick|throw|football|play|match|agility|race|run|hoops|skip|hop)\b/, ["walk", "giveway"]],
  [/\b(?:boat|bike|scooter|cab|van|lorry|truck|tractor|coach|train|trip|travel|cruise|abroad|visit|see|holiday|home|cottage|village|town|city|get to|go to|get on|get into|get in|board|truck)\b/, ["transport", "walk"]],
  [/\b(?:gate|stile|wall|fence|ladder|steps?|climb|hill|mountain|roof|loft)\b/, ["stairs", "walk"]],
  [/\b(?:bees|pigeons|hens|chickens|ducks|goats|sheep|cows|cattle|pigs|milking|shed|workshop|chores|diy|duties|behind the bar|desk|offshore)\b/, ["work", "stand"]],
  [/\bmyself\b/, ["better", "work"]], // "by myself" says how, and what they would do counts first
];
const ELSE = ["walk", "stand"];

// "Get the husband back milking", "I want him back in the pit", "one more time", "I don't want to be a burden".
const MORE_WAYS = long(/^(?:to )?(?:just )?(?:live|living) (?:independently|in my own (?:home|house|flat|place))\b|\bget (?:(?!(?:call|reply|answer|letter|results?|money)\b)\w+ ){1,3}?back \w{3,}ing\b|\b(?:want|wants|like|love) (?:\w+ ){1,3}back\b(?! (?:pain|surgery|operation|problems?)\b)(?<! life back)|\b(?:one (?:more|last) time|once more)\b|\b(?:have not|havent|has not|hasnt) (?:gone|been) (?:home|there|out|away|abroad)\b(?! (?:to|in|into) (?:the )?(?:hospital|theatre|doctor))|\bnot (?:\w+ ){0,3}be (?:a |such a )?burd[eo]n\b/);
// An appointment, a letter, a price: business with the hospital or with this page. And what others want from them.
const BUSINESS = /\b(?:appointments?|appt|referral|waiting list|website|web site|leaflets?|refund|insurance|second opinion|phone (?:me|call|number)|nobody|no one)\b|\b(?:wants?|wanted) (?:\w+ ){0,5}?(?:off|from) (?:me|us)\b/;
// "I wish I'd never had it done", "I wish I'd had it done sooner": how it went, and nothing they would do.
const LOOKS_BACK = /\bwish(?:es|ed)? (?:that )?(?:i|he|she|they|we|you)(?:d| had|dnt| hadnt)? (?:(?:never|not|had) )*(?:had|bothered|gone (?:for|through|ahead|in)|let|agreed|listened|waited|signed)\b/;
// "I'm scared the anaesthetic will muddle her": what the operation may do to them. That it might stop them dancing is a wish.
const FEARS = /\ban(?:a|)esthetic\w*\b|\b(?:scared|afraid|frightened|worried|terrified|nervous) (?:that )?(?:the (?:operation|op|surgery|hospital|drugs|tablets|medicine)|this|they) (?:will|would|might|could|may) (?!stop)/;
// "No, the dancing. Hated the dancing", "I keep going over it at night", "What she wants I will ask her", "The taxi can't get in that far".
const NOT_WANTED = long(/\b(?:taxi|bus|train|cab|ambulance|car|van|lift) (?:cant|cannot|wont|doesnt)\b|\bhated (?:the|doing|every|that)\b|^(?:no|not) the \w+|\bpretend\w* \b|\b(?:never|not|wont) (?:\w+ )?be (?:\w+ )?\d\d again\b|\bgoing over (?:it|this|that|things)\b|\bwhat (?:i|he|she|they) (?:wants?|would like) to do(?: again)?(?: (?:i|he|she|we) (?:will|dont|cant|havent)\b|$)/);

// Many answer with a thing or a doing, and no more: "bouldering", "my bees", "back behind the bar". That counts where a
// short message says nothing else. What hurts, what they wait for and what is wrong with this page are no answers.
const NO_DOING = "nothing|anything|something|everything|morning|evening|during|ceiling|building|clothing|wedding|spring|string|darling|sibling|pudding|meaning|ranking|rating|according|regarding|concerning|boring|amazing|interesting|annoying|confusing|misleading|shocking|disgusting|loading|feeling|wondering|thinking|looking|asking|testing|checking|trying|considering|waiting|hoping|worrying|dreading|wanting|needing|missing|wishing|knowing|hearing|seeing|saying|telling|talking|speaking|writing|typing|reading|googling|browsing|comparing|choosing|deciding|booking|paying|parking|living|caring|nearing|approaching|turning|losing|gaining|stopping|quitting|smoking|drinking|eating|fasting|breathing|coughing|sneezing|snoring|vomiting|bleeding|bruising|swelling|itching|peeling|healing|recovering|resting|relaxing|exercising|dressing|icing|hurting|aching|suffering|struggling|burning|throbbing|stinging|tingling|stabbing|clicking|grinding|cracking|crunching|popping|locking|buckling|giving|slipping|falling|failing|ageing|limping|bearing|operating|nursing|finding|thanking|beijing|understanding|managing|coping|explaining|remembering|accepting|persuading|dying|crying|moaning|groaning|complaining|grumbling|whining|whinging|grieving|mourning|screaming|shouting|swearing|arguing|begging|cheating|choking|chewing|collapsing|deteriorating|declining|worsening|stiffening|creaking|leaking|dragging|shuffling|stumbling|tripping|fainting|shaking|shivering|trembling|sweating|wincing|numbing|yawning|sighing|dreaming|guessing|hating|panicking|existing|surviving|functioning|retiring|relocating|downsizing|divorcing|claiming|appealing|suing|refusing|pretending|kidding|joking|hiding|killing|poisoning|embarrassing|humiliating|mortifying|troubling|warning|judging|correcting|covering|consenting|consulting|including|observing|ordering|pending|sorting|spending|starting|letting|showing|facing|filling|scrolling|texting|streaming|heating|kettering|resurfacing|replacing|removing|willing|permitting|promising|offering|resorting|wetting|knocking|stealing|thanksgiving";
const THINGS = "(?:date|girls|boys|lads|quiz|bingo|poker|games?|curry|pub|film|movie|dance|stag|hen) nights?|nights? (?:out|fishing|at the|away|in a|under the)|piano|organ|drums?|guitars?|violin|cello|fiddle|accordion|bagpipes|trumpet|gigs?|theatre|theater|museums?|galler(?:y|ies)|zoo|pubs?|cafes?|markets?|races|bees|pigeons|birds?|hens|chickens|ducks|goats|sheep|cows|cattle|pigs|donkeys?|pon(?:y|ies)|drawers?|cupboards?|shel(?:f|ves)|oven|freezer|attic|shed|greenhouse|workshop|tractor|saddle|pedals?|stiles?|canal|river|lake|sea|seaside|woods|forest|moors?|dales|coast|cliffs?|pier|prom|promenade|chores|diy|jigsaws?|crossfit|squats|leg day|spin class(?:es)?|kickabouts?|duties|independence|freedom|mobility|fitness";
const ALONE = `${PASTIMES}|park|beach|church|mosque|temple|chapel|boats?|dogs?|horses?|bikes?|ballet|photography|pottery|archery|weights|bridge|part(?:y|ies)`; // only with nothing else: "tripped over the dog"
const NO_ANSWER = long(/\b(?:hello|hi|thanks|sick of|tired of|fed up|driving me|i|im|ive|id|ill|he|hes|she|shes|we|weve|they|theyre|you|youre|it|its|is|are|was|were|be|has|have|had|do|does|did|got|gets|said|says|told|went|goes|sells?|sold|lives?|works?|owns?|buys?|bought|comes?|came|takes|took|gives|gave|keeps|kept|makes|made|plays|played|likes?|loves?|cant|cannot|couldnt|dont|doesnt|didnt|wont|isnt|arent|wasnt|hasnt|havent|might|no|not|never|too|what|why|how|when|who|which|knees?|hips?|legs?(?! day)|calf|foot|joints?|bones?|pains?|aches?|sore|problems?|op|operations?|surgery|surgeons?|doctors?|gp|nurses?|consultant|hospital|theatre list|clinic|ward|appointments?|list|letter|scan|results?|injections?|tablets?|pills?|painkillers?|crutches|wheelchair|replacements?|infections?|risks?|recovery|physio\w*|rehab|exercises?|weight|injur\w+|accident|crash|retired|aged|wom[ae]n|m[ae]n|male|female|website|(?:this|the|your|web) site|page|question|square one|the day|the start|struggl\w*|suffer\w*|dying|dead|cancer|january|february|april|june|july|august|september|october|november|december|week|weeks|months?|years?|\d{4})\b/);
const A_DOING = long(new RegExp(`^(?:\\w+ ){0,2}?(?!(?:${NO_DOING})\\b)\\w{3,}ing\\b`)), A_THING_ALONE = long(new RegExp(`\\b(?:${THINGS})\\b|^(?:(?:my|the|our|a|some|to|at|in|on|with|play|do|and) ){0,3}(?:${ALONE})(?: again| with (?:my|the|our) \\w+)?$|^(?:right )?back (?:to|on|at|in|behind|into|onto|out|up|offshore|outdoors)\\b`));
// Whoever misses their husband or their mum names no goal.
const MISSES_SOMEBODY = long(/\bmiss(?:es|ing)? (?:(?:my|his|her|our|their) )?(?:\w+ )?(?:him|her|them|you|husband|wife|partner|mum|mam|mom|mummy|mother|dad|daddy|father|parents|sister|brother|twin|son|daughter|nan|gran|grandad)(?: (?:so|very|much|dearly|terribly|badly|still|too|a lot|every day|every night|now|and|in \w+|who (?:\w+ )*\w+))*$/);
// "62F, left hip. Rides horses."
const A_HABIT = /^(?:(?:still|also|now) )?(?:rides|swims|dances|sings|cycles|climbs|gardens|bowls|golfs|hikes|skis|fishes|sails|rows|knits|paints|bakes|coaches|teaches|(?:loves|enjoys|misses|plays) (?!(?:up|it|the idea|to|him|them|me|us|you|nothing|life|people|company|her$)\b)\w+)\b/;
const isAThing = (clause) => (A_HABIT.test(clause) && !MISSES_SOMEBODY.test(clause)) || (((A_DOING.test(clause) && !NO_WISH.test(inShort(clause))) || A_THING_ALONE.test(clause)) && !NO_ANSWER.test(clause));

// "Getting over the stile is hard", "it's putting the bins out that's the problem".
const CALLED_HARD = "(?:hard|harder|hardest|difficult|tricky|awkward|impossible|painful|agony|murder|torture|hell|problem|worst|struggle|nightmare|trial|challenge|out of the question|beyond me)";
const IS_HARD = long(new RegExp(`\\b((?!(?:${NO_DOING}|watching)\\b)\\w{2,}ing\\b(?: (?!(?:is|are|was|s|thats)\\b)\\w+){0,6}) (?:is|are|s|thats|gets|has (?:become|got)) (?:(?:so|very|too|really|quite|just|getting|nearly|almost|now|absolute|pure|bit|a|the) )*${CALLED_HARD}\\b`)), HARD = new RegExp(`\\b${CALLED_HARD}\\b`);

// "Getting it done" is "get it done", for NO_WISH.
const inShort = (clause) => clause.replace(/(?<!\bkeep )\b(gett|putt|runn|go|do|be|hav|tak|mak)ing\b/, (_, stem) => ({ gett: "get", putt: "put", runn: "run", hav: "have", tak: "take", mak: "make" })[stem] ?? stem);
// "Not be dependent on my kids", "not rely on my daughter", "not think about every step", "stop being a burden".
const NOT_ANY_MORE = long(/^(?:(?:to|just|simply|please|and|or) )*(?:not|never|stop|no longer) (?:(?:to )?(?:be|being|feel|feeling) (?:so |such |this |always )?(?:a burd[eo]n|dependent|reliant|tied|stuck|housebound|shut|trapped|left (?:behind|out)|last|slow|slower|the (?:slow|last|slowest) one)|(?:to )?(?:(?:rely|relying|depend|depending|lean|leaning) on|(?:need|needing) (?:any )?(?:help|my \w+ (?:to|for)|(?:some|any)(?:one|body))|(?:think|thinking|worry|worrying) about (?:every|each|where|whether|the next|how far)|(?:have|having|need|needing) to (?:ask|hold|plan|think|rely|depend|sit|stop|choose|count|lean|crawl|be (?:helped|carried|lifted|driven)|go (?:up|down)))|(?:planning|counting|asking) )/);
const NOT_NOW = /^(?:\w+ )?(?:not|no longer) \w+ing\b/; // "81, not needing any help" is how it is
const NOTHING = /^(?:(?:to|be|able|a|an|the|my) ?)*$/; // "I want to", and what followed was only said in passing
const rest = (find, clause) => [...clause.matchAll(find)].map(({ index, 0: found }) => ({ found, after: clause.slice(index + found.length).trim() }));

/** "Run a shop" and "run the youth club" are work, and no running. */
export const RUNS = "(?:run|runs|running) (?:a|an|the|my|our|his|her|this|that) (?:\\w+ ){0,2}?(?:shops?|business|bakery|pub|bar|cafe|restaurant|salon|farm|company|firm|club|hotel|guest ?house|b and b|school|nursery|garage|workshop|stall|studio|surgery|home|household|office|charity|groups?|courses?|class|classes|meetings?)\\b(?! (?:race|run|marathon|relay|\\d+ ?k)\\b)";
// "I play golf with my friends", and not a word more. Whoever answers the box like that tells what they don't want to lose.
// "I sleep in the chair", "I take the bus" and "I have two cats" answer nothing.
const THEY_DO = long(new RegExp(`^(?:i|we) (?:(?:still|also|often|always|mostly|usually|sometimes|just|only|like to|love to) )?(?!${RUNS})(?=(?:${[
  "play|ride|climb|kneel|pray|garden|dig|weed|mow|plant|cook|bake|run|jog|sing|fish|sail|row|paddle|surf|skate|ski|build|paint|lead|teach|coach|preach|volunteer|walk|hike|trek|wander|dance|swim|cycle|golf|bowl|sew|milk|shear",
  "look after|care for|work (?:in|on) (?:my|our|the) (?:\\w+ )?(?:garden|allotment|farm)",
  "go (?:\\w+ing|to (?:the |my |our )?(?:\\w+ )?(?:pub|club|church|chapel|mass|temple|mosque|gurdwara|synagogue|match|games?|gym|pool|choir|bingo|allotment|theatre|cinema|football|races))",
].join("|")})\\b)`));
const FEW = 12, isShort = (message) => message.length < 10 * FEW && message.split(" ").length <= FEW; // words

/** Whether somebody answers with everything, and no more: "everything, really". */
export const isEverything = (message) => /^(?:to )?(?:(?:be able to|do|just|simply|absolutely|nearly|almost|literally|well|oh) )*everything(?: (?:really|please|honestly|i suppose|i guess))*$/.test(message);

/** What a message says that is nothing but such an answer, or null: "play golf with my friends". */
export const answerIn = (message) => (isShort(message) && THEY_DO.test(message) ? message.replace(THEY_DO, "") : null);

// "Do a cartwheel" and "do the housework" name a doing, and "do the stitches hurt" asks.
const SEVERAL = "(?:\\w+[^s\\W]s|people|children|feet|teeth|men|women)", AFTER_IT = "(?:again|up|in|on|at|for|with|without|by|before|after|from|to|and|or|every|each|myself|alone|properly|like|round|around|now|this|next|only|mainly|mostly|really|please|first|too|as|instead)";
const DO_A = new RegExp(`^(?:to )?(?:just )?do (?:an?|(?:the|my|our|some|all)(?!(?: \\w+)*? ${SEVERAL}(?! ${AFTER_IT}\\b) \\w)) (?!(?:operation|op|surgery|knees?|hips?|other|right|wrong|same|exercises?|physio\\w*|research|maths?|tests?|trial|study|job|things?|one)\\b)\\w+`);
/** Whether a folded sentence that begins like a question names a doing: "do the housework". */
export const isADoing = (sentence) => DO_A.test(sentence);

const DOES_WITHOUT = /^(?:to )?(?:no more|(?:be |do |walk )?without|not (?:need|use)|bin|chuck|ditch|dump|burn|throw away|get rid of)\b(?!.* (?:when|how)$)/;
/** Whether a folded text wants to be rid of something: "no more crutches". */
export const doesWithout = (text) => DOES_WITHOUT.test(text);

const SAYING = /^(?:just |its |take it )?(?:one (?:step|day) at a time|step by step)$/;
export const isASaying = (text) => SAYING.test(text);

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
  if (MISSES_SOMEBODY.test(clause)) return null;
  const wanted = MORE_WAYS.test(clause) || (NOT_ANY_MORE.test(clause) && (isAnswer || !NOT_NOW.test(clause))) || rest(WANTS, clause).some(({ found, after }) => (!NOTHING.test(after) && !NO_WISH.test(after)) || (/\b(?:miss|misses|missing|back|love|like|want|wants) /.test(found) && A_THING.test(after)));
  const missed = !wanted && rest(CANNOT, clause).some(({ after }) => !NOTHING.test(after) && !NO_WISH.test(after));
  if (!wanted && !missed && !(isAnswer && BARE.test(clause) && (DO_A.test(clause) || !NO_WISH.test(inShort(clause))))) return null;
  return nearestTo(clause, joint);
}

/** The same for a clause that counts only where the message says nothing else: "my bees", "getting over the stile is a nightmare". */
export function nearestAtLeast(clause, joint, message) {
  const [, isHard] = HARD.test(clause) ? IS_HARD.exec(clause) ?? [] : [];
  if (!(isHard ? !NO_WISH.test(inShort(isHard)) : isShort(message) && isAThing(clause)) || BUSINESS.test(clause)) return null;
  return nearestTo(clause, joint);
}

function nearestTo(clause, joint) {
  const [, closest] = NEAREST.find(([find]) => find.test(clause)) ?? [null, ELSE];
  return Array.isArray(closest) ? closest : closest[joint];
}
