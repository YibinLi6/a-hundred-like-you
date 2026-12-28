"""Whose figure is lower, and by how much? The page counts a figure again for other people: for women, for people with a
disability, for women with a disability who could not kneel before. Here is each of these groups, for all forty
questions, so that a test can hold the page's own numbers against them.
"""

from records import QUESTIONS, Question, groups_by_name, save


def every_group(q):
    """How many people each group has, and how many of them could: { "0 yes woman": [people, can], ... }. A group with
    fewer than 100 people is left out."""
    counts = {name: q.count(group)[:2] for name, group in groups_by_name(q)}
    return {name: list(count) for name, count in counts.items() if count[0] >= 100}


out = {name: every_group(Question(name)) for name in QUESTIONS}
save("groups", out, short=True)
print(f"{sum(map(len, out.values()))} groups of {len(out)} questions")
