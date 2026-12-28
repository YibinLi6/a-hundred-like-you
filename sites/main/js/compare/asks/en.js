// How people ask in English to have the figure on the page counted again for others. ../asks.js says what the lines are
// for, and shared/agents/phrases.js how they are written.

const DIFFERS =
  "different/differently/differ/differs/difference/better/worse/worst/best/lower/low/higher/high/harder/easier/less/more/fewer/smaller/well/bad/badly/poorly/same/likely/often/behind";
const TENS = { fort: 4, fift: 5, sixt: 6, sevent: 7, eight: 8, ninet: 9 },
  ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const THEM =
  "people/those/others/patients/men/women/man/woman/person/folk/folks/someone/somebody/anyone/anybody/one/ones/everyone";
const ILLNESS =
  "diabetes/diabetic/illness/illnesses/condition/conditions/disease/diseases/asthma/asthmatic/copd/cancer/parkinsons/angina/comorbidities/arthritis";
const AID = "stick/sticks/cane/walker/frame/zimmer/wheelchair/crutch/crutches";

export default {
  code: "en",
  fillers: `and/but/so/ok/okay/oh/hi/hello/please/then/well/now/just/also/what/that/thats/its/it/is/s/this/the/a/me/for/you/can/could/tell/really/again/actually/maybe
    | thank you | thanks | can you tell me | i want to know | i would like to know | id like to know | i wonder | do you know`,
  // Around "men" or "my husband", when nothing else is there
  around: `and/but/so/or/ok/okay/oh/please/then/well/now/just/also/only/what/how/about/for/with/without/in/at/among/amongst/of/to/by/the/a/an/my/his/her/our/your/their/some/any/other/same/there/instead/this/that/is/was/it/did/do/count/show/me/again | tell me | thank you | thanks`,
  opens: `is/are/was/were/do/does/did/would/will/wont/can/could/couldnt/has/have/had/isnt/arent/wasnt/doesnt/dont/didnt/how/hows/what/whats/why/whys/who/which/and/but/so/or/then/for/in/at/among/amongst/of/with/without
    if/because/cause/cos/coz/cuz/due/compare/comparing/show/tell/give/count/explain/those/same/not/maybe/perhaps/probably/surely/only/just/please/ok/okay/suppose/supposing | men or/and/vs/versus | women or/and/vs/versus
    i/id want/need/would/like/love … know/see/hear/compare | i wonder/wondered | i dont/cant/cannot/do … understand/see/get/know/explain why/how/if/whether/what | im wondering/curious | wondering | its/it/thats/that/this/all/must because/cos/cause/be | it/that/this is because | they only | the figure/number/chance/chances/odds`,
  idioms: `men/women/man/woman/male/female like … me/us/her/him/them/that/mine/my/doreen/margaret | in the long run | no longer | as well as | at the moment | as soon as | as long as | a woman's/man's | my old | old self | get/getting on with
    good old | the old one/ones/way | old and new | young at heart | the same day | before long | long distance/distances/walk/walks/way/journey | for long | years ago today | without a doubt | in no way | the other day | than before | too late to | who/that could/couldnt/can/cant … after the/an/my/his/her operation/op/surgery
    couldnt/cant/cannot … at all after/afterwards/again/then | for my/his/her/our husband/wife/mum/dad/father/mother/brother/sister to`,
  others: `risk/risks/risky/riskier/safe/safer/safely/safety/danger/dangers/dangerous/die/dies/died/dying/death/dead/infection/infections/clot/clots | heart attack/attacks | after … stroke
    how long do/does/did/will/would/until/till/before/after/is/should/can/could/must/may/might/for | how soon | when can/could/may/might/will/would/should/do/does/did/is/are/am | until … when
    how many/much … day/days/week/weeks/month/months/year/years/hour/hours/minute/minutes/time/times/step/steps/tablet/tablets/pill/pills/mile/miles
    how do/can/should/does i/we/you/one | what should/can/could/do/must i/we/you | what helps/help | help/helps with/against/me/at | what to do | should i/we/he/she | anything … do/helps | get/getting/got ready/fit/fitter | prepare/prepares/prepared/preparing
    exercise/exercises/physio/physiotherapy/tablet/tablets/medicine/medicines/medication/drug/drugs/painkiller/painkillers/dose/drive/driving/fly/flying/anaesthetic/anaesthesia/implant/implants/cement/cemented/uncemented/robot/robotic/benefit/benefits/carer/carers
    data/file/files/website/page/app/browser/parking/hospital/hospitals/surgeon/surgeons/doctor/doctors/nurse/nurses/clinic/ward/desk/desks | old … numbers/figures/tables/answers | will the/my … problem | have/having/had sex | sex life/again/after/with | they/you/nhs/anyone/anybody ask/asked/asking/count/counted/include/included | how many/often … walk/walks/go/get/manage/climb … without … ${AID} | to walk/go/get/manage … without … ${AID} | can/could/will/would/shall i/he/she/we/they/people/you … walk/go/get/manage/climb … without … ${AID}
    sick pay | help at home | free help | waiting list | another hospital`,

  // Why the figure is what it is
  why: `why … mine is/are/was/so/lower/worse/that/this | why is/are/s mine | why isnt/arent mine | why … my/our/her/his/their/the/this/that own/figure/number/result/chance/chances/odds/percentage/rate/score/numbers/figures/results/share
      why is/are/was/s it/that/this/they so/only/just/as/lower/less/fewer/worse/different/below/higher/better/not | why is/are there so/such few/little/a | why is/was/s it/that/this/they … for me/us/her/him/them | why is … lower/less/fewer/worse/different/below/higher than/from/for
      why so/such/this/that few/low/little/bad/poor/small/much/different/high/a | why am/are/is/was i/we/he/she … below/behind/under/lower/low/worse/different/less/unlucky/far/bad/poor/special | why do/does/did/are/can/could/should … people like me/us/her/him/them/mine
      why do/are/can/did/does/is/could others/other/they/everyone/everybody/people/most/more/fewer/so … better/more/less/worse/higher/fewer/easily/could/manage/do/can/well
      why only/just @number/a/one/so/few | why not @number/everyone/everybody/all/higher | why … not/isnt it/there/they/more more/higher/everyone | why isnt it/that/mine | why are there only/just
      why @number | why is/was/are it/that/mine/s @number | why it/that/mine is/was @number | why … @number and/but/not/instead/rather/when/if … @number | why … @number of/out/in … hundred/100
      how come … low/lower/few/only/just/less/worse/mine/different/@number/better/higher/more | how … come it/that/mine is/s … low/lower/few/only/less/worse/different
      what makes/explains/causes/caused/made/make … difference/different/lower/low/worse/mine/gap/number/figure/drop | what is/s behind it/that/this/the/my/@number | whats behind it/that/this/the/my/@number
      where does/did/do … difference/differences/gap/number/figure come/comes from | reason/reasons for/behind/why the/this/that/my/it/such/so/mine/its … low/lower/difference/figure/number/gap/result/small/few/less | the reason for it/that/this
      what is/s it about me/us/her/him | whats it about me/us/her/him | what … about me … makes/make/made/different/lower/worse | what … counts/count/goes/works/speaks/going against me/us/her/him/them | what … wrong with me/us/her/him | what have/did i … done/do wrong
      what/whats … brings/bring/brought/bringing/pulls/pull/pulled/pulling/drags/drag/dragging/keeps/makes/make/made/puts … down/lower/low/worse | what lowers/lowered`,
  aboutIt:
    "that/thats/it/its/this/so/only/just … low/lower/less/few/fewer/little/bad/awful/worse/terrible/different/much | than everyone/others/most",
  whyAlone: `is/was it/that/this my/our/her/his own fault | is/was it/that/this my/our/her/his fault | did/have i/we/she/he do/done something/anything wrong | what did/have i/we/she/he do/done wrong | am i to blame
      why | why me | why us | why so | how come | why is that/it/this | why that/this | why is that so | why the difference | why such a difference | whats the reason | what is the reason | what are the reasons | any idea why
      why so few/low/little/bad/poor/small | how so | for what reason | what does that come from | where does that come from | but why | explain that/it/this/please | explain | how is that possible | how can that be | what explains that/it/this`,
  number: "0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/2*/3*/4*/5*/6*/7*/8*/9*/twelve/thirty/half",
  few: `only/just/merely/barely _ | only a _ | so few/low/little/bad/poor/small | that/thats/its/thats very/really/awfully/so/pretty low/few/little/awful/terrible/bad/not many | not many | not much`,
  compare: `am/are/is i/we/she/he … worse/better/lower/below/behind/different/unusual … than/from … others/most/everyone/everybody/average/rest/people | how do/does/did i/we/she/he compare
      compared/compare … with/to/against … everyone/everybody/others/average/rest/most … how/where … i/we/me/people/mine/my/she/he
      people like me/her/him/us … compare/compared/against/than/versus/vs … everyone/everybody/others/average/rest | compare/compared … me/her/him/us/people … with/to/against … everyone/everybody/others/other/average/rest/most
      how … i/me/we/she/he … compare/compared … everyone/everybody/others/average/rest/other/most | me/mine … versus/vs/against … everyone/everybody/others/average/rest`,

  // They have lost hope
  hopeless: `it/this/that/all is/seems/looks/sounds … hopeless/pointless | its/thats … hopeless/pointless | is it/this/that … hopeless/pointless | am i … hopeless | im … hopeless | hopeless/pointless for me/us/him/her/my | a hopeless case | a lost cause
      no hope/chance for/of me/us/her/him/my | is there no/any hope/chance | there is no hope/chance | theres no hope/chance | no hope/chance then/left | i … no hope/chance | i dont/havent stand/got a chance/hope/prayer | im … doomed
      whats the point/use then/anyway | what is the point/use then/anyway | whats the point/use in/of it/having/going/this/that | what is the point/use in/of it/having/going/this/that | is there … point in/of it/having/going/this
      theres no/little point then/anyway | theres no/little point in/of it/having/going/this | there is no/little point in/of it/having/going/this | why bother | why should i bother | not worth it for me | is … a waste of time | its … a waste of time
      i/we may/might as well not/forget/give | should i … give up | ill/shell/hell/theyll never … again | i/she/he/we/they will/wont never/ever … again | will i/she/he never/ever … again | never be able to | not for me then | never again then`,
  hopelessAlone: `i/we/she/he/they wont/cant be able to | i/we/she/he/they wont/cant be able to do it/that | i/we/she/he/they will not be able to
      whats the point/use | what is the point/use | is there any/even/a/still point | is there still any point | no chance | no hope | hopeless | pointless | too late | is it too late | is it too late for me/us/him/her | too late for me/us/him/her
      its a no | thats a no | it wont work | it doesnt work | it is not/isnt/not for me | i give up | not worth it | that settles it | forget it | thats it for me`,
  notHopeless:
    "afraid/scared/frightened/worried/exercise/exercises/physio/wake/anaesthetic/alive/living/gp/doctor/ringing/calling/allotment/heart/ring/call/tablets/diet",

  // How somebody asks whether something about them, @self, has to do with the figure
  frames: `because/cause/cos/coz/cuz/since/as … @self | due/owing to … @self | down to … @self | fault … @self | on account of … @self | to do with … @self | blame … @self | thanks to … @self | is/are … @self to blame
      is/was/isnt/wasnt/could/might/must it/that/this/be/all …small @self | is/was/isnt/wasnt/could/might/must it/that/this/be/all @self | must be … @self | maybe/perhaps/probably/possibly/surely its/it/my/the/a/because/cos …small @self | maybe/perhaps/probably/possibly/surely its/it/my/the/a/because/cos @self
      does/do/did/doesnt/would/is/are/could/has/have/had … @self … matter/matters/count/counts/play/change/changes/affect/affects/influence/make/makes/difference/worse/better/lower/higher/problem/reason/role/part/harm/hurt/hinder/hold/why/less/more/disadvantage/against/bad/drag/fault/do/did/kneel
      matter/matters/difference/problem/important/change/changes/affect/affects/influence/depend/depends/disadvantage/count/counts … @self
      if/unless/suppose/supposing/assuming/imagine … @self | had i/he/she/we … @self | without … @self | as/being/for/of/among/with/like a/an/someone/somebody/anyone … @self | with/for/at/by/given/despite my/his/her/our/their/this/that/the/such … @self
      compare/compared/against/versus/vs/than … @self | how/what about/with/for … @self | hows/whats it/that … @self
      ${DIFFERS} for/with/at/when/if/because/in/among/without/after … @self`,
  small:
    "just/only/all/really/maybe/perhaps/down/to/because/cos/of/the/my/his/her/a/that/simply/also/about/partly/mainly/not/i/im/am/being/having/be",
  because:
    "because/cause/cos/coz/cuz/due/owing/fault/blame/reason/why/caused/causes/thanks | down to | account of | to do with | is/was/isnt/wasnt it/that/this my/the | is/was/isnt/wasnt it/that/this just/only/all/really my/the | could/might/must it/that/this be my/the",
  whatIf:
    "if i/id/im/my/we/he/she/hed/shed | would it/that/things/i … better/different/higher/help/change | had i/he/she | unless/suppose/supposing/imagine",
  matterAlone: `does/do/did/would/will/could/doesnt/didnt that/it/this … matter/count/affect/change/influence … | does/would/will that/it/this make/have … difference/worse/effect | is/was/could/isnt that/it/this … why/problem/reason/bad/important/cause/disadvantage | what about that | is that/it true/right/so
      does that/it matter | matters | does that/it count against me | is that why | is that a problem | would that be different/better/worse | is it different/better/worse then/for me`,

  facts: {
    sex: {
      they: `men/women/males/females/gents/gentlemen/blokes/lads/lasses/ladies/sexes/gender/genders | the other sex | by sex | a man/woman/bloke/lady/male/female … instead
        ${DIFFERS} for/with my/his/her/our @partner | can/could/would/will/does/do … @partner … expect/do/does/fare … same/better/worse/differently`,
      self: "a woman/man/female/male/lady/bloke/girl/boy | female/male | my gender/sex | being/born … woman/man/girl/boy",
      alone: "@partner | man/woman | a man/woman",
      partner: "husband/wife/mum/dad/father/mother/brother/sister",
      man: "men/man/males/male/gents/gentlemen/husband/husbands/blokes/bloke/lads/dad/father/brother/boy",
      woman: "women/woman/females/female/ladies/lady/lasses/wife/wives/mum/mother/sister/girl",
    },
    disability: {
      they: `${THEM} with/without/on/in/using/needing … disability/disabilities/handicap/${AID} | disabled/handicapped ${THEM} | the disabled | ${THEM} … who/that is/are/arent/isnt/were/werent/was/wasnt/dont/have/has/walk/use/need … disability/disabled/handicapped/${AID}
        able bodied | without a/any disability/handicap | with a disability | not disabled ${THEM} | non disabled`,
      self: `disability/disabilities/disabled/handicap/handicapped | able bodied | my/the/a/this/his/her ${AID} | use/used/need/needed/have/had/lost/lose/losing/drop/dropped/ditch/ditched/without/with … ${AID} | on … ${AID}`,
      alone: `disability | a disability | ${AID}`,
      no: `without a/any/my/the/his/her disability/handicap/${AID} | no disability | not/isnt/arent/wasnt/werent … disabled/handicapped | able bodied | non disabled | lost/lose/losing/drop/dropped/ditch/ditched/threw … ${AID} | dont/doesnt/didnt have/use/need … disability/${AID}`,
      yes: `disability/disabilities/disabled/handicap/handicapped/${AID}`,
    },
    conditions: {
      they: `${THEM} with/without/who/that … ${ILLNESS} | ${THEM} with … health/heart/problems/pressure/kidney/kidneys/lung/lungs/liver | diabetics/asthmatics | healthy/healthier/unhealthy/sick/sicker/ill ${THEM} | the healthy/healthier/sick/ill | ${THEM} who/that/in … healthy/healthier/ill/sick/unwell/health
        with/without other/any/no … illness/illnesses/conditions/problems | otherwise healthy | ${THEM} otherwise healthy | ${THEM} … nothing else wrong`,
      self: `my/his/her/the heart/health/lungs/kidneys/kidney/liver/diabetes/illness/illnesses/condition/conditions/asthma/copd/cancer/angina/parkinsons/arthritis | ${ILLNESS} | blood pressure | other illnesses/conditions/problems/diseases/illness | heart trouble/disease/condition/problems/problem/failure | bad/weak heart/lungs/chest
        healthy/healthier/unhealthy/unwell/poorly | poor/good/bad/better health | medical history | nothing else wrong`,
      alone: `illnesses/diabetes/diabetics/asthma/copd/health | other illnesses/conditions/problems/diseases | heart disease/trouble | high blood pressure`,
      0: "healthy/healthier | no/without/any … illness/illnesses/conditions/disease/diseases/problems | nothing else wrong | dont/doesnt/didnt have … illness/illnesses/conditions/diseases",
    },
    anxious: {
      they: `anxious/depressed/worried/nervous/unhappy/happy/cheerful ${THEM} | ${THEM} with/without … anxiety/depression/nerves | ${THEM} … who/that is/are/arent/were/werent/was/feel/felt/get … anxious/depressed/worried/nervous/unhappy/sad/low/down | the depressed/anxious`,
      self: `anxious/depressed/anxiety/depression/nervous | my/his/her/the nerves/mood/moods/worries/worrying/mind/head/state/mental/stress | mental health | happier/calmer | cheer/cheered up | feeling/feel/felt/been/being/am/im … low/down/sad/unhappy/worried/stressed | worry too/so much`,
      alone: "anxiety/depression/anxious/depressed/nerves/mood",
      no: "not/arent/isnt/without/werent/wasnt/no/less/dont/didnt … anxious/depressed/anxiety/depression/worried/nervous/low/down | happy/cheerful/happier/calmer | cheer/cheered up",
      yes: "anxious/depressed/anxiety/depression/nerves/nervous/low/down/worried/unhappy/sad",
    },
    long: {
      they: `leave/left it/this/things … too late/long | waited too long | ${THEM} … who/that … waited/wait/had/lived/suffered/came/come/left/been … long/longer/years/early/earlier/sooner/late/later/ages/quickly/decades | ${THEM} with years | ${THEM} who/that didnt wait | after/with twenty/ten/many/long/_ years of`,
      self: `had/have/has it/this/that/them/these … for … years/long/ages/decades | waited/waiting/wait/left/leaving/leave/put/putting/suffered/suffering/lived/living … long/longer/years/late/off/ages/decades | come/came/gone/went/had/have/done/been … sooner/earlier/late/later | for/after so long/many | done/had/come/came/gone … years ago
        how long i/ive/it/its/he/hes/she/shes/you/someone/somebody/theyve/people/one … had/has/have/been/waited/wait/waits/suffered/hurt/hurts/lasted/took/was/is | years earlier/sooner | so many years | all these/those years`,
      yes: "so long | so many | years | longer | too late | decades | ages | late",
      no: "sooner/earlier/early | not … long | didnt/havent/hadnt wait/waited | short … time | quickly",
    },
    now: {
      they: `if/when they could/couldnt/cant/cannot … before/beforehand/at/now | who/that could/couldnt/can/cant/cannot/managed/were/was/had … before/beforehand/already | who/that started … worse/better/bad/badly/fit/fitter/off/low/lower/high/higher | who/that could/can/couldnt still/already/easily/hardly/barely/not | who/that couldnt/cant/cannot/still
        as/so bad/badly/poorly/stiff/sore/weak as me/mine/us/her/hers/him/his | as/so bad/badly/poorly/stiff/sore/weak as i/we/she/he am/are/is/was/were | in the same state/shape/condition as | in a similar state/shape/condition | people/those/others/patients/folk/ones in my/his/her/our state/shape/condition
        started/start/starts/began/begin … better/worse/off/lower/higher/bad | worse/better/bad/badly/good … before/beforehand/start | was/were … before/beforehand … worse/better/bad | in ${THEM} who/that couldnt/cant/could | of/for/among/and those/people/ones who/that could/couldnt/can/cant/cannot/still`,
      self: `how … it/things/knee/hip/i/they/he/she/bad/badly/good/well … was/were/is/are/started/start/did/could/before/beforehand/now | how … before/beforehand | starting point/from | where i/you/they/we start/started/stand
        could/can still/already … | could/can … little/bit … now/still/before | cant/couldnt/cannot/couldn't … now/before/anymore/today/already | cant/couldnt/cannot … any more | cant/couldnt/cannot … at all | so/too/already/this/that bad … before/already/now/to/beforehand | already so/this/that … bad | bad already/before/to
        in better/worse/such … shape/state | not so/as/that … bad/far … | worse/better/fitter/weaker/stronger … before/beforehand/now/first | less/more/much pain … before/now | fitter`,
      alone: "before | beforehand | before the operation/op/surgery",
      0: "who/that/i could/can/still not | could/can not … before/beforehand/already/now/either/at | couldnt/cant/cannot … before/beforehand/already/now/either/anymore/at | who/that/still/i couldnt/cant/cannot | not … at all",
      3: "could/can still … | still … little/bit | could/can … little/bit",
      4: "could/can … easily | easily … before | no trouble/problem/difficulty … before",
    },
    age: {
      they: `like me/us/her/him … but/only/just/who … younger/older/young/old | younger/older/elderly/old/young/oldest/youngest/aged people/ones/patients/men/women/person/man/woman/folk/folks/persons/ladies/gentlemen/age/ages/adults/generation/lot/groups/group | the elderly/old/young/younger/older/over/oldest/youngest/under/aged … people/ones/patients/men/women/@num | the elderly/old/young | pensioners/oaps/octogenarians
        ${THEM} … my/his/her/our/their/your/that/this/same/other/every/each/any age/ages | ${THEM} … over/under/aged/above/below/around/past/between/nearly/almost @num | in/into my/his/her/their/our/your/the … forties/fifties/sixties/seventies/eighties/nineties/50s/60s/70s/80s/90s | the … fifties/sixties/seventies/eighties/nineties/50s/60s/70s/80s/90s
        ${THEM} that/this/so/as/equally old/young | different/each/every/other/all/certain/various ages/age | by age | age group/groups/difference | @num year/years old/olds | at/for/in what age | how old were/was/are they/people/those/everyone/everybody/most | how old were/was/are the people/patients/others/hundred/ones`,
      self: "age/ages/old/older/oldest/younger/young/elderly/youth",
      alone:
        "age/ages/younger/older | my/his/her/our/their/that/this age | the elderly/young/old | over/under/above/below/aged @num",
    },
    unasked: {
      they: "overweight/obese/heavy/heavier/fat/slim/slimmer/thin/thinner/lighter people/ones/patients/men/women/person | smokers | drinkers",
      self: `weight/overweight/obese/obesity/fat/heavy/heavier/slimmer/thinner/lighter/bmi/smoke/smoked/smoker/smoking/cigarettes/alcohol/drink/drinking/drank | lost/lose/losing/shed/put/gain/gained … weight/pounds/stone/kilos | live/living/lived alone | on my own | my job/work/skin/race/colour/religion/income/money
        black/white/asian/poor/rich`,
      alone: "weight/smoking/smokers/obesity",
      weight:
        "weight/overweight/obese/obesity/fat/heavy/heavier/slim/slimmer/thin/thinner/lighter/bmi/pounds/stone/kilos",
      smoking: "smoke/smoked/smoker/smokers/smoking/cigarettes",
      drinking: "alcohol/drink/drinking/drank/drinkers",
      onTheirOwn: "alone | my own",
      job: "job/work/income/money/poor/rich",
      skin: "skin/race/colour/religion/black/white/asian",
    },
  },
  num: "4*/5*/6*/7*/8*/9*/10*/forty/fifty/sixty/seventy/eighty/ninety",
  tooOld: "too … old/young | old/young enough | @num too late/much",
  tooOldFor: "too … old/young to/for/at",
  tooOldForIt:
    "too … old/young to/for it/this/that/the/a/an/surgery/have/benefit/recover/be | too … old/young to get a/it/one/the/this/my/done",
  asksInside:
    "does it/that/this matter | figure/number/figures/numbers for | isnt it/that | innit | is it | am i | tell me | show me",
  // "im 82" "women over 80" "an 84 year old" "in her 80s". Not "82 rowan close", and not "over 80 steps"
  aged: /(?: (?:im|am|is|was|hes|shes|aged?|at|over|under|above|below|past|nearly|almost|about|around|(?:ill|hell|shell|theyll|i will|he will|she will|going to) be|being|turning|turned|older than|younger than)(?: age(?: of)?)?(?: the)?|(?<!\d) of) (\d\d)s?(?= (?:$|[/.]|years?|yrs?|yo|and|but|does|do|did|is|isnt|was|or|plus|now|too|with|what|how|who|can|could|people|women|men|patients|already|in|next|this|on|if|would|will|has|have|so|then|old|matter|make|change|by|when))| (\d\d) (?:(?:years?|yrs?) olds?|yo) | (?:people|patients|men|women|anyone|anybody|someone|somebody|those|everyone|others|folk|ones|man|woman|person) (?:who (?:is|are|was|were) )?(?:over|under|above|below|aged|past|around|of|nearly|almost) (\d\d) | (?:in|into) (?:my|his|her|their|our|your|the) (?:late |early |mid )?(\d0)s /,
  under: / (?:under|below) /,
  /** Ages in words, as figures: "eighty three" is "83", and "her eighties" are "her 80s". */
  digits: (text) =>
    text.replace(
      /(?<= )(fort|fift|sixt|sevent|eight|ninet)(?:ies|y(?:[ -](one|two|three|four|five|six|seven|eight|nine))?)(?= )/g,
      (all, tens, ones = "") => `${TENS[tens]}${ONES.indexOf(ones)}${all.endsWith("ies") ? "s" : ""}`,
    ),
  thatAge: "my/that/this/their/his/her age | that/this/so/as/equally old/young",
  stick: AID,
  illness:
    "diabetes/diabetic/diabetics/heart/asthma/asthmatic/asthmatics/copd/cancer/stroke/parkinsons/angina/kidney/kidneys/liver/lungs/arthritis | blood pressure",
  noGoal: `better/worse/best/worst/low/lower/lowest/high/higher/well/${AID}/anxious/depressed/healthy/healthier/health/play/help/weight | good/bad … before`,
};
