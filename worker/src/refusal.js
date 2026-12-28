// A request we will not serve. The answer is plain text, which the page's model
// client shows to the visitor as it is.

export class Refusal extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const KEY_SENT =
  "Our free AI never takes a key, and it did not use or keep this request. " +
  "Take the key out of your message, start a new chat, and add the key in the AI settings instead.";
