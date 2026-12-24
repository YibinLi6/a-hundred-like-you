"""One desk lies. How far can it move a figure, if the nine regions check each other?

A desk's table looks like random numbers, so nobody sees which desk lies. And one is enough: whoever publishes last can make
the sum of the whole region say anything (review/attack.md, number 3). But the page adds up nine regions that know nothing of
each other, and they differ by little. So it compares each region with all the others before it adds them up.

The rule. Take every group of at least 100 people, and every share that the page shows of it. The share without a region has to
lie within the range of chance around the share with it (95%, Wilson), made some points wider on each side. And no region may
have more than twice as many people in a group as all the others together. If a region breaks this, it is left out of the
question. If several do, the one that is furthest off goes first, and then all are compared again. Smaller groups are never
where the page starts. If one region breaks the rule in one of them, the page does not offer that group.

How many points: the smallest whole number with which no region goes out in 2022/23, in 2023/24, and in both years together.
Then it was tried on 2024/25 and on all three years, which are the ones on the page. When this was written we had seen them all.

Then one desk of each region lies as well as it can. In these records nobody lied, so every figure without the rule is known.
"""
from itertools import combinations, product

import numpy as np

from common import (COUNTED, EXAMPLE, LAST, MINIMUM, OFFERED, REGIONS, OneLine, answered, codes, in_parallel, listed, points, question,
                    questions, regions, trait_bins, wilson, write)
from faults import DIFFERENT_PATTERN

POINTS = 5  # what main() finds, and what shared/count/compare.js has
POINTS_WITHOUT_ONE = 2  # the same without the hospital whose answers look like nobody else's
TIMES = 2  # so many times as many people as all the others together
FEWEST_REGIONS = 5  # so many have to stay. With fewer, nobody can tell which one is wrong
ORDER = list(REGIONS.values())
CHOSEN = {COUNTED[0]: [0], COUNTED[1]: [1], f"{COUNTED[0]} and {COUNTED[1]}": [0, 1]}
TRIED = {LAST: [2], "all three years": [0, 1, 2]}
IN_REVIEW = ("knee-transport", {"now": "0", "disability": "yes", "anxious": "yes"})  # the lie of review/attack.md
REVIEWED = "north-east"  # and the region that told it
OURS = ("knee-kneel", EXAMPLE)
SIZES = ((MINIMUM, 300), (300, 1000), (1000, 3000), (3000, 10000), (10000, np.inf))  # people
DRAWS = 300
ONLY_CHANCE, AS_THEY_ARE = "with the same answers in all regions", "with the answers of their own region"


# --- what the page can show ------------------------------------------------------------------

def tables(q, without=()):
    """People in each region, year and cell of the question's table, as the desks count them."""
    rows, _ = answered(q)
    rows = rows[~rows["Provider Code"].isin(without)]
    cell, coded = np.zeros(len(rows), int), codes(rows, q["traits"], q)
    for trait in q["traits"]:
        cell = cell * len(trait_bins(trait)) + coded[trait]
    cell = cell * len(q["levels"]) + rows[q["after"]].map({level: i for i, level in enumerate(q["levels"])}).to_numpy()
    size = int(np.prod([len(trait_bins(trait)) for trait in q["traits"]])) * len(q["levels"])
    out = np.zeros((len(ORDER), len(COUNTED), size))
    where = [ORDER.index(regions()[code]) for code in rows["Provider Code"]], [COUNTED.index(year) for year in rows["Year"]], cell
    np.add.at(out, where, 1)
    return out


class Shown:
    """Every group that the page can show for a question, and every share of it: any answer or none for each trait."""

    def __init__(self, q):
        bins = [trait_bins(trait) for trait in q["traits"]]
        cells = list(product(*(range(len(some)) for some in bins)))
        choices = [[None, *(i for i, value in enumerate(some) if value != "?")] for some in bins]
        self.named = [{t: bins[i][v] for i, (t, v) in enumerate(zip(q["traits"], group)) if v is not None} for group in product(*choices)]
        self.groups = np.array([[all(v in (None, cell[i]) for i, v in enumerate(group)) for cell in cells] for group in product(*choices)], float)
        counted, others = q["counted"], [group["levels"] for group in q["others"]]
        shares = dict.fromkeys(tuple(level in some for level in q["levels"]) for some in (counted, *others, *([x] for x in q["levels"])))
        self.shares = np.array(list(shares), float)  # the first one is the headline

    def __call__(self, table):
        """People in [region, group], and of them in [region, group, share]."""
        levels = np.einsum("...rcl,gc->...rgl", table.reshape(*table.shape[:-1], self.groups.shape[1], -1), self.groups)
        return levels.sum(axis=-1), np.einsum("...rgl,sl->...rgs", levels, self.shares)

    def at(self, named):
        return self.named.index(named)


# --- the rule --------------------------------------------------------------------------------

def beside_the_others(people, can):
    """Of each group: everybody, everybody without the region, the shares, and the shares without the region."""
    everybody = people.sum(axis=-2, keepdims=True)
    rest = everybody - people
    all_can = can.sum(axis=-3, keepdims=True)
    with np.errstate(divide="ignore", invalid="ignore"):
        return everybody, rest, all_can / everybody[..., None], (all_can - can) / rest[..., None]


def room_used(shown, table, wider=POINTS, least=MINIMUM):
    """How much of its room each region uses in [region, group]. With more than 1 it goes out."""
    people, can = shown(table)
    everybody, rest, share, without = beside_the_others(people, can)
    with np.errstate(divide="ignore", invalid="ignore"):
        low, high = wilson(share * everybody[..., None], everybody[..., None])
        off = np.where(without > share, (without - share) / (high - share + wider / 100), (share - without) / (share - low + wider / 100))
        used = np.maximum(np.nan_to_num(off).max(axis=-1), people / rest / TIMES)
    return np.where(everybody >= least, np.nan_to_num(used, posinf=np.inf), 0)


def points_needed(shown, table):
    """The points on each side that every region of a table needs to stay in."""
    people, can = shown(table)
    everybody, _, share, without = beside_the_others(people, can)
    with np.errstate(divide="ignore", invalid="ignore"):
        low, high = wilson(share * everybody[..., None], everybody[..., None])
        off = np.maximum(without - high, low - without)
    return 100 * np.where(everybody[..., None] >= MINIMUM, np.nan_to_num(off), 0).max(axis=(-2, -1))


def left_out(shown, table, wider=POINTS):
    """The regions that go out, in this order."""
    table, out = table.copy(), []
    while len(table) - len(out) > FEWEST_REGIONS:
        used = room_used(shown, table, wider).max(axis=1)
        if used.max() <= 1:
            break
        out.append(int(used.argmax()))
        table[out[-1]] = 0
    return out


def figure(shown, table, group, out=()):
    """The headline of a group, without the regions that are out."""
    people, can = shown(np.delete(table, list(out), axis=0))
    return can[:, group, 0].sum() / people[:, group].sum()


# --- the lies --------------------------------------------------------------------------------

def lie(shown, table, liar, group, up, people):
    """The region says that it has so many people in this group, all with a good answer, or all with a bad one.

    Within the group they are spread like the people of the other regions, so that no single answer and no smaller group stands out.
    """
    told = table.copy()
    inside = shown.groups[group][:, None] * (shown.shares[0] == up)
    grid = told.reshape(len(told), *inside.shape)
    others = np.delete(grid, liar, axis=0).sum(axis=0) * inside
    if others.sum() == 0:
        others = inside
    grid[liar] = grid[liar] * (1 - shown.groups[group][:, None]) + people * others / others.sum()
    return told


def most_people(can, rest, wider=POINTS):
    """How many people a liar can add who all have a good answer, before the rule notices it in this group."""
    few, many = np.zeros_like(rest), TIMES * rest
    for _ in range(50):
        middle = (few + many) / 2
        fits = can / rest >= wilson(can + middle, rest + middle)[0] - wider / 100
        few, many = np.where(fits, middle, few), np.where(fits, many, middle)
    return few


def passes(shown, told, liars, group, wider):
    """Whether these regions are still in, and the page still shows this group. And who is out."""
    out = left_out(shown, told, wider)
    if set(liars) & set(out):
        return False, out
    here = room_used(shown, np.delete(told, out, axis=0), wider, OFFERED)[:, group]
    return bool(here.max() <= 1), out


def best_lie(shown, table, group, liars, up, wider=POINTS):
    """The furthest that one region, or several that lie the same way, move the headline of a group: the figure, and who is out."""
    people, can = (part.sum(axis=0) for part in shown(np.delete(table, liars, axis=0)))
    rest, good = people[group], can[group, 0]
    if rest == 0:
        return None
    most = float(most_people(good if up else rest - good, rest, wider))
    for size in most * np.linspace(1, 0, 41)[:-1]:  # smaller, if it would show in another group or another share
        told = table
        for liar in liars:
            told = lie(shown, told, liar, group, up, size)
        fits, out = passes(shown, told, liars, group, wider)
        if fits:
            return figure(shown, told, group, out), out
    return None


def move_all_good_results(shown, table, liar, group):
    """The lie of the review: all good results of the region are now said to come from this one group."""
    told = table.copy()
    grid = told.reshape(len(told), shown.groups.shape[1], -1)
    counted = shown.shares[0] == 1
    good = grid[liar][:, counted].sum(axis=0)
    grid[liar][:, counted] = 0
    grid[liar][np.flatnonzero(shown.groups[group])[0], counted] = good
    return told


# --- one question ----------------------------------------------------------------------------

def visitors(q, shown, table):
    """How many people the page starts with each group, if everybody in the records came before their operation."""
    bins, everybody = [trait_bins(trait) for trait in q["traits"]], shown(table)[0].sum(axis=0)
    here = table.sum(axis=0).reshape(shown.groups.shape[1], -1).sum(axis=1)
    starting = np.zeros(len(shown.named), int)
    for cell, number in zip(product(*bins), here):
        path, said = [{}], {}
        for trait, value in zip(q["traits"], cell):
            if value != "?":
                said = {**said, trait: value}
                path.append(said)
        starting[next(group for named in reversed(path) if everybody[group := shown.at(named)] >= MINIMUM)] += int(number)
    return starting


def closest(q, shown, table):
    """For each region, the group in which it uses most of its room."""
    used, everybody = room_used(shown, table), shown(table)[0].sum(axis=0)
    for region, group in enumerate(used.argmax(axis=1)):
        yield OneLine(question=q["id"], region=ORDER[region], group=" ".join(shown.named[group].values()), people=int(everybody[group]),
                      room_used=round(float(used[region, group]), 2))


def drawn_again(shown, table, rng, only_chance):
    """Other people of the same kind: as in this region, or, for chance alone, with answers as in all regions together."""
    if not only_chance:
        return np.array([rng.multinomial(int(region.sum()), region / region.sum()) for region in table], float)
    cells = table.reshape(len(table), shown.groups.shape[1], -1)
    alike = cells.sum(axis=0) + 1e-12
    return np.array([rng.multinomial(rng.poisson(region.sum(axis=1)), alike / alike.sum(axis=1, keepdims=True)) for region in cells], float).reshape(table.shape)


def furthest(shown, table, group, honest, wider=POINTS):
    """Up and down, how far a desk in each region moves this group: the figure that it reaches, and who else goes out."""
    best = {up: {liar: found for liar in range(len(ORDER)) if (found := best_lie(shown, table, group, [liar], up, wider))} for up in (True, False)}
    return best, max(abs(found[0] - honest) for some in best.values() for found in some.values())


def without_one_hospital(q, shown, table):
    """How far a liar gets with the rule that would do without this hospital: for each group, and how many visitors it is shown."""
    people, can = shown(table)
    everybody, starting = people.sum(axis=0), visitors(q, shown, table)
    for group in np.flatnonzero(everybody >= MINIMUM):
        off = furthest(shown, table, group, can[:, group, 0].sum() / everybody[group], POINTS_WITHOUT_ONE)[1]
        yield {"kind": q["kind"], "people": int(everybody[group]), "visitors": int(starting[group]), "one": off}


def study(question_id):
    """Everything about one question."""
    q, rng = question(question_id), np.random.default_rng(2026)
    shown, by_year = Shown(q), tables(q)
    table, sets = by_year.sum(axis=1), {**CHOSEN, **TRIED}
    people, can = shown(table)
    everybody = people.sum(axis=0)
    starting, honest = visitors(q, shown, table), can[:, :, 0].sum(axis=0) / np.maximum(everybody, 1)
    odd = tables(q, tuple(DIFFERENT_PATTERN))
    groups, moved = [], []
    for group in np.flatnonzero(everybody >= OFFERED):
        best, one = furthest(shown, table, group, honest[group])
        off = lambda found: abs(found[0] - honest[group])
        pairs = [best_lie(shown, table, group, sorted(some, key=lambda liar: -off(some[liar]))[:2], up) for up, some in best.items()]
        groups.append({
            "question": question_id, "kind": q["kind"], "group": shown.named[group], "people": int(everybody[group]), "visitors": int(starting[group]),
            "of_100": honest[group], "told": {up: {ORDER[liar]: found[0] for liar, found in some.items()} for up, some in best.items()},
            "one": one, "two": max(off(found) for found in pairs if found),
            "accused": [ORDER[region] for some in best.values() for _, out in some.values() for region in out],
        })
        if everybody[group] >= MINIMUM:
            for liar in range(len(ORDER)):
                told = move_all_good_results(shown, table, liar, group)
                out = left_out(shown, told)
                moved.append({"question": question_id, "group": shown.named[group], "liar": ORDER[liar], "out": [ORDER[region] for region in out],
                              "without": figure(shown, told, group), "with": figure(shown, told, group, out), "of_100": honest[group]})
    return {
        "groups": groups, "good_results_moved": moved, "groups_without_one": list(without_one_hospital(q, shown, odd.sum(axis=1))),
        "needed": {name: points_needed(shown, by_year[:, some].sum(axis=1)).max() for name, some in sets.items()},
        "needed_without_one": {name: points_needed(shown, odd[:, some].sum(axis=1)).max() for name, some in sets.items()},
        "out": {name: len(left_out(shown, by_year[:, some].sum(axis=1))) for name, some in sets.items()},
        "closest": list(closest(q, shown, table)),
        "in_small_groups": room_used(shown, table, least=OFFERED)[:, everybody < MINIMUM].max(initial=0),
        "missing": {gone: [len(left_out(shown, np.delete(table, some, axis=0))) for some in combinations(range(len(ORDER)), gone)] for gone in (1, 2, 3)},
        "drawn": {kind: sum(len(left_out(shown, drawn_again(shown, table, rng, kind == ONLY_CHANCE))) > 0 for _ in range(DRAWS))
                  for kind in (ONLY_CHANCE, AS_THEY_ARE)},
    }


# --- all questions ---------------------------------------------------------------------------

def how_far(groups, liars):
    """How far so many liars move the figures, in points: for the visitors one after the other, and for groups of each size."""
    large = sorted((group for group in groups if group["people"] >= MINIMUM), key=lambda group: group[liars])
    goals = [group for group in large if group["kind"] == "goal"]
    so_far = np.cumsum([group["visitors"] for group in goals])
    for_visitors = {f"for {part} of 100 visitors at most": points(goals[int(np.searchsorted(so_far, so_far[-1] * part / 100))][liars]) for part in (50, 95, 99)}
    by_size = {f"{least:,} or more" if most == np.inf else f"{least:,} to {most - 1:,}":
               OneLine(groups=len(some), middle=points(np.median(some)), most=points(max(some)))
               for least, most in (*((OFFERED, MINIMUM), *SIZES),)
               if (some := [group[liars] for group in groups if least <= group["people"] < most])}
    return {**for_visitors, "most": points(large[-1][liars]), "by_people_in_the_group": by_size}


def example(groups, asked_about):
    """One group: the most and the least that a liar can make the page say there, for a desk in each region."""
    group = next(group for group in groups if (group["question"], group["group"]) == asked_about)
    told = {way: OneLine({region: points(share, 0) for region, share in group["told"][up].items()}) for way, up in (("up", True), ("down", False))}
    return {"question": group["question"], "group": OneLine(group["group"]), "people": group["people"], "of_100": points(group["of_100"], 0),
            "at_most": max(told["up"].values()), "at_least": min(told["down"].values()), "by_region": told}


def main():
    found = in_parallel(study, [q["id"] for q in questions()])
    groups, groups_without_one = ([group for one in found for group in one[key]] for key in ("groups", "groups_without_one"))
    needed, needed_without_one = (OneLine({name: round(float(max(one[key][name] for one in found)), 1) for name in found[0][key]})
                                  for key in ("needed", "needed_without_one"))
    # Without the one hospital the first two years would do with fewer points than all three years need. So there it is all of them.
    if (POINTS, POINTS_WITHOUT_ONE) != (int(np.ceil(max(needed[name] for name in CHOSEN))), int(np.ceil(max(needed_without_one.values())))):
        raise SystemExit(f"These records need another rule: {needed}, or {needed_without_one} without one hospital. "
                         "Change POINTS and POINTS_WITHOUT_ONE here, and the same number in shared/count/compare.js.")
    near = sorted((row for one in found for row in one["closest"]), key=lambda row: -row["room_used"])[:5]
    out = OneLine({name: sum(one["out"][name] for one in found) for name in found[0]["out"]})
    moved = [row for one in found for row in one["good_results_moved"]]
    noticed = [row for row in moved if row["liar"] in row["out"]]
    off = lambda rows, key: [abs(row[key] - row["of_100"]) for row in rows]
    review = example(groups, IN_REVIEW)
    caught = next(row for row in moved if (row["question"], row["group"], row["liar"]) == (*IN_REVIEW, REVIEWED))
    one, two = how_far(groups, "one"), how_far(groups, "two")
    accused = [region for group in groups for region in group["accused"]]
    return write(
        "one_liar",
        "How far one lying desk can still move a figure when the page compares each region with all the others before it adds them up.",
        how_to_read={
            "points_needed": "How much wider than chance the range has to be on each side, in points, so that every region of these years stays in.",
            "room_used": "How far the figure without this region is from the one with it, as a part of what is allowed. Over 1 the region goes out.",
            "one_lying_desk": "Nobody knows which way a desk lies. So a desk in each region lies about each group, up and down, as much as the "
                              "rule lets through, and the furthest of these counts. Everybody in the records is a visitor, once for each goal.",
        },
        rule=OneLine(points_wider=POINTS, groups_of_at_least=MINIMUM, times_as_many_people_as_all_others=TIMES, regions_that_stay=FEWEST_REGIONS),
        points_needed=needed,
        honest_regions={
            "pairs_of_region_and_question": len(found) * len(ORDER), "groups": sum(group["people"] >= MINIMUM for group in groups), "left_out": out,
            "closest": near, "room_used_at_most_in_groups_of_fewer_than_100": round(float(max(one["in_small_groups"] for one in found)), 2),
            "if_so_many_regions_do_not_answer": {gone: OneLine(tables=sum(len(one["missing"][gone]) for one in found),
                                                              an_honest_region_goes_out=sum(some > 0 for one in found for some in one["missing"][gone])) for gone in (1, 2, 3)},
            "if_people_are_drawn_again": {kind: OneLine(tables=DRAWS * len(found), an_honest_region_goes_out=sum(one["drawn"][kind] for one in found))
                                          for kind in (ONLY_CHANCE, AS_THEY_ARE)},
        },
        the_lie_of_the_review={**review, "its_lie": OneLine(region=REVIEWED, without_the_rule=points(caught["without"], 0), with_the_rule=points(caught["with"], 0))},
        our_example=example(groups, OURS),
        one_lying_desk=one,
        two_lying_desks=two,
        an_honest_region_goes_out_instead=OneLine(lies=sum(len(some) for group in groups for some in group["told"].values()), times=len(accused), regions=sorted(set(accused))),
        all_good_results_moved_to_one_group={
            "lies": len(moved), "noticed": len(noticed), "always_the_right_region": all(set(row["out"]) <= {row["liar"]} for row in moved),
            "not_noticed_and_moved_at_most": points(max(off([row for row in moved if row not in noticed], "without"))),
            "off_afterwards": OneLine(middle=points(np.median(off(noticed, "with"))), most=points(max(off(noticed, "with")))),
        },
        without_one_hospital={"hospital": listed(DIFFERENT_PATTERN), "points_wider": POINTS_WITHOUT_ONE, "points_needed": needed_without_one,
                              "one_lying_desk": {key: value for key, value in how_far(groups_without_one, "one").items() if key != "by_people_in_the_group"}},
    )


if __name__ == "__main__":
    print(main())
