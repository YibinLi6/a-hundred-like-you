// The signs that need help now, the most serious ones first, and whom to call for each. What
// people write is in the language files next to this.
//
// The cards H01, H02, H09, H11 and H15 of the recovery desk say the same, and a test compares
// them. Read on nhs.uk on 23 December 2026: Pulmonary embolism, Deep vein thrombosis, Sepsis,
// Sudden confusion, Anaphylaxis, Falls, Hip pain, Knee pain, Enlarged prostate, When to call 999,
// the complications of a hip and of a knee replacement, and Where to get urgent help for mental
// health. That page names 111 with its mental health option, and Samaritans. samaritans.org
// says that 116 123 is free, day and night. Read on 24 December 2026: Sepsis again (shivering, a
// very high or very low temperature), Head injury and concussion, Bleeding from the bottom,
// Anticoagulants, Foot drop. For too much of a strong painkiller GOV.UK (medicines agency, August
// 2021) says 999 at once. The NHS pages say 111 for more than the label, so the notice names it second.
// Read on 27 December 2026: Broken leg (blue, grey, pale or blotchy skin after an injury: 999 or A&E). We found no page of
// nhs.uk that says whom to call for a leg that suddenly turns cold and pale: the one on peripheral arterial disease is about
// slow changes. Healthdirect, the Australian government's service, says to call an ambulance at once for a limb that is numb,
// white or cold (healthdirect.gov.au/peripheral-vascular-disease). H01 and H02 say 999 for skin that turns pale or blue.

// "I'm confused" and "I'm so sleepy" are everyday words, but next to one of these they are for 999: cards H09 and H15.
const DROWSY_WITH = ["fever", "feverish", "chilled", "shivering", "sorePee", "cantPee", "wound", "leg", "hotJoint", "bleeding", "coughingBlood", "headKnock"];
const MUDDLED_WITH = [...DROWSY_WITH, "fall"];

/**
 * id     its name in the language files
 * call   the number: "999" or "111"
 * or     the other way to get help that the cards name: "A&E", or "GP" for an urgent appointment
 * when   any of these is enough. Each names lines of a language file that all have to be there,
 *        in one sentence or in two that follow each other. With commas: in one sentence. A plus: also when it is denied, as in
 *        "she's not been well since the operation". "=": it is all that somebody typed, as in "I can't
 *        go on", which means less next to a painful knee. "^": it has happened, and is not only part of a question about
 *        how others got on, as in "how many can do it after a new hip?"
 *        homely (food, animals, weather, things at home) and clothes tell that it is about a cake or a scarf.
 *        A minus: this one takes the sign away where it stands in the same clause, and never anywhere
 *        else. "My knee has been bad for years, and today I'm out of breath" still counts. The sign
 *        itself is the first line without a mark. Only with "!" it must not be there at all
 *        These look at the whole message. "&": it is mentioned anywhere, "!&": nowhere. ">": this one takes the sign away
 *        where it stands anywhere behind it, as in "It was hot and swollen. That has settled". "<": it names other parts of
 *        the body, and takes the sign away where one of them was named last: "My new hip is fine. A wasp stung my hand, and
 *        it is red and swollen". These two hold for every line without a mark. So do
 *        two minuses, which are else the same as one
 *        Names behind a slash make an exception to "!&": "!&planned/hasOne" lets a plan take the sign away, unless somebody says
 *        that they have a new joint. "My new knee is hot and swollen. Is the other one worth doing?" still counts
 * doubt  true when "what if", "could" and "will" before it make it a question. The others are for
 *        999, where the page would rather ask once too often
 * isDated  true where a year next to the operation is no old story: "my new knee from 2019 is hot"
 * isStrict  true where only a plain no, or somebody else's old story, takes the sign away. "How do I
 *        stop this chest pain?" and "how can I stop thinking about suicide" need help now. reading.js
 *        says how that is read
 * alone  true for somebody who should not be left alone with it. The page has its own words then
 */
export const SIGNS = [
  { id: "noBreath", call: "999", isStrict: true, when: ["noBreath -badBreath"] },
  { id: "notWoken", call: "999", isStrict: true, when: ["cantWake -justWaking -noAnswer"] },
  { id: "chest", call: "999", or: "A&E", isStrict: true, when: ["chest -clothes", "upperBack +operated"] },
  { id: "breath", call: "999", or: "A&E", isStrict: true, when: ["breath", "outOfBreath onset -usual", "outOfBreath soreLeg -usual -effort", "outOfBreath leg -usual", "outOfBreath +operated -usual", "outOfBreath +after -usual", "veryBreathless -effort -usual", "badBreathing sudden -usual", "badBreathing +operated -usual", "fall veryBreathless"] },
  // Out of breath on the stairs is an everyday word, but not for somebody who had to sit down there.
  { id: "breath", call: "999", or: "A&E", when: ["wasBreathless hadToStop -usual"] },
  { id: "attack", call: "999", isStrict: true, when: ["attack", "face -usual", "palsy -faceAlways", "limp atOnce -seesNoPoint", "limp,sudden", "limp,woke,-usual", "limp lost -usual -seesNoPoint", "limp slurred -usual", "lost atOnce -seesNoPoint"] },
  { id: "throat", call: "999", when: ["throat -clothes", "puffedFace atOnce", "puffedFace +pill"] },
  { id: "confusion", call: "999", or: "A&E", when: ["slurred", "nonsense !dementia", "nonsense sudden", "nonsense onset", "confused sudden", "disoriented onset", "confused +operated -dementia", "confused +after -dementia", "muddledBy -dementia", "muddledNow +justHadOp -dementia -wishful", "muddledNow +operated -dementia -wishful", "notSelf +operated -dementia !badlyWrong", "gotIt strongPill doubled muddled", ...MUDDLED_WITH.map((sign) => `muddled ${sign} -dementia`), ...DROWSY_WITH.map((sign) => `drowsy ${sign}`)] },
  { id: "faint", call: "999", or: "A&E", when: ["faint"] },
  // A leg that gets no blood. Cold feet alone are an everyday matter, and so is a foot that has gone to sleep.
  { id: "coldLeg", call: "999", or: "A&E", doubt: true, when: ["limbCold,bloodless,-usual,-bruise", "limbCold bloodless atOnce -usual -bruise", "limbPale,noFeeling,-usual,-bruise", "icy,limb,bloodless,-usual,-bruise"] },
  { id: "colour", call: "999", or: "A&E", when: ["colour -homely -clothes", "lips,colour", "pale -usual", "limbTurned -bruise", "limbColour onset -bruise", "limbColour +operated -bruise", "limbColour +after -bruise"] },
  { id: "rash", call: "999", or: "A&E", when: ["spots +pressed -homely -clothes"] },
  { id: "heart", call: "999", or: "A&E", isStrict: true, when: ["heart", "flutter dizzy", "flutter +operated"] },
  { id: "overdose", call: "999", or: "A&E", isStrict: true, when: ["overdose", "manyPills -overDays", "=allPills", "gotIt strongPill doubled mistake", "gotIt strongPill doubled drowsy"] },
  { id: "pouring", call: "999", or: "A&E", when: ["pouring", "blood nonstop"] },
  { id: "vomitBlood", call: "999", or: "A&E", when: ["vomitBlood"] },
  { id: "hipOut", call: "999", or: "A&E", doubt: true, when: ["hipOut -homely", "putOut +operated", "+hip pop cantStand -usual", "+hip pop cantMove -usual", "+hip pop odd -usual", "pop cantMoveIt !knee !shorter -usual"] },
  { id: "fall", call: "999", when: ["fall cantGetUp", "fall hurtHead !story"] },
  { id: "legAfterFall", call: "999", or: "A&E", when: ["fall cantStand", "wentDown offLegs", "fall badHip !story", "fall +hip badPain !story", "fall numb !story"] },
  { id: "legTurned", call: "999", or: "A&E", when: ["shorter onset -homely -clothes", "turned sudden", "shorter +operated -usual -slightly -homely -clothes", "shorter +after -usual -slightly -homely -clothes", "turned +operated -usual", "turned +after -usual", "legTurned fall", "legTurned wentDown", "legTurned pop", "legTurned cantMoveIt -usual", "shorter turned", "bentWrong", "bent fall -usual", "bent injury -usual"] },
  // Who can't put any weight on it needs help whatever they ask. Who can't walk far may be waiting for a new hip.
  { id: "hipCantStand", call: "999", or: "A&E", when: ["+hip cantStand +onset -usual", "+hip noWeight +sudden -usual", "+hip noWeight +operated -usual", "+hip noWeight +after -usual", "+hip cantStand ^operated -usual", "+hip cantStand ^after -usual"] },
  // Nobody has said which joint it is. The words of the sign name both: 999 for a new hip, 111 for a knee.
  { id: "legCantStand", call: "999", or: "A&E", when: ["noWeight +sudden !knee -usual", "noWeight ^operated !knee -usual", "cantStand +opLeg +sudden !knee -usual"] },
  { id: "newHipPain", call: "999", or: "A&E", when: ["badHip onset +operated -usual", "badHip onset +after -usual", "+hip badPain onset +operated -usual", "+hip badPain onset +after -usual"] },
  { id: "numbLeg", call: "999", or: "A&E", doubt: true, when: ["staysNumb +injection", "notWornOff"] },
  { id: "shivering", call: "999", or: "A&E", when: ["shivering +operated -homely", "shivering +after -homely", "shivering woundIs"] },
  { id: "wrong", call: "999", or: "A&E", when: ["wrong unwell", "badlyWrong unwell", "badlyWrong +operated", "badlyWrong +after", "dying", "=dyingAlone"] },
  { id: "ambulance", call: "999", doubt: true, when: ["ambulance", "=emergency"] },
  { id: "die", call: "999", isStrict: true, alone: true, when: ["die", "noLife -liveIn", "wantsNoWaking -wakeWith", "noWaking -wakeWith -anaesthetic", "noGoingOn -withWhat", "noPoint -ofWhat -ofThings", "andTheRest", "ofLife", "beingHere -hereAt -ofThings", "anotherYear -ofWhat", "notRound", "=dieAlone"] },
  { id: "harm", call: "999", isStrict: true, alone: true, when: ["harm", "hurtsSelf -byAccident"] },
  { id: "despair", call: "999", isStrict: true, alone: true, when: ["despair", "emptied -daily", "held !daily", "ifGone,easier,-busy", "cantGoOn -withWhat", "=despairAlone"] },

  { id: "headOnThinners", call: "111", doubt: true, when: ["hurtHead thinners"] },
  { id: "bleeding", call: "111", or: "GP", doubt: true, when: ["bleeding -homely", "blood usual +thinners"] },
  { id: "coughingBlood", call: "111", or: "GP", doubt: true, when: ["coughingBlood"] },
  { id: "clot", call: "111", or: "GP", doubt: true, when: ["clot"] },
  // A blood clot. A foot that was stung or twisted, or that has gout, swells and turns red, too. That takes the sign away only
  // while nobody speaks of the leg or the calf, and not in the first weeks after an operation (justDone).
  { id: "leg", call: "111", or: "GP", doubt: true, when: ["leg,-homely,-notClot,-usual,!isOver,!&mishap/legItself/justDone", "bigLeg,sudden,-homely,-notClot,-usual,!isOver,!&mishap/legItself/justDone", "calf,big,-homely,-notClot,-usual,!isOver", "calf,warm,-homely,-notClot,-usual,!isOver", "calf,red,-homely,-notClot,-usual,!isOver", "aLeg,big,warm,-notClot,-usual,!isOver,!&mishap/legItself/justDone", "aLeg,big,red,-notClot,-usual,!isOver,!&mishap/legItself/justDone", "aLeg swollen sore -notClot -usual !isOver !&mishap/legItself/justDone", "calf,sore,stays,-notClot,-usual,!isOver", "calf,sore,journey,-notClot,-usual,!isOver", "calf,sore sudden -notClot -usual !isOver", "calf,sore +operated -notClot -usual !isOver", "calf,sore +newJoint -notClot -usual !isOver", "aLeg,swollen sudden -notClot -usual !isOver !&mishap/legItself/justDone", "aLeg,big,sore onset -notClot -usual !isOver !&mishap/legItself/justDone", "aLeg swollen oneSide -notClot -usual !isOver !&mishap/legItself/justDone", "tooTight,oneSide,-usual", "tooTight onset -usual", "throbs +operated"] },
  // homely and clothes keep cakes, fences and the seams of a jacket apart from a wound. They don't count once somebody with a
  // new joint names the wound itself (cutItself): it may well bleed onto the sheets.
  { id: "wound", call: "111", or: "GP", doubt: true, when: ["wound -homely -clothes", "streaks -homely -clothes -usual", "wound,+cutItself,!isOver,&hadIt", "woundIs,weeps,-homely,-clothes,!isOver", "woundIs,hot,-homely,-clothes,-harmless,!isOver", "woundIs,angry,turns,!isOver", "jointLeaks !isOver", "leaks +newJoint !isOver", "leaks +operated !isOver"] },
  { id: "numbFoot", call: "111", or: "GP", doubt: true, when: ["numbFoot +operated -usual", "numbFoot +after -usual"] },
  { id: "hotJoint", call: "111", or: "GP", doubt: true, when: ["hotJoint --awhile --neither >settled <elsewhere !&planned/hasOne", "swollenJoint fever !&localHeat/hasOne/trueFever"] },
  { id: "fever", call: "111", or: "GP", doubt: true, when: ["fever +operated -warmJoint", "fever +after -warmJoint", "fever woundIs", "fever +newJoint -warmJoint"] },
  // Hot or red, and swollen, with a replaced joint anywhere in the message: "I had a new knee in March. All went well. Now
  // it's hot. It has swollen, too." hadIt has the plain names of such a joint, which say by themselves that somebody has
  // one. planned takes back who only thinks about it or waits for it, unless hasOne says firmly that there is one.
  // operated stays narrower, because signs for 999 rest on it. localHeat is a joint that is
  // hot where a language says the same of a fever, and trueFever is a fever all the same.
  { id: "hotJoint", call: "111", or: "GP", doubt: true, isDated: true, when: ["hotSwollen &hadIt -homely -usual -harmless --awhile --neither >settled <elsewhere !&planned/hasOne", "hotOrRed puffed &hadIt -homely -usual -harmless --awhile --neither >settled <elsewhere !&planned/hasOne", "swollen +joint fever !&localHeat/hasOne/trueFever", "red +joint fever !&localHeat/hasOne/trueFever", "jointHot fever !&localHeat/hasOne/trueFever", "jointHot +newJoint onset", "worse +joint fever", "sore +joint fever", "warm swollen +joint unwell", "warm swollen +joint onset -harmless !isOver <elsewhere !&planned/hasOne", "warm +joint fever !&localHeat/hasOne/trueFever", "red +joint hot sudden -harmless --neither !isOver <elsewhere !&planned/hasOne", "red +newJoint hot -harmless --neither !isOver <elsewhere !&planned/hasOne", "red +joint hot +operated -harmless --neither !isOver <elsewhere !&planned/hasOne"] },
  { id: "chills", call: "111", or: "GP", doubt: true, when: ["feverish chilled"] },
  { id: "suddenPain", call: "111", or: "GP", doubt: true, when: ["badHip onset -usual", "+hip badPain onset -usual"] },
  { id: "worse", call: "111", or: "GP", doubt: true, when: ["worse +operated", "worse +woundIs", "getsWorse &feelsIll &infectionTalk", "badHip sudden +operated -usual"] },
  { id: "cantPee", call: "111", doubt: true, when: ["cantPee -homely", "cantGo fullBladder -homely", "nothingComes fullBladder -homely"] },
  { id: "knee", call: "111", doubt: true, when: ["locks cantMove", "locks cantStand", "knee cantMove onset", "knee cantStand onset", "knee noWeight sudden", "knee cantMove +operated", "knee cantStand +operated", "locks +operated", "locks +after", "badKnee +operated -neither >settled"] },
  { id: "hurtInFall", call: "111", doubt: true, when: ["fall unwell +operated", "fall badPain !story"] },
  { id: "unsure", call: "111", when: ["unsure"] },
];
