"""The test on the unseen year, done again: "0.9 points off, where chance alone makes 0.6".

As research/unseen-year.md describes it: everybody operated on in 2024/25 gets the figure that the page would have shown,
counted from 2022/23 and 2023/24. Then we compare it with what they reported. It uses the rule as it was fixed before the
test: hip pain without "how bad is it now", and the knee giving way with RCB still in.
"""

import numpy as np

from records import GOALS, YEARS, Question, save, told_everyone, wilson

THEN = {"hip-pain": ["anxious", "disability"]}
FAULTY_THEN = {"knee-giveway": ["NVC"]}


def test(name, learn, check):
    q = Question(name)
    traits = THEN.get(name)
    if name in FAULTY_THEN:
        q.used = (q.answer != -1) & ~np.char.startswith(q.people["code"], FAULTY_THEN[name][0])
    before = np.isin(q.people["file"], learn)
    who = q.used & (q.people["file"] == check)
    shown = told_everyone(q, who, before, traits)
    came = q.can[who].astype(float)
    # Ten groups by the figure shown. Everybody who was told the same stays in the same group: splitting them would put
    # hospitals against each other, because the files are sorted by hospital.
    figures, which, many = np.unique(shown, return_inverse=True, return_counts=True)
    tenth = np.floor(10 * (np.cumsum(many) - many / 2) / len(shown)).astype(int)[which]
    groups = [np.flatnonzero(tenth == t) for t in range(10) if (tenth == t).any()]
    gaps = [abs(shown[g].mean() - came[g].mean()) for g in groups]
    sizes = [len(g) for g in groups]
    # What chance alone leaves when every figure is right: the mean size of a normal error with the spread of a count
    chance = [np.sqrt(2 / np.pi) * np.sqrt((shown[g] * (1 - shown[g])).sum()) / len(g) for g in groups]
    average = q.can[q.used & before].mean()
    skill = 1 - ((shown - came) ** 2).sum() / ((average - came) ** 2).sum()
    return {"off by": 100 * np.average(gaps, weights=sizes), "chance alone": 100 * np.average(chance, weights=sizes),
            "skill": 100 * skill, "everyone before": 100 * average, "everyone in the test year": 100 * came.mean(),
            "people": int(who.sum())}


def example():
    """The woman in the first picture, year by year: does her figure hold from one year to the next?"""
    q = Question("knee-kneel")
    group = q.like(now=0, disability=1, sex=2)
    years = {}
    for year in YEARS:
        n, can, _ = q.count(group & (q.people["file"] == year))
        low, high = wilson(can, n)
        years[f"20{year[:2]}/{year[2:]}"] = {"people": n, "of 100": 100 * can / n, "range": [100 * low, 100 * high]}
    return years


out = {"the example, year by year": example()}
for title, learn, check in (("2024/25, from both years before", ["2223", "2324"], "2425"),
                            ("2023/24, from 2022/23", ["2223"], "2324")):
    goals = {name: test(name, learn, check) for name in GOALS}
    typical = {what: float(np.median([g[what] for g in goals.values()])) for what in ("off by", "chance alone", "skill")}
    mean = {what: float(np.mean([g[what] for g in goals.values()])) for what in ("off by", "chance alone", "skill")}
    lower = sum(g["everyone in the test year"] < g["everyone before"] for g in goals.values())
    out[title] = {"typical goal (median of 24)": typical, "mean of 24": mean, "goals where everyone did less well": lower,
                  "goals": {name: {k: round(v, 2) for k, v in g.items()} for name, g in goals.items()}}
save("unseen", out)

if __name__ == "__main__":
    for year, y in out.pop("the example, year by year").items():
        print(year, f"{y['people']:,} women, {y['of 100']:.1f} of 100, range {y['range'][0]:.1f} to {y['range'][1]:.1f}")
    for title, result in out.items():
        print(title)
        for name, g in result["goals"].items():
            print(f"  {name:16}", "  ".join(f"{k} {v:g}" for k, v in g.items()))
        print("  median", {k: round(v, 2) for k, v in result["typical goal (median of 24)"].items()})
        print("  mean  ", {k: round(v, 2) for k, v in result["mean of 24"].items()})
