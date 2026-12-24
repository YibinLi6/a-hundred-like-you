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
  who: "he/he's/she/she's/mum/mom/mother/dad/father/husband/hubby/wife/partner/nan/gran/granny/grandma/grandmother/grandad/grandpa/grandfather/brother/sister/son/daughter/uncle/aunt/aunty/auntie/neighbour/neighbor/friend/mum's/dad's/mother's/father's/husband's/wife's/partner's/nan's/gran's/grandma's/grandad's/brother's/sister's/son's/daughter's/friend's",
  op: "op/operation/surgery/replacement",
  pills: "tablets/pills/painkillers/paracetamol/morphine/codeine/tramadol/ibuprofen/co-codamol/medication/medicine",
  // Small words: the only ones that may stand in the middle of a sign for 999.
  so: `a/the/my/his/her/its/is/was/are/be/been/being/has/have/had/feel*/felt/really/very/so/all/bit/little/quite/too/just/still/again/now/suddenly/sudden/their/your/even/turn/turns/turned/turning/properly/hardly/barely/keeps/keep/kept/started/starts/to/gone/goes/going/went/gets/getting/got/in/on/of/over/across/around/round/down/up/under/behind/inside/from/into/through/with
    left/right/middle/centre/side/whole/upper/bad/badly/terrible/terribly/awful/awfully/sharp/dull/stabbing/horrible/strong/like/something/some/kind/sort/weird/funny/strange/since/yesterday/today/this/last/morning/night/evening/when/every/time/that/it/it's/there's/there/also/more/constantly/he/he's/she/she's/i/i'm/i've/whenever/breathe/cough/lie/not/no/doesn't/isn't/won't/never/stop/stops/stopped/any/enough/much/lots/loads/lot/off/looks/look/looking/looked/seem/seems/seemed/me/what/one/totally/completely/nearly/almost/by/an/hour/hours/minutes/days | as if/though`,
  idioms: `
    chest of drawers | chest freezer | hay fever | seat belt | seatbelt | gasping for a/my/another cup/cuppa/drink/tea/coffee/pint/brew/smoke/fag/cigarette/break/rest | of/about having/getting a stroke/heart | nearly/almost had/have a heart attack/stroke | heart attack/attacks risk/risks | stroke risk/risks | how likely/common is/are a/the stroke/heart
    dying to/for/of | dying with this/my/the | die for a/an/the/my | die laughing | dead leg/legs | racing/pounding/faster/fast when/whenever i/we/he/she think/thinks/thought/see/saw/hear/heard/imagine/look | racing/pounding/faster at the thought/idea/sight/prospect
    kill/killing myself trying/laughing/doing/getting/climbing/tripping/falling | kill/killing myself if i try/fall/trip/slip/climb/carry/go | kill/killing myself on/in/down the/these/those/that/this/my stairs/steps/step/path/ice/garden/drive/rug/carpet/bath/shower/ladder/hill | life back | life in/into my | @pills a/per/every/each day/week/night/morning
    collapsed in/into/on/onto/with a/the/my/his/her chair/armchair/heap/sofa/settee/bed/laughter | slipped disc/disk/discs | slipped to/back/by | fallen arch/arches/behind/out/through/asleep/ill/apart | fell asleep/ill/out/apart/through/behind | fell in love | fell for a/him/her/it
    a wee bit/walk/drink/while/stroll/dram/dance/rest/job/dog/garden/one/ones/girl/boy | way out of a/the/this/my | words to/for | breathless with excitement/joy/laughter/anticipation | choking/choked back | choked up | choking/gasping/wheezing with laughter/emotion/tears/laughing | once/twice a/per/every day/night/week | twice daily | die/dead than … bedpan/commode/nappy/catheter | could/could've/could have shoot/shot/kick/kicked myself for/when/because | had to stop smoking/gardening/working/work/dancing/playing/driving/swimming/cycling | what if i/he/she/we/you get/gets/got/become/feel/am/is/are … out/short of breath | what if i/he/she/we/you get/gets/got/become/feel/am/is/are … breathless`,
  quiet: `
    nearly fainted/passed | passed out laughing | be unconscious | popped out to | hair … grey | black and blue | faint hope/chance/scar/idea/line/smell | confused about/by/with/which/what/how/whether/if/as/why/when/where/who/over/on
    @cant walk/stand/move/bend …so far/long/much/properly/well/yet/like | @cant walk/stand/move/bend to/without/as | @cant walk/stand/bend for long/more/very/a/an/any/ages/hours/five/ten/twenty/5/10/15/20/30 | @cant walk/get … up/down the/stairs/hill* | @cant walk the/my/our dog/dogs/length | @cant walk alone/unaided/outside/anywhere/round/around/upstairs/downstairs
    @cant stand the/this/it/waiting | @cant get up … from/out/off …so low/chair/sofa/settee/armchair/bed/bath/toilet/loo/car/seat/kneeling/knees/flower | @cant get up without/early/in/at/for
    waiting/need*/want*/getting/having/before/until … new/replacement hip/knee/hips/knees | when to/do/should … 999/111/ambulance | what should/shall/can/do i/we do
    blood test/tests/pressure/donor/sugar | took/taken a/so/lots … blood | clammy hands | blood during/in the/an operation/op/surgery | anybody/anyone/people who couldn't/can't
    ambulance home/service/staff/crew/driver | ambulance to/from/take/bring | on the ground/top/first/second/third floor | when/if/once/whenever … on the floor/ground | temperature … outside | sight of blood | see/seeing/saw … blood | hot and cold pack*/pad*/compress*/water/bath* | look/looks/looked/looking … pale … always do/have/did`,
  no: "no/not/never/without/don't/doesn't/didn't/isn't/aren't/wasn't/haven't/hasn't",
  between: "a/an/any/the/my/his/her/more/other/real/really/actually/ever/been/in/of/from/have/had/having/has/get/gets/got/getting/feel/feeling/felt/suffer/suffered/sign/signs/want/wants/wanted/to/going/serious/bad/sudden/severe/much/yet/or/nor",
  or: "or/nor",
  wonders: "know/sure/if/whether/idea/why/understand/tell/say/matter/wonder",
  turn: "but/and/because/since/now/when/while/though",
  goesOn: "because/since/when/while/though/that/if",
  longAgo: "years ago/back | long time ago | decades ago | last year/summer/winter/christmas | in 19*/200*/201*/202* | as a child/girl/boy/student",
  past: `
    @longAgo | when i was a/little/small/young*/pregnant/expecting/at/1*/2*/3*/4*/5*/6* | born | my/his/her/the first/old operation/hip/knee | after/with my/his/her other operation/hip/knee
    when … years ago/back | when … last year/summer/winter/christmas | when … in 19*/200*/201*/202*`,
  lately: "last month | month/months ago/back",
  dated: "@op/operated/replaced/done | new hip/knee/joint",
  asks: "how many/often/common/likely | risk*/chance*/danger/likelihood of | scared/afraid/frightened/terrified/fear of",
  howTo: "how do/can/to … stop/prevent/avoid/keep | really stop/prevent/help | anybody/anyone/people/patients who had/has/have/got/get/were",
  maybe: "if/could/might/will/would/can/does/should | worried about | how … know/tell",
  cant: "can't/cannot | can no longer | unable to",
  atOnce: "sudden/suddenly | out of nowhere | out of the blue | all at once | was fine | just started/now | hour*/minutes ago",
  onset: "@atOnce | since … morning/night/evening/afternoon/*day",
  sudden: "@onset | today/tonight/yesterday | this morning/afternoon/evening | last night",
  woke: "woke/woken",
  usual: "always/often/sometimes/usually | every/most/some day/days/time/night/morning | for … years/months",
  operated: `
    since … @op | @op/replaced/operated/done … days/week/weeks/fortnight ago/back | got/had … new hip/knee … days/week/weeks/fortnight ago/back | @op/replaced/done … yesterday
    @op/replaced/done … last/on week/*day | days/week/weeks after/since | operated/replaced leg/knee/hip | from hospital | my/her/his/the/mum's/dad's new hip/knee | new hip/knee since/on/last | @op/operated/replaced/done last month | @op/operated/replaced/done … month/months ago | came/got/been/home/just/am/i'm out of hospital`,
  after: "after … @op/hip/knee",
  dementia: "dementia/alzheimer's",

  // 999
  noBreath: `
    not/isn't/stopped/stopping breathing | not/isn't really/even/actually breathing | no longer breathing | doesn't breathe | get him/her/@who to breathe | get my @who to breathe | no pulse | hasn't/not got a pulse | @cant/couldn't feel/find … pulse
    heart has/just stopped | heart has just stopped | hearts stopped beating | his/her hearts stopped | his/her hearts just stopped | doing/giving/needs cpr`,
  badBreath: "breathing very/too/well/properly/normally/right/easily/much/heavily/deeply/through/better | breathing so/as/that well/easily/deeply/much/badly | breathing all right",
  chest: `
    chest pain* | pain*/ache/aches/tightness/pressure/weight/burning/squeezing/crushing/cramp/something …so in/on/across/over/round/around/behind/into/through/inside …so chest | pain* in/down/from my/the/his/her leg/calf/arm/jaw/neck/back/shoulder/side and …so chest
    hurt*/ache*/aching/burn*/tight*/squeez*/sore/heavy feeling/sensation in/on/across/around …so chest | hurt*/ache*/aching/burn*/tight*/squeez*/sore/heavy in/on/across/over/round/around/behind/inside …so chest | chest …so hurt*/ache*/aching/tight*/heavy/burn*/squeez*/sore/painful | tight/sore/painful/aching/heavy chest | chest and …so arm/arms/back/jaw/neck/shoulder/shoulders …so hurt*/ache*/aching/painful
    holding/clutching/grabbing/holds/clutches/grabs his/her/at/my chest | clutching/clutches at his/her/my chest | elephant/vice/band/belt/stone/brick … chest | sitting/sits/stands/standing/pressing/presses on my/his/her chest | band/tight*/squeez*/crush* …so ribs/breastbone | ribs/breastbone …so band/tight*/squeez*/crush* | chest …so killing me | chest …so like someone/somebody/something/elephant … on it | someone/somebody/something …so sitting/standing/pressing/sat on my/his/her chest | angina/gtn … spray … not/isn't/doesn't/didn't/hasn't | angina attack/pain | pain* …so down …so left arm | pain* …so arm/arms and …so jaw/chest/neck | pain* …so jaw/neck and …so arm/arms/chest`,
  upperBack: "upper back …so hurt*/pain* | pain* …so upper back",
  breath: `
    @cant/couldn't …so breathe | @cant/couldn't …so get/catch/draw/take …so breath/air | barely/hardly able to breathe | barely/hardly able to get/catch/draw/take …so breath | not/isn't getting …so air | hardly/barely/struggl*/hard/harder/trouble/difficult*/fighting …so breathe/breathing | struggl*/fighting/gasping for breath/air
    i'm/he's/she's/is/started/keeps/keep/been gasping/panting/wheezing/choking/suffocating | breathing/breathes …so fast/faster/quick*/rapid*/shallow | not/isn't …so breathing …so properly/well/right/normally | breathing is/has/gets/got/getting …so hard/harder/difficult/laboured
    out/short of breath …so sitting/lying/rest* | breathless …so sitting/lying/rest* | so/too/very breathless …so @cant | so/too/very short/out of breath …so @cant | too breathless to | hurt*/pain* … when/whenever/if/as …so breathe/breathing | hurt*/pain* … when/whenever/if/as i/she/he take/takes a/deep … breath | hurt*/pain* every time …so breathe | hurts to breathe | every/each breath hurts`,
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
  face: "face/mouth/smile …so dropped/drooping/droopy/droops/drooped/lopsided/wonky/crooked | side of …so face/mouth …so dropped/dropping/droop*/numb/down/dead | face/mouth …so fallen/slipped | one/left/right/his/her arm/hand …so hangs/hanging | arm/side/face …so gone/went …so numb/weak/limp/useless/paralysed | numb/weak/dead/paralysed …so side of …so body/face | side of …so body/face …so numb/weak/dead/limp/paralysed | @cant/couldn't move …so one/left/right side | @cant/couldn't feel/move …so side of …so body/face",
  limp: `
    @cant/couldn't …so lift/move/raise/feel/use …so arm | arm …so numb/weak/dead/limp/useless/paralysed | one/left/right/whole side …so numb/weak/dead/limp/paralysed | numb/weak/dead/paralysed …so down …so one/left/right/whole side`,
  lost: `
    @cant get …so words out | @cant find …so words | words won't/not/aren't come/coming/came out/right | words come/coming/came out …so wrong/muddled/jumbled | lost …so speech | @cant speak/talk/see
    gone/went blind | blurred/double vision | lost …so sight/vision | sight/vision/eyesight …so gone/went/blurred`,
  throat: "lip*/tongue/throat*/mouth …so swell*/swollen/closing/puff*/blown/huge | swollen/swelling …so lip*/tongue/throat/mouth",
  slurred: "slur* | speech is/has/sounds/went/gone/getting …so funny/strange/odd/weird/gone | @cant speak/talk properly/clearly | he's/she's talking gibberish | sounds drunk | words back to front",
  nonsense: `
    @who …so not/isn't making …so sense | i'm/am not making …so sense | doesn't know where he/she is | doesn't know where he's/she's | doesn't know what day | doesn't know who i/we | doesn't recognise me/us`,
  confused: "@who …so confused/muddled/disorientated/disoriented/delirious | feel*/felt/become/became/been/getting …so confused/muddled | disorientated/disoriented/delirious | confusion | seeing things | talking nonsense/rubbish/gibberish",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: `
    @cant/couldn't/won't …so wake/waken/rouse …so him/her/them/@who | can't/cannot/couldn't be woken/wakened/roused | @cant/couldn't …so get …so him/her/them/@who to wake/react/respond/open | impossible/hard/difficult to wake/waken/rouse | @who …so hardly/barely wakes/wake/woke | can/could hardly/barely wake/rouse | only wakes for | drift*/drifting off again | nobody/noone can/could wake/rouse | no one can/could wake/rouse | try/trying/tried … to wake/rouse …so him/her/them/@who
    @who …so not/isn't/won't/doesn't wake/waking/react/reacting/respond/responding | breathing but/and …so not/won't/doesn't/isn't wake/waking/respond/responding/react/reacting | not/isn't/doesn't/won't reacting/react | not/isn't/doesn't/won't answering/answer me | not/isn't/doesn't/won't/@cant open/opening his/her/their eyes | shake/shaking/shook …so him/her/them/@who … not/doesn't/didn't/nothing/won't | unresponsive | he's/she's/is/lying unconscious | nothing … wakes/wake/woke/rouses him/her/them | lies/lying/just there … not/doesn't/isn't/won't … answer/answering/respond/responding | doesn't/won't/not/isn't answer/answering/respond/responding/react/reacting … when/if i talk/speak/call/shout/shake/touch | @who … hasn't/haven't/not woken | and won't/doesn't wake/respond/react | won't wake this/now`,
  wakes: "wake | wakes | waking | wake up | wakes up | waking up",
  noAnswer: "react* … tablets/painkillers/treatment/injection*/medication/medicine/cream/drugs | respond*/answer*/react*/answering … phone/letter*/email*/text/texts/message*/question* | respond*/answer*/react* to … calls",
  justWaking: `
    @wakes without … coffee/tea/alarm/alarms/clock | @wakes before … coffee/tea | @wakes in the morning/mornings | @wakes at weekends
    @wakes before/until/till noon/midday/lunch/lunchtime/nine/ten/eleven/twelve/9/10/11/12 | wake/waking @who/him/her/them in the mornings
    wake/wakes/waking/woken/woke … from/of the/an/his/her/a/my/general anaesthetic/anaesthesia/anesthetic/anesthesia | woken by my/his/her snoring
    afraid/scared/frightened/terrified/worried/fear/if that/he/she/my/i/they/of/you … won't/not/never/doesn't/don't/didn't/might wake/waking … after/from/during … op/operation/surgery/replacement
    heavy/deep/sound sleeper … hard/difficult/impossible to wake | hard/difficult to wake … heavy/deep/sound sleeper | hard/difficult to wake up when/if/after`,
  // these count next to another sign only
  disoriented: "don't/doesn't/didn't/not know/knowing what day/year/month it/its | doesn't/didn't/not know/knowing where he/she/hes/shes | doesn't/didn't/not/@cant recognise/recognize me/us/anyone/anybody/his/her",
  muddled: "@confused | @nonsense | confused/muddled | don't/doesn't/not know/knowing what day/year/month/time | don't know where i/i'm/we | @cant think straight/clearly | not thinking straight/clearly",
  sorePee: "hurt*/burn*/sting*/pain*/sore/agony … pee/peeing/wee/weeing/urinate/urinating | pee/peeing/wee/weeing/urinating … hurt*/burn*/sting*/pain*/sore | hurt*/burn*/sting*/pain* … pass/passing water/urine | pass/passing water/urine … hurt*/burn*/sting*/pain* | blood … urine/pee/wee/water | urine/pee/wee … blood/bloody/cloudy | urine/bladder/kidney/water/urinary infection | uti | cystitis",
  headKnock: "hit/banged/bumped/cracked/knocked/bashed/hurt … head | bang/bump/blow/knock … head | head injury",
  muddledBy: "confused/muddled/disorientated/disoriented/delirious/confusion since/from/after … @strongPill | since/after … @strongPill … confused/muddled/disorientated/disoriented/delirious/confusion | @strongPill … make/makes/made/making … confused/muddled/disorientated/disoriented/delirious",
  faint: `
    fainted/fainting | going to faint | feel*/felt faint | feel*/felt really/very/so/quite/all faint | feel*/felt a bit/little faint | pass*/passed out | out cold | blacked out | unconscious | @who/i/i've/just/has/have/suddenly/and/then collapsed | keeled over
    gone/went/all clammy | @who …so slumped | he's/she's/@who …so gone/went …so floppy/limp | lost consciousness | came/come over …so funny/queer/strange/faint`,
  colour: `
    lip/lips/mouth/tongue/skin/face …so blu*/grey/pale/purple/blotchy | blue/grey/pale/purple/blotchy lips/skin/face | very/so/deathly pale/grey/blotchy
    white as a sheet | grey/blue colour`,
  pale: "he's/she's/@who …so gone/went/turned/turning/going/looks/looking …so pale/grey/blotchy/blue | i'm/i've/i …so gone/going/turned/turning/look/looking …so pale/blotchy/blue",
  limbColour: "finger*/feet/foot/toes/hand*/leg …so blu*/grey/purple/white/blotchy",
  limbTurned: "finger*/feet/foot/toes/hand*/leg …so gone/went/turned/turning/going …so blue/grey/purple/white/blotchy",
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
  took: "taken/took/swallowed",
  many: "eight/nine/ten/eleven/twelve/fifteen/sixteen/twenty/thirty/forty/8/9/10/11/12/14/15/16/18/20/24/30/40/50",
  overdose: `
    overdose* | @took …so too many … @pills | @took …so too much … @pills | too much paracetamol/morphine/codeine/ibuprofen | going to take all my/the/these @pills tonight/now/today/together/at/and | want to take all my/the/these @pills | thinking of/about taking all my/the/these @pills | how many … @pills … kill/die | lethal dose/doses | saved/saving/stash/stashed/hoard/hoarded/hoarding … @pills | lost count … @pills | @took …so double/twice/triple …so dose/@pills
    @took …so whole/entire packet/box/bottle/strip/lot/pack | @took …so whole/entire packet/box/bottle/strip/lot/pack | @took the lot | @took …so handful/bunch/pile of … @pills | @took all … at once/together | @took all … in one go | @took … @pills … in one go | @took … @pills all at once | @took them all at/together/this/last/tonight | he's/she's/he/she taken/took all his/her/the … @pills | swallowed all/everything/handful | swallowed the/a whole/entire/lot/handful/bottle/packet/box`,
  allPills: "i've/i/he's/she's/he/she @took all my/the/his/her @pills | i've/i @took all of my/the @pills",
  manyPills: "@took …so @many …so @pills | @took …so about/around/roughly/maybe/perhaps/probably/over/another/least/than/already …so @many …so @pills | had @many …so @pills today/tonight/already/since/this/all/in | had about/around/over/nearly/already @many …so @pills",
  overDays: "this/all/per/each/every week/month/fortnight/year | in/over/within a week/month/fortnight/year | a/per/each/every day | in/over/within/for/these … days/weeks/months | so far | since the/my/his/her … @op/operation",
  pouring: `
    blood everywhere | blood all over | pouring/gushing/spurting/streaming/pumping …so blood | blood is/keeps/just/was pouring/gushing/spurting/streaming/pumping | blood pouring/gushing/spurting/streaming/pumping out/from/down/through/everywhere/of/onto | pool/puddle* of blood | haemorrhaging/hemorrhaging
    losing/lost …so blood | soaked/drenched/covered in/with/through/by …so blood | blood …so soaked/drenched | bleeding heavily/badly/loads/profusely | bleeding really/very/quite/so heavily/badly/much | bleeding a lot | bleed* …so won't/not/doesn't/isn't …so stop* | won't/doesn't/not stop/stopped/stopping bleeding
    @cant/couldn't stop …so bleed*/blood | bleed* …so @cant/couldn't stop | bleeding like a | bled/bleeding through`,
  blood: "bleed* | nosebleed* | nose/gums … bleed* | blood … coming/pouring/running/dripping/from/out",
  nonstop: "won't/not/doesn't/isn't/hasn't …so stop/stopping/stopped | @cant/couldn't …so stop | keeps/kept/still …so coming/bleeding/pouring/running | nonstop | non stop",
  fall: "fell/fallen/tripped/slipped | had …so fall/tumble | after a/my/the/her/his fall | lying/stuck/@who …so on the … floor/ground | came/come a cropper | went flying | been on the … floor/lino/carpet/ground/pavement | i'm/we're on the … floor/ground",
  cantGetUp: "@cant …so get/stand …so up | @cant get …so off the floor/ground/carpet | @cant lift/move her/him | stuck on the | daren't/afraid/scared/frightened …so move | floor/ground and …so @cant move | @cant move and …so floor/ground",
  cantStand: `
    @cant stand | @cant …so walk | @noWeight | @cant move …so leg/hip/it | @cant take a step`,
  noWeight: "@cant …so put/bear …so weight | @cant …so put/bear …so on it | won't take/hold me/my/any",
  hurtHead: "hit/banged/bumped/cracked/hurt/knocked/landed …so head/neck/back/hip | head/neck/back/hip …so hurt*/bleeding/painful/hit",
  story: "x-ray | new one | need*/want* … ~", // ~ is the new hip that "quiet" took out
  numb: "numb/tingl* | @cant feel | lost … feeling",
  strong: "terrible/awful/severe/unbearable/excruciating/horrible/bad/badly/agony | so much",
  hip: "hip/hips",
  badHip: "@strong … hip | hip … @strong",
  badPain: "@strong … pain*/hurt*/ache*/aching | pain*/hurt*/ache*/aching … @strong | agony | hurts like hell/mad | terribly/horribly/awfully/severely painful/sore | hurt*/pain*/ache* … terribly/horribly/awfully/severely",
  hipOut: `
    hip/joint/replacement …so popped/slipped/come/came/gone/jumped out | hip/joint …so popped/slipped/come/came/gone …so place
    out of its/it's/the socket/joint | dislocat* … hip/joint | hip/joint … dislocat*`,
  putOut: "put …so hip out",
  pop: "heard/felt/was/with/gave a/something/it …so pop/popped/crack/cracked/clunk/clunked/snap/snapped/click/clicked | hip/knee/joint/leg/something …so popped/cracked/clunked/snapped | loud/big/sudden/horrible/almighty pop/crack/clunk/snap/click",
  odd: "gone/went/looks/feels/is/sits …so funny/odd/wrong/strange/loose",
  bent: "leg/knee/ankle/foot/shin …so bent/twisted/crooked/deformed/misshapen | bent/twisted/crooked/deformed/misshapen leg/knee/ankle/foot | leg/knee/ankle/foot …so out of shape | leg/knee/ankle/foot …so changed shape",
  injury: "injury/accident/crash | knocked over/down | hit by",
  bentWrong: "leg/foot/knee/ankle …so pointing/facing/turned/sticking/hanging/lying/bent …so wrong/funny/odd/strange way/angle/direction | it's/is bent/turned/pointing/twisted the/a wrong/funny/odd/strange way/angle/direction | leg/foot/knee/ankle …so at …so wrong/funny/odd/strange angle",
  slightly: "a bit/little/tad/touch | slightly",
  legTurned: "@shorter | @turned",
  shorter: "leg/legs/foot …so shorter | one leg …so short",
  turned: "leg/foot …so turned/turning/twisted/pointing …so in/out/inwards/outwards/sideways | shorter and …so twisted/turned/bent | twisted/turned/bent and …so shorter",
  cantMoveIt: "@cant/couldn't move …so leg/hip/it",
  dying: "i'm dying | think/feel/looks/looking …so he's/she's dying | he's/she's dying | think my … is dying",
  ambulance: `
    i/we/he/she/husband/wife/mum/dad need/needs an ambulance | can/could you/someone/somebody … ambulance | send/get/call/phone/ring an/the/for ambulance | send/get me/us/him/her an ambulance | ambulance now/please/quick/quickly
    call/phone/ring 999 now/please/quick/quickly/for | please/someone/somebody/quick/quickly/help call/phone/ring 999 | it's an emergency | this is an emergency | emergency please/help/now | call/phone/ring/send for an ambulance`,
  emergency: "emergency | i need help now/immediately/urgently/quickly/quick | need help now/immediately/urgently/quickly/quick | urgent help | please help me now | help me now",
  wrong: "something* …so wrong",
  badlyWrong: `
    seriously/badly/terribly/very/really wrong | @who/i'm …so not …so right | @who …so not …so himself/herself | @who looks dreadful/awful/terrible | really/seriously ill/unwell/poorly`,
  unwell: "unwell/ill/poorly/awful",
  point: "@cant/don't/doesn't see the/any/a point | no/any/the point",
  die: `
    want/wants/wanted/wanting/wish/wishes/like to die | just want …so die | want/wants to be dead | rather/sooner die/dead | rather/sooner be dead | wish i was/were/could dead/die | wish i/i'd be/had/died dead/died | ready to die | want* to not exist
    don't/doesn't/didn't want to be here …so anymore | don't/doesn't want to be alive | don't/doesn't want to wake up anymore/again/tomorrow | want/wants/wanted/going/thinking/thought/thoughts/think/feel/urge/plan/planning/might/could/i'll/tried/how/about/of …so kill/killing myself/himself/herself | kill myself tonight/today/now/tomorrow
    suicide/suicidal | end/ending my/her/his life | end/ending my/her/his own life | end/ending it all | wants/want/wanting to end it | better off dead | not/isn't worth living | think/thinking/thought/thoughts about/of ending it | no point/reason being alive | @point being alive/here/anymore | what's the point in/of living/life | what is the point in/of living/life | the point in/of living like this | take/taking my/her/his own life
    @point in/of being/staying alive/here | @point in/of waking up | goodbye/farewell/suicide note/letter/letters | jump/jumping/throw/throwing …so off/from/out … bridge/balcony/window/roof/building/cliff | jump/jumping/throw/throwing …so in front/under … train/bus/car/lorry | want/wants/wanted/going/thinking/plan/planning/thought/thoughts/could/might …so hang/hanging/drown/drowning/shoot/shooting/gas/gassing myself/himself/herself`,
  noLife: "don't/doesn't/didn't want to live | no longer want/wants to live | @cant go on living | @point living/life | @point in/of living/life | no reason to live | nothing … live for | tired of living/life/being | had enough of life/living | given up on life | don't/doesn't want to go on | don't think i can go on living",
  liveIn: "live/living in/with/alone/near/at/on/far/abroad/downstairs/upstairs/there/here/next/like/off/by/under/close/on | go on like/with/to/holiday/a/the/about/doing | being a/the/in/on/so/told/stuck/sore",
  noWaking: "never wake up again | sleep/asleep and never/not wake up | sleep/asleep tonight/now/forever and never/not wake up | wish/hope/wishing/hoping …so don't/didn't/won't/never …so wake up | not/never waking up again",
  wantsNoWaking: "don't/doesn't/didn't/never want/wanted to wake up any/anymore/again/ever | no longer want/wants to wake up | want/wants/wish/like/love … never wake up again",
  anaesthetic: "anaesthetic/anaesthesia/anesthetic/anesthesia/operation/surgery/theatre/operating",
  wakeWith: "wake/waking up at/with/from/every/because/stiff/sore/aching/all/during/halfway/half/after/needing/to | wake/waking up in pain/agony/the",
  noGoingOn: "@point in/of going/carrying/getting on/up | @point going/carrying/getting on/up",
  withWhat: "on/up/anymore/longer/cope with/like/doing/to/at/in/without/because/walking/working/paying/waiting/living/as/using/taking/about/early/for/from/trying | stop hurting/aching",
  hurting: "hurt/harm/hurting/harming/cut/cutting myself/himself/herself",
  harm: `
    @hurting …so on purpose/deliberately | on purpose/deliberately …so @hurting | self harm* | slit/cut/cutting my/his/her wrists/wrist | cutting my/his/her arms/arm/thighs/skin | razor/blade … my/his/her arm/arms/wrist/wrists/thigh/thighs | @hurting and …so don't want to stop | started/start/starting/been cutting again | back to cutting | urge/urges to cut`,
  hurtsSelf: "want/wants/wanted/wanting/urge/urges/thinking/thoughts/thought/tempted/need/keep/keeps/stop/been/started/start/starts/about/like/of/from …so @hurting",
  byAccident: "garden*/kitchen/stair*/step/steps/kneel*/bend*/lift*/shav*/cook*/secateurs/shears/mow*/hedge/roses/brambles/exercis*/physio/walk*/bath/shower/fall/falling | afraid/scared/worried/frightened of/about/i | without @hurting",
  despair: `
    want*/wish …so it all/everything …so end/stop | no way out | @cant see a way out/future | better off without me | nobody/noone would/will miss me | nobody/noone needs me anymore | i'm/i …so a burden to/on everyone/everybody/all | better if i wasn't/weren't here/around/alive`,
  cantGoOn: "@cant go/carry on anymore/longer | @cant go/carry on any longer | @cant cope anymore/longer | @cant cope any longer | don't think i can go/carry on",
  despairAlone: "i @cant go/carry on | i just/really/simply @cant go/carry on | i @cant do this anymore | i just @cant do this anymore | i just want/wish it all/everything to be over | i want/wish it all/everything to be over | i just want all this/that/of to be over",

  // 111
  thinners: "blood thinner* | apixaban/rivaroxaban/edoxaban/dabigatran/warfarin/clopidogrel",
  bleeding: `
    black poo*/stool* | poo*/stool* … black | blood … poo*/stool* | poo*/stool* … tar/tarry | tarry … poo*/stool*`,
  vomitBlood: "throwing/bringing/threw/brought up …so blood | vomit* …so blood | being/been sick … blood | blood …so vomit* | vomit*/sick/brought … coffee grounds",
  coughingBlood: "cough* … blood | blood … cough* | blood … hankie/hanky/tissue/tissues/handkerchief | spat/spitting/spit out/up blood",
  clot: "think*/sure/reckon* … clot/dvt",
  swollen: "swollen/swelling/swells/puff*/bigger/twice",
  soreLeg: "leg/legs/calf/calves … sore/@swollen/painful/hurt*/ache*/aching/throb*/cramp*/red/hot | sore/@swollen/painful/aching … leg/legs/calf/calves",
  leg: `
    calf/calves … @swollen/hot/red | @swollen/hot/red … calf | calf … hurt*/pain*/ache*/aching/sore … since
    one leg/side … @swollen/hotter/redder
    leg … @swollen … painful/hurts/hot/red/sore | leg … hot/red/painful/sore … swollen/swelling | painful/sore … swollen … leg | leg … red/hot … hard/tight/shiny/huge | leg … twice/double … size | leg … like a balloon | calf … throb* | throb* … calf`,
  throbs: "throb*/cramp*",
  woundIs: "wound/scar/cut/stitches/staples/dressing/incision/bandage/stitching",
  numbFoot: "@cant/couldn't feel … foot/feet/toes/leg/legs | foot/feet/toes … numb/dead | numb/dead … foot/feet/toes | no/lost/losing … feeling in … foot/feet/toes/leg/legs | @cant/couldn't move/lift … foot/toes",
  wound: `
    @woundIs … leak*/ooz*/weep*/pus/open/opened/smell*/infected/bleed*/soaked/yellow | there … pus | pus coming/from
    leak*/ooz*/fluid/gunk/gunge/stuff/liquid … @woundIs | @woundIs … red … hot/smelly/smells/stinks | bandage/plaster … red/smell*/pus/stinks | smelly/stinking … fluid/stuff/liquid/gunge | pus is/coming/from/leaking/oozing/running/yellow | pus … @woundIs | @woundIs … burst/split/apart/gaping | yellow/green/smelly/brown/bloody/nasty/horrible discharge | discharge from/coming/out …so @woundIs | @woundIs … discharging`,
  hotJoint: "hip … swollen … hot | hip … hot … swollen",
  swollenJoint: "knee/hip … hot/red/swollen | hot/red/swollen … knee/hip",
  staysNumb: "leg/legs/foot/feet/thigh …so still/again/stays/stayed/remains …so numb/weak/dead/heavy/floppy/limp/useless/tingly | still/again …so numb/weak/dead/limp … leg/legs/foot/feet | leg/legs/foot/feet is/are/feels/feel/gone/went …so numb/weak/dead again/still/now | @cant …so feel/move/lift … leg/legs/foot/feet/toes/thigh | no feeling/sensation/strength … leg/legs/foot/feet | feeling/strength … leg/legs/foot/feet … not/hasn't/haven't/isn't … back/returned/coming/come | numbness/weakness …so not/hasn't/isn't/won't … gone/worn/wearing/going/wear/go | numb/weak/dead … leg/legs/foot/feet",
  injection: "injection/injections/epidural/spinal/anaesthetic/anesthetic/jab | nerve/leg/spinal block | block wore/worn/wearing",
  notWornOff: "injection/block/spinal/epidural/anaesthetic/anesthetic … not/hasn't/isn't/still/never/won't … worn/wearing/wear off | block/spinal/epidural/anaesthetic/anesthetic … still not/hasn't worn/gone off",
  shivering: `
    @cant/couldn't … stop shivering/shaking/trembling | won't/not/doesn't stop shivering | shivering/shaking/trembling uncontrollably/violently/nonstop | shivering/shivers/chills … won't/not/doesn't stop/stopping
    very/really/extremely high/low temperature/temp/fever | temperature/temp/fever … very/really/extremely/so high/low | temperature/temp/fever … 40*/41*/34*/35* | 40/41 … fever/temperature | cold to the touch`,
  feverish: "fever*/temperature/temp | burning up",
  chilled: "shaking/shivering/trembling/rigors | shakes/shivers | @cant …so get/keep/stay …so warm | won't/don't/doesn't warm up | freezing/frozen/icy | teeth … chattering | cold to the bone",
  fever: "fever*/shivery/shivering/chills | temperature/temp … 38*/39*/40*/high/up | high/raised/a temperature | hot and shaky/shivery/cold | burning up | teeth … chattering | hot and cold",
  worse: "worse/redder | more swollen/painful/red | not/doesn't … better",
  cantPee: `
    @cant/couldn't pee/wee/urinate | @cant/couldn't …so urinate | @cant/couldn't pass …so water/urine | not/haven't/hasn't passed …so water/urine | haven't/hasn't been able to pass/pee/wee/urinate | @cant do/have a pee/wee | haven't/hasn't been able to go for a pee/wee | haven't/hasn't been able to have/do a pee/wee
    go/wee/pee … nothing … comes/coming out | @cant go to pee/wee | waterworks … stopped | not/haven't/hasn't peed | not/haven't/hasn't had/done a pee/wee since/yet/today/all/for | not a drop … since`,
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
};

const say = {
  start: "You mentioned {sign}. If that is happening now,",
  999: "call 999.",
  "999 or A&E": "call 999 or go to A&E. Don't drive yourself.",
  111: "call 111, day or night. If you feel very ill, call 999.",
  "111 or GP": "ask for an urgent GP appointment or call 111. If you feel very ill, call 999.",
  overdose: "call 999 or go to A&E. Don't drive yourself. If you feel well and only want advice, call 111.",
  suddenPain: "call 999 or go to A&E if it is a new hip. If not, ask for an urgent GP appointment or call 111.",
  end: "This page can wait. Outside the UK, call your own emergency number.",
  alone: "You wrote about {sign}. Please don't stay alone with this. If something could happen now, call 999 straight away. You can also call Samaritans on 116 123, free, day and night, or call 111 and choose the mental health option.",
};

export default { words, short, names, say };
