// When the model cannot answer, the visitor still gets an honest reply with status
// 200. The status name tells the page which case it is.

export const NOTICES = {
  "used-up": "Our free AI allowance for today is used up. You can go on by tapping, or add your own key.",
  busy: "Our free AI is busy just now. Please try again in a minute, go on by tapping, or add your own key.",
  "slow-down": "You have sent a lot in a short time. Please wait a minute, or go on by tapping.",
  "no-answer": "Our free AI gave no answer that time. Please try again, or go on by tapping.",
  unavailable: "Our free AI is not working just now. You can go on by tapping, or add your own key.",
};

export const CUT_SHORT = " The answer stopped early. Please try again.";

// Cloudflare documents 3036 for the daily allowance and 3040 for no capacity. 4006 is
// an older number for the allowance that we could not confirm, so the words count too.
export function statusFor(error) {
  const said = `${error?.code ?? ""} ${error?.message ?? ""}`;
  if (/\b(3036|4006)\b|daily free|neurons/i.test(said)) return "used-up";
  if (/\b(3040|3007|3008|429|408)\b|capacity|too many requests|rate limit|timeout|timed out|overloaded/i.test(said))
    return "busy";
  return "unavailable";
}
