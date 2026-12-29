// What other websites have sent, by its references: a card's own, or for the words of another team's website their number
// in the log behind "Who did what".

/** Another team's website has no cards. What stands for its words is their number in that log. */
export const replyRef = ({ id }) => `reply:${id}`;
export const isReply = (ref) => ref.startsWith("reply:");

/** Those of these that are here. After a reload a desk can be slow or out of reach, and its cards with it. */
export const hereOf = ({ visit, voice }, refs) =>
  [...visit.references(), ...voice.agents.log.map(replyRef)].filter((ref) => refs.includes(ref));
export const isHere = (page, refs) => hereOf(page, refs).length > 0;
