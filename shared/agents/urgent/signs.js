// The signs that need help now, the most serious ones first, and whom to call for each. What
// people write is in the language files next to this.
//
// The cards H01, H02, H09, H11 and H15 of the recovery desk say the same, and a test compares
// them. Read on nhs.uk on 23 December 2026: Pulmonary embolism, Deep vein thrombosis, Sepsis,
// Sudden confusion, Anaphylaxis, Falls, Hip pain, Knee pain, Enlarged prostate, When to call 999,
// the complications of a hip and of a knee replacement, and Where to get urgent help for mental
// health. That page names 111 with its mental health option, and Samaritans. samaritans.org
// says that 116 123 is free, day and night.

/**
 * id     its name in the language files
 * call   the number: "999" or "111"
 * or     the other way to get help that the cards name: "A&E", or "GP" for an urgent appointment
 * when   any of these is enough. Each names lines of a language file that all have to be there,
 *        in one sentence or in two that follow each other. With commas: in one sentence. A plus: also when it is denied, as in
 *        "she's not been well since the operation". A minus: this one must not be there. "=": it is
 *        all that somebody typed, as in "I can't go on", which means less next to a painful knee
 * doubt  true when "what if", "could" and "will" before it make it a question. The others are for
 *        999, where the page would rather ask once too often
 * alone  true for somebody who should not be left alone with it. The page has its own words then
 */
export const SIGNS = [
  { id: "noBreath", call: "999", when: ["noBreath -badBreath"] },
  { id: "chest", call: "999", or: "A&E", when: ["chest", "upperBack +operated"] },
  { id: "breath", call: "999", or: "A&E", when: ["breath", "outOfBreath sudden -usual"] },
  { id: "attack", call: "999", when: ["attack", "face -usual", "limp atOnce", "limp,sudden", "limp,woke,-usual"] },
  { id: "throat", call: "999", when: ["throat"] },
  { id: "confusion", call: "999", or: "A&E", when: ["slurred", "nonsense -dementia", "confused sudden -dementia", "confused +operated -dementia", "confused +after -dementia"] },
  { id: "faint", call: "999", or: "A&E", when: ["faint"] },
  { id: "colour", call: "999", or: "A&E", when: ["colour"] },
  { id: "rash", call: "999", or: "A&E", when: ["spots +pressed"] },
  { id: "heart", call: "999", or: "A&E", when: ["heart"] },
  { id: "overdose", call: "999", when: ["overdose"] },
  { id: "pouring", call: "999", or: "A&E", doubt: true, when: ["pouring", "blood nonstop heavily"] },
  { id: "hipOut", call: "999", or: "A&E", doubt: true, when: ["hipOut", "+hip pop cantStand -usual", "+hip pop cantMove -usual", "+hip pop odd -usual"] },
  { id: "fall", call: "999", when: ["fall cantGetUp", "fall hurtHead -story"] },
  { id: "legAfterFall", call: "999", or: "A&E", when: ["fall cantStand", "fall badHip -story", "fall numb -story"] },
  { id: "legTurned", call: "999", or: "A&E", when: ["legTurned sudden", "legTurned +operated", "legTurned +after", "legTurned fall", "legTurned pop", "legTurned cantMoveIt -usual", "shorter turned", "bentWrong"] },
  { id: "hipCantStand", call: "999", or: "A&E", when: ["+hip cantStand sudden -usual", "+hip cantStand +operated -usual", "+hip cantStand +after -usual"] },
  { id: "wrong", call: "999", or: "A&E", when: ["wrong unwell", "wrong +operated", "wrong +after"] },
  { id: "die", call: "999", alone: true, when: ["die"] },
  { id: "harm", call: "999", alone: true, when: ["harm"] },
  { id: "despair", call: "999", alone: true, when: ["despair", "=despairAlone"] },

  { id: "headOnThinners", call: "111", or: "A&E", doubt: true, when: ["hurtHead thinners"] },
  { id: "bleeding", call: "111", or: "A&E", doubt: true, when: ["bleeding", "blood nonstop"] },
  { id: "coughingBlood", call: "111", or: "GP", doubt: true, when: ["coughingBlood"] },
  { id: "clot", call: "111", or: "GP", doubt: true, when: ["clot"] },
  { id: "leg", call: "111", or: "GP", doubt: true, when: ["leg", "throbs +operated"] },
  { id: "wound", call: "111", or: "GP", doubt: true, when: ["wound"] },
  { id: "hotJoint", call: "111", or: "GP", doubt: true, when: ["hotJoint", "swollenJoint fever"] },
  { id: "fever", call: "111", or: "GP", doubt: true, when: ["fever +operated", "fever +after", "fever woundIs"] },
  { id: "suddenPain", call: "111", or: "GP", doubt: true, when: ["badHip sudden -usual"] },
  { id: "worse", call: "111", or: "GP", doubt: true, when: ["worse +operated", "worse +woundIs"] },
  { id: "cantPee", call: "111", doubt: true, when: ["cantPee"] },
  { id: "knee", call: "111", doubt: true, when: ["locks cantMove", "locks cantStand", "knee cantMove sudden", "knee cantStand sudden", "knee cantMove +operated", "knee cantStand +operated", "locks +operated", "locks +after", "badKnee +operated"] },
  { id: "hurtInFall", call: "111", doubt: true, when: ["fall unwell +operated"] },
  { id: "unsure", call: "111", when: ["unsure"] },
];
