"""Every kind of visitor the page can meet, and what the page would show each of them.

For one question at a time: what happens when someone's starting point is rare, when they skip a
question, when they hesitate between two answers, and when another year is counted. Answers we
think were recorded wrongly (faults.py) are left out throughout. Used by watch_out.py.
"""
import itertools

import numpy as np
from scipy.stats import norm

from common import (COUNTED, MINIMUM, answered, before_the_last, by_hospital, codes, interval, match, not_answered, pick,
                    points, resample_hospitals, trait_bins, trait_codes, wilson)
from faults import doubtful

BEYOND_CHANCE = 2  # in standard errors


def load(question):
    rows, yes = answered(question)
    use = ~doubtful(rows["Provider Code"], question["id"])
    rows = rows[use]
    return rows, yes[use].astype(float), codes(rows, question["traits"], question)


def every_visitor(order):
    """Every set of answers from someone who skips nothing."""
    visitors = list(itertools.product(*[[b for b in trait_bins(t) if b != "?"] for t in order]))
    return visitors, {t: np.array([trait_bins(t).index(v[i]) for v in visitors], int) for i, t in enumerate(order)}


def cells(coded, order):
    """One number per person for the full set of traits."""
    key = np.zeros(len(next(iter(coded.values()))), int)
    for t in order:
        key = key * len(trait_bins(t)) + coded[t]
    return key


def spread(share, people):
    return np.sqrt(share * (1 - share) / people)


def starting_point(coded, outcome, order):
    """Whose answer about today is not used, and where a better answer about today gets a lower figure.

    That happens for two reasons: the better answer was too rare to be used, or people who gave it
    really did worse.
    """
    visitors, asked = every_visitor(order)
    share, steps, people = match(coded, outcome, asked, order)
    alike = np.bincount(cells(coded, order), minlength=cells(asked, order).max() + 1)[cells(asked, order)]
    at, place = order.index("now"), {v: i for i, v in enumerate(visitors)}
    unused = [i for i in range(len(visitors)) if steps[i] <= at]
    dropped, really = [], []
    for v, a in place.items():
        for better in range(int(v[at]) + 1, 5):
            b = place[v[:at] + (str(better),) + v[at + 1:]]
            drop = share[a] - share[b]
            if drop <= BEYOND_CHANCE * np.hypot(spread(share[a], people[a]), spread(share[b], people[b])):
                continue
            pair = {"others": {t: x for t, x in zip(order, v) if t != "now"},
                    "today": v[at], "shown": points(share[a], 0), "people": int(people[a]),
                    "better_today": str(better), "shown_then": points(share[b], 0),
                    "people_then": int(people[b]), "drop": points(drop)}
            (dropped if steps[b] <= at else really).append(pair)
    return {"kinds_of_visitor": len(visitors), "answer_about_today_not_used": len(unused),
            "people_like_them": int(alike[unused].sum()), "better_start_lower_figure": len(dropped),
            "largest": max(dropped, key=lambda x: x["drop"], default=None),
            "really_did_worse": sorted(really, key=lambda x: -x["drop"])}


def now_first(rows, coded, outcome, order):
    """The same with the answer about today in first place, and what that does to the skill on the last year."""
    other = ["now"] + [t for t in order if t != "now"]
    first = before_the_last(rows)
    losses = [(outcome[~first] - outcome[first].mean()) ** 2]
    losses += [(outcome[~first] - match(pick(coded, first), outcome[first], pick(coded, ~first), o)[0]) ** 2
               for o in (order, other)]
    drawn = resample_hospitals(np.column_stack(losses), by_hospital(rows["Provider Code"][~first]))
    total = [x.sum() for x in losses]
    return {"order": other, **starting_point(coded, outcome, other),
            "skill_gained": points((total[1] - total[2]) / total[0], 2),
            "range": interval(100 * (drawn[:, 1] - drawn[:, 2]) / drawn[:, 0], 2)}


def skipped(coded, outcome, order):
    """People in the records who left a trait blank: did they do better or worse than the page would say?"""
    shown = match(coded, outcome, coded, order, leave_one_out=True)[0]
    found = {}
    for t in order:
        blank = coded[t] == not_answered(t) if not_answered(t) is not None else np.zeros(len(outcome), bool)
        if blank.any():
            found[t] = {"people": int(blank.sum()), "points": points((outcome[blank] - shown[blank]).mean()),
                        "moves_the_figure_for_everyone_by": points(outcome[~blank].mean() - outcome.mean(), 2)}
    return found


def one_answer_apart(coded, outcome, order):
    """How far the figure moves when one answer changes to the next one, for every person in the records."""
    visitors, asked = every_visitor(order)
    share = match(coded, outcome, asked, order)[0]
    alike = np.bincount(cells(coded, order), minlength=cells(asked, order).max() + 1)[cells(asked, order)]
    place, moves = {v: i for i, v in enumerate(visitors)}, []
    for t, trait in enumerate(order):
        bins = [b for b in trait_bins(trait) if b != "?"]
        for v, i in place.items():
            if v[t] != bins[-1]:
                j = place[v[:t] + (bins[bins.index(v[t]) + 1],) + v[t + 1:]]
                moves.append((trait, abs(100 * (share[j] - share[i])), int(alike[i] + alike[j])))
    return moves


def moved(rows, coded, outcome, order):
    """Matched groups with at least 100 people in the last year and before it: how far did each move, beyond what all moved?"""
    first, key = before_the_last(rows), cells(coded, order)
    n1, n2 = (np.bincount(key[f], minlength=key.max() + 1) for f in (first, ~first))
    big = np.flatnonzero(np.minimum(n1, n2) >= MINIMUM)
    y1, y2 = (np.bincount(key[f], weights=outcome[f], minlength=key.max() + 1)[big] for f in (first, ~first))
    p1, p2, both = y1 / n1[big], y2 / n2[big], (y1 + y2) / (n1 + n2)[big]
    var = both * (1 - both) * (1 / n1[big] + 1 / n2[big])
    shift = np.average(p2 - p1, weights=1 / var)
    return (p2 - p1 - shift) / np.sqrt(var)


def direction(rows, coded, outcome, order):
    """The effect of each trait, one answer against the next, in each year, among people alike in the rest."""
    found = []
    for t in order:
        rest = cells(coded, [x for x in order if x != t]) if len(order) > 1 else np.zeros(len(outcome), int)
        bins = [b for b in trait_bins(t) if b != "?"]
        for low, high in zip(bins, bins[1:]):
            effect = []
            for year in [(rows["Year"] == name).to_numpy() for name in COUNTED]:
                top = weight = var = 0
                for cell in np.unique(rest[year]):
                    a, b = (year & (rest == cell) & (coded[t] == bins.index(x)) for x in (low, high))
                    if min(a.sum(), b.sum()) < 10:
                        continue
                    w = a.sum() * b.sum() / (a.sum() + b.sum())
                    pa, pb = outcome[a].mean(), outcome[b].mean()
                    top, weight = top + w * (pb - pa), weight + w
                    var += w * w * (pa * (1 - pa) / a.sum() + pb * (1 - pb) / b.sum())
                effect.append((100 * top / weight, 100 * np.sqrt(var) / weight) if weight else (np.nan, np.nan))
            found.append({"trait": t, "from": low, "to": high, "points": [round(e, 1) for e, _ in effect],
                          "turns": any(e < 0 for e, _ in effect) and any(e > 0 for e, _ in effect),
                          "turns_beyond_chance": any(e < -BEYOND_CHANCE * s for e, s in effect)
                                                 and any(e > BEYOND_CHANCE * s for e, s in effect)})
    return found


def groups_shown(coded, asked, steps, order):
    """The different groups that visitors are compared with: one visitor for each, and who is in the group."""
    seen = set()
    for i, used in enumerate(steps):
        answers = tuple(int(asked[t][i]) for t in order[:used])
        if answers not in seen:
            seen.add(answers)
            everyone = np.ones(len(coded[order[0]]), bool)
            yield i, np.all([everyone, *(coded[t] == a for t, a in zip(order, answers))], axis=0)


def next_year(rows, coded, outcome, order):
    """Does the share of the last year fall inside the 95% range stated from the years before, for every kind of visitor?

    How often it should do so by chance alone depends on the number of people in the last year. The
    second count takes out what all matched people of the last year moved together.
    """
    first = before_the_last(rows)
    asked, known = every_visitor(order)[1], pick(coded, first)
    share, steps, people = match(known, outcome[first], asked, order)
    shift = (outcome[~first] - match(known, outcome[first], pick(coded, ~first), order)[0]).mean()
    stated, shifted = [], []
    for i, group in groups_shown(coded, asked, steps, order):
        later = group & ~first
        if steps[i] and later.sum() >= 50:
            low, high = wilson(share[i] * people[i], people[i])
            then, here = spread(share[i], people[i]), spread(outcome[later].mean(), later.sum())
            by_chance = float(2 * norm.cdf((high - low) / 2 / np.hypot(then, here)) - 1)
            stated.append((bool(low <= outcome[later].mean() <= high), by_chance))
            shifted.append((by_chance, bool(low <= outcome[later].mean() - shift <= high)))
    return {"as_stated": stated, "without_the_shift": shifted}


def hospital_effect(rows, coded, outcome, order):
    """How much wider the range should be because people at one hospital are alike, by size of group."""
    asked = every_visitor(order)[1]
    _, steps, _ = match(coded, outcome, asked, order)
    found, desk = [], by_hospital(rows["Provider Code"])
    for _, group in groups_shown(coded, asked, steps, order):
        rest = outcome[group] - outcome[group].mean()
        totals = np.bincount(np.unique(desk[group], return_inverse=True)[1], rest)
        plain = spread(outcome[group].mean(), group.sum())
        if plain and len(totals) > 1:
            clustered = np.sqrt((totals ** 2).sum() * len(totals) / (len(totals) - 1)) / group.sum()
            found.append((int(group.sum()), float(clustered / plain)))
    return found


def minimums(rows, coded, outcome, order, sizes=(50, 100, 200)):
    """The skill on the last year if the page asked for another number of people."""
    first = before_the_last(rows)
    truth, known, asked = outcome[~first], pick(coded, first), pick(coded, ~first)
    base = ((truth - outcome[first].mean()) ** 2).sum()
    return {n: points(1 - ((truth - match(known, outcome[first], asked, order, minimum=n)[0]) ** 2).sum() / base)
            for n in sizes}


def can_already(rows, outcome, question):
    """People who could already do it before the operation. How many still could?"""
    before = np.isin(trait_codes(rows, "now", question), [int(x) for x in question["counted"]])
    return {"people": int(before.sum()), "of_100_people": points(before.mean(), 0),
            "still_could": points(outcome[before].mean(), 0)}


def study(question):
    """Everything above, for one goal."""
    rows, outcome, coded = load(question)
    order = question["traits"]
    found = {"can_already": can_already(rows, outcome, question), "skipped": skipped(coded, outcome, order),
             "one_answer_apart": one_answer_apart(coded, outcome, order), "moved": moved(rows, coded, outcome, order),
             "direction": direction(rows, coded, outcome, order), "next_year": next_year(rows, coded, outcome, order),
             "hospital_effect": hospital_effect(rows, coded, outcome, order),
             "minimums": minimums(rows, coded, outcome, order)}
    if "now" in order:
        found["starting_point"] = starting_point(coded, outcome, order)
        if order[0] != "now":
            found["now_first"] = now_first(rows, coded, outcome, order)
    return question["id"], found
