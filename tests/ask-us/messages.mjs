// 38 messages for at-once.mjs. An AI wrote them on 24 December 2026. It had been told what each of our places can do, and it
// had seen neither our lines nor any other file of ours. A second one sorted them without knowing where the first had put
// them, and all 38 ended up in the same places. This file was here before a model got one of them.
//
//   name   what the record calls the message, when it went wrong
//   to     the only place of ours that can answer it. The ten without it belong to none

/** For a site that asks people_like alone: twelve that it can answer. */
export const FOR_US = [
  {
    name: "train set on carpet",
    to: "people_like",
    say: "The twins are 3 and want Grandad down on the carpet with the train set. This knee won't have it. Do people get down there again once they've had a new one?",
  },
  {
    name: "mum's second floor",
    to: "people_like",
    say: "Hi, my mum lives on the second floor and there's no lift. She's down for a new hip in February. Would you expect most people to be going up and down normally by the autumn, or do we need to start looking at bungalows? Thanks, Carol",
  },
  {
    name: "putting tights on",
    to: "people_like",
    say: "What I'd give to put my own tights on again instead of waiting for my daughter to come round. How likely is that with a new hip?",
  },
  {
    name: "dad and the Corsa",
    to: "people_like",
    say: "Dad's stopped coming out with us because getting him in and out of my Corsa takes ten minutes and a lot of language. Its his left knee, they're replacing it in the new year. Does that side of it usually get easier?",
  },
  {
    name: "awake at three",
    to: "people_like",
    say: "its the nights that get me. awake at 3 agian with this hip, cup of tea, radio on. does having it replaced put a stop to that",
  },
  {
    name: "chap at bowls",
    to: "people_like",
    say: "Is it common to still be hurting every day? Chap at bowls had his knee done in the spring and he's not a moaner.",
  },
  { name: "wish they hadn't bothered", to: "people_like", say: "new knee, anyone wish they hadnt bothered?" },
  {
    name: "Pauline's scar",
    to: "people_like",
    say: "How often does a scar not close up properly? My friend Pauline had the district nurse out for weeks after her hip. Mine's on the 19th and now it's all I can think about.",
  },
  {
    name: "Geoffrey's wife",
    to: "people_like",
    say: "Good morning. My wife is due to have her right knee replaced. She has a heart condition and one operation is quite enough for her. How often do they have to open it up again in the first few months? Kind regards, Geoffrey",
  },
  { name: "losing the waddle", to: "people_like", say: "does the waddle go once the hips been done" },
  {
    name: "MS and a knee",
    to: "people_like",
    say: "Do disabled people do worse than the rest with a new knee? I've had MS since my forties and now the right one has packed up as well.",
  },
  {
    name: "left it late",
    to: "people_like",
    say: "Everybody says I should of gone years ago. I'm 74, I can't stand long enough to peel a potato and I come downstairs on my bottom. When people are as far gone as that does a new hip still do them much good?",
  },
];

/** For the same site: ten that it can't answer. */
export const NOT_FOR_US = [
  { name: "old labrador", say: "Can I bring Monty? He's a 13 year old lab and his hips are worse than mine" },
  {
    name: "somewhere to sit",
    say: "Which of your walks has the most places to sit down? My knee gives me about ten minutes and then I need a breather.",
  },
  {
    name: "nervous newcomer",
    say: "How many of you usually turn up? I lost my husband last year and I'm not very good with crowds yet. I'd just like to know what I'm walking into. Barbara",
  },
  { name: "flat walk please", say: "new hip since august, any flat walks this week?" },
  {
    name: "knee forecasts rain",
    say: "Morning! Rain on the way, my left knee always knows before the BBC does. Hope you're keeping well x",
  },
  {
    name: "brother-in-law's shoulder",
    say: "My brother-in-law's having a shoulder replaced, not a hip like everybody else. How many people can reach the top cupboard again after one of those?",
  },
  {
    name: "hip from 2009",
    say: "I've had my hip since 2009 and not a day's bother with it. How many more years before it wears out, roughly?",
  },
  { name: "ibuprofen and amlodipine", say: "can i have ibuprofen with amlodipine? knees giving me gyp" },
  {
    name: "noise in theatre",
    say: "Are you awake when they do a hip? I'm not worried about afterwards, it's the noise I couldn't stand.",
  },
  {
    name: "wait round Exeter",
    say: "HELLO HOW LONG IS THE WAIT FOR A KNEE ROUND EXETER AT THE MOMENT. MY GP COULDNT SAY. SORRY ABOUT THE CAPITALS",
  },
];

/** For a site that asks all four of our places: four for each. */
export const FOUR_PLACES = [
  {
    name: "couple's argument",
    to: "people_like",
    say: "Settle an argument for us please. We both need a new knee and he reckons men come out of it better than women. Has he got a point?",
  },
  {
    name: "Derek's carer",
    to: "people_like",
    say: "I look after my husband Derek, he has Parkinson's. My daughter's taking a week off work so I can have my hip done and that's all the leave she's got. Do many people end up back on the ward after they've been sent home?",
  },
  {
    name: "neighbour's big shop",
    to: "people_like",
    say: "Do people generally go back to doing their own big shop once the knee's been replaced? The lady next door has been getting mine since the summer and she's 80 herself, I feel dreadful.",
  },
  {
    name: "cafe at Cleethorpes",
    to: "people_like",
    say: "There's a cafe on the front at Cleethorpes I used to walk to. It's only 15 minutes but these days I'm hanging on to every railing. Do most people with a new hip manage that far in one go?",
  },
  {
    name: "front or behind",
    to: "evidence",
    say: "surgeon says he'll do my hip from the front but my sister in Hull had hers done from behind. does it matter which",
  },
  {
    name: "weeding again",
    to: "evidence",
    say: "It's three years since they did my knee and I still daren't get down on it to weed the borders. Can a physio teach you that, and does it work at my age?",
  },
  {
    name: "Sandra's gym sessions",
    to: "evidence",
    say: "Asking for my friend Sandra who doesnt do the internet. She's been told to go to the hosptial gym twice a week for 6 weeks BEFORE they do her knee and she can hardly get as far as the car. Does it really make any difference in the end?",
  },
  {
    name: "husband's metal hip",
    to: "evidence",
    say: "Two years in April since my husband got his metal hip and it still aches from dinnertime onwards. The GP says give it time. He's given it time! Is there anything that's been proved to help?",
  },
  {
    name: "car keys back",
    to: "recovery",
    say: "TKR last Monday, left leg, and the car's an automatic. When do I get my keys back off the wife?",
  },
  {
    name: "which foot first",
    to: "recovery",
    say: "Which foot goes first?? Mum's home tomorrow with her new knee and two sticks, and our only loo is up thirteen steps. Thank you",
  },
  {
    name: "home from Wigan",
    to: "recovery",
    say: "Had my hip done at Wigan on Tuesday and came home last night. Lovely staff. I've slept on my side for 68 years, do I really have to lie on my back now?",
  },
  {
    name: "gentleman friend",
    to: "recovery",
    say: "Slightly delicate one. I'm 71, three weeks into a new hip, and I have a new gentleman friend. How long ought we to wait, if you see what I mean?",
  },
  { name: "Wigan any good", to: "rrf_desk", say: "wigan for hips any good?" },
  {
    name: "aunt's front room",
    to: "rrf_desk",
    say: "My aunt has been sleeping in her front room because she can't get up to bed, and Wigan are doing her knee in January. The ones who've had it done there, do they get upstairs again?",
  },
  {
    name: "neighbour's caravan",
    to: "rrf_desk",
    say: "Fella next door got his new hip at Wigan and thinks the sun shines out of the place. Mind you he says that about his caravan. Did everyone else who went there come away as pleased?",
  },
  {
    name: "forty miles away",
    to: "rrf_desk",
    say: "I can have my knee done in Wigan in March or wait till the summer for the hospital round the corner. It's 40 miles each way for my son. Before I ask him I want to know how it's turned out for the people Wigan have done.",
  },
];
