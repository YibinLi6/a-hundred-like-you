// What people call the things that stand on the cards: "wee" for "pass water", "the loo" for
// "toilet". The desks' search looks for both. On the left is a topic as the cards have it, on the
// right how people say it. phrases.js explains how the phrases are written.

import { patternOf, plain } from "./phrases.js";

const SAID = {
  // Getting ready, and the first weeks
  "warning signs": `who/whom/when/should i/we/she/he/do/should … ring/call/phone/tell/contact | ring/ringing/call/calling/phone/phoning somebody/someone/999/111 | straight away | shiver*/fever*/feverish/temperature | red/hot and hot/red/swollen
    agony | cant stand on it/that | cant put … weight | worrying/worried about | look out for | watch out for | danger/warning sign/signs | something is/has/gone/went wrong | popped out | out of place`,
  "living alone": "live/lives/living/am/is/be/being alone | on my/her/his/your own | by myself/herself/himself/yourself | home alone | nobody/noone … home/help/there/me | no one … home/help/there/me | widow/widower/widowed | empty house",
  "getting ready": "ready/prepare/preparing/preparation/preparations … home/house/flat/place | what … need/buy/get … home/house | before i/she/he/we go/goes in | sort … out before",
  "looking after": "look/looking after | care/caring for | carer/carers | help/helping her/him/them/mum/mom/dad | helper/helpers | wife/husband/mum/mom/mother/dad/father/sister/brother … coming/comes home",
  "how long in hospital": "how long/many … in/keep/kept/stay/hospital/ward/nights | nights in/on | days in hospital | keep/keeps/kept you/me/her/him in | same day | day case | let/lets/letting me/you/her/him out | come/coming/go/going/sent/get home | discharged/discharge | the ward | on her/my/his/your feet the",
  passenger: "in/into/out a/the/my/his/her car | lift home | get/getting/drive/drives/driven me/her/him home | passenger | taxi",
  stairs: "upstairs/downstairs/staircase/steps/bannister/banister/bungalow | which leg/foot | good/bad leg first",
  painkillers: "painkiller*/tablet/tablets/pills/paracetamol/ibuprofen/codeine/cocodamol/morphine/oramorph/tramadol/naproxen/medication/medicine/medicines | co codamol | pain relief",
  stitches: "stitch*/stich*/staples/clips/plaster/bandage/bandages/dressings/scar/oozing/weeping/leaking/wound | get it wet",
  clots: "clot/clots/dvt/thrombosis/thinner/thinners/stockings/injections/aspirin/warfarin/apixaban | fly/flying/flight | tight socks",
  shower: "shower/showering/bath/baths/bathe/wash/washing/bathroom | clean myself",
  sleeping: "sleep/sleeping/slept/pillow/pillows/mattress | lie/lying/lay … side/front/back/stomach/tummy | on my/her/his side | in bed",
  swelling: "swelling/swollen/swell/puffy/bruise/bruises/bruised/bruising/ice/icing/purple | frozen peas | black and blue",
  constipation: "constipat*/bowel/bowels/laxative/laxatives/prunes/poo/stool/stools",
  "pass water": "wee/weeing/pee/peeing/urine/urinate/bladder/catheter/waterworks | pass/passing water",
  precautions: "bend/bending … hip/down/over/past/far | cross/crossing … legs/ankles | low chair/chairs/seat/sofa | 90/ninety degrees | pop/pops/popping/popped out | come/comes/coming out | dislocat* | dos/dont/donts | not allowed | restrictions/precautions",
  stick: "stick/sticks/crutch/crutches/frame/zimmer/walker | how far … walk | walk … how far",
  housework: "hoover/hoovering/vacuum/vacuuming/iron/ironing/cleaning/cooking/cook/laundry/chores/housework/shopping/carry/carrying/lift/lifting/bags",
  driving: "drive/driving/drove/driver/wheel/clutch/brake/dvla | insurance | back in the car | my car",
  "back to work": "job/work/working/boss/employer/office/shift/shifts/sick/fit note/sick/job | back at/to work/the/my | my work/job/boss/employer | sick/fit note | sick leave | time off",
  kneeling: "kneel/kneeling/kneels/knelt/pray/praying/prayers/church/garden/gardening/floor | on my/her/his/your knees | hands and knees",
  recovery: "how long … take/takes/recover/better/normal/over/healed/heal/before | back to normal | get over | recover/recovered/recovery/recovering | check/follow up | checkup | months on/later/after | am i slow",

  // What research found
  "full knee": "whole/full/total knee | not … half/partial",
  "partial knee": "half/partial knee/replacement/one | half a/the knee",
  "told not to": "told/advised/warned … not/never to | scared/afraid/frightened/nervous to/of kneel/kneeling | how many … can/could/manage/able | thought i/she/he/they couldnt",
  "before the operation": "prehab/prehabilitation | exercis*/train/training/strengthen*/muscles/fit/fitter/physio/gym … before/beforehand/waiting/first/prior/ahead | before/waiting/while … exercis*/muscles/physio/fit/fitter/strengthen*/gym",
  "without the operation": "without/avoid/avoiding … surgery/operation/op/operated/knife/replacement | instead of … surgery/operation/op/replacement | rather than | alternative/alternatives | need the/an/this/a op/operation/surgery/replacement | put/putting/puts … off | wait and see | do nothing | leave it | dont/didnt have it",
  "which hospital": "choose/choosing/choice/pick/picking … hospital/hospitals/where/surgeon | which/another/other/different/better hospital/hospitals | waiting list/lists/time/times | go/going private | wait … long/longer/months/weeks | long … wait/waiting/list | elsewhere | go to another/a different/somewhere else",
  expectations: "disappoint*/regret/regrets/regretted/happy/unhappy/pleased/satisfied/hopes/expect/expects/expecting/expectations/realistic/glad | let down | wish i/they/she/he hadnt",
  "lasting pain": "still … pain/painful/painfull/hurts/hurting/sore/aches/aching | pain/pains/ache … gone/go/going/stopped/stop/lasts/lasting/stays/left | months/year/years later/on/after/after/ago | never went away | wont go away",
  approach: "approach/anterior/posterior/keyhole/robot/robotic/cement/cemented | from/in the/through back/front/side",
  groin: "groin/stab/stabs/stabbing/shooting/twinge/twinges | sharp/sudden pain/pains",
  aids: "gadget/gadgets/grabber/grabbers/reacher/reachers/aid/aids/raised/raiser/perch/handrail/rails | sock aid | occupational therapist/therapy | long handled",
  physiotherapy: "physio/physios/physiotherapist/physiotherapists/exercise/exercises/exercising/rehab/hydrotherapy/lesson/lessons/class/classes/training/practise/practising/practice",
  strength: "strong/stronger/strength/strengthen*/muscle/muscles/weights/gym/weak",
  further: "further/farther/distance/mile/miles | how far | walk … longer | out of puff/breath | get tired/worn out",
  limping: "limp/limping/limps/limped/waddle/waddling/lopsided/evenly/gait | walk/walking … straight/properly/evenly/normally",
  balance: "balance/balancing/wobbly/unsteady/topple/trip/tripping/fall/falling/falls/fallen | lose/losing my/her/his footing",
  goals: "hobby/hobbies/goal/goals/plan/app | get/getting … going | back to … things/life",
  "public transport": "bus/buses/train/trains/tram/tube/coach | public transport | into town",
  shopping: "shopping/shop/shops/supermarket/groceries/bag/bags",
  "more help": "get/getting/have/need/want/offered … more/extra/further physio/physiotherapy/help/appointments/sessions/exercises | stuck/struggling | discharged me | second opinion | go back to | refer/referred/referral | still … cant/cannot/struggle/struggling",
  insomnia: "sleep/sleeping/slept/insomnia/sleepless/awake/wake/waking/wakes/nights",
};

const FINDS = Object.entries(SAID).map(([topic, phrases]) => ({ topic, find: new RegExp(`(?<= |^)(?:${patternOf(phrases)})(?= |$)`, "u") }));

/** All topics that have words of their own. */
export const TOPICS = Object.keys(SAID);

/** The topics a request is about, as the cards call them. */
export const topicsIn = (request) => FINDS.filter(({ find }) => find.test(plain(request))).map(({ topic }) => topic);
