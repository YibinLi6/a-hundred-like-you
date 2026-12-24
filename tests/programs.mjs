// What a program gets that a test starts. Behind a proxy, Node itself has something to say before the program
// does: that its way through the proxy is an experiment. But the tests compare a program's own words.

/** The variables of this process, and Node keeps its warnings to itself. :param more: further variables */
export const quiet = (more) => ({ ...process.env, NODE_NO_WARNINGS: "1", ...more });
