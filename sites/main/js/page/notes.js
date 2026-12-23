// The catalogue has one note with some questions. It is about people who never try, or about age, or
// about how the figure came about. Each of these has its own place on the page.

export const NEVER_TRIED = "Some people never try.";

/** The note, if it says that some of those who could not only never dared to. Otherwise "". */
export const aboutTrying = ({ note = "" }) => (note.startsWith(NEVER_TRIED) ? note : "");

/** The note, if it says what age changes for this goal. Otherwise "". */
export const aboutAge = ({ note = "" }) => (/\b(?:under|over|aged) \d+/.test(note) ? note : "");
