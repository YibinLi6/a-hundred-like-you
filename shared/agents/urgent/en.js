// How people write in English that something urgent is happening, and what the page answers.
// How to read the phrases stands in reading.js, what the lines are for in signs.js.
//
// The phrases are there for the sentences in tests/agents/fixtures/urgent/en.json, or they
// complete a small group: the people of a family, the days, the blood thinners used here. To
// add one, add the sentence that needs it, and an everyday one that must stay quiet.

// What the phrases have in the short form only, because frightened people write "He is not breathing any more", too.
const short = [
  ["can not", "can't"], ["cannot", "can't"], ["do not", "don't"], ["does not", "doesn't"], ["did not", "didn't"], ["is not", "isn't"], ["are not", "aren't"], ["was not", "wasn't"],
  ["has not", "hasn't"], ["have not", "haven't"], ["will not", "won't"], ["could not", "couldn't"], ["i am", "i'm"], ["he is", "he's"], ["she is", "she's"], ["he has", "he's"], ["she has", "she's"],
  ["it is", "it's"], ["i have", "i've"], ["any more", "anymore"],
];

const words = {
  who: "he/he's/she/she's/mum/mom/mother/dad/father/husband/wife/partner/nan/gran/granny/grandma/grandmother/grandad/grandpa/grandfather/neighbour/neighbor/friend",
  op: "op/operation/surgery/replacement",
  pills: "tablets/pills/painkillers/paracetamol/morphine/codeine/tramadol/ibuprofen/co-codamol/medication/medicine",
  quiet: `
    nearly fainted/passed | passed out laughing | be unconscious | fell asleep | fell in love | popped out to | hair … grey | black and blue
    hay fever | faint hope/chance/scar/idea/line/smell | chest of | seat belt | seatbelt | confused about/by/with/which/what/how | to live in/alone/with/like | heart … racing when | breath/breathless/panting … stairs/hill*/walk*
    @cant walk/stand/move/bend … far/long/much/properly/well/to/for/without/as/like | @cant walk/get … up/down the/stairs/hill*
    @cant stand the/this/it/waiting | @cant get up … from/without/out/early
    waiting/need*/want*/getting/having/before/until … new/replacement hip/knee/hips/knees | when to/do/should … 999/111/ambulance
    what should/shall/can/do i/we do | blood test/tests/pressure/donor/sugar | took/taken a/so/lots … blood | respond*/answer* … phone/call*/letter*/email*/treatment/tablets/painkillers/question*
    @pills a/per/every/each day | killing myself with/doing/trying/laughing | @cant go/carry on like/with/doing/working/walking/paying/waiting | over with | rather/sooner die/dead than | rather/sooner be dead than | clammy hands | blood during/in the/an operation/op/surgery | cut/cutting me open | be cut open | anybody/anyone/people who couldn't/can't`,
  no: "no/not/never/without/don't/doesn't/didn't/isn't/aren't/wasn't/haven't/hasn't",
  turn: "but/and/because/since/now/when/while/though",
  past: `
    years/months/year/month ago/back | long time ago | last year/month/summer/winter/christmas | in 19*/20*
    as a child/girl/boy/student | when i was a/little/small/young*/pregnant/expecting/at/1*/2*/3*/4*/5*/6* | born | first/other/old operation/hip/knee | when … years/months/year/month ago/back | when … last year/month/summer/winter/christmas | when … in 19*/20*`,
  asks: "how many/often/common/likely | risk*/chance*/danger of | scared/afraid/frightened/fear of | how do/can/to … stop/prevent/avoid/keep | really stop/prevent/help | anybody/anyone/people/patients who had/has/have/got/get/were",
  maybe: "if/could/might/will/would/can/does/should | worried about | how … know/tell",
  cant: "can't/cannot | can no longer | unable to",
  atOnce: "sudden/suddenly | out of nowhere | out of the blue | all at once | was fine | just started/now | hour*/minutes ago",
  sudden: `@atOnce | today/tonight/yesterday | this morning/afternoon/evening | last night | since … morning/night/*day`,
  woke: "woke/woken",
  usual: "always/often/sometimes/usually | every/most/some day/days/time/night/morning | for … years/months",
  operated: `
    since … @op | @op/replaced/operated/done/hip/knee … days/week/weeks/fortnight ago/back | @op/replaced/done/hip/knee … yesterday
    @op/replaced/done/hip/knee … last/on week/*day | days/week/weeks after/since | operated/replaced leg/knee/hip | from hospital
    my/her/his/the/mum's/dad's new hip/knee`,
  after: "after … @op/hip/knee",
  dementia: "dementia/alzheimer's",

  // 999
  noBreath: `
    not/isn't/stopped/stopping breathing | not/isn't really/even/actually breathing | no longer breathing | doesn't breathe | no pulse | hasn't/not got a pulse | @cant/couldn't feel/find … pulse
    heart has/just/have/is stopped | hearts stopped beating | doing/giving/needs cpr`,
  badBreath: "breathing very/too/that/so/all/well/properly/normally/right/easily/much/heavily/deeply/through/as/better",
  chest: `
    chest pain* | hurt*/ache*/aching in my/the/his/her chest | chest … hurt*/ache*/tight*/heavy/burn*/squeez*
    pain*/ache/tight*/pressure/weight/crushing/squeez*/holding/clutching/sitting/band/belt/vice/elephant … chest | band/tight*/squeez*/crush* … ribs/breastbone | ribs/breastbone … band/tight*/squeez*/crush*`,
  upperBack: "upper back … hurt*/pain* | pain … upper back",
  breath: `
    @cant/couldn't … breathe/breath | @cant/couldn't get … air | hardly/barely/struggling/hard/trouble … breathe/breathing/breath | gasping/panting/wheezing/choking/suffocating
    suddenly/very/so … breathless | suddenly/very/so short of breath | breath* … fast/quick*/rapid* | fighting for … breath/air | not/isn't … breathing … properly/well/right/normally
    out/short of breath … sitting/lying/rest* | breathless … sitting/lying/rest*`,
  outOfBreath: "breathless | short/out of breath",
  attack: `
    having a stroke/heart | is/it's/like a stroke/heart attack | think he's/she's/i'm/i've/he/she … stroke/heart attack | think … @who … having/had … stroke/heart attack | just had … stroke/heart attack
    had a stroke yesterday/today/tonight/earlier/this/last/an/about | had a heart attack yesterday/today/tonight/earlier/this/last/an/about | yesterday/today/tonight/earlier … @who had a stroke/heart`,
  face: "face/mouth/smile/eye … dropped/drooping/droopy/droops/drooped/lopsided/wonky/crooked/sagging | side of … face/mouth … dropped/numb/down/dead",
  limp: `
    @cant/couldn't … lift/move/raise/feel/use … arm/arms | arm/arms … numb/weak/dead/limp/useless/paralysed/heavy | one/left/right/whole side … numb/weak/dead/limp/paralysed
    numb/weak … one/left/right/whole side | @cant/couldn't … feel/move … one/left/right side | @cant … find/get … words | words … won't/not/aren't/all … come/coming/out/right/wrong/muddled/jumbled
    @cant see anything/properly | gone/went blind | blurred/double vision | lost … sight/vision | sight/vision/eyesight … gone/went/blurred`,
  throat: "lip*/tongue/throat*/mouth … swell*/swollen/closing/puff*/blown/huge | swollen/swelling … lip*/tongue/throat/mouth",
  slurred: "slur* | speech … funny/strange/odd/gone | @cant speak/talk properly/clearly | sounds drunk | babbling | words back to front | @cant/couldn't understand … him/her/he's/she's/saying | mumbling",
  nonsense: `
    @who … not/isn't … making … sense | doesn't know where he/she | doesn't know what/who day/i | doesn't recognise/know me/us
    talking nonsense/rubbish/gibberish`,
  confused: "confused/confusion/muddled/disorientated/disoriented/delirious | seeing things",
  faint: `
    fainted/fainting | going to faint | feel*/felt/came/come … faint | pass*/passed out | out cold | blacked out | unconscious | collapsed | keeled over | unresponsive
    @cant/couldn't/won't … wake … him/her/up/husband/wife/mum/dad/mother/father | @who … not/isn't/won't … waking/wake … up | @who … not/isn't/doesn't/won't … responding/respond/answering/answer/reacting | gone/went/all clammy | slid/slipped off … chair/sofa/seat | slumped | gone/went stiff/floppy/limp | lost consciousness | came/come over … funny/queer/strange`,
  colour: "lip*/mouth/skin/face/finger*/feet/foot/toes/hand* … blu*/grey/pale/purple/blotchy | blue/grey/pale/purple lips/skin/face | gone/went/turned/looks/very … pale/grey/blotchy | white as a sheet | grey/blue colour",
  spots: "rash/spots",
  pressed: "press/pressed/pressing/glass",
  heart: "heart/pulse … racing/pounding/fast* | fast/racing pulse/heart*",
  took: "taken/took/swallowed",
  overdose: `
    overdose* | @took … too many … @pills | @took … all/whole/entire/handful/bunch/loads … @pills/packet/box/bottle/strip | too much paracetamol/morphine/codeine | lost count … @pills
    @took … eight/nine/ten/eleven/twelve/fifteen/sixteen/twenty/thirty/forty/8/9/10/11/12/14/15/16/18/20/24/30/40/50 … @pills | @took … double/twice … dose | @took the lot | @took them all | swallowed … all/lot/everything`,
  pouring: `
    blood everywhere | blood all over | pouring/gushing/spurting/streaming/pumping … blood | blood … pouring/gushing/spurting/streaming/pumping | pool/puddle* of blood | haemorrhaging/hemorrhaging
    losing … blood | soaked in/with … blood | covered in … blood | bleeding heavily/badly/loads | bleeding really/very/quite/so heavily/badly/much | bleeding a lot`,
  blood: "bleed* | nosebleed | blood … coming/pouring/running/dripping/from/out",
  nonstop: "won't/not/doesn't/isn't/hasn't … stop/stopping/stopped | @cant/couldn't … stop | keeps/kept/still … coming/bleeding | nonstop | non stop",
  heavily: "a lot | lots/loads/heavily/badly/everywhere/heavy",
  fall: "fell/fallen/tripped/slipped | had … fall/tumble | after a/my/the/her/his fall | lying/stuck/@who … on the … floor/ground | came/come a cropper | went flying | had a tumble | been on the … floor/lino/carpet/ground/pavement",
  cantGetUp: "@cant/couldn't … get/stand … up | @cant/couldn't get … off the floor/ground/carpet | @cant lift/move her/him | stuck on the | daren't/afraid/scared/frightened … move",
  cantStand: `
    @cant stand | @cant … walk | @cant … put/bear … weight | @cant … put/bear … on it | @cant move … leg/hip/it | @cant take a step
    won't take/hold me/my/any`,
  hurtHead: "hit/banged/bumped/cracked/hurt/knocked/landed … head/neck/back/hip | head/neck/back/hip … hurts/bleeding/painful/hit",
  story: "broke/broken/fractured/x-ray/arthritis | new one | need*/want* … ~", // ~ is the new hip that "quiet" took out
  numb: "numb/tingl* | @cant feel | lost … feeling",
  strong: "terrible/awful/severe/unbearable/excruciating/horrible/bad/badly/agony | so much",
  hip: "hip/hips",
  badHip: "@strong … hip | hip … @strong",
  hipOut: `
    hip/joint/replacement … popped/slipped/come/came/gone out | hip/joint … popped/slipped/come/came/gone … place
    out of/its/the socket/joint | out of its/the socket/joint | put … hip out | dislocat* … hip | hip … dislocat*`,
  pop: "heard/felt/was/with a/something … pop/popped/crack/cracked/clunk/clunked/snap/snapped/click/clicked",
  odd: "gone/went/funny/odd/wrong/strange/loose",
  bentWrong: "leg/foot/knee/ankle … wrong/funny/odd/strange way/angle",
  legTurned: "@shorter | @turned",
  shorter: "leg/legs/foot … shorter/short",
  turned: "leg/foot … turned/turning/twisted/pointing … in/out/inwards/outwards/sideways",
  cantMoveIt: "@cant/couldn't move … leg/hip/it",
  wrong: `
    seriously/badly/terribly/very wrong | something* … wrong | @who/i'm … not right | @who … not really/quite/been/looking right
    @who … not himself/herself | @who looks dreadful/awful/terrible | really/seriously ill/unwell/poorly`,
  unwell: "unwell/ill/poorly/awful",
  die: `
    want/wants/wanted/wish/rather … die/dead | don't/doesn't/didn't want to live | no longer want/wants to live | don't/doesn't want to be here … anymore | don't/doesn't want to wake up anymore/again/tomorrow
    @cant go on living | kill/killing myself/himself/herself | suicide/suicidal | end/ending my/her/his life | end/ending it all | wants to end it | better off dead | not worth living | no reason/point … live/living | take my/her/his … life | @cant/don't see the/any point … living/waking/getting/being/carrying/going/life
    jump/jumping/jumps/throw/throwing … bridge/balcony/window/roof/building/train | ~ live/living | ~ go/carry/wake on/up`,
  despair: `
    @cant go/carry on anymore/longer | @cant go/carry on any longer | @cant cope anymore | want*/wish … it all/everything … end/stop/over | had enough of life/living | nothing … live for | no way out | @cant see a way out/future
    better off without me | nobody/noone would/will miss me | given up on life`,
  despairAlone: "i @cant go/carry on | i just/really/simply @cant go/carry on | i @cant do this anymore | i just @cant do this anymore",
  hurting: "hurt/harm/hurting/harming/cut/cutting myself/himself/herself",
  harm: `
    @hurting … on purpose/deliberately | on purpose/deliberately … @hurting | want*/thinking/thoughts/urge/feel/going … @hurting | self harm* | keep/keeps/been/started … cutting myself/my
    cut myself again | cut/slit my/her/his … wrists/wrist/arms/arm | cut myself … don't want/@cant … stop`,

  // 111
  thinners: "blood thinner* | apixaban/rivaroxaban/edoxaban/dabigatran/warfarin/clopidogrel",
  bleeding: `
    black poo*/stool* | poo*/stool* … black | bleed* … won't/not … stop* | won't stop bleeding | @cant stop … bleed* | bleed* … @cant stop | blood … poo*/stool* | throwing/bringing up … blood | vomit* … blood`,
  coughingBlood: "cough* … blood | blood … cough*",
  clot: "think*/sure/reckon* … clot/dvt",
  swollen: "swollen/swelling/swells/puff*/bigger/twice",
  leg: `
    calf/calves … @swollen/hot/red | @swollen/hot/red … calf | calf … hurt*/pain*/ache*/aching/sore … since/yesterday/today
    one leg/side … @swollen/hotter/redder
    leg … @swollen … painful/hurts/hot/red/sore | leg … hot/red/painful/sore … swollen/swelling | painful/sore … swollen … leg | leg … red/hot … hard/tight/shiny/huge | leg … twice/double … size | leg … like a balloon`,
  throbs: "throb*/cramp*",
  woundIs: "wound/scar/cut/stitches/staples/dressing",
  wound: `
    @woundIs … leak*/ooz*/weep*/pus/open/opened/smell*/infected/bleed*/soaked/yellow | there … pus | pus coming/from
    leak*/ooz*/fluid/gunk/gunge/stuff/liquid … wound/scar/cut/stitches | @woundIs … red … hot/smelly/smells/stinks | bandage/plaster … red/smell*/pus/stinks | smelly/stinking … fluid/stuff/liquid/gunge`,
  hotJoint: "hip … swollen … hot | hip … hot … swollen",
  swollenJoint: "knee/hip … hot/red/swollen | hot/red/swollen … knee/hip",
  fever: "fever*/shivery/shivering/chills | temperature/temp … 38*/39*/40*/high/up | high/raised/a temperature | hot and shaky/shivery/cold | burning up | teeth … chattering | hot and cold",
  worse: "worse/redder | more swollen/painful/red | not/doesn't … better",
  cantPee: `
    @cant/couldn't … pee/wee/urinate | @cant/couldn't pass … water/urine | not/haven't/hasn't passed … water/urine | haven't/hasn't been able … water/pee/wee/urinate
    go/wee/pee … nothing … comes/coming out | @cant go … pee/wee | waterworks … stopped | not/haven't/hasn't peed/weed | hasn't/haven't … wee/pee/weed/peed | not a drop … since`,
  knee: "knee/knees",
  locks: "knee … locks/locked/stuck/gives/gave/buckled | knee … won't move | locks/locked/gives/gave … knee",
  cantMove: "@cant … bend/move/straighten",
  badKnee: "knee … @strong/swollen/shape | very painful",
  unsure: "not sure … 999/ambulance | don't know … 999/ambulance | should/do i … 999/ambulance | bad enough … 999/ambulance",
};

const names = {
  noBreath: "somebody who is not breathing",
  chest: "chest pain",
  breath: "trouble breathing",
  attack: "a stroke or a heart attack",
  throat: "swollen lips, tongue or throat",
  confusion: "sudden confusion or slurred speech",
  faint: "fainting",
  colour: "skin or lips turning blue, grey or pale",
  rash: "a rash that does not fade when you press it",
  heart: "a very fast heartbeat",
  overdose: "an overdose",
  pouring: "heavy bleeding",
  hipOut: "a hip that may have slipped out of place",
  fall: "a bad fall",
  legAfterFall: "a leg or hip that may be badly hurt after a fall",
  legTurned: "a leg that suddenly looks shorter or turned",
  hipCantStand: "a hip that suddenly can't take your weight",
  wrong: "a feeling that something is seriously wrong",
  die: "wanting to die",
  harm: "wanting to harm yourself",
  despair: "feeling that you can't go on",
  headOnThinners: "a knock to the head while taking blood thinners",
  bleeding: "bleeding that needs help",
  coughingBlood: "coughing up blood",
  clot: "a possible blood clot",
  leg: "a leg that swells, throbs or feels hot",
  wound: "a wound that leaks or opens",
  hotJoint: "a hot, swollen joint",
  fever: "a fever after an operation",
  suddenPain: "very bad hip pain that started suddenly",
  worse: "pain or swelling that gets worse after the operation",
  cantPee: "not being able to pass water",
  knee: "a knee that locks or can't take your weight",
  hurtInFall: "a fall after the operation",
  unsure: "not being sure whether to call 999",
};

const say = {
  start: "You mentioned {sign}. If that is happening now,",
  999: "call 999.",
  "999 or A&E": "call 999 or go to A&E. Don't drive yourself.",
  111: "call 111, day or night. If you feel very ill, call 999.",
  "111 or GP": "ask for an urgent GP appointment or call 111. If you feel very ill, call 999.",
  "111 or A&E": "call 111 or go to A&E. If you feel very ill, call 999.",
  end: "This page can wait. Outside the UK, call your own emergency number.",
  alone: "You wrote about {sign}. Please don't stay alone with this. If something could happen now, call 999 straight away. You can also call Samaritans on 116 123, free, day and night, or call 111 and choose the mental health option.",
};

export default { words, short, names, say };
