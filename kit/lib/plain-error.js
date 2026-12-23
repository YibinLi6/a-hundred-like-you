/**
 * An error a person can meet and do something about. Its message is a full sentence that says what
 * is wrong and what to do. The command line prints it as it is, without a stack trace.
 */
export class PlainError extends Error {
  name = "PlainError";
}
