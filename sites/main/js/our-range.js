// "What is the confidence interval, and how was it calculated?" With a figure on the page that is about ours, and "How sure
// is this?" has it. "What does confidence interval mean?" is a word to look up, and another team's website does that.
// How a waiting time is worked out, or how far a knee should bend, is neither.

/** Whether somebody asks for the range around the figure in front of them, or how that was worked out. */
export const asksOfOurRange = (visit, words) =>
  visit.scene === "answer" &&
  Boolean(visit.shown(visit.question)) &&
  visit.finder.asks("itsRange", words) &&
  !visit.finder.asks("otherRange", words);
