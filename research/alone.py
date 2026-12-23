"""How many people like you does one hospital have, and how many has all of England?

For every person and every goal we count the others who answered the page's questions the same
way: at the person's own hospital, in the region, and in England.
"""
import numpy as np

from common import MINIMUM, OFFERED, answered, codes, in_parallel, not_answered, points, questions, regions, write


def others_like_me(place, coded, order):
    """Number of other people in the same place with the same answers. Unanswered traits don't count."""
    given = np.array([coded[t] != not_answered(t) if not_answered(t) is not None
                      else np.ones(len(place), bool) for t in order])
    found = np.zeros(len(place), int)
    for pattern in np.unique(given, axis=1).T:
        here = (given == pattern[:, None]).all(axis=0)
        key = place.astype(np.int64)
        for trait, used in zip(order, pattern):
            if used:
                key = key * 10 + coded[trait]
        _, where = np.unique(key, return_inverse=True)
        found[here] = np.bincount(where)[where][here] - 1
    return found


def study(question):
    rows, _ = answered(question)
    desk, order = rows["Provider Code"], question["traits"]
    coded = codes(rows, order, question)
    region = desk.map(regions())
    places = {"hospital": np.unique(desk, return_inverse=True)[1], "region": np.unique(region, return_inverse=True)[1],
              "england": np.zeros(len(rows), int)}
    counts = {name: others_like_me(place, coded, order) for name, place in places.items()}
    everyone_there = np.bincount(places["hospital"])[places["hospital"]] - 1
    return question["id"], counts, everyone_there


def summary(counts, everyone_there):
    own, region, england = counts["hospital"], counts["region"], counts["england"]
    return {
        "typical_number_at_own_hospital": int(np.median(own)),
        "typical_number_in_region": int(np.median(region)),
        "typical_number_in_england": int(np.median(england)),
        "find_100_at_own_hospital": points(np.mean(own >= MINIMUM)),
        "find_30_at_own_hospital": points(np.mean(own >= OFFERED)),
        "find_100_in_region": points(np.mean(region >= MINIMUM)),
        "find_100_in_england": points(np.mean(england >= MINIMUM)),
        "whole_hospital_has_under_100": points(np.mean(everyone_there < MINIMUM)),
    }


def main():
    studied = in_parallel(study, questions(["goal"]))
    everything = {k: np.concatenate([c[k] for _, c, _ in studied]) for k in ("hospital", "region", "england")}
    overall = summary(everything, np.concatenate([e for _, _, e in studied]))
    return write(
        "alone",
        "How many people like you one hospital has, against all of England. All three years together, every person counted "
        "against the others.",
        how_to_read={
            "typical_number": "The median: half of all patients would find more, half fewer.",
            "find_100_at_own_hospital": "Out of 100 patients, how many would find at least 100 others like them there.",
            "people like you": "Others who gave the same answers to the questions the page asks for that goal.",
        },
        in_plain_words=[
            f"The typical patient finds {overall['typical_number_at_own_hospital']} other people like them at their own "
            f"hospital and about {round(overall['typical_number_in_england'], -2):,} across England.",
            f"Only {overall['find_100_at_own_hospital']:.0f} in 100 would find at least 100 at their own hospital. "
            f"{overall['find_30_at_own_hospital']:.0f} in 100 would find at least 30.",
            f"Across England more than {int(overall['find_100_in_england'])} in 100 find at least 100 who match on every "
            "answer. The others get a slightly wider group.",
        ],
        all_goals=overall,
        goals={q: summary(counts, there) for q, counts, there in studied},
    )


if __name__ == "__main__":
    print(main())
