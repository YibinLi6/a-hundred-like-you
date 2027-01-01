// How people write in English that something urgent is happening, and what the page answers.
// How to read the phrases stands in reading.js, what the lines are for in signs.js.
//
// The phrases are there for the sentences in tests/agents/fixtures/urgent/en.json, or they
// complete a small group: the people of a family, the days, the blood thinners used here. To
// add one, add the sentence that needs it, and an everyday one that must stay quiet.

import { PAST_YEARS } from "./years.js";

// What the phrases have in one form only, because frightened people write "He is not breathing any more", too. And
// as people speak in Scotland, in the north of England and in the Caribbean.
const short = [
  ["can not|cannot|not able to|cannae|cannit|canna|carnt|cyaan?|cyah|kyaan|caan", "can't"], ["do not|dinnae|dinna|divvent|doan", "don't"], ["does not|doesnae|disnae", "doesn't"], ["did not|didnae", "didn't"],
  ["is not|isnae|ain't|aint|ent", "isn't"], ["are not", "aren't"], ["was not|wasnae", "wasn't"], ["has not|hasnae", "hasn't"], ["have not|havenae", "haven't"], ["will not|willnae|winnae", "won't"],
  ["could not|couldnae|(?:hasn'?t|haven'?t) been able to", "couldn't"], ["i am", "i'm"], ["he is|he has", "he's"], ["she is|she has", "she's"], ["it is", "it's"], ["i have", "i've"], ["any more", "anymore"],
  ["swole|swoll|swell|swells|swelled", "swollen"], ["(?:like|size of) an? (?:foot ?ball|rugby ball|balloon|melon)", "ballooned"], ["ma|mi|me(?= (?:nan|mam|mum|dad|da|legs?|knees?|hip|foot|feet|cal[fv]|scar|wound))", "my"], ["nowt|nuttin|nothin", "nothing"], ["owt", "anything"], ["noo", "now"], ["di", "the"], ["pon", "on"],
  ["(breath|shiver|shak|swell|burn|leak|ooz|weep|kill|stand|walk|go|feel|wait|liv|throb|tak|gett|sweat|freez)in", "$1ing"], ["me ?se(?:l|lf|n)|masel", "myself"], ["sair", "sore"], ["heid", "head"], ["doon", "down"], ["deid", "dead"],
];

const words = {
  years: PAST_YEARS,
  homely: "fence/gate/door/tiles/furniture/laundry/sheets/towels/silver/repaint/cat/cats/dog/dogs/puppy/kitten/bird*/hens/chicken/chickens/cow/cows/horses/pony/biscuit*/cake*/chocolate*/crisps/sweets/salad/soup/stew/potato*/carrot*/aubergine*/jam/sandwich*/lane/weather/rain/sky/film/movie/actor*/programme/crossword/jigsaw/website/button/computer/laptop/printer/boiler/kettle/oven/fridge/dishwasher/pipe/tap/paint/painted/curtain*/roses/tulips/flowers/plants/lawn/hedge/wool/knitting/football/cards/chess/pond/stew/pudding/pie/gravy/leaves/geranium*",
  clothes: "dress/skirt/scarf/jumper/cardigan/coat/jacket/blouse/shirt/hat/gloves/tie/curtain*/cushion*/bag/handbag/purse/fabric/cloth/yarn/wool",
  lips: "lip/lips",
  who: "he/he's/she/she's/mum/mom/mother/dad/father/husband/hubby/wife/partner/nan/gran/granny/grandma/grandmother/grandad/grandpa/grandfather/brother/sister/son/daughter/uncle/aunt/aunty/auntie/neighbour/neighbor/friend/mam/mummy/daddy/nana/nanna/granda/missus/mum's/dad's/mother's/father's/husband's/wife's/partner's/nan's/gran's/grandma's/grandad's/brother's/sister's/son's/daughter's/friend's",
  op: "op/operation/surgery/replacement",
  pills: "tablets/pills/painkillers/paracetamol/morphine/codeine/tramadol/ibuprofen/co-codamol/medication/medicine/meds/medicines/capsules/tabs/opioids/naproxen/oramorph/oxycodone/gabapentin/pregabalin/paracetamols/ibuprofens/codeines/tramadols/sleepers/antidepressants",
  // Small words: the only ones that may stand in the middle of a sign for 999.
  so: `a/the/my/his/her/its/is/was/are/be/been/being/has/have/had/feel*/felt/really/very/so/all/bit/little/quite/too/just/still/again/now/suddenly/sudden/their/your/even/turn/turns/turned/turning/properly/hardly/barely/keeps/keep/kept/started/starts/to/gone/goes/going/went/gets/getting/got/in/on/of/over/across/around/round/down/up/under/behind/inside/from/into/through/with
    left/right/middle/centre/side/whole/upper/bad/badly/terrible/terribly/awful/awfully/sharp/dull/stabbing/horrible/strong/like/something/some/kind/sort/weird/funny/strange/since/yesterday/today/this/last/morning/night/evening/when/every/time/that/it/it's/there's/there/also/more/constantly/he/he's/she/she's/i/i'm/i've/whenever/breathe/cough/lie/not/no/doesn't/isn't/won't/never/stop/stops/stopped/any/enough/much/lots/loads/lot/off/looks/look/looking/looked/seem/seems/seemed/me/what/one/totally/completely/nearly/almost/by/an/hour/hours/minutes/days | as if/though | way/proper/single/decent/full/deep/entire/huge/big/heavy/hard/nasty/super/absolutely/pure/scrap/ounce/gram/tiny/center/fast/quickly/rapidly/real/became/become/becoming/comes/coming/came/any/more/without/we/they`,
  honest: "to be honest/fair/frank/truthful with/wi you/ye | to be honest/fair/frank/truthful | to be perfectly/completely/totally/brutally/quite/really/very honest/frank | to tell you/ye the truth/honest | to tell the truth | truth be told/known | if i'm/im/i being honest/truthful | if i'm/im/i honest/truthful/am | in all honesty/truth | being honest | tbh | honestly",
  idioms: `
    swallow/swallowed/swallowing the/that/this price/news/cost/idea/decision | weight off my/his/her chest | boiler/car/telly/tv/fridge/heating/kettle/clock/hoover … stopped/stopping breathing/working | breathing/breathed its/their last | laugh/laughed/laughing/giggling/giggled … breathe/breath/breathing | jump/jumping/leap … with/for joy | taken/took/taking … photos/pictures/photographs/steps/walks/holidays/days/calls/notes/lessons/turns | book/film/jigsaw/puzzle/crossword/knitting/scarf/jumper/cake/letter/painting/series … finish it tonight/now/all | finish it tonight with/if/before/and | miss/missing/spend/spending/spoil/spoiling/ruin/waste/wasting/lose/losing … another/next/more year/years/christmas/spring/summer/winter/birthday | another/next year/years/christmas/spring/summer/winter/birthday with/like/on/in/of/without/waiting/because | cat/cats/kitten/dog/puppy/baby/grandson/granddaughter/grandchild … on my/his/her chest | taken/took/taking … much time/on/out/care/longer/long | end/finish it/things on/with/properly/well | chest of drawers | chest freezer | hay fever | seat belt | seatbelt | gasping for a/my/another cup/cuppa/drink/tea/coffee/pint/brew/smoke/fag/cigarette/break/rest | of/about having/getting a stroke/heart | nearly/almost had/have a heart attack/stroke | heart attack/attacks risk/risks | stroke risk/risks | how likely/common is/are a/the stroke/heart
    dying to/for/of/inside | dying with this/my/the | dying my/his/her hair | dying … cancer/hospice/dementia | dying … able to | dying … look/looking/care/caring after/for | cutting …own @things | to cut …own @things | die for a/an/the/my | die laughing | dead leg/legs | racing/pounding/faster/fast when/whenever i/we/he/she think/thinks/thought/see/saw/hear/heard/imagine/look | racing/pounding/faster at the thought/idea/sight/prospect
    kill/killing myself trying/laughing/doing/getting/climbing/tripping/falling | kill/killing myself if i try/fall/trip/slip/climb/carry/go | kill/killing myself on/in/down the/these/those/that/this/my stairs/steps/step/path/ice/garden/drive/rug/carpet/bath/shower/ladder/hill | life back | life in/into my | @pills a/per/every/each day/week/night/morning
    collapsed in/into/on/onto/with a/the/my/his/her chair/armchair/heap/sofa/settee/bed/laughter | slipped disc/disk/discs | slipped to/back/by | fallen arch/arches/behind/out/through/asleep/ill/apart | fell asleep/ill/apart/through/behind | fell out with/over | fell in love | fell for a/him/her/it
    a wee bit/walk/drink/while/stroll/dram/dance/rest/job/dog/garden/one/ones/girl/boy | way out of a/the/this/my | words to/for | breathless with excitement/joy/laughter/anticipation | choking/choked back | choked up | choking/gasping/wheezing with laughter/emotion/tears/laughing | once/twice a/per/every day/night/week | twice daily | die/dead than … bedpan/commode/nappy/catheter/knife | die/dead than wear/ask/use/eat/drive/watch/join/miss/admit/see/sit/touch/pay | die/dead than let/give/get/put/take/do/be the/that/those/any/someone/somebody/seen/caught | could/could've/could have shoot/shot/kick/kicked myself for/when/because | had to stop smoking/gardening/working/work/dancing/playing/driving/swimming/cycling | what if i/he/she/we/you get/gets/got/become/feel/am/is/are … out/short of breath | what if i/he/she/we/you get/gets/got/become/feel/am/is/are … breathless | cold feet about/over/before/again/on/when/at/now/after | getting/got/get/have/having/had cold feet | come/comes/came/coming round/around to/for the/a/having/see/seeing/visit/help/our/my/tea/dinner/lunch/coffee/this/it | @cant breathe in/with … stockings/socks/tights/dress/jeans/trousers/bra/corset/belt/mask/tie`,
  quiet: `how long … swollen/hot/warm/red and swollen/hot/warm/red | how long … @joint … swollen/hot/warm/red and swollen/hot/warm/red | @cant pull/put/get my/the/his/her sock/socks/stocking/stockings/shoe/shoes/boot/boots …so myself/own/alone/without/onto/help | pass/passing/passed out the/some/sweets/leaflets/presents/cards/invitations/drinks/plates/song/hymn | @cant stand my/his/her/how/when/being/people/hospital*/another/noise/cold/heat/seeing/watching/needles | carry/carrying/lift/lifting heavy/any weights/weight/shopping/bags | get/getting down on the/my floor | get/getting on the/my floor | sit/kneel/play/lie/sleep/crawl/squat/pray on the/my floor | sit/kneel/play/lie/sleep/crawl/squat/pray down/crosslegged/flat/properly/comfortably on the/my floor | exercises/exercise/yoga/pilates/stretches/games/lego/jigsaws … on the/my floor | old/squat/squatting kind/type/sort/style/one/toilet … on the floor | sleep/sleeping/sleeps/slept/lie/turn/turning/roll/rolling/rest/resting/comfortable/comfy on/onto/over the/my/his/her/either/one side/back | turn/turning/roll/rolling over/onto on/onto the/my/his/her side/back | lying on my side/back is/hurts/at/in/without/again | 
    get/gets/getting/keep/stay … wet/damp/dry | be/being/getting cut open | hard to/for/work/time/going | nearly/almost/not healed | how tight/hard/big/warm/hot/much/long | hot water bottle on/for/to/helps/and | hot bath/shower/tub/weather/day/days/summer/drink*/meal/food/flush*/pack*/sun
    nearly/almost fainted/fainting/passed/passing | @screen …onScreen pale/grey/blue | passed out laughing | be unconscious | popped out to | hair … grey | black and blue | faint hope/chance/scar/idea/line/smell | confused about/by/with/which/what/how/whether/if/as/why/when/where/who/over/on
    @cant walk/stand/move/bend …so far/long/much/properly/well/yet/like | @cant walk/stand/move/bend to/without/as | @cant walk/stand/bend for long/more/very/a/an/any/ages/hours/five/ten/twenty/5/10/15/20/30 | @cant walk/get … up/down the/stairs/hill* | @cant walk the/my/our dog/dogs/length | @cant walk alone/unaided/outside/anywhere/round/around/upstairs/downstairs
    @cant stand the/this/it/waiting | @cant get up … from/out/off …so low/chair/sofa/settee/armchair/bed/bath/toilet/loo/car/seat/kneeling/knees/flower | @cant get up without/early/in/at/for
    waiting/need*/want*/getting/having/before/until … new/replacement hip/knee/hips/knees | when to/do/should … 999/111/ambulance | what should/shall/can/do i/we do
    blood test/tests/pressure/donor/sugar | took/taken a/so/lots … blood | clammy hands | blood during/in the/an operation/op/surgery | anybody/anyone/people who couldn't/can't
    ambulance home/service/staff/crew/driver | ambulance to/from/take/bring | on the ground/top/first/second/third floor | when/if/once/whenever … on the floor/ground | temperature … outside | sight of blood | see/seeing/saw … blood | hot and cold pack*/pad*/compress*/water/bath* | look/looks/looked/looking … pale … always do/have/did | told/said/allowed/supposed/advised/meant/must … not to put/bear/take/stand …so weight/pressure | told/said/advised … not to put/stand | not allowed/supposed/meant to put/bear/stand | say/says/tell/tells/thinks … look/looks …so pale | look/looks/looking …so pale but fine/ok/okay/healthy | look/looks/looking …so pale but i'm/he's/she's fine/ok/okay/healthy`,
  no: "no/not/never/without/don't/doesn't/didn't/isn't/aren't/wasn't/haven't/hasn't",
  between: "a/an/any/the/my/his/her/more/other/real/really/actually/ever/been/in/of/from/have/had/having/has/get/gets/got/getting/feel/feeling/felt/suffer/suffered/sign/signs/want/wants/wanted/to/going/serious/bad/sudden/severe/much/yet/or/nor",
  or: "or/nor",
  wonders: "know/sure/if/whether/idea/why/understand/tell/say/matter/wonder",
  instead: "just/only/instead/i/i'm/i've/he/he's/she/she's/it's/there's/have/has/got/feel/feels/feeling",
  never: "never",
  likeThis: "like this/that/these | such a/an/bad/awful/terrible/severe/strong/pain/pains | so/this/that/as bad/badly/much/breathless/short/sore/swollen/painful/strong/intense/severe/tight/ill/unwell/dizzy/weak/hard/fast/hot/red/cold/scared/confused/poorly/rough",
  turn: "but/and/because/since/now/when/while/though",
  goesOn: "because/since/when/while/though/that/if",
  longAgo: "years ago/back | long time ago | decades ago | last year/summer/winter/christmas | in the/early/mid/late 19*/80s/90s/70s/60s/eighties/nineties/seventies/sixties/noughties | in the early/mid/late 19*/80s/90s | in @years | as a child/girl/boy/student",
  past: `
    @longAgo | when i was a/little/small/young*/pregnant/expecting/at/1*/2*/3*/4*/5*/6* | born | my/his/her/the first/old operation/hip/knee | after/with my/his/her other operation/hip/knee
    when … years ago/back | when … last year/summer/winter/christmas | when … in @years | i/@who once`,
  lately: "last month | month/months ago/back",
  dated: "@op/operated/replaced/done | new hip/knee/joint",
  asks: "how many/often/common/likely | risk*/chance*/danger/likelihood of | scared/afraid/frightened/terrified/fear of | watch/look/looking/watching out/for | rate/rates/share/percentage/percent/proportion/frequency/incidence/prevalence/statistics/stats/figures/numbers/reports of/for/on/about | what/which share/percentage/proportion/number | patients/people report/reported/reporting | cover/covers/include/includes/measure/measures/track/record … rates | is it true/normal that you | does everyone/everybody",
  howTo: "how do/can/to … stop/prevent/avoid/keep | really stop/prevent/help | anybody/anyone/people/patients who had/has/have/got/get/were",
  maybe: "if/could/might/will/would/can/does/should | worried about | how … know/tell",
  cant: "can't/cannot | can no longer | unable to",
  atOnce: "sudden/suddenly | out of nowhere | out of the blue | all at once | was fine | just started/now | hour*/minutes ago | right now … just | within/in minutes/seconds | minutes/seconds after/later | half/an hour ago | in an instant | in one go | from one minute/moment to | just lost/stopped/dropped/collapsed",
  onset: "@atOnce | since … morning/night/evening/afternoon/*day | since breakfast/lunch/dinner/tea/teatime/supper/dawn/midnight/noon/today | since i/he/she got/woke/stood/sat up | came/come/went/gone/turned/started/happened/swelled/swollen overnight | overnight and | an hour ago | when i/he/she woke up | woke up with/and/unable | since i/he/she twisted/turned/bent/tripped/slept/moved",
  sudden: "@onset | and now @cant put | today/tonight/yesterday | this morning/afternoon/evening | last night",
  woke: "woke/woken",
  usual: "always/often/sometimes/usually | every/most/some day/days/time/night/morning | for … years/months",
  operated: `
    since … @op | @op/replaced/operated/done … days/week/weeks/fortnight ago/back | got/had … new hip/knee … days/week/weeks/fortnight ago/back | @op/replaced/done … yesterday
    @op/replaced/done … last/on week/*day | days/week/weeks after/since/post | post op | operated/replaced leg/knee/hip | from hospital | my/her/his/the/mum's/dad's new hip/knee | new hip/knee since/on/last | new hip/knee … days/week/weeks/fortnight ago/back | weight on/through new hip/knee | @op/operated/replaced/done last month | @op/operated/replaced/done … month/months ago | came/got/been/home/just/am/i'm out of hospital | @op was *day/yesterday/this/last | op/operated/surgery/surgical/operation/replaced leg/side/limb/foot | leg/side they/that operated/did/was | the new leg`,
  after: "after … @op/hip/knee",
  others: `
    how many/often/common/likely/realistic/probable/long/far/soon/good/high/well | how do/does/did/is/was/are/were people/others/patients/most/it/that/things/walking/life | how it/that/things/they/others goes/go/went/is/are/was/works | what/which … share/percentage/percent/proportion/part/fraction/number | chance/chances/odds/likelihood/probability/percentage/proportion/statistic*/data/results/outcomes/hope/prospects | likely/realistic/possible to/that
    what's/whats/what is/was it/that/life like | what happens/happened | what … expect | what do/did/have/can/will/would/could people/others/patients/other/most/they/it/i/he/she | will/would i/he/she/it/that/this/they/we/things/there/my/the | would/will @who | can/could/does/do/is/are/did … better/again/improve/easier/change/back/realistic/likely/possible | do/does/did/can/could/are/have/has/will/would/for people/others/patients/most/many/other/anyone/anybody/women/men | people/patients/women/men/others who/that can't/couldn't | people/women/men her/his/my/their age | rate/rates/fraction/experiences/stories/usually/typically | worth it/having | anybody/anyone my/her/his/their`,
  things: "toenail*/nail*/hair/grass/lawn*/hedge*/bread/food/cake/roses/wood/logs/peat*/turf/timber/trees/meat/vegetables/veg/flowers/cloth/fabric/paper",
  own: "@so/own/toe/finger/long/tall/some/fresh",
  mine: "my/her/his/our/their/@who @op/hip/joint | my/her/his/our/their/@who new/second/first/left/right/total/own hip/@op | i/@who had/got | in the new hip/knee | since | ago/yesterday/last/hospital | on *day",
  dementia: "dementia/alzheimer's",

  // 999
  noBreath: `
    not/isn't/stopped/stopping breathing | not/isn't really/even/actually breathing | no longer breathing | doesn't breathe | get him/her/@who to breathe | get my @who to breathe | no pulse | hasn't/not got a pulse | @cant/couldn't feel/find … pulse
    heart has/just stopped | heart has just stopped | hearts stopped beating | his/her hearts stopped | his/her hearts just stopped | doing/giving/needs cpr`,
  badBreath: "breathing very/too/well/properly/normally/right/easily/much/heavily/deeply/through/better | breathing so/as/that well/easily/deeply/much/badly | breathing all right",
  chest: `
    chest pain* | pain*/ache/aches/tightness/pressure/weight/burning/squeezing/crushing/cramp/something …so in/on/across/over/round/around/behind/into/through/inside …so chest | pain* in/down/from my/the/his/her leg/calf/arm/jaw/neck/back/shoulder/side and …so chest
    hurt*/ache*/aching/burn*/tight*/squeez*/sore/heavy feeling/sensation in/on/across/around …so chest | hurt*/ache*/aching/burn*/tight*/squeez*/sore/heavy in/on/across/over/round/around/behind/inside …so chest | chest …so hurt*/ache*/aching/tight*/heavy/burn*/squeez*/sore/painful | tight/sore/painful/aching/heavy chest | chest and …so arm/arms/back/jaw/neck/shoulder/shoulders …so hurt*/ache*/aching/painful
    holding/clutching/grabbing/holds/clutches/grabs his/her/at/my chest | clutching/clutches at his/her/my chest | elephant/vice/band/belt/stone/brick … chest | sitting/sits/stands/standing/pressing/presses/pushing/parked …so on my/his/her chest/breastbone/ribs/sternum/heart | band/tight*/squeez*/crush* …so ribs/breastbone | ribs/breastbone …so band/tight*/squeez*/crush* | chest …so killing me | chest …so like someone/somebody/something/elephant … on it | someone/somebody/something …so sitting/standing/pressing/sat on my/his/her chest | angina/gtn … spray … not/isn't/doesn't/didn't/hasn't | angina attack/pain | pain* …so down …so left arm | pain* …so arm/arms and …so jaw/chest/neck | pain* …so jaw/neck and …so arm/arms/chest | pressure/heaviness/discomfort/squeeze/cramps/stabbing/stabs/spasm/spasms/fullness/tightening/constriction …so in/on/across/over/round/around/behind/into/through/inside …so chest/breastbone/sternum/heart | chest pressure/tightness/heaviness/discomfort/tightening/spasms/cramp/cramps/ache/aches/burning | pain*/ache/tightness/pressure/weight/burning/band/hurt*/heavy/crushing/stabbing/squeez* …so breastbone/sternum | sternum/breastbone …so pain*/hurt*/ache*/aching/tight/heavy/burn* | heart pain/pains/hurts/aches | pain* in/on/around/near/by my/his/her heart
    chest …so vice/being/crushing/squeezed/clamped/clenched/pressure | weight/something/someone/somebody/brick/elephant …so on/across …so chest/breastbone/ribs/sternum`,
  upperBack: "upper back …so hurt*/pain* | pain* …so upper back",
  breath: `
    @cant/couldn't …so breathe | @cant/couldn't …so get/catch/draw/take …so breath/air | barely/hardly able to breathe | barely/hardly able to get/catch/draw/take …so breath | not/isn't getting …so air | hardly/barely/struggl*/hard/harder/trouble/difficult*/fighting …so breathe/breathing | struggl*/fighting/gasping for breath/air | struggl*/fighting/gasping/gulping/desperate/begging for …so breath/air/lungful/oxygen
    i'm/he's/she's/is/started/keeps/keep/been gasping/panting/wheezing/choking/suffocating | breathing/breathes …so fast/faster/quick*/rapid*/shallow | not/isn't …so breathing …so properly/well/right/normally | breathing is/has/gets/got/getting …so hard/harder/difficult/laboured
    out/short of breath …so sitting/lying/rest* | breathless …so sitting/lying/rest* | so/too/very breathless …so @cant | so/too/very short/out of breath …so @cant | too breathless to | hurt*/pain* … when/whenever/if/as …so breathe/breathing | hurt*/pain* … when/whenever/if/as i/she/he take/takes a/deep … breath | hurt*/pain* every time …so breathe | hurts to breathe | every/each breath hurts | @cant/couldn't …so suck/pull/gulp/fill …so breath/air/lungs | not/isn't …so enough air/oxygen | no air | starved of air/oxygen | air … won't/not/isn't/doesn't/can't go/going/get/getting/come/coming in/through/down | breath/breaths won't/not/isn't come/coming | lungs …so won't/not/aren't/isn't fill/filling/work/working | lungs …so closing/tight/shut | running out of air/breath | breathing through a straw | every/each breath is/feels/takes …so struggle/effort/fight/battle/agony
    trouble/problem/problems/difficulty/bother with …so breathing | trouble/problem/problems/difficulty getting/catching/drawing …so breath/air | breathing trouble/problem/problems/difficulty/difficulties | peching | gasps/pants/wheezes for/like | gasping/panting like | drowning on dry land | fighting/struggl* to get …so air/breath | breathing … drowning/gurgl*/bubbl*/rattl*/rasping | @cant …so talk/speak/finish/say …so sentence/sentences`,
  badBreathing: "breathing is/has/got/gets/getting/feels …so bad/worse/awful/terrible/funny/strange",
  outOfBreath: "breathless | short/out of breath | puffed out | can't catch my/his/her breath",
  wasBreathless: "@outOfBreath",
  hadToStop: "had to sit/rest/pause/lean/crouch | had to lie/lay down | had to stop halfway/half/on/and/to/for/at/after/twice/three/several/again/every/in | had to hold/cling/hang on/onto | breath/breathless/out …so had to stop | sat down on/halfway/half/and/in | couldn't go/carry on | couldn't go any/further | couldn't make it | couldn't get to/up/any/further | couldn't finish/reach",
  veryBreathless: "so/very/really/terribly/extremely breathless | so/very/really/terribly/extremely short/out of breath",
  effort: "stairs/step/steps/hill*/uphill/slope*/walk*/climb*/danc*/garden*/dig*/bend*/shop*/exercis*/run*/swim*/cycl*/bike/mow*/weight/overweight/unfit/smok*",
  attack: `
    having a stroke | having a heart attack | is/it's/be/like/this a stroke | is/it's/be/like/this a heart attack | if/whether/is … or a stroke | if/whether/is … or a heart attack | think* …so stroke | think* …so mini stroke | think* …so heart attack | sign/signs/symptom* of a stroke | sign/signs/symptom* of a heart attack
    just had a stroke | just had a heart attack | had a stroke yesterday/today/tonight/earlier | had a heart attack yesterday/today/tonight/earlier | had a stroke this/last morning/afternoon/evening/night | had a heart attack this/last morning/afternoon/evening/night | had a stroke … hour*/minutes ago | had a heart attack … hour*/minutes ago
    yesterday/today/tonight/earlier/morning/night … had a stroke | yesterday/today/tonight/earlier/morning/night … had a heart attack`,
  face: "face/mouth/smile …so dropped/drooping/droopy/droops/drooped/lopsided/wonky/crooked | side of …so face/mouth …so dropped/dropping/droop*/numb/down/dead | face/mouth …so fallen/slipped | one/left/right/his/her arm/hand …so hangs/hanging | arm/side/face …so gone/went …so numb/weak/limp/useless/paralysed | numb/weak/dead/paralysed …so side of …so body/face | side of …so body/face …so numb/weak/dead/limp/paralysed | @cant/couldn't move …so one/left/right side | @cant/couldn't feel/move …so side of …so body/face | @who/he's/she's/i've/i/just …so gone/went …so numb/weak/limp/dead/floppy …so down/on/all …so one/left/right/his/her/my side | one/left/right side …so gone/went/stopped …so numb/weak/limp/dead/floppy/working | face/mouth/smile/eye …so drooped/dropping/sagging/sagged/sliding/slid/hanging/twisted/uneven | half …so face …so numb/dead/droop*/dropped/hanging | half …so face/body …so numb | @cant smile",
  limp: `
    @cant/couldn't …so lift/move/raise/feel/use …so arm | arm …so numb/weak/dead/limp/useless/paralysed | one/left/right/whole side …so numb/weak/dead/limp/paralysed | numb/weak/dead/paralysed …so down …so one/left/right/whole side | gone/went …so weak/numb/limp/dead …so down/on …so side | arm/arms …so dropped/hanging/floppy`,
  lost: `
    @cant get …so words out | @cant find …so words | words won't/not/aren't come/coming/came out/right | words come/coming/came out …so wrong/muddled/jumbled | lost …so speech | @cant speak/talk/see
    gone/went blind | blurred/double vision | lost …so sight/vision | sight/vision/eyesight …so gone/went/blurred | @cant form/make/say/string/get/find …so words/word/sentence/sentences | @cant see …so out of | lost …so vision/sight/voice | gone/went …so blind | words …so jumbled/muddled/garbled/gibberish/stuck | words won't/not/aren't make/making/coming`,
  throat: `lip*/tongue/throat*/mouth …so swell*/swollen/closing/puff*/blown/huge | swollen/swelling …so lip*/tongue/throat/mouth | lip*/tongue/throat*/mouth/neck …so blew/blowing/ballooned/ballooning/puffed/puffy/puffing/enormous/massive/doubled/twice/thick | throat …so closing/closed/closes/tightening/tight/narrowing/shut/shutting …so up/in/off/after/since/and/swallow/breathe | blew/blown/puffed/puffing up …so lip*/tongue/throat/mouth
    @cant/couldn't/hard/struggl* …so swallow/swallowing and/since/after/because …so throat/tongue/tablet/pill/antibiotic/medicine`,
  puffedFace: "face/eyes/eyelids/cheeks/neck …so swell*/swollen/puffed/puffy/puffing/ballooned/ballooning/blew/blown | swollen/swelling/puffy …so face/eyes/eyelids/neck",
  pill: "tablet/tablets/pill/pills/antibiotic/antibiotics/penicillin/painkiller/medicine/medication/capsule/injection/dose/drug/ibuprofen/codeine/morphine",
  slurred: "slurred/slurring/slurs/slur | speech is/has/sounds/went/gone/getting …so funny/strange/odd/weird/gone | @cant speak/talk properly/clearly | he's/she's talking gibberish | sounds drunk | words back to front | speech/words/talking …so slurred/slurring/slurry/garbled/jumbled/muddled/gone/gibberish/gobbledygook | talking/speaking …so gibberish/gobbledygook/slurred/funny | @cant …so understand/make …so out a/what word/he/she/he's/she's",
  nonsense: `
    @who …so not/isn't making …so sense | i'm/am not making …so sense | doesn't know where he/she is | doesn't know where he's/she's | doesn't know what day | doesn't know who i/we | doesn't recognise me/us`,
  // Confused in the days after an operation, as a family tells it: "she is very spaced out", "has become delusional".
  muddledNow: "@who …so confused/muddled/disoriented/disorientated/delirious/delusional | @who …so spaced out | spent … spaced out | somewhat/increasingly delusional | become/became/becoming/seems/seem …so delusional",
  wishful: "delusional if/to | delusional thinking",
  justHadOp: "had/after/since … hip/knee …so replacement/surgery/op/operation | hip/knee replacement/surgery/op … *day/yesterday",
  notSelf: "@who …so not herself/himself",
  // A face that droops, also when it comes and goes. Only what has been so for years takes it away.
  palsy: "face/mouth/smile …so dropped/drooping/droopy/droops/droop | droopy/drooping …so side of …so face/mouth | facial palsy | facial droop* | mouth droop*",
  faceAlways: "always/usually | every/most day/days/time/night/morning | for … years/months | years ago | since birth/childhood | born with",
  // Redness that travels from a wound.
  streaks: "red streak*/line* … from/up/down …so wound*/scar/incision/cut/knee/leg/thigh/hip/stitches/staples/joint | red streak*/line* … spreading/spread/creeping/tracking | spreading … red streaks | spreading red lines | redness …so spreading/spread/spreads/creeping/tracking | spreading redness",
  // Worse from one day to the next, and ill with it: a sign of an infection.
  getsWorse: "worse/worsened/worsening …so daily | worse …so every/each day | worse day by day | worse by the day",
  feelsIll: "sweating/sweats/shivery/shivering | feel/feeling/feels …so awful/terrible/dreadful/rotten/unwell/ill",
  infectionTalk: "infection/infected/antibiotic*/incision/wound*/stitches | @operated",
  confused: "@who …so confused/muddled/disorientated/disoriented/delirious | feel*/felt/become/became/been/getting …so confused/muddled | disorientated/disoriented/delirious | confusion | seeing things | talking nonsense/rubbish/gibberish",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: `
    @cant/couldn't/won't …so wake/waken/rouse …so him/her/them/@who | can't/cannot/couldn't be woken/wakened/roused | @cant/couldn't …so get …so him/her/them/@who to wake/react/respond/open | impossible/hard/difficult to wake/waken/rouse | @who …so hardly/barely wakes/wake/woke | can/could hardly/barely wake/rouse | only wakes for | drift*/drifting off again | nobody/noone can/could wake/rouse | no one can/could wake/rouse | try/trying/tried … to wake/rouse …so him/her/them/@who
    @who …so not/isn't/won't/doesn't wake/waking/react/reacting/respond/responding | breathing but/and …so not/won't/doesn't/isn't wake/waking/respond/responding/react/reacting | not/isn't/doesn't/won't reacting/react | not/isn't/doesn't/won't answering/answer me | not/isn't/doesn't/won't/@cant open/opening his/her/their eyes | shake/shaking/shook …so him/her/them/@who … not/doesn't/didn't/nothing/won't | unresponsive | he's/she's/is/lying unconscious | nothing … wakes/wake/woke/rouses him/her/them | lies/lying/just there … not/doesn't/isn't/won't … answer/answering/respond/responding | doesn't/won't/not/isn't answer/answering/respond/responding/react/reacting … when/if i talk/speak/call/shout/shake/touch | @who … hasn't/haven't/not woken | and won't/doesn't wake/respond/react | won't wake this/now | @who … not/isn't/won't/doesn't/ain't …so stir/stirring/stirs/budge/responsive/conscious/moving/move … when/shake/shaking/shout/call/collapsed/floor/fainted | @who …so not/isn't/won't/doesn't …so stir/stirring/responsive/conscious | collapsed/fainted/floor/unconscious/passed/slumped … not/isn't/won't/doesn't …so stir/stirring/move/moving/respond/responding/react/reacting/wake/waking/answer/answering | won't/not/isn't/doesn't/hasn't/@cant …so come/coming/bring/came …so round/around/to him/her | won't/not/isn't/doesn't/hasn't come/coming/came round/around/to | @cant bring/get …so him/her/them/@who round | @cant bring …so him/her/them/@who around/back/to
    eyes … rolled/rolling back | no response/reaction/answer from/when/at/to him/her/@who/shaking/shouting | he's/she's lifeless | lying lifeless | isn't/not stirring/responding/reacting at/when/even`,
  wakes: "wake | wakes | waking | wake up | wakes up | waking up",
  noAnswer: "react* … tablets/painkillers/treatment/injection*/medication/medicine/cream/drugs | respond*/answer*/react*/answering … phone/letter*/email*/text/texts/message*/question* | respond*/answer*/react* to … calls",
  justWaking: `
    @wakes without … coffee/tea/alarm/alarms/clock | @wakes before … coffee/tea | @wakes in the morning/mornings | @wakes at weekends
    @wakes before/until/till noon/midday/lunch/lunchtime/nine/ten/eleven/twelve/9/10/11/12 | wake/waking @who/him/her/them in the mornings
    wake/wakes/waking/woken/woke … from/of the/an/his/her/a/my/general anaesthetic/anaesthesia/anesthetic/anesthesia | woken by my/his/her snoring
    afraid/scared/frightened/terrified/worried/fear/if that/he/she/my/i/they/of/you … won't/not/never/doesn't/don't/didn't/might wake/waking … after/from/during … op/operation/surgery/replacement
    heavy/deep/sound sleeper … hard/difficult/impossible to wake | hard/difficult to wake … heavy/deep/sound sleeper | hard/difficult to wake up when/if/after | @wakes … before noon/midday/lunch/lunchtime/ten/eleven/twelve on a/saturday/saturdays/sunday/sundays/weekends | sleeps like a log/baby/rock and nothing @wakes`,
  // these count next to another sign only
  disoriented: "don't/doesn't/didn't/not know/knowing what day/year/month it/its | doesn't/didn't/not know/knowing where he/she/hes/shes | doesn't/didn't/not/@cant recognise/recognize me/us/anyone/anybody/his/her",
  muddled: "@confused | @nonsense | confused/muddled | don't/doesn't/not know/knowing what day/year/month/time | don't know where i/i'm/we | @cant think straight/clearly | not thinking straight/clearly",
  sorePee: "hurt*/burn*/sting*/pain*/sore/agony … pee/peeing/wee/weeing/urinate/urinating | pee/peeing/wee/weeing/urinating … hurt*/burn*/sting*/pain*/sore | hurt*/burn*/sting*/pain* … pass/passing water/urine | pass/passing water/urine … hurt*/burn*/sting*/pain* | blood … urine/pee/wee/water | urine/pee/wee … blood/bloody/cloudy | urine/bladder/kidney/water/urinary infection | uti | cystitis",
  headKnock: "hit/banged/bumped/cracked/knocked/bashed/hurt … head | bang/bump/blow/knock … head | head injury",
  muddledBy: "confused/muddled/disorientated/disoriented/delirious/confusion since/from/after … @strongPill | since/after … @strongPill … confused/muddled/disorientated/disoriented/delirious/confusion | @strongPill … make/makes/made/making … confused/muddled/disorientated/disoriented/delirious",
  faint: `
    fainted/fainting | going to faint | feel*/felt faint | feel*/felt really/very/so/quite/all faint | feel*/felt a bit/little faint | pass*/passed out | out cold | blacked out | unconscious | @who/i/i've/just/has/have/suddenly/and/then collapsed | keeled over
    gone/went/all clammy | @who …so slumped | he's/she's/@who …so gone/went …so floppy/limp | lost consciousness | came/come over …so funny/queer/strange/faint`,
  screen: "text/letters/lettering/button/buttons/line/lines/box/font/print/page/writing/link/links/background/heading/title/icon/icons/number/numbers/menu/screen",
  onScreen: "@screen/the/on/in/under/over/a/is/are/so/very/too/of/and/this/that/your/here/rather/quite/really/bit/looks/look/all/for/me/to/read",
  colour: `
    lip/lips/mouth/tongue/skin/face …so blue/bluish/blueish/grey/pale/purple/blotchy | blue/grey/pale/purple/blotchy lips/skin/face | very/so/deathly pale/grey/blotchy
    white as a sheet | grey/blue colour`,
  pale: "he's/she's/@who …so gone/went/turned/turning/going/looks/looking …so pale/grey/blotchy/blue | i'm/i've/i …so gone/going/turned/turning/look/looking …so pale/blotchy/blue",
  limbColour: "finger*/feet/foot/toes/hand*/leg …so blue/bluish/blueish/grey/purple/white/blotchy",
  limb: "leg/legs/foot/foots/feet/toe/toes/calf/calves/shin/ankle/thigh",
  limbCold: "@limb …so cold/colder/freezing/frozen/icy/icey/ice/chilled/chilly/cauld/baltic/cool/stone/perishing | ice/icy/freezing/stone/cold/cool/frozen/chilled …so @limb | @limb … numb/dead/tingl*/pale/white/blue/grey/purple and …so cold/freezing/icy/icey/ice/cauld/stone | no warmth in/left …so @limb | @limb … cold/freezing/icy/icey/ice/chilled/cauld … touch",
  bloodless: "dead white | pale/paler/white/whitish/pallid/ghostly/ghost/chalky/chalk/wax/waxy/marble/marbled/blue/bluish/blueish/grey/gray/greyish/purple/mottled/blotchy/colourless/colorless/bloodless/corpse | numb/tingl* | lost/losing/no/without/drained …so colour/color/feeling/sensation/pulse/blood/circulation | @cant/couldn't …so feel/move | block of wood/ice | wooden",
  limbPale: "@limb …so dead white/pale | @limb …so pale/white/whitish/pallid/ghostly/chalky/waxy/marble/blue/bluish/blueish/grey/gray/purple/mottled/colourless/bloodless | @limb …so lost/no/drained …so colour/color",
  noFeeling: "numb/cold/freezing/icy/icey/ice | lost/no/without …so feeling/sensation | @cant/couldn't …so feel/move | block of wood",
  icy: "ice/icy/icey/stone/freezing cold | like/as ice | stone/icy/icey | freezing to",
  limbTurned: "finger*/feet/foot/toes/hand*/leg …so gone/went/turned/turning/going …so blue/grey/purple/white/blotchy | @limb …so gone/went/turned/turning/going …so marble/dead/ghostly/ghost/chalky/chalk/completely white/pale/blue/grey",
  bruise: "bruis*/winter/nail*/paint*/varnish/sock*/shoe*/slipper* | in the/this cold | when/if … cold | cold weather/water/day/days/outside/morning/mornings",
  spots: "rash/spots",
  pressed: "press/pressed/pressing/presses | glass test | with/under a glass | doesn't/not/won't fade/disappear",
  heart: "heart/pulse …so beating/beats …so fast/quick/quickly/hard | heart/pulse …so racing/pounding/hammering/thumping/fast | heart is/beating/beats/going …so faster | fast/racing/rapid pulse/heart/heartbeat | heart … clappers | out of my/his/her chest",
  flutter: "palpitation*",
  dizzy: "dizzy/faint/lightheaded/sweating/sweaty/clammy/breathless | light headed",
  strongPill: "morphine/oramorph/oxycodone/oxycontin/oxynorm/tramadol/codeine/co-codamol/cocodamol/dihydrocodeine/fentanyl/buprenorphine/tapentadol/patch/patches/painkiller/opioid/opioids | @pills",
  gotIt: "taken/took/had/swallowed/given/gave/swallowed/stuck/put | doubled up",
  doubled: "double/doubled/twice/triple/again/extra | two/second/extra/another/three dose/doses/lot/lots/patch/patches | two instead of one | too many/much | more … than",
  mistake: "mistake/mistakenly/accident/accidentally | mixed up | without thinking",
  drowsy: "sleepy/drowsy/groggy/woozy | @cant …so stay/keep …so awake | keep/keeps/kept falling asleep | nodding off | hardly/barely stay/keep …so awake | @cant …so keep my/his/her eyes open",
  took: "taken/took/swallowed/downed/necked/gulped/consumed/ingested/takin/overdosed",
  many: "eight/nine/ten/eleven/twelve/fifteen/sixteen/twenty/thirty/forty/8/9/10/11/12/14/15/16/18/20/24/30/40/50",
  overdose: `
    ate/eaten/scoffed/popped/drank …so all/whole/entire/handful/bottle/packet/box …so @pills | popped/scoffed …so @many …so @pills | overdose* | @took …so too many … @pills | @took …so too much … @pills | too much paracetamol/morphine/codeine/ibuprofen | going to take all my/the/these @pills tonight/now/today/together/at/and | want to take all my/the/these @pills | thinking of/about taking all my/the/these @pills | how many … @pills … kill/die | lethal dose/doses | saved/saving/stash/stashed/hoard/hoarded/hoarding … @pills | lost count … @pills | @took …so double/twice/triple …so dose/@pills
    @took …so whole/entire packet/box/bottle/strip/lot/pack | @took …so whole/entire packet/box/bottle/strip/lot/pack | @took the lot | @took …so handful/bunch/pile of … @pills | @took all … at once/together | @took all … in one go | @took … @pills … in one go | @took … @pills all at once | @took them all at/together/this/last/tonight | he's/she's/he/she taken/took all his/her/the … @pills | swallowed all/everything/handful | swallowed the/a whole/entire/lot/handful/bottle/packet/box | @took …so too/way/far too many/much | @took …so load/loads/heap/heaps/lots/ton/tons/stack/fistful/dozens/dozen/mouthful/handfuls …so @pills | @took …so entire/whole/full/all/huge … strip/packet/pack/box/bottle/handful/lot/blister/tub/jar | @took …so handful/handfuls/fistful | @took all/everything … left/house/cupboard/cabinet | @took …so double/triple | too many …so @pills … dizzy/sleepy/sick/drowsy/now/tonight/today/help | overdosed/od'd/oded on | @took …so @many extra/more | want/going/gonna/thinking/plan/planning/might to/of …so take/taking/swallow/swallowing …so all/every/whole …so @pills
    @took …so whole/entire/full week/weeks/month/months … @pills | two/three/four times the/my/his/her dose | @took/had/given/giving/gave … two/three/four/five/ten times …so dose/amount/@pills | downed/necked/gulped/scoffed/swallowed all …so @pills`,
  allPills: "i've/i/he's/she's/he/she @took all my/the/his/her @pills | i've/i @took all of my/the @pills",
  manyPills: "@took …so @many …so @pills | @took …so about/around/roughly/maybe/perhaps/probably/over/another/least/than/already …so @many …so @pills | had @many …so @pills today/tonight/already/since/this/all/in | had about/around/over/nearly/already @many …so @pills",
  overDays: "this/all/per/each/every week/month/fortnight/year | in/over/within a week/month/fortnight/year | a/per/each/every day | in/over/within/for/these … days/weeks/months | so far | since the/my/his/her … @op/operation",
  pouring: `
    blood everywhere | blood all over | pouring/gushing/spurting/streaming/pumping …so blood | blood is/keeps/just/was pouring/gushing/spurting/streaming/pumping | blood pouring/gushing/spurting/streaming/pumping out/from/down/through/everywhere/of/onto | pool/puddle* of blood | haemorrhaging/hemorrhaging
    losing/lost …so blood | soaked/drenched/covered in/with/through/by …so blood | blood …so soaked/drenched | bleeding heavily/badly/loads/profusely | bleeding really/very/quite/so heavily/badly/much | bleeding a lot | bleed* …so won't/not/doesn't/isn't …so stop* | won't/doesn't/not stop/stopped/stopping bleeding
    @cant/couldn't stop …so bleed*/blood | bleed* …so @cant/couldn't stop | bleeding like a | bled/bleeding through | blood …so squirt*/spray*/gush*/spurt*/flooding/streaming | squirt*/spray*/gush*/spurt* …so blood`,
  blood: "bleed* | nosebleed* | nose/gums … bleed* | blood … coming/pouring/running/dripping/from/out",
  nonstop: "won't/not/doesn't/isn't/hasn't …so stop/stopping/stopped | @cant/couldn't …so stop | keeps/kept/still …so coming/bleeding/pouring/running | nonstop | non stop",
  fall: `
    fell/fallen/tripped/slipped/stumbled/tumbled/toppled/skidded | had/took/taken/have/taking …so fall/tumble/slip/stumble/spill/flyer/header | after/since a/my/the/her/his/that fall/slip/tumble/stumble | wee/bad/nasty fall/slip/tumble | mat/ice/floor/leaves slip | i/my/he/she/@who …so slip/fall/trip/drop down/on/in/over/yesterday/*day | *day/yesterday/morning/night i/my/he/she/@who slip/fall/trip
    lying/stuck/@who …so on the … floor/ground | came/come a cropper | went flying | been on the … floor/lino/carpet/ground/pavement | i'm/we're on the … floor/ground
    down i/he/she/we went | i/he/she/we/@who/and went down | went/gone/pitched/keeled over | went my/his/her/full length | came/come/coming off | legs/leg/feet/foot … under/apart | missed/lost …so step/stair/kerb/footing/balance | knocked/pulled/pushed/tipped … over/down/off | ended up on | crashed/slid/came/sent … floor/ground/down/flying/stairs/steps | found …so floor | head over heels | rolled/slid out/off | caught my/his/her | landed … floor/deck/ground/concrete/knee/hip/side/bum/hard | had/took/taken …so fall/tumble | crashed …so down/over | landed on/hard/badly/awkwardly | took a tumble | gone/went over/down on/hard/in/and | fell/fallen …so stairs/steps/hallway/bathroom/shower`,
  wentDown: `
    @fall | arse/base over | stacked/decked it | in a heap | on the/my/his/her floor/face/backside/bum/back | on my/his/her side | face planted | sat down hard | sank to | crumpled/buckled | pitched forward/over | and drop/dropped | fall/falling down/in/on/over/off/onto | found beside/under/in | missed … step/stair | knee/knees … from under | off my/his/her/their feet | over i/he/she went | lurched | crashed into | knocked/bowled over | a burton/wobble/spill/purler/dive/cropper/nosedive/wallop/tumble | came down hard/on | *slid | somersault* | hit the floor/deck/ground/pavement/concrete | leg/legs … gave way`,
  cantGetUp: "@cant …so get/stand …so up | @cant get …so off the floor/ground/carpet | @cant lift/move her/him | stuck on the | daren't/afraid/scared/frightened …so move | floor/ground and …so @cant move | @cant move and …so floor/ground | @cant …so get/lift/move/pick/raise him/her/them/@who …so up/off",
  cantStand: `
    @cant/couldn't …so stand/walk | hasn't/haven't/not/isn't …so stood/walked/standing | tries/try/trying to stand | @noWeight | @cant move …so leg/hip/it | @cant take …so step`,
  opLeg: "my/his/her/the/that/this …so operated/op/surgery/surgical/operation/new/replaced/replacement/prosthetic leg/side/limb/foot/one/joint | operated/op/surgery/surgical/new/replaced leg/side/limb | leg/side they/that/which operated/did/was/had | the new one",
  noWeight: `
    @cant/couldn't/hasn't/haven't/isn't/not …so put/get/bear/keep/take/pit/putting …so weight/pressure | @cant/couldn't put any/my/her/his wait on | put/get/bear/keep/putting no weight | @cant/couldn't/hasn't/haven't/isn't/not …so put/lean/step/stand/walk/tread/putting/standing/walking …so on it | @cant/couldn't/hasn't/haven't/isn't/not …so put/get/lean/step/stand/walk/tread/putting/standing/walking …so on/under/to …theLeg leg/foot/side/hip | @cant/couldn't/hasn't/haven't/isn't/not …so put/get/putting …so leg/foot/heel/it …so floor/ground | @cant/couldn't/hasn't/haven't/isn't/not …so put/putting …theLeg leg/foot/heel/it down
    won't/not/doesn't/hasn't …so take/hold/holding/carry/carrying/held me/any/weight/up/him/her | won't/not/doesn't/hasn't/isn't/@cant/couldn't …so take/bear/hold/support/carry …so weight/pressure/load | won't/doesn't/not …so hold/support/carry/take me/him/her/up | @cant/couldn't …so step/tread/stand/lean/walk/push …so down/on/onto/with …so @opLeg | @cant/couldn't …so stand/step/tread/lean/walk on/onto my/his/her/the/it/that …so leg/foot/side | @cant/couldn't bear/take/stand putting/to …so weight/foot/leg | @cant/couldn't/not …so weight/weightbear bear/bearing | weight …so on @opLeg …so impossible | leg …so gives/giving/gave/buckles/buckling/collapses/folds …so way/out/under/when`,
  theLeg: "the/my/his/her/this/that/new/operated/op/replaced/left/right/bad/sore/other/poor",
  // after a fall, more words tell that a leg doesn't carry any more
  offLegs: `
    @cant/couldn't/won't/hasn't/haven't/isn't/not/doesn't/didn't … stand/stood/standing/rise/walk/walked/walking/step/weight/pressure/lean/upright/bear/straighten/move/moved/moving/hold/holding/held/carry/carrying/support*/take/taking/use/work/have/ground/floor/feet/down/put/do/under/touch/lift/budge
    leg/legs/hip/knee/foot … useless/wrong/buckles/collapses/dead/folds/gives | no use/good | won't let me/her/him | drag/dragging … leg/foot | crawl* | shuffl* on | wheelchair | carried/carry/lift/lifted me/him/her/to | in/to bed/chair since | hop/hops | hopping on/about/around/along/everywhere/and/only | refuses to | dangl*/floppy | on one leg
    too sore/painful/bad/weak to … on/stand/walk/step/move | when/if/time/whenever i/he/she/we … stand*/step*/walk*/weight/touches | scream*/yelp*/yell* | no/non weight | @cant …so get back on`,
  hurtHead: "hit/banged/bumped/cracked/hurt/knocked/landed …so head/neck/back/hip | head/neck/back/hip …so hurt*/bleeding/painful/hit",
  story: "x-ray | new one | need*/want* … ~", // ~ is the new hip that "quiet" took out
  numb: "numb/tingl* | @cant feel | lost … feeling | without/no feeling/sensation",
  strong: "terrible/awful/severe/unbearable/excruciating/horrible/bad/badly/agony | so much",
  hip: "hip/hips",
  badHip: "@strong … hip | hip … @strong",
  badPain: "@strong … pain*/hurt*/ache*/aching | pain*/hurt*/ache*/aching … @strong | agony | hurts like hell/mad | terribly/horribly/awfully/severely painful/sore | hurt*/pain*/ache* … terribly/horribly/awfully/severely",
  hipOut: `
    hip/joint/replacement …so popped/slipped/come/came/gone/jumped out | hip/joint …so popped/slipped/come/came/gone …so place
    out of its/it's/the socket/joint | dislocat* … hip/joint | hip/joint … dislocat* | hip/joint/replacement/prosthesis/implant/ball …so out/slipped/popped/jumped/shot/come/came/gone/sprung/moved/jerked …so out/off …so socket/place/joint/cup/position | hip/joint/replacement/prosthesis/implant …so shot/sprung/flew/fell/jerked/falling/sliding/slid out | popped/slipped/put my/his/her …so hip out | hip …so out …so place/joint/socket | felt/feel/heard/had …so hip/joint/replacement …so slide/slip/pop/come/jump/go/sliding/slipping/coming out`,
  putOut: "put …so hip out",
  pop: "heard/felt/was/with/gave a/something/it …so pop/popped/crack/cracked/clunk/clunked/snap/snapped/click/clicked | hip/knee/joint/leg/something …so popped/cracked/clunked/snapped | loud/big/sudden/horrible/almighty pop/crack/clunk/snap/click | sudden/loud/heard/felt/awful/massive/huge/almighty/big/nasty …so pop/popped/crack/clunk/snap/click/crunch/bang/thud | something …so snapped/cracked/crunched/gave/clunked | gave/went/gone with a pop/crack/clunk/snap/bang/thud",
  odd: "gone/went/looks/feels/is/sits …so funny/odd/wrong/strange/loose | gone/went/looks/feels/is/sits/turned/turns/locked …so funny/odd/wrong/strange/loose/frozen/stuck/locked/crooked",
  bent: "leg/knee/ankle/foot/shin …so bent/twisted/crooked/deformed/misshapen | bent/twisted/crooked/deformed/misshapen leg/knee/ankle/foot | leg/knee/ankle/foot …so out of shape | leg/knee/ankle/foot …so changed shape",
  injury: "injury/accident/crash | knocked over/down | hit by",
  bentWrong: `
    leg/legs/foot/knee/ankle …so pointing/facing/turned/sticking/hanging/lying/bent/at …so @wrongly way/angle/direction | it's/is bent/turned/pointing/twisted the/a @wrongly way/angle/direction`,
  wrongly: "wrong/funny/odd/strange/weird",
  slightly: "a bit/little/tad/touch | slightly",
  legTurned: "@shorter | @turned | leg/legs/foot/toes … points/point/faces/turns/turn/pointing/flopped/flops/twisted/facing/sticking … @wrongly/sideways/out/outwards/inwards/backwards/side | leg/legs/foot … inch/inches/cm/bit shorter | leg/legs/foot/toes … rotated/skew*/askew/rolled/twisted/crooked/angle/@wrongly/sideways/inwards/outwards/backwards | shorten*",
  shorter: "leg/legs/foot …so shorter | one leg …so short | leg/legs/foot … inch/inches/cm/centimetres shorter",
  turned: "leg/foot …so turned/turning/twisted/pointing …so in/out/inwards/outwards/sideways | shorter and …so twisted/turned/bent | twisted/turned/bent and …so shorter | leg/foot/toes points/point/flops/flopped/lies …so in/out/inwards/outwards/sideways",
  cantMoveIt: "@cant/couldn't move …so leg/hip/it",
  dying: "i'm/he's/she's/@who dying/dieing | @who is/are/may/might/must/looks dying/dieing | @who is/are/may/might/must/looks now/really/actually/just/be/like dying/dieing | think my … is dying",
  ambulance: `
    i/we/he/she/husband/wife/mum/dad need/needs an ambulance | can/could you/someone/somebody … ambulance | send/get/call/phone/ring an/the/for ambulance | send/get me/us/him/her an ambulance | ambulance now/please/quick/quickly
    call/phone/ring 999 now/please/quick/quickly/for | please/someone/somebody/quick/quickly/help call/phone/ring 999 | it's an emergency | this is an emergency | emergency please/help/now | call/phone/ring/send for an ambulance`,
  emergency: "emergency | i need help now/immediately/urgently/quickly/quick | need help now/immediately/urgently/quickly/quick | urgent help | please help me now | help me now",
  wrong: "something* …so wrong",
  badlyWrong: `
    seriously/badly/terribly/very/really wrong | @who/i'm …so not …so right | @who …so not …so himself/herself | @who looks dreadful/awful/terrible | really/seriously ill/unwell/poorly`,
  unwell: "unwell/ill/poorly/awful | rotten/rough/ropey/grotty/lousy/dreadful",
  point: "@cant/don't/doesn't/didn't see the/any/a/much point/sense/use | no/any/the/little/much/what/what's/whats point/use/sense | what's/whats/what is the point/use/sense/good",
  die: `
    want/wants/wanted/wanting/wish/wishes/like to die | just want …so die | want/wants to be dead | rather/sooner die/dead | rather/sooner be dead | rather/sooner/well not be here/alive/around | not/wouldn't mind dying/dead | wish i was/were/could dead/die | wish i/i'd be/had/died dead/died | ready to die | want* to not exist
    don't/doesn't/didn't want to be here …so anymore | just/really don't want to be here | don't/doesn't want to be alive | don't/doesn't want to wake up anymore/again/tomorrow | want/wants/wanted/going/thinking/thought/thoughts/think/feel/urge/plan/planning/might/could/i'll/tried/how/about/of …so kill/killing myself/himself/herself | kill myself tonight/today/now/tomorrow
    suicide/suicidal | end/ending my/her/his life | end/ending my/her/his own life | end/ending it all | wants/want/wanting to end it | life/life's/lifes … not/isn't/hardly/barely worth | better off dead | think/thinking/thought/thoughts about/of ending it | no reason being alive | @point being alive/here/anymore | the point in/of living like this | take/taking my/her/his own life
    @point in/of waking up | goodbye/farewell/suicide note/letter/letters | jump/jumping/throw/throwing …so off/from/out … bridge/balcony/window/roof/building/cliff | jump/jumping/throw/throwing …so in front/under … train/bus/car/lorry | want/wants/wanted/going/thinking/plan/planning/thought/thoughts/could/might …so hang/hanging/drown/drowning/shoot/shooting/gas/gassing myself/himself/herself | top/topping/off/offing/do/doing myself/himself/herself in | top/topping myself/himself/herself | finish/finishing it all/tonight | finish/finishing myself off | going/gonna/want/ready/plan/planning/about to end it/everything/things | end/ending things/everything/it for/tonight/now/today/tomorrow | going/want/wants/planning to jump tonight/now/today/tomorrow | take/taking my/his/her life | go to sleep and never | i/i'll/i'm won't/not be here/around/alive tomorrow/anymore/much/by | be dead by/tomorrow/tonight | goodbye to this/the world/life | goodbye to everyone tonight/now/forever`,
  noLife: `
    don't/doesn't/didn't want to live | no longer want/wants to live | @cant go on living | @point living/life | @point in/of living/life | nothing/reason/worth/bother … live/living/exist/existing | given up on life | don't/doesn't want to go on | don't think i can go on living
    tired/sick/weary/fed/bored/done/finished/through/enough of/with/up … living/life/being/existing/alive | don't/couldn't/not/doesn't care/bothered/fussed if/whether i/he/she live/lives/die/dies/wake/wakes | lived/been …so long enough/too | lived too long | @nothingLeft | not/isn't/hardly/barely worth living | arsed/bothered/bother with living/life | no/any/lost/gone … wish/will/desire to live/wake/stay/stick/go/carry/be | waiting to die | why … still here/alive`,
  nothingLeft: `
    nothing left for/in me/us/him/her | no/not/nothing/anything/never/nobody/can't … left/reason/thing … stay/stick/sticking/stop/stopping around/about/for | nothing/not/no/can't … thing … look/looking forward to | nothing to look forward to | no/not/nothing/@cant … reason/reasons/left/worth … get/getting out of/up …so for/bed | no/not/nothing/@cant … reason/reasons … see/seeing/carry/carrying/keep/keeping/go/live/living/drag/wake/be/stay
    nothing ahead/in front of me | future worth | not/no/don't/doesn't want*/care/have … future | @cant see … future | no future for me/him/her | what's/whats it all for | what is/was/am it/i all for | what's/whats it all in aid | what is it all in aid | what am i even/still/getting/here … for | what … getting out of/up …so for/bed`,
  liveIn: "live/living/life in/with/alone/near/at/on/far/abroad/downstairs/upstairs/there/here/next/like/off/by/under/close/on/without | go on like/with/to/holiday/a/the/about/doing | being a/the/in/on/so/told/stuck/sore",
  noWaking: "never wake up again | sleep/asleep …so forever/for good | never waking | sleep/asleep and never/not wake up | sleep/asleep tonight/now/forever and never/not wake up | wish*/hope*/hoping/pray* … don't/doesn't/didn't/won't/wouldn't/not/never … wake/waken/waking | wish*/hope*/hoping/pray* … don't/doesn't/didn't/won't/wouldn't/not/never … see/be here/around/morning/tomorrow | not/never waking up again",
  notRound: "wish*/hope*/hoping/pray*/suit/mind/mercy/blessing … i/he/she … don't/doesn't/didn't/won't/wouldn't/not/never … come/coming round/out/through | wish/let/want/wants/just/could …so slip/slipping/fade/fading/drift away | want/wants to fade | let him/her/me fade",
  wantsNoWaking: "don't/doesn't/didn't/never want/wanted to wake up any/anymore/again/ever | no longer want/wants to wake up | want/wants/wish/like/love … never wake up again | tired/sick/weary/fed/done/enough … waking | don't/doesn't want to wake up",
  anaesthetic: "anaesthetic/anaesthesia/anesthetic/anesthesia/operation/surgery/theatre/operating",
  wakeWith: "wake/waking up … times/twice | wake/waking up at/with/from/every/because/stiff/sore/aching/all/during/halfway/half/after/needing/to/still/without/on/unable/early/before/so/too/alone/my/him/her/everyone/people | wake/waking up and find/see/have/be/feel/still | wake/waking up in pain/agony/the",
  anotherYear: `
    @cant/don't/doesn't/not/shan't/won't/wouldn't want/wanting/need/needing/care/face/see/bothered/fussed … another/next/more/new year/years/christmas/spring/summer/winter/birthday/tomorrow | @cant see myself … next year/christmas/birthday/summer | not/don't/doesn't/couldn't bothered/fussed/care/mind if/whether i/he/she … see/here/wake/live/last/make`,
  noGoingOn: `
    @point in/of/me/him/her … going/carrying/getting/keeping on/up/going | @point going/carrying/getting/keeping on/up/going | bother/bothering/reason … go/going/carry/carrying/get/getting/keep/keeping/wake/waking on/up/going
    why … keep/keeping …so going | @point in/of/me/him/her … dressed/washed/better/well/eating/trying/bed | @cant face going/carrying on | why i/he/she … should/must go/carry/keep/live/get on/up/going`,
  // "I can't see the point any more", but not "… of the exercises"
  noPoint: "@point anymore | @point in/of/to it/anything/everything/tomorrow | @point in/of/to …so all | @point in/of/to any of it/this | @point in/of me/him/her anymore/now | @point in/of me/my/him/his/her … being/here/alive | @point in/of another/any/next … year/years/christmas/birthday/summer/winter/spring/day/morning/morrow | @point staying alive/here | @point in/of staying alive/here | @point in/of living",
  ofWhat: "point anymore of/in/to/with/when/if | point in/of/to anything/everything/it/all … he/she/they/that/when/if/until/with/unless | year/years/christmas/birthday/summer/winter/spring/day/morning of/on/with/waiting/like/at/in/without/before/until/as",
  // "What's the point of all the cryptography?" is about this page, and "… of all the exercises?" about care. But "… of all the
  // pain?" and "… of all the exercises and all the pain?" are about life. Seven other languages have the same two lines.
  ofThings: `
    point/sense/use/good in/of/to all the/these/those/this/that/your/our/my cryptography/encryption/code/maths/math/numbers/figures/percentages/statistics/stats/data/tables/agents/robots/websites/sites/desks/hospitals/questions/cards/buttons/exercises/physio/physiotherapy/appointments/forms/paperwork/letters | point/sense/use/good in/of/to all of the/these/those/this/that/your/our/my cryptography/encryption/code/maths/math/numbers/figures/percentages/statistics/stats/data/tables/agents/robots/websites/sites/desks/hospitals/questions/cards/buttons/exercises/physio/physiotherapy/appointments/forms/paperwork/letters
    point/sense/use/good in/of/to all the/these/those/this/that/your/our/my hidden/made/other/different/hospital/breathing/silly/stupid cryptography/encryption/code/maths/math/numbers/figures/percentages/statistics/stats/data/tables/agents/robots/websites/sites/desks/hospitals/questions/cards/buttons/exercises/physio/physiotherapy/appointments/forms/paperwork`,
  andTheRest: "@point in/of/to all … and/or/nor …so pain/suffering/misery/everything/anything/life/living | @point in/of/to all … and/or/nor … it all | @point in/of/to all … and/or/nor … all of it/this",
  // These count whatever else stands there, and no point in being here does without a word about an appointment
  ofLife: "no/any/lost/little meaning/purpose in/of/to my/his/her/this life/existence | no/any/little meaning/purpose in/of/to life/living | @point in/of/to my/this/his/her/our life/existence | @point in/of/to life/living/existing/existence | my/his/her/this life has/had/got no/little … point/meaning/purpose/sense | life has/had/got no/little … point/meaning/purpose/sense",
  beingHere: "@point in/of being here | @point being here",
  hereAt: "so/early/hours/at/for/until/before/today/tomorrow/tonight/overnight/surgeon/doctor/nurse/appointment/scan/holiday/clinic/website/page",
  withWhat: "on/up/anymore/longer/cope with/like/doing/to/at/in/without/because/walking/working/paying/waiting/living/as/using/taking/about/early/for/from/trying/before/until/holiday/a/the | stop hurting/aching",
  hurting: "hurt/harm/hurting/harming/cut/cutting myself/himself/herself",
  harm: `
    @hurting …so on purpose/deliberately | on purpose/deliberately …so @hurting | self harm* | slit/cut/cutting my/his/her wrists/wrist | cutting my/his/her arms/arm/thighs/skin | razor/blade … my/his/her arm/arms/wrist/wrists/thigh/thighs | @hurting and …so don't want to stop | started/start/starting/been cutting again | back to cutting | urge/urges to cut`,
  hurtsSelf: "want/wants/wanted/wanting/urge/urges/thinking/thoughts/thought/tempted/need/keep/keeps/stop/been/started/start/starts/about/like/of/from …so @hurting | plan/plans/planning/planned/going/gonna/will/might/i'll/ready/intend/could/may/afraid/scared/worried/fear/close/tried/trying …so to/i/i'll/of …so @hurting | plan/plans/planning/going/gonna/will/might/i'll/ready/could/tried …so @hurting",
  byAccident: "garden*/kitchen/stair*/step/steps/kneel*/bend*/lift*/shav*/cook*/secateurs/shears/mow*/hedge/roses/brambles/exercis*/physio/walk*/bath/shower/fall/falling | afraid/scared/worried/frightened of/about/i | without @hurting",
  ifGone: "if/when i/a/he/she …so wasn't/weren't/isn't here/around/alive/there | if/when i/a/he/she just wasn't | if/when i/a/he/she …so gone/dead/died/stopped/popped/disappeared/vanished | if i/a/he/she … didn't/don't/doesn't/never … wake/round/through/home/back | without me/him/her",
  busy: "without me/him/her *ing/at/on/for/in/when/while/to/there",
  easier: "better/easier/happier/kinder/nicer/simpler/free/relief/relieved/less/mercy/blessing/notice/noticed/miss/missed/care/suit/fine/manage/loss/grand/better/restful/tidy/bother/worry/nicely/world",
  despair: `
    hate who i've become | hate the person i've become | life …so like a prison … @cant get out | rather it just stop/stopped/ended | want*/wish/rather …so it all/everything …so end/stop/stopped | no way out | @cant see a way out | @cant see a/any future | without me in it | taking/take up space | nobody/noone/anyone/anybody … would/will/who'd miss me | nobody/noone needs me anymore | i'm/i …so a burden to/on everyone/everybody/all | no use/good to anyone/anybody/man/nobody/neither | waste of space/oxygen/skin | outlived my/his/her | just/only/nothing …so a burden/nuisance | she's/he's/i'm only/just in the way | useless old
    waiting for/on …so undertaker/reaper/lord/god/end/maker | god/lord/jesus … take/collect/fetch/leaving/forgot/forgotten/call me/him/her | pray/prays/praying to be taken/go | look/looking/looked/stare … @pills and/an think/thinking/thought/wonder* | stopped wanting to be here/alive | stopped wanting a/any/to future/tomorrow/live | no wish for/to tomorrow/live | no wish to be here/alive | better out this/the world | better out of this/the world | hope/hopes/hoping/wish … heart gives/give/giving/stops out/beating | hope/hopes/hoping/wish … surgeon/surgeons hand/knife slips/slip | care whether/if i/he/she live/lives/im/hes/shes or/here/alive | hopes/hope/hoping each/every … his/her/my last | will to stick around/live … gone/went/left | ready for the off`,
  cantGoOn: "@cant go/carry on anymore/longer | @cant go/carry on any longer | @cant cope anymore/longer | @cant cope any longer | don't think i can go/carry on | @cant face tomorrow/another day/morning",
  despairAlone: "i @cant go/carry on | i just/really/simply @cant go/carry on | i @cant do this anymore | i just @cant do this anymore | i just want/wish it all/everything to be over | i want/wish it all/everything to be over | i just want all this/that/of to be over",
 dieAlone: "die | to die | dying | be dead | to be dead | dead | drop dead | kill me | kill myself | to kill myself | killing myself | end it | end it all | to end it all | end my life | to end my life | take my own life | commit suicide | suicide | not be here | not be here anymore | not be here any more | to not be here | not be alive | not live | not live anymore | not live any more | stop living | not wake up | to not wake up | never wake up | never wake up again | not wake up again | sleep and never wake up | sleep and not wake up",
  // 111
  thinners: "blood thinner* | apixaban/rivaroxaban/edoxaban/dabigatran/warfarin/clopidogrel",
  bleeding: `
    black poo*/stool* | poo*/stool* … black | blood … poo*/stool* | poo*/stool* … tar/tarry | tarry … poo*/stool*`,
  vomitBlood: "throwing/bringing/threw/brought up …so blood | vomit* …so blood | being/been sick … blood | blood …so vomit* | vomit*/sick/brought … coffee grounds",
  coughingBlood: "cough* … blood | blood … cough* | blood … hankie/hanky/tissue/tissues/handkerchief | spat/spitting/spit out/up blood | cough* …so up/out …so red",
  clot: "think*/sure/reckon* … clot/dvt",
  swollen: "swollen/swelling/swells/puff*/plump*/bigger/larger/twice/size/balloon/ballooned/ballooning/blown/inflated/pumped/bulging/fat/fatter/thick/thicker/thickened/chunkier/huge/massive/enormous/marrow/trunk/sausage/stretched/straining/glossy/burst | rugby/foot ball",
  calf: "calf/calfs/shin | lower leg/legs | back/bottom of/a …so leg/foot | leg/foot …so below/under/underneath/bottom | below …so knee | knee down | knee to ankle",
  oneSide: "side they | left/right one | one/left/right/operated/op/bad/other … leg/legs/calf/ankle/foot/side/shin | only/just … one/left/right/side | one … only | not … other | other/right/left … fine/normal/ok/skinny/loose | than … other/tother/right/left/normal",
  tooTight: "sock/boot/shoe/stocking marks/lines | @cant/won't/doesn't … go/fit/zip/pull/get … sock/boot/shoe/stocking/wellies/leg | sock/boot/shoe/stocking/wellies/leg … won't/doesn't go/fit/zip/pull | sock/boot/shoe/stocking … cutting/tight",
  aLeg: "leg/legs/foot/side/ankle/sock/boot/shoe/stocking",
  big: "@swollen/big/hard/tight/solid/firm/shiny/drum/enlarged/heavy/full/fuller/brick",
  hot: "hot/hotter/heat/burning/boiling/scorching/roasting/scalding/toasty/glowing/fire/raging",
  warm: "@hot/warm",
  red: "red/redder/reddish/redness/crimson/scarlet/beetroot/rosy/flushed/purple/discolour*",
  soreLeg: "leg/legs/calf/calves … sore/@swollen/painful/hurt*/ache*/aching/throb*/cramp*/red/hot | sore/@swollen/painful/aching … leg/legs/calf/calves",
  leg: `one/left/right/op/operated/bad …so leg/legs/side … @big/hotter/redder/hot | calf … throb*`,
  sore: "sore/tender/pain*/hurt*/ache*/aching/throb*/cramp*/nipp* | agony/killing/murder/hurts",
  // calves of a cyclist, and trousers that are too tight
  journey: "flight/flew/flying/plane/coach/drive/driving/journey/travel*",
  stays: "won't/not/doesn't/never go/going/ease/easing/shift/let/stop | days/constant*",
  notClot: "cycl*/gym/playing/played/running/runner/muscle*/muscly/trousers/jeans/leggings/both/always/usually/workout/training/marathon | every …so day/night/evening/summer/christmas/year/time | red marks/lines/rings/ridges/stripes/dents",
  isOver: "all clear | was/came …so clear | back to normal | swelling/swelling's/it's/has … gone/going/went/coming/came down | cleared up | healed | settled | vanished/disappeared … ago | none of that/those/these/this/them",
  throbs: "throb*/cramp*",
  woundIs: "wound*/scar/scars/cut/stitches/stiches/stitch/staples/clips/dressing/dressings/incision/bandage/plaster/stitching/scab | op/operation/operated/surgery site/side/area/place | where they/he/she cut/opened/operated | skin over/round/around/near",
  jointLeaks: "@joint …so @leaks/smell*/stink*/reek* | smell/smells/stink/pong/fluid/liquid/water/blood/matter/stuff/@leaks … from/out/off … @joint",
  leaks: "leaking/leaks/leaked/oozing/oozes/oozed/ooze/weeping/weeps/seeping/seeps/pus/puss/goo/gooey/gunk*/gunge/discharge/infected/fester*/exud*",
  weeps: "@leaks/drain*/dribbl*/dripping/open/opened/burst/split/gaping/smell*/stink*/reek*/minging/pong*/whiff*/odour/infection/bleed*/soaked/soaking/sodden/soggy/damp/wet/yellow/green/orange/brown/stuff/fluid/muck/mucky/matter/crust*/hole/stain*/popped/apart/undone/blister* | red streak* | won't/not/isn't/hasn't/never … heal/healing/close/closing",
  turns: "gone/goes/going/getting/gets/turned/turning/went/become/spreading/creeping/more/ever | @onset",
  angry: "puffy/puffed/angry/inflamed/swollen/raw/throb*/tender/sore/lumpy/warm/@red",
  numbFoot: "@cant/couldn't feel … foot/feet/toes/leg/legs | foot/feet/toes … numb/dead | numb/dead … foot/feet/toes | no/lost/losing … feeling in … foot/feet/toes/leg/legs | @cant/couldn't move/lift … foot/toes",
  wound: `@woundIs … leak*/ooz*/weep*/pus/open/opened/smell*/infected/bleed*/soaked | yellow/green/smelly/brown/bloody/nasty/horrible discharge | pus is/coming/from`,
  joint: "knee/knees/hip/hips/joint/replacement/groin",
  swollenJoint: "knee/hip … hot/red/swollen | hot/red/swollen … knee/hip",
  hadIt: "@operated | @after | tkr/thr/tka/tha/prosthe*/implant/implants | replacement*/replacment*/repalcement/replaced | new/artificial/fake/metal/titanium/bionic knee/knees/hip/hips/joint/joints | knee/knees/hip/hips/joint …so done/operated/op/surgery/operation | put in … ago/back",
  hotOrRed: "hot/hotter/warm/warmer/warmth/burning/boiling/roasting/toasty/glowing/fire/red/redder/reddish/redness/pink/scarlet/beetroot/crimson/flushed/radiating/radiates/radiator/furnace/heat",
  puffed: "swollen/swelling/swells/swell/swelled/swole/swolen/puffy/puffed/puffing/balloon*/bloated/blown/bulging/fat/fatter/thicker/bigger/thick | double/twice the/its/it's/his/her size",
  harmless: "hot/warm/humid weather/bath/baths/shower/showers/day/days/summer/water/tub/bottle/drink/drinks/room | heatwave/sauna/jacuzzi | this/the heat | wrist/elbow/shoulder/thumb/arm/forearm/eyelid/eyelids/tooth/cheek/wasp/tomatoes | when/whenever it's/it is/gets hot/warm",
  justDone: "@dated … days/week/weeks/wks ago/back | days/week/weeks/wks ago/back … @dated | days/week/weeks/wks after/post/since/out/from … @dated | @dated last week",
  cutItself: "wound*/incision/scar",
  planned: "haven't/hasn't/not had … op/operation/surgery/replacement … yet | never had any/a/an … surgery/op/operation/replacement | never/not/hasn't/haven't been operated/replaced | waiting/wait list | waiting for/on … op/operation/surgery/replacement/new/date | what/which signs/symptoms | on the list | need/needs/want/wants/getting/considering a/an/another new/replacement/knee/hip/op/operation | should/shall/could/can i/she/he have/get a/an new/replacement/knee/hip/op/operation | thinking of/about having/getting/a | ask/asking … for a … replacement | before deciding | before i/she/he have/has/get/gets a/an/my/the/it op/operation/surgery/replacement/new/done | op/operation/surgery/replacement is next/tomorrow/in/on/due/booked/scheduled/planned | due/booked/scheduled/down for/to a/an/my/his/her/have … replacement/op/operation/surgery/replaced | having … replaced/op/operation/surgery next/tomorrow/soon | worth it/doing | worth having/getting … replacement/replaced/op/operation/surgery/new/done | new/replacement/op/operation/surgery/one … make/makes … sense | sense to have/get/replace/operate | know/tell … it's time | time for/to … new/replacement/op/operation/surgery/replaced/done | bite the bullet | bone on bone | cartilage | arthritis/arthritic/osteoarthritis | worn | need/needs/has/have/must/gotta/got to be replaced | be replaced/replacing | need/needs/will replacing/doing | no/any/a date yet | waiting/awaiting/wait … date | how long is/are/do/does … wait/waiting/list | still have/get/do/give/offer … replacement/new/op/operation/surgery | too old/young for | whether to have/get … op/operation/surgery/replacement/replaced/new/other/second | mentioned/suggested/recommended/offered/discussed … replacement/op/operation/surgery",
  legItself: "leg/legs/calf/calfs/calves/shin/shins/thigh",
  mishap: "wasp/bee/hornet/sting/stings/stung/bitten/mosquito/midge/nettle*/gout/sprain*/twisted/rolled/stubbed/whacked/banged/slammed/fell/tripped | went/gone/going over on",
  hasOne: "had … replaced/replacement/op/operation/surgery/done/new/implant | replaced/operated/done/op/operation/surgery/replacement/replacment … ago/back/last | wks/weeks/months/days/years after/post/since/out | they/surgeon/surgeons … replaced/operated/did | was/were/been replaced/operated/done | my/his/her/mum's/dad's/wife's/husband's new/artificial/replacement/replaced/operated/metal/titanium/fake/first knee/hip/joint/one | replaced/operated knee/hip/joint/side/leg/one | replaced in/on/last/this | has/got/with/i've a/an new/artificial/metal/titanium/replacement/fake knee/hip/joint | have/has/got … artificial/metal/titanium/prosthe* | new knee/hip since/from | first one/side | since my/her/his/the … op/operation/surgery/replacement | scar/staples | replacement/replacment/prosthe*/implant/tkr/thr is/are/feels/looks/has/went/goes/gone/got/seems … @hotOrRed/@puffed | replacement/prosthe*/implant @hotOrRed/@puffed",
  settled: "@isOver | nothing swollen/puffy | now/perfectly/completely/absolutely/totally fine/good/perfect/normal/ok/great | fine since/now | all fine/good | that was … ago/back | have/has/all/completely … gone | gone/went/go away/down/completely | no longer",
  elsewhere: "wrist*/elbow*/shoulder*/thumb*/forearm*/arm/arms/hands/finger/fingers/ankle/ankles/feet/toe/toes/eye/eyes/eyelid*/face/neck/gum/gums/throat/tooth/cheek*/nose/ears/tummy/wasp/bee/sting/stung/bitten/sunburn*/gout/thumb/index | right/left/his/her/bad hand | burnt/burned/cut my hand/arm | hand is/was/has/feels | my hand is/was/has/swelled/went | tomatoes",
  hotOrBig: "@hotOrRed | @puffed | or/nor/and/neither/not/no/at/all/nothing",
  neither: "neither/nor/not/isn't/aren't/wasn't/no/nothing …,hotOrBig @puffed | neither/nor/not/isn't/aren't/wasn't/no/nothing …,hotOrBig @hotOrRed",
  awhile: "how long does/do/will/would/is … stay/last/take/be | first week/weeks/fortnight/month/months/days/few/couple | for a few/couple | at first | initially | right after",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  newJoint: "new/replaced/replacement/operated/op … knee/hip/joint | knee/hip/joint …so replacement | knee/hip/joint they …so replaced/did | knee/hip …so done/replaced",
  jointHot: "@joint …so @warm | @joint …so @red | @warm …so @joint | @red …so @joint",
  hotJoint: "hip … swollen … hot | hip … hot … swollen",
  staysNumb: "leg/legs/foot/feet/thigh …so still/again/stays/stayed/remains …so numb/weak/dead/heavy/floppy/limp/useless/tingly | still/again …so numb/weak/dead/limp … leg/legs/foot/feet | leg/legs/foot/feet is/are/feels/feel/gone/went …so numb/weak/dead again/still/now | @cant …so feel/move/lift … leg/legs/foot/feet/toes/thigh | no feeling/sensation/strength … leg/legs/foot/feet | feeling/strength … leg/legs/foot/feet … not/hasn't/haven't/isn't … back/returned/coming/come | numbness/weakness …so not/hasn't/isn't/won't … gone/worn/wearing/going/wear/go | numb/weak/dead … leg/legs/foot/feet",
  injection: "injection/injections/epidural/spinal/anaesthetic/anesthetic/jab | nerve/leg/spinal block | block wore/worn/wearing",
  notWornOff: "injection/block/spinal/epidural/anaesthetic/anesthetic … not/hasn't/isn't/still/never/won't … worn/wearing/wear off | block/spinal/epidural/anaesthetic/anesthetic … still not/hasn't worn/gone off",
  shivering: `
    @cant/couldn't … stop shivering/shaking/trembling | won't/not/doesn't stop shivering | shivering/shaking/trembling uncontrollably/violently/nonstop | shivering/shivers/chills … won't/not/doesn't stop/stopping
    very/really/extremely high/low temperature/temp/fever | temperature/temp/fever … very/really/extremely/so high/low | temperature/temp/fever … 40*/41*/34*/35* | 40/41 … fever/temperature | cold to the touch`,
  feverish: "fever*/temperature/temp | burning up",
  chilled: "shaking/shivering/trembling/rigors | shakes/shivers | @cant …so get/keep/stay …so warm | won't/don't/doesn't warm up | freezing/frozen/icy | teeth … chattering | cold to the bone",
  fever: `
    fever*/feaver/shivery/shivering/shivers/chills/rigors/fluey | temperature/temp … 38*/39*/40*/high/up | high/raised/a/have/has/got/had temperature/temp | hot and shaky/shivery/cold | burning up | the shakes | shaking with cold | cold sweat* | night sweats | drenched/soaked/dripping in/with sweat | woke …so drenched/soaked | sweat* … night/nights | head/forehead …so burning/burnin/fire
    feel/feels/feeling/felt like flu | goosebumps/trembl*/shudder*/sweats/sweating/sweaty/clammy/freezing/temprature | @cant get warm | teeth … chatter* | chattering teeth | temp/temperature/thermometer … 38*/39*/40* | @cant stop shaking/shivering | running a temp/temperature/fever | 38/39/40/101/102/103 degrees`,
  worse: "worse/redder | more … than | twice as | more swollen/painful/red | not/doesn't … better",
  cantPee: `
    @cant/couldn't pee/wee/urinate | @cant/couldn't …so urinate | @cant/couldn't pass …so water/urine | @cant/couldn't pass anything/any | not/haven't/hasn't passed …so water/urine | @cant/couldn't do/have a pee/wee | @cant/couldn't go for a pee/wee
    go/wee/pee … nothing … comes/coming out | @cant go to pee/wee | waterworks … stopped | not/haven't/hasn't peed | not/haven't/hasn't had/done a pee/wee since/yet/today/all/for | not a drop … since | @cant/couldn't …so pee/wee/urinate/piss/tinkle | @cant/couldn't …so pass/make/produce/get/squeeze …so water/urine/pee/wee/drop/drops/dribble | not/no/haven't/hasn't/without …so passed/passing/made/had/done …so water/urine/pee/wee/drop | not/haven't/hasn't/nothing/no …so peed/weed/urinated/pissed/pee/wee/urine/piddle since/yet/today/all/for/in/at/over | not a drop/drops/dribble …so of/since/in/for/comes/coming/came/come/out/all | not a single drop/dribble | no urine/pee/wee …so since/for/all/coming/comes/out/in
    urine/pee/wee/water … won't/not/isn't/doesn't come/coming/pass/passing/flow/start/out | spend/spending a penny … nothing/can't/couldn't/since | nothing/can't/couldn't … spend a penny | pee/wee/urinate … nothing … out/happens/there | bladder …so bursting/burst/blocked/exploding/stuck/full … can't/nothing/not | @cant/couldn't/nothing/not … empty my/his/her/the bladder | waterworks …so blocked/stopped/seized/shut/stuck`,
  cantGo: "@cant/couldn't/haven't/hasn't/not/unable …so go/gone/going/been | @cant/couldn't go to …so toilet/loo/bathroom/washroom/restroom | blocked/bunged up",
  nothingComes: "nothing …so comes/coming/came/come/happens/out | only …so drips/drops/dribble/dribbles",
  fullBladder: "bladder/pee/wee/urine/waterworks/urinate | belly/tummy/stomach/abdomen …so swollen/hard/tight/bloated/bursting/huge/burst/full",
  knee: "knee/knees",
  locks: "knee … locks/locked/stuck/gives/gave/buckled | knee … won't move | locks/locked/gives/gave … knee",
  cantMove: "@cant … bend/move/straighten",
  badKnee: "knee … @strong/swollen/shape | very painful",
  unsure: "not sure … 999/ambulance | don't know … 999/ambulance | should/do i … 999/ambulance | bad enough … 999/ambulance",
};

const names = {
  ambulance: "needing an ambulance", numbLeg: "a leg that stays numb or weak after the injection", numbFoot: "a foot or leg you can't feel after the operation", vomitBlood: "vomiting blood", shivering: "shivering that won't stop, or a very high or very low temperature",
  notWoken: "somebody who can't be woken", noBreath: "somebody who is not breathing",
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
  pouring: "bleeding that is heavy or won't stop",
  hipOut: "a hip that may have slipped out of place",
  fall: "a bad fall",
  legAfterFall: "a leg or hip that may be badly hurt after a fall",
  legTurned: "a leg that suddenly looks shorter, bent or turned",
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
  chills: "a fever with shivering",
  newHipPain: "sudden, very bad pain in a new hip", suddenPain: "very bad hip pain that started suddenly",
  worse: "pain or swelling that gets worse after the operation",
  cantPee: "not being able to pass water",
  knee: "a knee that locks or can't take your weight",
  hurtInFall: "a fall after the operation",
  unsure: "not being sure whether to call 999",
  coldLeg: "a leg or foot that is suddenly cold, pale or numb",
  legCantStand: "a leg that suddenly can't take your weight",
};

const say = {
  start: "You mentioned {sign}. If that is happening now,",
  999: "call 999.",
  "999 or A&E": "call 999 or go to A&E. Don't drive yourself.",
  111: "call 111, day or night. If you feel very ill, call 999.",
  "111 or GP": "ask for an urgent GP appointment or call 111. If you feel very ill, call 999.",
  overdose: "call 999 or go to A&E. Don't drive yourself. If you feel well and only want advice, call 111.",
  suddenPain: "call 999 or go to A&E if it is a new hip. If not, ask for an urgent GP appointment or call 111.",
  end: "You can come back to this page later. Outside the UK, call the emergency number there.",
  alone: "You wrote about {sign}. Please don't stay alone with this. If something bad could happen now, call 999 straight away. You can also call Samaritans on 116 123, free, day and night, or call 111 and choose the mental health option.",
  legCantStand: "call 999 or go to A&E if it is a new hip. If it is a knee, call 111.",
};

export default { words, short, names, say };
