"""The figures that visitors see most, each counted again.

`says` is typed in from the page or document that is named, before anything was compared. `counted` comes from the files.
Prints a table and writes results/figures.json. The test on the unseen year, the hospitals and the hidden tables have
scripts of their own: unseen.py, hospitals.py and cells.py.
"""

import csv

import numpy as np

from records import GOALS, JOINTS, NONE, QUESTIONS, ROOT, YEARS, Question, of100, people, save, wilson
from widths import WIDER, give_or_take

rows = []


def figure(what, where, says, counted, how, exact=None):
    """`counted` is written the way the page writes it, so the two can be held against each other as they stand."""
    rows.append({"what": what, "where": where, "says": says, "counted": counted, "same": says == counted,
                 "how": how, **({"before rounding": exact} if exact is not None else {})})


def per100(hits, n):
    return f"{of100(hits / n)} of 100"


def exact(hits, n):
    """With one digit more where two would not show which way it is rounded: 12.495 is 12, not 13."""
    share = f"{100 * hits / n:.2f}"
    return f"{hits:,} of {n:,} = {f'{100 * hits / n:.3f}' if share.endswith('.50') else share}"


both = {joint: people(joint) for joint in JOINTS}
knee, hip = both["knee"], both["hip"]
codes = np.concatenate([both[j]["code"] for j in JOINTS])

# Who is counted
total = len(codes)
figure("Operations counted", "every page, README", "121,124", f"{total:,}", "rows with Revision Flag 0, six files")
figure("of them knees", "README, PRODUCT", "65,271", f"{len(knee['code']):,}", "the same, knee files")
figure("of them hips", "README, PRODUCT", "55,853", f"{len(hip['code']):,}", "the same, hip files")
figure("Hospitals", "every page, README", "256", f"{len(set(codes)):,}", "different provider codes in these rows")

operated = 0
for year in ("2022-23", "2023-24", "2024-25"):
    with open(ROOT / "research" / "data" / f"participation-{year}.csv", encoding="utf-8-sig", newline="") as handle:
        england = next(row for row in csv.DictReader(handle) if row["Organisation Code"] == "England")
    operated += sum(int(england[f"Primary {j} Replacement - Total HES Procedures"]) for j in ("Knee", "Hip"))
figure("Of 100 who had a first operation, how many are in the files", "home page, README, answer, /check/", "24 of 100",
       per100(total, operated), "the count above over NHS England's own number of first operations", exact(total, operated))

blank = np.concatenate([both[j]["age"] == "*" for j in JOINTS])
blank_sex = np.concatenate([both[j]["sex as written"] == "*" for j in JOINTS])
assert (blank == blank_sex).all()
figure("People whose age and sex are blanked out", "home page, README", "16,021", f"{blank.sum():,}",
       "rows with * for the age band, always together with * for the sex")
_, place, size = np.unique(codes, return_inverse=True, return_counts=True)
size = size[place]
for low, high, says, name in ((1, 29, "100 of 100", "fewer than 30 people"), (100, 299, "34 of 100", "100 to 299 people"),
                              (1000, 10 ** 9, "4 of 100", "1,000 people or more")):
    here = (size >= low) & (size <= high)
    figure(f"Blanked out at hospitals with {name}", "home page", says, per100(blank[here].sum(), here.sum()),
           "both joints together", exact(int(blank[here].sum()), int(here.sum())))

# The example in the first picture: a woman with a disability who can't kneel
kneel = Question("knee-kneel")
example = kneel.like(now=0, disability=1, sex=2)
n, can, levels = kneel.count(example)
where = "README picture, answer, /check/"
figure("Women with a disability who could not kneel before, and answered after", where, "10,068", f"{n:,}",
       "knee, kneeling before 0, disability 1, sex 2, any answer after")
figure("Of 100 of them, could kneel with little or no difficulty", where, "12 of 100", per100(can, n), "answer 3 or 4",
       exact(can, n))
figure("30 more could, but with more difficulty", where, "30 of 100", per100(levels[1] + levels[2], n), "answer 1 or 2",
       exact(levels[1] + levels[2], n))
figure("58 could not", where, "58 of 100", per100(levels[0], n), "answer 0", exact(levels[0], n))
low, high = (100 * end for end in wilson(can, n))
figure("Give or take", "answer, PRODUCT", "9 to 16", "{} to {}".format(*give_or_take("knee-kneel", can, n)),
       f"95% range of Wilson, {WIDER['knee-kneel']:g} points wider on each side (widths.py), the lower end rounded down and the upper end up. "
       "Until 24 December the page said 11 to 14, which is the range without them, and until the end of the year 10 to 15, with one and a half",
       f"{low:.2f} to {high:.2f}, then {low - WIDER['knee-kneel']:.2f} to {high + WIDER['knee-kneel']:.2f}")

# Everyone, and the goals that visitors tap most
SAYS = {"knee-kneel": 30, "knee-pain": 59, "knee-night": 62, "knee-wash": 89, "knee-transport": 74, "knee-walk": 83,
        "knee-stand": 79, "knee-limp": 82, "knee-work": 75, "knee-giveway": 90, "knee-shop": 78, "knee-stairs": 73,
        "hip-pain": 73, "hip-sudden": 85, "hip-night": 77, "hip-wash": 89, "hip-transport": 83, "hip-walk": 86,
        "hip-stand": 88, "hip-limp": 84, "hip-work": 85, "hip-socks": 73, "hip-shop": 79, "hip-stairs": 80}
everyone = {}
for name in QUESTIONS:
    q = Question(name)
    n, can, levels = q.count(q.used)
    everyone[name] = {"people": n, "can": can, "of 100": round(100 * can / n, 2), "answers": levels}
for name, says in SAYS.items():
    e = everyone[name]
    figure(f"Everyone: {name}", "answer, /check/, desks", f"{says} of 100", per100(e["can"], e["people"]),
           "all first operations with an answer after, answer 3 or 4", exact(e["can"], e["people"]))
for name, title, says in (("knee-kneel", "could kneel", "31, 30, 28"), ("knee-pain", "had little or no knee pain", "61, 59, 58")):
    q = Question(name)
    shares = [np.divide(*q.count(q.used & (q.people["file"] == year))[1::-1]) for year in YEARS]
    figure(f"Everyone, year by year: of 100, how many {title}", "How sure is this?", says, ", ".join(str(of100(share)) for share in shares),
           "the same, one year's file at a time", ", ".join(f"{100 * share:.2f}" for share in shares))
levels, n = everyone["knee-kneel"]["answers"], everyone["knee-kneel"]["people"]
figure("Everyone: 41 more could kneel, but with more difficulty", "home page, answer", "41 of 100",
       per100(levels[1] + levels[2], n), "answer 1 or 2", exact(levels[1] + levels[2], n))
figure("Everyone: 29 could not kneel", "home page, answer", "29 of 100", per100(levels[0], n), "answer 0", exact(levels[0], n))

# Better, the same, worse: each person's answer after next to their own from before
change = {}
for name in GOALS:
    q = Question(name)
    known = q.used & (q.now != NONE)
    n = int(known.sum())
    change[name] = {"people": n, **{word: int((test & known).sum()) for word, test in (
        ("better", q.answer > q.now), ("same", q.answer == q.now), ("worse", q.answer < q.now))}}
for joint, says in (("knee", ("88", "10", "2")), ("hip", ("89", "9", "2"))):
    c = change[f"{joint}-pain"]
    counted = [of100(c[word] / c["people"]) for word in ("better", "same", "worse")]
    figure(f"Less {joint} pain than before, the same, more", "every answer, README", " / ".join(says),
           " / ".join(map(str, counted)), "the pain question before and after, both answered",
           " / ".join(f"{100 * c[word] / c['people']:.2f}" for word in ("better", "same", "worse")) + f" of {c['people']:,}")

# People who could already kneel, and lost it
could = kneel.used & np.isin(kneel.now, [3, 4])
lost, less = could & ~kneel.can, could & (kneel.answer < kneel.now)
figure("People who could kneel before the operation", "research/README", "2,325", f"{could.sum():,}",
       "answer 3 or 4 before, any answer after")
figure("Of 100 of them, no longer could", "research/README", "35 of 100", per100(lost.sum(), could.sum()),
       "answer 3 or 4 before, and none of these after. Until 24 December the notes said 'could not, or not as easily'. By these "
       f"words it is {of100(less.sum() / could.sum())}: a lower answer after than before", exact(int(lost.sum()), int(could.sum())))

# Overall, and what went wrong
for name, says in {"knee-better": 74, "hip-better": 86, "knee-result": 87, "hip-result": 93, "knee-again": 3, "hip-again": 2,
                   "knee-readmitted": 7, "hip-readmitted": 6, "knee-wound": 12, "hip-wound": 8}.items():
    e = everyone[name]
    figure(f"Everyone: {name}", "answer, desks", f"{says} of 100", per100(e["can"], e["people"]),
           "all first operations with an answer", exact(e["can"], e["people"]))

# How many people like you: everyone counted against the others, on the answers they gave
own, england = [], []
for name in GOALS:
    q = Question(name)
    given = np.array([q.about(trait) for trait in q.traits])
    code = q.people["code"]
    kinds, kind = np.unique(given[:, q.used], axis=1, return_inverse=True)
    kind = kind.reshape(-1)
    whole = np.zeros(len(kind))
    here = np.zeros(len(kind))
    hospitals, hospital = np.unique(code[q.used], return_inverse=True)
    table = np.zeros((kinds.shape[1], len(hospitals)))
    np.add.at(table, (kind, hospital), 1)
    for k in range(kinds.shape[1]):
        like = np.all((kinds[:, k:k + 1] == NONE) | (kinds == kinds[:, k:k + 1]), axis=0)  # a skipped question is passed over
        group = table[like].sum(axis=0)
        whole[kind == k] = group.sum() - 1
        here[kind == k] = group[hospital[kind == k]] - 1
    own.append(here)
    england.append(whole)
figure("People like them at their own hospital, typical patient", "home page, README", "28",
       f"{np.median(np.concatenate(own)):.0f}", "median over all patients and the 12 goals of their joint")
typical = np.median(np.concatenate(england))
figure("People like them in all of England, typical patient", "home page, README", "about 4,600",
       f"about {round(typical / 100) * 100:,}", "the same", f"{typical:,.0f}")
share = (np.concatenate(own) >= 100).mean()
figure("Of 100 people, how many find 100 others like them at their own hospital", "/check/", "13 of 100", f"{of100(share)} of 100",
       "the same, 100 or more", f"{100 * share:.1f}")

out = {"figures": rows, "everyone": everyone, "change": change}
save("figures", out)

if __name__ == "__main__":
    for r in rows:
        print("  " if r["same"] else "!!", f"{r['what'][:74]:74} {r['says']:>12} {r['counted']:>12}  {r.get('before rounding', '')}")
    print(f"{sum(r['same'] for r in rows)} of {len(rows)} the same")
