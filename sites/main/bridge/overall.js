// "How do people get on after a new knee?" is answered by how it went overall. "Should she have one?" and
// "What does it cost?" are not. Where this isn't sure, the reply says one sentence more than it needs.

import { Reading } from "../agents/urgent/reading.js";

/** What people ask when they want to know how it went. agents/phrases.js says how the phrases are written. */
const LINES = {
  quiet: "get on a/an/the | chance/chances/odds of/that/to | how do/does/did … work",
  it: `it | this | surgery | the/an operation/op | a/the/my/her/his new knee/hip/joint | a/the knee/hip/joint replacement/operation | new knees/hips/joints | knee/hip/joint replacements/operations/surgery`,
  overall: `how did/does/do/has/have/will/would/might it/things/that go/gone/be/been/feel | how did/does/do/has/have/will/would @it go/gone/been
    how did/does/do/has/have/will/would/might/are/were … get/got/getting on | how did/does/do/will/would … fare/cope/feel | how have/has … fared/coped/done
    how did/does/do/will/would … go/do after/afterwards/for/with | how are/were … doing | how is/are/was/were it/that/things/life/others/people/patients after/afterwards/for/now/since/with
    which goes/went/works/is better/best/smoother/easier | which @it goes/works better/best | how well/successful/effective | how likely … well/better/success/successful/help/helps/work/works | how many … do/did well | how many … alright/okay/ok/fine | how many … all right | how much … help/helps/helped
    what happens/happened/becomes/became of/to other/others/people/patients/women/men/most/them | what do/did … say/think/report | what is it/life like | whats it/life like
    what can/could/should/might … expect | what difference | outcome/outcomes | chance/chances/odds | will/would/does/do/did/can/could @it help/work/improve`,
};
/** A part of a sentence that asks something. "New hip" and "She has a disability" don't. */
const ASKS =
  /^\W*(?:(?:and|or|but|so) )?(?:how|what|which|when|where|why|who|whether|should|shall|can|could|will|would|do|does|did|is|are|has|have)\b/i;

/** Whether a request in English asks how it went for others, and nothing else beside that. */
export function asksOverall(request) {
  const asking = request.split(/(?<=[.!?,;:])\s+|\n+|\s+(?=(?:and|or) )/).filter((part) => ASKS.test(part));
  return asking.length > 0 && asking.every((part) => new Reading([part], LINES).mentions("overall"));
}
