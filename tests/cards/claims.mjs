// What no card may say, because the sources don't show it. Each claim has sentences that make it,
// so that a pattern which no longer catches anything is noticed.

import { sentencesOf } from "./reading.mjs";

const DENIED = /\b(?:no|not|nobody|never|cannot|without)\b|n't\b/i;

/** A sentence that says so, and doesn't deny it. */
const said =
  (...patterns) =>
  (sentence) =>
    !DENIED.test(sentence) && patterns.every((pattern) => pattern.test(sentence));
/** A sentence in which any of these stands, denied or not. */
const named =
  (...patterns) =>
  (sentence) =>
    patterns.some((pattern) => pattern.test(sentence));

export const CLAIMS = [
  {
    claim: "kneeling lessons are known to help after a full new knee",
    makes: said(
      /\b(?:lessons?|sessions?|physio\w*|exercises?|training)\b/i,
      /\bkneel/i,
      /\b(?:full|total)\b/i,
      /\b(?:help\w*|easier|better|improve\w*|works?|worked)\b/i,
    ),
    bad: [
      "One kneeling lesson makes kneeling easier after a full new knee.",
      "After a total knee replacement, physiotherapy helped people kneel.",
    ],
  },
  {
    claim: "odds or ratios as if they were chances",
    makes: named(
      /\btimes (?:as|more|less|higher|lower|greater|the)\b/i,
      /\btwice as\b/i,
      /\b(?:odds|hazard|relative risk|\d+-?fold)\b/i,
    ),
    bad: [
      "People with a lesson were 7.5 times more likely to kneel.",
      "They were twice as likely to walk without a limp.",
      "The odds of kneeling went up.",
    ],
  },
  {
    claim: "kneeling is safe for everyone",
    makes: named(
      /\bkneeling\b[^.]*\b(?:is|was|are) (?:\w+ )?(?:safe|harmless)\b/i,
      /\bsafe to kneel\b/i,
      /\bkneeling (?:can't|cannot|won't|will not|doesn't|does not) (?:hurt|harm|damage)\b/i,
    ),
    bad: [
      "Kneeling is perfectly safe after a new knee.",
      "It is safe to kneel.",
      "Kneeling can't damage the new joint.",
    ],
  },
  {
    claim: "anything about gardening, which nobody was asked about",
    makes: named(/\bgarden/i),
    bad: ["Most people could garden again after a year."],
  },
  {
    claim: "how it will go for the reader",
    makes: (sentence) =>
      !/does not mean/i.test(sentence) &&
      /\byou(?:'ll| will| are going to| are (?:un)?likely to| can expect to)\b[^.]*\b(?:kneel|walk|climb|sleep|shop|stand|limp|better|recover|pain|well|badly|pleased|happy)\b/i.test(
        sentence,
      ),
    bad: [
      "You will kneel again after a year.",
      "You are likely to walk without pain.",
      "You can expect to sleep better.",
    ],
  },
  {
    claim: "whether to have the operation",
    makes: named(
      /\byou (?:should|must|need to|ought to|had better) (?:have|get|go for|refuse|avoid|put off|wait (?:for|with))\b[^.]*\b(?:operation|surgery|replacement|new (?:knee|hip|joint))\b/i,
      /\b(?:right|best|worth it) for you\b/i,
    ),
    bad: ["You should have the operation soon.", "Surgery is right for you."],
  },
  {
    claim: "this is the first or the only tool",
    makes: named(/\b(?:the first|the only|no other|nobody else)\b[^.]*\b(?:site|website|tool|page|service|app)\b/i),
    bad: ["This is the first site that shows how people can kneel.", "No other tool does this."],
  },
  {
    claim: "this site makes people more content or spares them an operation",
    makes: named(
      /\bregret/i,
      /\b(?:this|the|our) (?:site|website|page|tool)\b[^.]*\b(?:improves?|reduces?|prevents?|avoids?|makes)\b/i,
      /\bavoid (?:an |the |your )?(?:operation|surgery)\b/i,
    ),
    bad: [
      "Fewer people regret surgery.",
      "This site improves how people feel about the result.",
      "Exercise helps you avoid surgery.",
    ],
  },
  {
    claim: "the records stand for everyone",
    makes: said(
      /\b(?:records?|answers|figures|results)\b/i,
      /\b(?:represents?|stands? for|covers?|speaks? for|includes?)\b/i,
      /\b(?:all|every|everyone|everybody)\b/i,
    ),
    bad: ["The records stand for everyone who had the operation.", "These figures cover all NHS patients."],
  },
  {
    claim: "the knee records are about full new knees only",
    makes: said(/\b(?:records?|answers|figures|NHS)\b/i, /\bonly\b/i, /\b(?:full|total)\b[^.]*\bknee/i),
    bad: ["The NHS records are only about full new knees."],
  },
  {
    claim: "six months is the end of it, or it goes on getting better",
    makes: named(
      /\b(?:go|goes|going|keep|keeps|carry|carries) (?:on )?(?:getting|improving)\b/i,
      /\bcontinues? to (?:improve|get)\b/i,
      /\bas good as it gets\b/i,
      /\bfinal result\b/i,
      /\bgets? easier (?:with time|every|as the)\b/i,
    ),
    bad: [
      "Kneeling goes on getting better for years.",
      "After 6 months it is as good as it gets.",
      "Kneeling gets easier as the scar hardens.",
    ],
  },
  {
    claim: "the operation caused what the records show",
    makes: named(
      /\b(?:because of|thanks to|due to) the (?:operation|surgery|new (?:knee|hip|joint))\b/i,
      /\bthe (?:operation|surgery) (?:made|gave|cured|fixed|took away|worked)\b/i,
    ),
    bad: ["Thanks to the operation, 80 of 100 walk further.", "The operation cured their pain."],
  },
  {
    claim: "people with the worst answer about walking could not walk",
    makes: named(/\b(?:could not|couldn't|unable to|cannot|can't) walk at all\b/i),
    bad: ["Before the operation, 10 of 100 could not walk at all."],
  },
  {
    claim: "1 in 5 people are not content, without what that counts",
    makes: named(
      /(?:\b1 in 5|\bone in five|\b(?:19|20) (?:of|in|out of) 100|\b(?:19|20)\s?%|\ba fifth)[^.]*\b(?:dissatisfied|unhappy|not (?:satisfied|happy|pleased|content))\b/i,
      /\b(?:dissatisfied|unhappy|not (?:satisfied|happy|pleased|content))\b[^.]*(?:\b1 in 5|\bone in five|\b20 (?:of|in|out of) 100|\b20\s?%)/i,
    ),
    bad: [
      "About 1 in 5 people are dissatisfied with a new knee.",
      "With a new knee, 20 of 100 are not happy.",
      "People are unhappy with it, one in five of them.",
    ],
  },
  {
    claim: "hopes that were not met make people unhappy",
    makes: said(
      /\b(?:hopes?|expectations?)\b/i,
      /\b(?:cause[sd]?|leads?|led|makes?|made)\b/i,
      /\b(?:dissatisf\w*|unhappy|disappoint\w*|less (?:often )?(?:pleased|happy))\b/i,
    ),
    bad: ["Hopes that are too high make people unhappy.", "Unmet expectations cause disappointment."],
  },
  {
    claim: "numbers for the whole United Kingdom",
    makes: named(
      /\b(?:UK|United Kingdom|Britain)\b[^.]*\b(?:total|(?:a|each|every) year)\b/i,
      /\d[\d,]{4,}[^.]*\bin (?:the UK|the United Kingdom|Britain)\b/i,
    ),
    bad: ["In the UK there are 200,000 such operations a year.", "Some 212,000 people in Britain had one."],
  },
  {
    claim: "how many people wait for a hip or knee, from the count of everyone who waits for a joint, bone or muscle",
    makes: named(/832[,.]?258|\b8(?:30|32)[,.]?000\b/),
    bad: ["832,258 people are waiting for a new hip or knee."],
  },
  {
    claim: "the American count as if it were the whole country",
    makes: named(/615[,.]?330/),
    bad: ["Americans had 615,330 operations in one year."],
  },
  {
    claim: "American hospitals' answers are public",
    makes: said(
      /\b(?:American|US|United States|Medicare)\b/,
      /\b(?:public|published|every hospital|all hospitals|all patients)\b/i,
    ),
    bad: ["American hospitals have published their answers.", "Medicare has asked all patients."],
  },
  {
    claim: "people can choose any hospital, anywhere, at any time",
    makes: named(/\bany hospital\b/i, /\bat any time\b/i, /\banywhere in (?:the UK|Britain|the country)\b/i),
    bad: ["You can choose any hospital.", "You can change hospitals at any time."],
  },
  {
    claim: "the rules for a new hip can be ignored",
    makes: named(
      /\b(?:ignore|forget about|skip|don't need|do not need|needn't|no need)\b[^.]*\b(?:rules?|precautions?)\b/i,
      /\b(?:rules?|precautions?)\b[^.]*\b(?:useless|pointless|unnecessary|not needed|out of date)\b/i,
    ),
    bad: ["You don't need the rules about bending.", "Such precautions are out of date."],
  },
  {
    claim: "the exercises after the operation can be left out",
    makes: (sentence) =>
      !/\b(?:does not mean|ask before)\b/i.test(sentence) &&
      named(
        /\b(?:skip|leave out|drop|stop|don't need|do not need|needn't|no need)\b[^.]*\bexercis/i,
        /\bleave\b[^.]*\bexercis[^.]*\bout\b/i,
        /\bexercis[^.]*\b(?:useless|pointless|unnecessary|not needed|a waste)\b/i,
      )(sentence),
    bad: [
      "You can skip the exercises after a new knee.",
      "There is no need for exercises.",
      "You can leave your exercises out.",
      "Exercises at home are a waste of time.",
    ],
  },
  {
    claim: "when it is safe to drive",
    makes: (sentence) =>
      !sentence.endsWith("?") &&
      said(
        /\b(?:safe(?:ly)? (?:to )?(?:drive|driving)|driv(?:e|ing) (?:again )?(?:is )?safe(?:ly)?|fit to drive|you (?:can|may|will) (?:\w+ )?drive)\b/i,
      )(sentence),
    bad: [
      "After 6 weeks it is safe to drive.",
      "You can drive again after 6 weeks.",
      "By then most people are fit to drive.",
      "Driving is safe from week 6.",
    ],
  },
  {
    claim: "one exercise is the answer to stairs, shopping, bags or buses",
    makes: said(
      /\b(?:exercises?|training|lessons?)\b/i,
      /\b(?:fix(?:es)?|cures?|solves?|helps? with|helped with|makes?|made)\b/i,
      /\b(?:stairs|shopping|bags|carrying|buses|bus|trains?)\b/i,
    ),
    bad: ["Strength training helps with stairs.", "This exercise makes shopping easy."],
  },
  {
    claim: "one way of showing numbers is always best",
    makes: named(/\b(?:pictures?|drawings?|figures|people out of 100)\b[^.]*\b(?:always|best|better than)\b/i),
    bad: ["Pictures of 100 people are always better than words."],
  },
];

/** The claims that a text makes, as { claim, sentence }. */
export const claimsIn = (text) =>
  sentencesOf(text).flatMap((sentence) =>
    CLAIMS.filter(({ makes }) => makes(sentence)).map(({ claim }) => ({ claim, sentence })),
  );
