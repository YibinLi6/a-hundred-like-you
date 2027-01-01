// Whether a sentence asks something, without any AI. The question mark tells it best, but many who type leave
// it out: "cuanto tiempo tarda", "wann darf ich baden", "多久能开车". So here are the words that open a
// question in ten languages, as folded text has them. A few sound the same in a remark, such as "cuando ando
// mucho" and "cuando puedo andar", so those stand here with the word that comes after them.

import { languageOf, languagesOf } from "./language.js";
import { HAN, long } from "./phrases.js";
import { clauses, fold } from "./quotes.js";

const HAS_ITS_MARK = /[?？؟]\s*$/;
const BEGINS =
  /^\s*(?:what|whats|how|which|who|whos|whose|where|when(?! (?:i|we|she|he|they|it|my|her|his|the|mum|mom|dad)\b)|why|can|could|may|must|is|are|was|were|am(?= (?:i|we)\b)|does|do|did|has|have|will|would|should|tell|show|find|explain|any (?=.* (?:in|for|to|with|if)\b)|any(?:one|body)(?= (?:else|know|knows|here|had|got|have|tried|find|found)\b))\b/i;
// "What I can't do is kneel" tells, and "what can I do" asks. So do "what I want to know is", "what matters most" and "what I can eat".
const TELLS_WHAT = long(
  /^(?:(?:and|but|so|because) )?(?:(?:what|where|when|how|why) (?:(?:really|mostly|mainly|most) )?(?:i|im|ive|id|we|he|hes|she|shes)(?! (?:can|could|should|must|may|will) (?!.*\b(?:is|was)\b))|what (?:(?:really|mostly|mainly|most) )?(?:matters|counts|bothers|worries|scares|frightens|terrifies|upsets|annoys|saddens|hurts|kills|gets|keeps|stops|beats|defeats)(?= (?:\w+ ){0,5}is\b)) (?!.*\b(?:know|ask|asking|wonder\w*|understand|hear|find out|work out|figure out|sure|told|tell)\b)/,
);
// Many who type leave out who it is about: "Can't kneel any more", "Was a nurse for 30 years", "Find it hard to get up".
const LEAVES_OUT_WHO = long(
  /^(?:(?:and|but|so) )?(?:cant (?!(?:i|we|you|he|she|it|they|the|a|my|people)\b)|(?:can|could) (?:(?:still|just|only|barely|hardly|usually|sometimes|also|even|now) )*(?:kneel|walk|climb|do|get|go|manage|sit|stand|sleep|bend|drive|swim|run|dance|cycle|play|reach|lift|feel|see|not|no longer)\b|(?:was|were) (?:an?|told|always|never|in|at|on|once|so|very|really|quite|diagnosed|offered|supposed|hoping|due|going) |(?:would|could|should) (?:love|like|give|dearly|really|just|rather|prefer|also|still)\b|(?:have|has) (?:an?|to|no|not|never|always|been|had|got|two|three|sex|lunch|dinner|tea|my|fun|friends) |did (?:an?|some|not|with|it|that|them|\d+) |(?:did|do|does|was|is|has|had|can|could|would|will)$|do (?:all (?!people|patients)|everything|things|(?:my|her|his|our|their) own|miss|love|like|enjoy|feel|struggle|still|not|get) |(?:is|are) (?:getting|still|now|very|so|just|not|bone) |will (?:be|have|not|never|probably|try|keep) |should (?:be|have|get|hear) |must (?:admit|say|be|confess) |may (?:be|have|well|sound) |find (?:it|that|my|i|the \w+|\w+ing) |any (?:longer|further) |which (?:is (?:an?|why|how|what|where|when|not|so|very|really)|means|meant|makes|made|i|we|he|she|they|my)\b)/,
);

// A question that begins with "can" or "have" names who or what it is about right after that: "Can I swim", "Does physio help".
// Without that and without a mark it tells, whatever the verb is: "Could stroll about for hours", "Have just come home".
const HELPER =
  "can|could|may|must|might|is|are|was|were|does (?=all|everything|nothing|not|loads|lots)|do|did|has|have|will|would|should";
const ABOUT_WHOM =
  "i|we|you|he|she|it|they|me|this|that|these|those|there|the|an?|my|our|your|his|her|their|its|mum|mummy|mam|mom|dad|gran|nan|\\w+ing|(?:any|some|every|no)(?:body|one|thing(?! wrong))|every|each|all|both|most|many|more|some|any|other|others|old|older|young|two|people|folks?|patients?|men|women|surgeons?|doctors?|nurses?|gps?|hospitals?|nhs|physio\\w*|exercises?|pain|painkillers?|tablets?|medicines?|drugs|injections?|jabs?|ice|heat|stairs|steps|crutches|sticks?|aids|stockings?|scars?|wounds?|stitches|clips|staples|knees?|hips?|legs?|joints?|replacements?|implants?|operations?|surgery|anaesthetics?|anesthetics?|infections?|clots?|weight|age|sex|sleep|insurance|carers?|grants?|taxis?|buses|trains|planes|flights?|metal|airports?|scanners?|alcohol|wine|food|vitamins?|yoga|pilates|golf|tennis|smoking|x ?rays?|results?|things|robots?|cement|follow ?ups?|check ?ups?";
const NAMES_NOBODY = new RegExp(`^(?:(?:and|but|so) )?(?:${HELPER}) ?(?<= )(?!(?:${ABOUT_WHOM})\\b)`);
// "Can Margaret say more", but not "CAN WALK"
const NAMES_SOMEBODY = /^\s*(?:[Aa]nd |[Bb]ut |[Ss]o )?\p{L}+ \p{Lu}\p{Ll}/u;
// "I want to go back to work, do the stairs": there "do" is what they want to do. "Do my tablets matter" asks.
const DO_IT =
  /^(?:(?:and|but|so) )?(?:do|have) (?:the|my|our|his|her|an?|some) (?!.*\b(?:help|work|matter|stop|need|have|count|hurt|make|get|affect|cause|last|been|gone)\b)/;

// "It still puffs up, is that normal"
const AFTER_A_COMMA =
  /[,;:]\s+(?:and |but |so |then )?(?:(?:what|how|why)\b|when (?:can|could|will|do|am) (?:i|we|he|she) (?:\w+ ){0,2}(?:back|work)\b|(?:can|could|should|do|does|will|would|is|are|am|may|must) (?:i|we|she|he|they|it|you|this|that|the|there|my)\b)/i;
// "I'm only 48, won't it wear out". But "it's hard, isn't it" and "don't you worry" ask nothing.
const NOT_AFTER_A_COMMA =
  /[,;:]\s+(?:and |but |so |then )?(?:(?:won|isn|aren|doesn|didn|can|couldn|wouldn|shouldn|hasn|haven|wasn)['’]?t (?:i|we|she|he|they|it|you|this|that|the|there|my)|don['’]?t (?:i|we|they)) \w/i;
// "Front crawl ok", "a numb patch beside the scar, normal": a verdict at the end asks for one, but not "I'm ok" and
// "back to normal", nor a mere "OK." Whoever forgot something asks what to do.
const WANTS_A_VERDICT =
  /(?<!^\s*)(?<!\b(?:i|i['’]?m|it['’]?s|that['’]?s|am|is|are|was|were|be|being|been|feel|feels|feeling|felt|look|looks|to|not|all|quite|perfectly|now|doing|going|than|as|more|less|the|a|my) )\b(?:normal|ok|okay|allowed|safe|worth it|possible|anything to worry about|too (?:soon|early|late|much))\s*[.!]?\s*$/i;
const FORGOT = /^\s*(?:i |i['’]ve |ive )?(?:forgot|forgotten|missed) (?:my|a|an|the|to take)\b/i;
// "Dad is up every night since the operation, help"
const CRIES_FOR_HELP = /[,.;:!]\s*(?:please |pls )?help(?: me| us| please| pls)*\s*[.!]*\s*$/i;
// "Physio or exercises at home, which is better" and "I always forget which foot goes first"
const CHOOSES =
  /, which (?:(?:is|are) (?:better|best|safer|right|worse)|one|of|leg|foot|side|way)\b|\b(?:muddled|confused|mixed up|forget|forgotten|forgot|remember|unsure|not sure|no idea|don['’]?t know|wonder|wondering)(?: about)? (?:when|how|who|which|where|why|what(?! (?:to do|else)\b)|if|whether) \w/i;
// "Still struggling, can I get more physio" and "I don't know when I may drive". But "my wife does the shopping" tells.
const WHO_DOES =
  "i|we|you|they|he|she|it|that|who|people|to|cant|never|still|always|wife|husband|partner|mum|mom|dad|mother|father|daughter|son|sister|brother|friend|neighbou?r|carer|cleaner";
const INSIDE = new RegExp(
  `\\b(?:can|could|should|(?<!\\b(?:${WHO_DOES}) )(?:do|does)|will|would|is|are|what|(?:know|wonder|wondering|tell|say|ask|sure|idea|about|out|and|or) when|how|who|which|where|why) (?:i|we|she|he|they|it|you|this|that|the|there|to)\\b`,
);
// "The problem is that I want to kneel", "The house is the hardest part" and "My dream is to walk again" tell, and what stands
// behind that may still ask.
const SAYS_WHAT_IT_IS =
  /^(?:(?:and|but|so|because) )?(?:the|my|our|his|her|their) (?:\w+ ){1,3}(?:is|are) (?:the|to|that (?=(?:i|im|ive|we|he|she|they|it|my|our|the)\b))/;
// "I'm a baker, back on the job when": a question word at the end asks, but not in "I don't remember when"
const ENDS_WITH_WHEN =
  /\w\s+\w+\s+(?<!\b(?:know|knows|knew|sure|say|says|said|tell|told|remember|forgot|forget|since|idea)\s+)when\s*[.!]?\s*$/i;
const asksInside = (text) => !TELLS_WHAT.test(text) && INSIDE.test(text.replace(SAYS_WHAT_IT_IS, ""));

// inside counts anywhere in a sentence, and first only where one of its clauses begins. With a full stop behind it, one that
// begins with a duty tells: "Tengo que conducir todos los días." What `tells` finds, and the clause behind it, are no beginning
// of a question: "Was ich vermisse, ist das Knien." What `last` finds counts in the last clause only, because there it is most
// likely asked: "Je reprends quand le boulot" has its "when" in the middle, and many put it at the end.
const OTHERS = {
  es: {
    inside:
      /\b(?<!\b(?:en|unos|unas) )cuant[oa]s?\b(?! antes| mas)|\bcuando (?:me |se |nos |la |lo |le |te )?(?:puedo|puede|pueden|podre|podra|podria|podriamos|podremos|podemos|voy a|vamos a|va a|van a|debo|debe|deberia|tengo que|hay que|toca|empiezo|empezare|estare|sera|volvere|vuelvo a)\b|\bcomo (?:me |se |lo |la |le |nos )?(?:puedo|puede|hago|hacer|debo|evito|evitar|cuido|cuidar|subo|bajo|lavo|pongo|ducho|visto|siento|levanto|acuesto|preparo|sabe|saber|se|es de|funciona)\b|(?<!\blo )\bque (?:puedo|podria|debo|deberia|tengo que|hay que|se puede|pasa|pasara|pasaria|hago|hacemos|necesito|necesitare|ejercicios?|sillas?|movimientos|ropa|hace falta|me llevo|es mejor)\b|\bsab(?:e|en|eis) si\b|\bno (?:se|sabemos|tengo claro|estoy segur[ao]) (?:de )?(?:si|que|cual|cuando|cuanto|como|quien|donde)\b|\bpreguntan? (?:si|cuando|cuanto|como)\b|\b(?:quiero|quisiera|querria|queria|gustaria|necesito) saber\b|\bme pregunto\b/,
    first:
      /^(?:(?:a |de |con |en |hasta |desde )?que (?!me\b|se\b|no\b|la\b|el\b)|(?:a |de |con |para )?(?:cual|cuales|quien|quienes)\b|donde\b|adonde\b|por que\b|(?:me |se |nos |le |la |lo |te )?(?:puedo|puede|pueden|podre|podra|podran|podria|podrian|podremos|podemos|debo|debe|deberia|tengo que|tendre que|hay que|hace falta|habra que|dejan|dejaran|cubre)\b|(?:es|sera|seria) (?:normal|bueno|malo|mejor|seguro|peligroso|necesario|posible|verdad|obligatorio|grave)\b|(?:sirven?|ayudan?|funcionan?|vale la pena|merece la pena)\b|hay (?:algo|algun|alguna|alguien|riesgo|peligro)\b)/,
    last: /(?<!\b(?:en|aun|se|sabe|sabemos) )\bcuando$|\b(?:vuelvo|volvere|regreso|regresare|empiezo) cuando (?:al|a la)\b|\bcuando (?:vuelvo|regreso|retomo|empiezo|me reincorporo) (?:al? |el |la |en )?(?:la |el )?(?:trabajo|trabajar|curro|oficina|fabrica|taller|tienda|obra|tajo|chamba|laburo|faena|empleo)\b/,
    duty: /^(?:me |se |nos )?(?:tengo que|tendre que|debo|debe|hay que|hace falta)\b/,
  },
  fr: {
    inside:
      /\bcombien\b|\bquand (?:est ce|puis|pourrai|pourrais|pourra|peut on|vais je|dois je|je peux|je pourrai|on peut|on pourra|faut il)\b|\bcomment\b|\best ce qu\w*|\bqu est ce\b|\b(?:puis|dois|vais|pourrais|pourrai|suis|devrais|aurai|serai) je\b|\b(?:peut|doit|va t|a t|pourra t|aura t) (?:on|il|elle)\b|\b(?:faut|est|y a t|sera t|existe t) (?:il|elle)\b|\b(?:veux|voudrais|aimerais) (?:bien )?savoir\b|\bme demande\b/,
    first:
      /^(?:(?:a |de |avec |dans )?(?:quel|quelle|quels|quelles|qui)\b|pourquoi\b|que (?:faire|puis|peut|dois|faut|se passe)\b|c ?est (?:normal|grave|dangereux|mauvais|possible|vrai)\b)/,
    last: /(?<!\b(?:n ?importe|sais pas|sait pas|savons pas|plus) )\bquand$|\b(?:reprends?|reprendrai|reprendra|retournes?|retournerai|recommences?|recommencerai|commences?|peux|peut|pourrai|vais|va) (?:(?!quand)\w+ ){0,3}quand (?:(?:apres|avec|sans)\b|(?:le|la|au|a la|a ?l|l) ?(?:travail|boulot|taf|turbin|job|bureau|usine|chantier|service|volant|conduite|sport|velo|marche|piscine|natation|danse|jardin)(?: (?:apres|avec|sans)\b|$))/,
  },
  de: {
    inside:
      /\b(?:wann|wie (?:lang|lange|viele?|oft|weit|schwer|schnell|hoch|bald)|wieviele?|warum|wieso|weshalb|womit|wofur|wozu|wohin|woher)\b|\bwie (?:weh|schlimm|schmerzhaft|stark|komme|kann|soll|geht|mache|macht|muss|darf|bekomme|steige|gehe|ziehe|wasche|schlafe|liege|sitze|pflege|helfe|lauft|fuhlt|bereite)\b|\b(?:will|mochte|wurde)\b.{0,20}\bwissen\b|\bwusste gern\w*|\bfrage mich\b/,
    first:
      /^(?:(?:mit |auf |in |fur |ab |bis )?(?:wer|wem|was|welche[rsnm]?)\b|wo\b|(?:darf|kann|konnen|muss|mussen|soll|sollte|sollen|konnte|durfte|werde|wird|werden|ist|sind|gibt|hilft|helfen|bringt|bringen|lohnt|braucht|kommt|zahlt|tut|geht|reicht|stimmt|schadet|macht|halt|halten|dauert) (?:ich|man|es|sie|er|wir|das|die|der|jemand|ein\w*|mein\w*|sich)\b|(?:habe|kriege|bekomme|brauche|brauch) ich\b|hat (?:man|jemand)\b)/,
    tells:
      /^(?:was|wo|wer|wem) (?:(?:ich|wir) (?!(?:tun|machen|essen|mitnehmen|beachten) )|mich|mir|uns|ihn|ihm|ihr|mein\w*|unser\w*)\b/,
  },
  it: {
    inside:
      /(?<!\b(?:in|tanto|per) )\bquant[oaie]\b(?! prima)|\bquando (?:posso|potro|si puo|si potra|potremo|potra|devo|dovro|mi (?:fanno|danno|tolgono|dimettono|mandano)|torno|tornero|comincio|sara)\b|\bcome (?:posso|si|faccio|devo|mi|evito)\b|\bcosa (?:posso|devo|si|fare|succede|serve|porto|mi|puo|aiuta|bisogna)\b|\b(?:voglio|vorrei|volevo|piacerebbe) sapere\b|\bmi (?:chiedo|domando)\b/,
    first:
      /^(?:(?:a |di |con |da |in |per )?(?:quale|quali|chi)\b|dove\b|perche\b|che (?:esercizi|sedia|tipo|movimenti|cosa)\b|(?:mi |si |ci |lo |la |le |gli )?(?:posso|puo|possono|potro|potra|potranno|devo|deve|dovro|bisogna|conviene|servono|serve|aiuta|aiutano)\b|vale la pena\b|e (?:normale|meglio|pericoloso|possibile|vero|sicuro|necessario|grave)\b|fa male\b|c e (?:qualcuno|qualcosa|pericolo)\b)/,
    last: /(?<!\b(?:in|so|sa|sappiamo|chissa) )\bquando$|\b(?:torno|tornero|rientro|riprendo|ricomincio) quando (?:al|in)\b|\bquando (?:rientro|riprendo|ricomincio) (?:al |in |a |il |con il )?(?:lavoro|lavorare|ufficio|fabbrica|bottega|negozio|cantiere|servizio|turno)\b/,
    duty: /^(?:mi |si |ci )?(?:devo|deve|dovro|bisogna|servono|serve)\b/,
  },
  pt: {
    inside:
      /\bquant[oa]s?\b(?! mais)|\bquando (?:e que|posso|poderei|pode|podemos|vou|devo|volto|se pode|da para|poderemos|podera|tiram|tenho)\b|\bcomo (?:e que|posso|faco|devo|se|evito|cuido|subo|entro|me)\b|\b(?:o que|porque|onde|quem|qual) e que\b|\bsera que\b|\bo que (?:posso|devo|faco|fazer|levo|preciso|acontece|ajuda|tenho)\b|\b(?:quero|queria|gostaria de|gostava de) saber\b|\b(?:me pergunto|pergunto me)\b/,
    first:
      /^(?:(?:a |de |com |em |para )?(?:qual|quais|quem)\b|onde\b|por ?que\b|que (?:exercicios|cadeira|tipo|movimentos|roupa)\b|(?:posso|pode|podem|poderei|podera|podemos|devo|deve|tenho (?:de|que)|(?:e )?preciso(?! de (?:uma?|uns|umas|ajuda)\b)|da para|vale a pena|compensa|ajudam?|servem?|faz mal)\b|ha (?:algum|alguma|alguem|algo|perigo)\b|e (?:normal|melhor|seguro|perigoso|verdade|possivel|mau)\b)/,
    last: /(?<!\b(?:em|sei|sabe|sabemos) )\bquando$|\b(?:volto|voltarei|regresso|recomeco) quando (?:ao|pro|pra|para o)\b|\bquando (?:regresso|retomo|recomeco) (?:ao |o |a )?(?:trabalho|trabalhar|emprego|servico|escritorio|fabrica|loja|obra|batente)\b/,
    duty: /^(?:devo|deve|tenho (?:de|que)|(?:e )?preciso)\b/,
  },
  pl: {
    inside:
      /\bczy\b|\bjak (?:dlugo|czesto|daleko|szybko|duzo|moge|mozna|mam|sie|wejsc|wchodzic|schodzic|spac|przygotowac|dbac|zadbac|uniknac|pomoc|wstac|wstawac|ubrac|zalozyc)\b|\b(?:ile|po jakim|od kiedy|do kiedy|dlaczego|czemu)\b|\bkiedy (?:moge|mozna|bede|bedzie|wroce|zdejm\w*|wyjde|wolno|znow\w*|moglabym|moglbym|powinnam|powinienem|trzeba)\b|\bco (?:moge|mozna|robic|zrobic|zabrac|pomaga|pomoze|mam|powinnam|powinienem|jesli|bedzie|sie stanie|spakowac)\b|\b(?:chce|chcialabym|chcialbym) (?:sie )?(?:do)?wiedziec\b|\bzastanawiam sie\b/,
    first:
      /^(?:(?:z |na |w |do |po )?(?:kto|gdzie|jaki|jaka|jakie|jakich|jakim|ktora|ktory|ktore|ktorej|komu)\b|(?:moge|mozna|wolno|powinnam|powinienem|trzeba|da sie|warto|pomagaja?)\b)/,
    last: /(?<!\b(?:malo|rzadko|byle|ot|wiem|wiadomo|pamietam) )(?<=\w )kiedy$|\bkiedy (?:wracam|wracamy|ide|zaczynam) do (?:pracy|roboty|biura|firmy|fabryki|sklepu|warsztatu|szkoly)\b|\bjak (?:bardzo|mocno) (?:to |mnie |bedzie )*(?:boli|bolec|bolalo)\b(?!.*\bkiedy\b)/,
    duty: /^trzeba\b/,
  },
  ro: {
    inside:
      /\bcat (?:timp|de|dureaza|tine|costa|trebuie|pot)\b|\bcat[aie] (?:zile|saptamani|luni|ore|nopti|persoane|oameni|kilograme|greutate)\b|\bcand (?:pot|voi|se poate|am voie|o sa|trebuie|ma pot|ma lasa|imi scot)\b|\bcum (?:pot|sa|se|ma|fac|trebuie|evit|imi|ingrijesc|urc|cobor)\b|\bce (?:pot|sa|trebuie|fac|se intampla|exercitii|scaun|am voie|ajuta|iau|imi trebuie|miscari)\b|\bde ce\b|\b(?:vreau|as vrea) sa (?:stiu|aflu)\b|\bma intreb\b/,
    first:
      /^(?:(?:pe |cu |la |de |din )?(?:care|cine|unde|cui)\b|(?:pot|poate|se poate|se pot|am voie|trebuie|ajuta|merita|exista|o sa pot|voi putea|ma pot)\b|(?:e|este) (?:normal|bine|rau|periculos|adevarat|posibil|grav)\b)/,
    last: /(?<!\b(?:in|stiu|stie|stim|minte) )(?<=\w )cand$|\bcand (?:ma intorc|reincep|revin|ma re ?apuc|ma apuc) (?:iar |din nou )?(?:de |la |in |sa )?(?:munca|muncesc|lucru|lucrul|lucrez|serviciu|serviciul|birou|job|jobul|fabrica|magazin|santier|treaba)\b|^cat (?:de )?(?:tare |mult |rau )?doare\b|^cat (?:ma|te|il|o|ne) (?:va )?(?:doare|durea)\b(?=.*\b(?:dupa|operati\w*|interventi\w*)\b)/,
    duty: /^trebuie\b/,
  },
  tr: {
    inside:
      /\b(?:mi|mu)$|\b(?:miyim|muyum|miyiz|muyuz|misiniz|musunuz|midir|mudur|miydi)\b|\b(?:ne zaman|ne kadar|nasil|neden|nicin|niye|kim|kime|kimi|nerede|nereden|nereye|hangi|hangisi|kac|neler|nedir|ne olur|ne yap\w+)\b|\b(?:bilmek|ogrenmek) ist\w+|\bmerak ediyorum\b/,
  },
  // Chinese says it in the sentence. But "什么都做不了" and "没多久" only tell something.
  zh: {
    inside:
      /[吗嗎]$|(\p{Script=Han})[不没沒]\1|(?<![不没沒])(?:怎[么麼样樣]|什[么麼]|啥|[为為]何|如何|[谁誰]|哪|多[久少远遠重高大长長])(?![^ ]{0,4}[都也])|[几幾][^ ]{0,4}(?:能|可以|才)|[要住用做打歇休等戴穿待][几幾]|(?<![提说說道没沒])(?:有|会|會)多[疼痛]|(?<![不没沒这這那])多[疼痛]$|想知道|想[问問]|想了解|[请請][问問教]|先[^，。]{1,10}还是|(?:是|好)[^，。还]{0,10}还是|^[^，。还]{2,6}(?<![了我他她它你您们])还是(?!.*(?:[不很疼痛肿累没有老总在瘸跛拐硬僵麻痒响]|得))[^，。]{2,6}$/u,
  },
};
const OPENS =
  /^(?:(?:hola|oiga|perdone|y|pero|entonces|oye|buenas|buenos dias|buenas tardes|disculpe|bonjour|bonsoir|et|mais|alors|dis|dites|hallo|guten tag|guten morgen|moin|sag mal|sagen sie|und|aber|also|buongiorno|buonasera|salve|scusi|senti|e|ma|allora|ola|bom dia|boa tarde|olha|entao|dzien dobry|czesc|przepraszam|prosze pani|prosze pana|sluchaj|a|ale|buna ziua|buna|salut|auzi|spuneti mi|si|dar) )+/;

function isAsking({ inside, first, last, duty, tells }, { text }, before, { isClosed, isLast }) {
  const begins = text.replace(OPENS, ""),
    isTold = [begins, before?.text.replace(OPENS, "") ?? ""].some((one) => tells?.test(one));
  return (
    inside.test(text) ||
    Boolean(isLast && last?.test(begins)) ||
    Boolean(!isTold && first?.test(begins) && !(isClosed && duty?.test(begins)))
  );
}
/** The languages that a sentence may be in, or none when nobody can tell. */
function codesOf(sentence) {
  const { code } = languageOf(sentence) ?? {};
  return HAN.test(sentence) ? ["zh"] : code ? [code] : languagesOf(sentence);
}
function asksElsewhere(sentence) {
  const codes = codesOf(sentence),
    some = Object.keys(OTHERS).filter((code) => !codes.length || codes.includes(code));
  const isClosed = /[^.]\.\s*$/.test(sentence);
  return (
    some.length > 0 &&
    clauses(sentence)
      .map(({ text }) => fold(text))
      .some((clause, i, all) =>
        some.some((code) => isAsking(OTHERS[code], clause, all[i - 1], { isClosed, isLast: i === all.length - 1 })),
      )
  );
}

/** Whether a sentence only begins like a question: "What I long for is my garden". */
export const onlyTells = (sentence) => {
  const { text } = fold(sentence);
  return (
    !HAS_ITS_MARK.test(sentence) &&
    (TELLS_WHAT.test(text) ||
      LEAVES_OUT_WHO.test(text) ||
      DO_IT.test(text) ||
      (NAMES_NOBODY.test(text) && !NAMES_SOMEBODY.test(sentence)))
  );
};

// "I want to go out more, do the stairs and dance" has no question behind its comma.
const asksAfterAComma = (sentence) =>
  NOT_AFTER_A_COMMA.test(sentence) ||
  [...sentence.matchAll(new RegExp(AFTER_A_COMMA, "gi"))].some(({ index }) => !onlyTells(sentence.slice(index + 1)));

// "Was" opens a question in German, and "do" stands before a goal in Polish.
function mayBeEnglish(sentence) {
  const codes = codesOf(sentence);
  return !codes.length || codes.includes("en");
}

/** Whether a sentence is a question by its question mark, or by the way it begins. */
export const asksOpenly = (sentence) =>
  HAS_ITS_MARK.test(sentence) ||
  (BEGINS.test(sentence) && mayBeEnglish(sentence) && !onlyTells(sentence)) ||
  asksAfterAComma(sentence) ||
  [WANTS_A_VERDICT, FORGOT, CRIES_FOR_HELP, CHOOSES].some((one) => one.test(sentence)) ||
  (ENDS_WITH_WHEN.test(sentence) && mayBeEnglish(sentence)) ||
  asksElsewhere(sentence);

/** The same, and also for one that has its question inside: "I'd like to know what I can sow." */
export const isQuestion = (sentence) => asksOpenly(sentence) || asksInside(fold(sentence).text);

// "What helps?" and "Who can I ask?" are open. "Is it the answer for me?" and "Is that how it goes?" are not.
const BEFORE_IT =
  "and but so then or to for with in on at from by y pero o a de con por para en hasta desde et mais ou avec par pour dans sur und aber oder mit auf fur zu bei an von ab bis um e ma di da per su mas com em i ale z na w do po dla od si dar pe cu la din pentru ve ama"
    .split(" ")
    .join("|");
const OPEN = new RegExp(
  `^(?:(?:${BEFORE_IT}) ){0,2}(?:cuant[oa]s?|combien|quant[oaie]s?|ile|cat (?:timp|de|dureaza)|what|whats|how|who|where|which|when|que|como|quien|donde|cual|cuales|cuando|quoi|comment|qui|ou|quel\\w*|quand|qu|was|wie|wer|wem|wo|welche\\w*|wann|wohin|cosa|che|come|chi|dove|quali?|quando|quem|onde|quais|co|jak|kto|gdzie|jaki\\w*|kiedy|ce|cum|cine|unde|care|cand|ne|kim)\\b|\\bcombien de temps\\b|\\b(?:nasil|nerede\\w*|hangi\\w*|neler|kime|kimden|ne yap\\w*)\\b|[什怎谁誰哪啥]|如何`,
);
/** Whether a question opens with a word such as "what" or "how", and so asks for more than yes or no. */
export const isOpenQuestion = (question) => OPEN.test(fold(question).text);

// --- The sentences of a text -------------------------------------------------------------------------

export const SHORT = 60; // characters; so short a message is a request even without a question mark

export const sentencesIn = (text) =>
  String(text)
    .split(/(?<=[.!?。！？؟])\s*|\n+/)
    .filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));

/** What a text tells: the sentences that ask nothing, and what a question says before it asks: "I live alone, can I manage?" */
export const toldIn = (text) =>
  sentencesIn(text).flatMap((sentence) =>
    asksOpenly(sentence)
      ? clauses(sentence)
          .slice(0, -1)
          .map((clause) => clause.text)
          .filter((clause) => !asksOpenly(clause))
      : [sentence],
  );

/** The sentences of a text that ask, or all of them when it is short. */
export const requestsIn = (text) =>
  sentencesIn(text).filter((sentence) => asksOpenly(sentence) || text.trim().length <= SHORT);

/** The sentences of a text that ask something, also inside: "I'd like to know what I can sow." */
export const askedIn = (text) =>
  sentencesIn(text).filter((sentence) => isQuestion(sentence) || text.trim().length <= SHORT);
