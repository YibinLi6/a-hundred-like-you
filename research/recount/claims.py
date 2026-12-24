"""The numbers behind the sentences: does "The answer depends a lot on where you start" hold for every goal, did most
people have the operation with bad pain, and did some read a question the wrong way round?"""

import json

import numpy as np

from records import GOALS, JOINTS, NONE, Question, people, save, told_everyone

out = {}


def spread(shown):
    """What nine in ten visitors are shown, from the lowest to the highest."""
    low, high = np.quantile(shown, [0.05, 0.95])
    return {"from": 100 * float(low), "to": 100 * float(high)}


# Everybody in the records is a visitor who taps what they answered before the operation
goals = {}
for name in GOALS:
    q = Question(name)
    everyone = 100 * float(q.can[q.used].mean())
    shown = told_everyone(q, q.used, np.ones(len(q.used), dtype=bool))
    goals[name] = {"everyone": everyone, "nine in ten are shown": spread(shown),
                   "of 100 visitors, more than 10 points away from everyone": 100 * float((abs(100 * shown - everyone) > 10).mean())}
out["how much the figure depends on where you start"] = goals

# Pain before the operation: 0 severe, 1 moderate, 2 mild, 3 very mild, 4 none
out["pain in the joint before the operation, of 100"] = {}
for joint in JOINTS:
    before = people(joint)["before Pain"]
    told = before[before != NONE]
    out["pain in the joint before the operation, of 100"][joint] = {
        "answered": len(told), "severe": 100 * float((told == 0).mean()), "moderate or severe": 100 * float((told <= 1).mean())}

# The worst answer about the joint, and "no pain" or "no problem" in the general question on the same form
GENERAL = {"pain": "Discomfort", "walk": "Mobility", "wash": "Self-Care", "work": "Activity"}
out["no problem at all in the general question, of 100 who gave the worst answer, the next one, and the best"] = {}
for joint in JOINTS:
    for short, item in GENERAL.items():
        q = Question(f"{joint}-{short}")
        general = q.people["after " + item]
        told = q.used & (general != NONE)
        out["no problem at all in the general question, of 100 who gave the worst answer, the next one, and the best"][q.id] = [
            100 * float((general[told & (q.answer == answer)] == 1).mean()) for answer in (0, 1, 4)]

save("claims", out)

if __name__ == "__main__":
    for name, g in goals.items():
        print(f"{name:15} everyone {g['everyone']:.0f}, nine in ten are shown {g['nine in ten are shown']['from']:.0f} to {g['nine in ten are shown']['to']:.0f},",
              f"{g['of 100 visitors, more than 10 points away from everyone']:.0f} of 100 more than 10 points away")
    print(json.dumps({k: v for k, v in out.items() if k != "how much the figure depends on where you start"}, indent=1))
