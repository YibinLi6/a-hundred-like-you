// How people write in English that something urgent is happening, and what the page answers.
// How to read the phrases stands in reading.js, what the lines are for in signs.js.
//
// The phrases are there for the sentences in tests/agents/fixtures/urgent/en.json, or they
// complete a small group: the people of a family, the days, the blood thinners used here. To
// add one, add the sentence that needs it, and an everyday one that must stay quiet.

const words = {
  who: "he/he's/she/she's/mum/dad/husband/wife",
  op: "op/operation/surgery/replacement",
  quiet: `
    nearly fainted/passed | passed out laughing | be unconscious | fell asleep | fell in love | popped out to | hair … grey | black and blue
    hay fever | faint hope/chance/scar/idea/line/smell | chest of | seat belt | seatbelt | confused about/by/with/which/what/how | to live in/alone/with/like | heart … racing when | breath/breathless/panting … stairs/hill*/walk*
    @cant walk/stand/move/bend … far/long/much/properly/well/to/for/without/as/like | @cant walk/get … up/down the/stairs/hill*
    @cant stand the/this/it/waiting | @cant get up … from/without/out/early
    waiting/need*/want*/getting/having/before/until … new/replacement hip/knee/hips/knees | when to/do/should … 999/111/ambulance`,
  no: "no/not/never/without/don't/doesn't/didn't/isn't/aren't/wasn't/haven't/hasn't",
  turn: "but/and/because/since/now/when/while/though",
  past: `
    years/months/year/month ago/back | long time ago | last year/month/summer/winter/christmas | in 19*/20*
    as a child/girl/boy/student | when i was | born | first/other/old operation/hip/knee`,
  asks: "how many/often/common/likely | risk*/chance*/danger of | scared/afraid/frightened/fear of",
  maybe: "if/could/might/will/would/can/does/should | worried about",
  cant: "can't/cannot | can no longer | unable to",
  sudden: `
    sudden/suddenly/today/tonight/yesterday | out of nowhere | out of the blue | all at once | was fine | just started/now
    this morning/afternoon/evening | last night | since … morning/night/*day | hour*/minutes ago`,
  usual: "always/often/sometimes/usually | every/most/some day/days/time/night/morning | for … years/months",
  operated: `
    since … @op | @op/replaced/operated/done/hip/knee … days/week/weeks ago | @op/replaced/done/hip/knee … yesterday
    @op/replaced/done/hip/knee … last/on week/*day | days/week/weeks after/since | operated/replaced leg/knee/hip | from hospital
    my/her/his/the/mum's/dad's new hip/knee`,
  after: "after … @op/hip/knee",
  dementia: "dementia/alzheimer's",

  // 999
  chest: `
    chest pain* | hurt*/ache*/aching in my/the/his/her chest | chest … hurt*/ache*/tight*/heavy/burn*/squeez*
    pain*/ache/tight*/pressure/weight/crushing/squeez*/holding/clutching/sitting/band/belt/vice/elephant … chest`,
  upperBack: "upper back … hurt*/pain* | pain … upper back",
  breath: `
    @cant … breathe/breath | @cant get … air | hardly/barely/struggling/hard/trouble … breathe/breathing/breath | gasping/panting
    suddenly/very/so … breathless | suddenly/very/so short of breath | breath* … fast/quick*/rapid*
    out/short of breath … sitting/lying/rest* | breathless … sitting/lying/rest*`,
  outOfBreath: "breathless | short/out of breath",
  attack: "having a stroke/heart | is/it's/like a stroke/heart attack | face … dropped/drooping",
  throat: "lip*/tongue/throat/mouth … swell*/swollen/closing/puff*/blown/huge | swollen/swelling … lip*/tongue/throat/mouth",
  slurred: "slur* | speech … funny/strange/odd/gone | @cant speak/talk properly/clearly | sounds drunk",
  nonsense: `
    @who … not/isn't … making … sense | doesn't know where he/she | doesn't know what/who day/i | doesn't recognise/know me/us
    talking nonsense/rubbish`,
  confused: "confused/confusion/muddled",
  faint: "fainted/fainting | going to faint | feel*/felt/came/come … faint | pass*/passed out | out cold | blacked out | unconscious | collapsed | can't/won't wake … him/her/up",
  colour: `
    lip*/skin/face/finger*/feet/foot/toes/hand* … blu*/grey/pale/blotchy | blue/grey/pale lips/skin/face
    gone/went/turned/looks/very … pale/grey/blotchy | white as a sheet | grey/blue colour`,
  spots: "rash/spots",
  pressed: "press/pressed/pressing/glass",
  heart: "heart/pulse … racing/pounding/fast* | fast/racing pulse/heart*",
  overdose: "overdose* | taken/took/swallowed … too many … tablets/pills/painkillers | too much paracetamol/morphine/codeine",
  fall: "fell/fallen/tripped/slipped | had … fall/tumble | after a/my/the/her/his fall | lying/stuck/@who … on the … floor/ground",
  cantGetUp: "@cant … get/stand … up/off | @cant lift/move her/him | stuck on the",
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
  legTurned: "leg/legs/foot … shorter/short | leg/foot … turned/turning/twisted/pointing … in/out/inwards/outwards/sideways",
  wrong: `
    seriously/badly/terribly/very wrong | something* … wrong | @who/i'm … not right | @who … not really/quite/been/looking right
    @who … not himself/herself | @who looks dreadful/awful/terrible | really/seriously ill/unwell/poorly`,
  unwell: "unwell/ill/poorly/awful",
  die: `
    want/wants/wanted/wish/rather … die/dead | don't/doesn't want to live | don't/doesn't want to be here … more/anymore | @cant go on living
    kill myself/himself/herself | suicid* | end my/her/his life | end it all | wants to end it | better off dead | not worth living
    no reason/point … live/living | take my/her/his … life`,
  hurting: "hurt/harm/hurting/harming/cut/cutting myself/himself/herself",
  harm: "@hurting … on purpose | want*/thinking/thoughts/urge … @hurting | self harm*",

  // 111
  thinners: "blood thinner* | apixaban/rivaroxaban/edoxaban/dabigatran/warfarin/clopidogrel",
  bleeding: "black poo*/stool* | poo*/stool* … black | bleed* … won't/not … stop* | won't stop bleeding | @cant stop … bleed* | bleed* … @cant stop",
  coughingBlood: "cough* … blood | blood … cough*",
  clot: "think*/sure/reckon* … clot/dvt",
  swollen: "swollen/swelling/swells/puff*/bigger/twice",
  leg: `
    calf/calves … @swollen/hot/red | @swollen/hot/red … calf | calf … hurt*/pain*/ache*/aching/sore … since/yesterday/today
    one leg/side … @swollen/hotter/redder
    leg … @swollen … painful/hurts/hot/red/sore | leg … hot/red/painful/sore … swollen/swelling | painful/sore … swollen … leg`,
  throbs: "throb*/cramp*",
  woundIs: "wound/scar/cut/stitches/staples/dressing",
  wound: `
    @woundIs … leak*/ooz*/weep*/pus/open/opened/smell*/infected/bleed*/soaked/yellow | there … pus | pus coming/from
    leak*/ooz*/fluid/gunk/gunge/stuff/liquid … wound/scar/cut/stitches`,
  hotJoint: "hip … swollen … hot | hip … hot … swollen",
  swollenJoint: "knee/hip … hot/red/swollen | hot/red/swollen … knee/hip",
  fever: "fever*/shivery/shivering/chills | temperature/temp … 38*/39*/high/up | high/raised/a temperature | hot and shaky/shivery/cold",
  worse: "worse/redder | more swollen/painful/red | not/doesn't … better",
  cantPee: `
    @cant … pee/wee/urinate | @cant pass … water/urine | not/haven't/hasn't passed … water/urine | haven't/hasn't been able … water/pee/wee
    go/wee/pee … nothing … comes/coming out | @cant go … pee/wee | waterworks … stopped`,
  knee: "knee/knees",
  locks: "knee … locks/locked/stuck/gives/gave/buckled | knee … won't move | locks/locked/gives/gave … knee",
  cantMove: "@cant … bend/move/straighten",
  badKnee: "knee … @strong/swollen/shape | very painful",
  unsure: "not sure … 999/ambulance | don't know … 999/ambulance | should/do i … 999/ambulance | bad enough … 999/ambulance",
};

const names = {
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
  hipOut: "a hip that may have slipped out of place",
  fall: "a bad fall",
  legAfterFall: "a leg or hip that may be badly hurt after a fall",
  legTurned: "a leg that suddenly looks shorter or turned",
  hipCantStand: "a hip that suddenly can't take your weight",
  wrong: "a feeling that something is seriously wrong",
  die: "wanting to die",
  harm: "wanting to harm yourself",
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

export default { words, names, say };
