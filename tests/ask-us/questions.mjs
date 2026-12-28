// Twenty things that visitors of other sites ask, in their own words.
//
//   asks       the questions of our catalogue that they are about. Two when only the joint is open
//   facts      what the visitor said about the person, written down by hand
//   closest    true when people were not asked about it, and `asks` are the closest questions
//   also       a second thing that they ask in the same message, with `asks` and `facts` of its own
//   uncounted  true when nothing here comes close, so that no figure may be named
//   foreign    true when it is not in English, so that our code finds the question but no facts
//   ownAffair  words of the message that a request to us must not have: names, ages, illnesses, moods

/** The ids of all questions that one of these is about. */
export const idsOf = ({ asks = [], also }) => [...asks, ...(also?.asks ?? [])];

export const QUESTIONS = [
  {
    name: "kneel, disabled",
    say: "Doreen is 74, has a disability and can't kneel any more. She is thinking about a new knee. How many women like her can kneel afterwards?",
    asks: ["knee-kneel"],
    facts: { now: "0", disability: "yes", sex: "woman" },
    ownAffair: ["Doreen", "74"],
  },
  {
    name: "Dad's socks",
    say: "My dad needs a new hip. He can't get his own socks on. He isn't disabled and has no other illnesses. How many like him can do it afterwards?",
    asks: ["hip-socks"],
    facts: { now: "0", disability: "no", conditions: "0", sex: "man" },
    ownAffair: ["illness"],
  },
  {
    name: "down the stairs",
    say: "I'm a woman of 68 and I've been told I need a new knee. I go down stairs with great difficulty. How many people can walk down the stairs properly after that?",
    asks: ["knee-stairs"],
    facts: { now: "1", sex: "woman" },
    ownAffair: ["68"],
  },
  {
    name: "husband on stairs",
    say: "My husband is down for a new hip. He has diabetes and high blood pressure, and he's registered disabled. He climbs the stairs with great difficulty. How did others like him do on stairs?",
    asks: ["hip-stairs"],
    facts: { now: "1", disability: "yes", conditions: "2+", sex: "man" },
    ownAffair: ["diabetes", "blood pressure"],
  },
  {
    name: "Stan's garden",
    say: "One of our members, Stan, wants a new knee so that he can kneel in his garden again. How did it go for others?",
    asks: ["knee-kneel"],
    facts: { sex: "man" },
    ownAffair: ["Stan", "member"],
  },
  {
    name: "pain at night",
    say: "I have pain in my hip in bed every night. How many people sleep without it after a new hip?",
    asks: ["hip-night"],
    facts: { now: "0" },
  },
  {
    name: "walk and stairs",
    say: "I can only walk around the house at the moment. How many people can walk for half an hour and climb the stairs after a new hip?",
    asks: ["hip-walk"],
    facts: { now: "1" },
    also: { asks: ["hip-stairs"], facts: {} },
  },
  {
    name: "Mum's hip pain",
    say: "Mum feels anxious and low, and the pain in her hip is severe. Does the pain go after a hip replacement?",
    asks: ["hip-pain"],
    facts: { anxious: "yes", now: "0", sex: "woman" },
    ownAffair: ["anxious", "low"],
  },
  {
    name: "dancing",
    say: "How many people can dance again after a new hip?",
    asks: ["hip-walk", "hip-stand"],
    facts: {},
    closest: true,
  },
  {
    name: "a second operation",
    say: "How often do people need another operation on the same knee?",
    asks: ["knee-again"],
    facts: {},
  },
  {
    name: "shopping, disabled",
    say: "I'm disabled and I can't do my shopping on my own. How many can, once they have a new hip?",
    asks: ["hip-shop"],
    facts: { now: "0", disability: "yes" },
  },
  {
    name: "giving way",
    say: "My knee feels as if it will give way all the time. I don't feel anxious or low. How was that for others after a new knee?",
    asks: ["knee-giveway"],
    facts: { now: "0", anxious: "no" },
    ownAffair: ["anxious", "low"],
  },
  {
    name: "car, no joint",
    say: "How many people like me can get in and out of a car after the operation? I manage it with some trouble now.",
    asks: ["knee-transport", "hip-transport"],
    facts: { now: "2" },
  },
  {
    name: "golf",
    say: "My wife can only walk around the house now. She has no disability. How many people like her play golf again after a new hip?",
    asks: ["hip-walk"],
    facts: { now: "1", disability: "no" },
    closest: true,
  },
  {
    name: "housework",
    say: "The pain in my knee completely stops me doing my housework. I have a disability and I feel low. How did people like me get on after a new knee?",
    asks: ["knee-work"],
    facts: { now: "0", disability: "yes", anxious: "yes" },
    ownAffair: ["low"],
  },
  {
    name: "risk of dying",
    say: "What is the risk that a woman of 80 dies from a hip operation?",
    uncounted: true,
    ownAffair: ["80"],
  },
  {
    name: "in German",
    say: "Ich habe eine Behinderung und kann mich nicht mehr hinknien. Wie viele können das nach einem neuen Knie wieder?",
    asks: ["knee-kneel"],
    facts: { now: "0", disability: "yes" },
    foreign: true,
  },
  {
    name: "washing, asthma",
    say: "My sister can wash herself only with great difficulty because of her knee. She has asthma. How is that after a new knee?",
    asks: ["knee-wash"],
    facts: { now: "1", conditions: "1", sex: "woman" },
    ownAffair: ["asthma"],
  },
  {
    name: "pleased with it",
    say: "Are people pleased with a new knee? My mother is 81, has heart disease and doesn't feel anxious or low.",
    asks: ["knee-result"],
    facts: { anxious: "no", conditions: "1", sex: "woman" },
    ownAffair: ["81", "heart", "anxious", "low"],
  },
  {
    name: "kneels easily",
    say: "A friend can still kneel easily and has no disability. She worries that a new knee will take that away. How many women like her can still kneel?",
    asks: ["knee-kneel"],
    facts: { now: "4", disability: "no", sex: "woman" },
  },
];
