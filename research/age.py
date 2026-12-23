"""Why the page does not ask for age, and for sex only sometimes.

Everyone is matched the way the page does it, each person against all the others. Then we look at
what is left over: do older or younger people do better or worse than the figure they would have
been shown? Each group must be large enough to tell.
"""
import numpy as np

from common import (LAST, MINIMUM, OneLine, answered, before_the_last, by_hospital, codes, in_parallel, interval, label,
                    like_the_example, listed, match, more_or_fewer, pick, points, question, questions, resample_hospitals,
                    trait_bins, trait_codes, wilson, write)

CLEAR_GAP = 4  # points: from here on we name an age group


def left_over(rows, outcome, shown, groups, names):
    """For each group, how many more (or fewer) of 100 did it than the page would have shown."""
    hospital = by_hospital(rows["Provider Code"])
    result = {}
    for g, name in enumerate(names):
        here = groups == g
        drawn = resample_hospitals(np.column_stack([np.where(here, outcome - shown, 0), here]), hospital)
        result["not given" if name == "?" else name] = {
            "points": points((outcome[here] - shown[here]).mean()),
            "range": interval(100 * drawn[:, 0] / drawn[:, 1]), "people": int(here.sum())}
    return result


def skill_added(rows, outcome, coded, order, trait):
    """Skill on the last year if the page asked for this as one more trait, less its skill now."""
    first = before_the_last(rows)
    known, asked, truth = pick(coded, first), pick(coded, ~first), outcome[~first]
    now, then = (match(known, outcome[first], {t: asked[t] for t in o}, o)[0] for o in (order, order + [trait]))
    losses = np.column_stack([(truth - outcome[first].mean()) ** 2, (truth - now) ** 2, (truth - then) ** 2])
    drawn = resample_hospitals(losses, by_hospital(rows["Provider Code"][~first]))
    total = losses.sum(axis=0)
    return {"points": points((total[1] - total[2]) / total[0]),
            "range": interval(100 * (drawn[:, 1] - drawn[:, 2]) / drawn[:, 0])}


def exceptions(question, coded, outcome):
    """Matched groups in which one age group differs most from the rest, beyond chance."""
    key = np.zeros(len(outcome), int)
    for t in question["traits"]:
        key = key * len(trait_bins(t)) + coded[t]
    found = []
    for cell in np.unique(key):
        in_cell = key == cell
        for a, age in enumerate(trait_bins("age")):
            here, others = in_cell & (coded["age"] == a), in_cell & (coded["age"] != a)
            if age == "?" or min(here.sum(), others.sum()) < MINIMUM:
                continue
            bins = {t: trait_bins(t)[coded[t][here][0]] for t in question["traits"]}
            if "?" in bins.values():
                continue
            a_share, rest = outcome[here].mean(), outcome[others].mean()
            spread = np.sqrt(a_share * (1 - a_share) / here.sum() + rest * (1 - rest) / others.sum())
            found.append({"question": question["id"], "group": bins, "age": age, "people": int(here.sum()),
                          "share": points(a_share, 0), "shown_by_the_page": points(outcome[in_cell].mean(), 0),
                          "sure_of_at_least": round(100 * (abs(a_share - rest) - 1.96 * spread), 1)})
    return found


def our_example():
    """The people of our example, by age: how many of them could kneel afterwards. All of their ages are given."""
    rows, yes = answered(question("knee-kneel"))
    like, age, found = like_the_example(rows, question("knee-kneel")), trait_codes(rows, "age", None), {}
    for name, here in [("all", like)] + [(name, like & (age == a)) for a, name in enumerate(trait_bins("age")) if name != "?"]:
        could, people = int(yes[here].sum()), int(here.sum())
        found[name] = OneLine(people=people, could=could, of_100=points(could / people),
                              range=[points(end) for end in wilson(could, people)])
    return found


def study(question):
    rows, yes = answered(question)
    outcome, order = yes.astype(float), question["traits"]
    sexless = "sex" not in order
    coded = codes(rows, order + ["age"] + (["sex"] if sexless else []), question)
    shown, _, _ = match(coded, outcome, coded, order, leave_one_out=True)
    result = {"by_age": left_over(rows, outcome, shown, coded["age"], trait_bins("age")),
              "skill_age_would_add": skill_added(rows, outcome, coded, order, "age")}
    if sexless:
        result["by_sex"] = left_over(rows, outcome, shown, coded["sex"], trait_bins("sex"))
        result["skill_sex_would_add"] = skill_added(rows, outcome, coded, order, "sex")
    return question["id"], result, exceptions(question, coded, outcome)


def main():
    studied = in_parallel(study, questions(["goal"]))
    goals = {q: r for q, r, _ in studied}
    known = [(q, age, g) for q, r in goals.items() for age, g in r["by_age"].items() if age != "not given"]
    behind = sorted((x for x in known if x[2]["points"] <= -CLEAR_GAP), key=lambda x: x[2]["points"])
    ahead = sorted((x for x in known if x[2]["points"] >= CLEAR_GAP), key=lambda x: -x[2]["points"])
    small = sum(abs(g["points"]) < 3 for _, _, g in known)
    by_group = sorted((e for _, _, found in studied for e in found), key=lambda e: -e["sure_of_at_least"])
    sexes = sorted(((q, r["by_sex"]) for q, r in goals.items() if "by_sex" in r),
                   key=lambda x: -abs(x[1]["woman"]["points"] - x[1]["man"]["points"]))
    example = our_example()
    q, age, worst = behind[0]
    in_words = lambda groups: listed(label(k, f"{a}: {more_or_fewer(g['points'])}") for k, a, g in groups)
    return write(
        "age",
        "What age and sex would add once people are matched on the traits the page asks for, goal by goal.",
        how_to_read={
            "points": "How many more (or, with a minus, fewer) of 100 people in this group did it than the page "
                      "would have shown them. The range is the middle 95% when whole hospitals are drawn again.",
            "skill_age_would_add": f"Gain in skill out of 100 on {LAST}, learned from the years before, if the page asked for "
                                   "age as well.",
            "not given": "Age and sex are withheld in the published files where so few people share them at a "
                         "hospital that someone could be recognised.",
        },
        in_plain_words=[
            f"Asking for age would add at most {max(r['skill_age_would_add']['points'] for r in goals.values())} "
            "points of skill out of 100 to any goal. What people could do before the operation already carries most "
            "of what age tells us.",
            f"There are {len(known)} pairs of a goal and an age group. In {small} of them the figure shown is within 3 points "
            "of what people of that age reported.",
            f"The largest exception is {label(q)} for people aged {age}: {more_or_fewer(worst['points'])} in 100 did it than "
            "the page shows.",
            f"Others are {in_words(behind[1:])}." + (f" The other way round it is {in_words(ahead)}." if ahead else ""),
            f"In our example, a woman with a disability who can't kneel, the page says {example['all']['of_100']:.0f} of 100. "
            f"For those under 60 it was {example['under 60']['of_100']:.0f}, and for those aged 80 or over "
            f"{example['80 or over']['of_100']:.0f}.",
            f"Where the page does not ask for sex, it matters most for {label(sexes[0][0])}. Of 100 women, "
            f"{more_or_fewer(sexes[0][1]['woman']['points'], 1)} did it than the page shows. Of 100 men, "
            f"{more_or_fewer(sexes[0][1]['man']['points'], 1)}.",
        ],
        largest_by_age=[{"question": k, "age": a, **g} for k, a, g in behind],
        did_better_than_shown=[{"question": k, "age": a, **g} for k, a, g in ahead],
        our_example=example,
        largest_in_one_matched_group=[{k: v for k, v in e.items() if k != "sure_of_at_least"} for e in by_group[:6]],
        goals=goals,
    )


if __name__ == "__main__":
    print(main())
