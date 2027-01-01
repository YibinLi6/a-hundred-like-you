"""The table at the end of review/statistician.md: the forty figures that visitors see most.

Takes what the other scripts found, so run them first. Prints the table, and says so if a figure is not the same.
"""

import json

from records import RESULTS, of100

found = {name: json.loads((RESULTS / f"{name}.json").read_text(encoding="utf-8")) for name in ("figures", "cells", "unseen", "widths", "missing", "age")}
by_name = {row["what"]: row for row in found["figures"]["figures"]}
table = []


def listed(texts):
    """12, or 12 and 30, or 12, 30 and 58."""
    texts = [text.removesuffix(" of 100") for text in texts]
    return " and ".join(filter(None, (", ".join(texts[:-1]), texts[-1])))


def row(title, where, *names):
    """One line of the table from one figure, or from the two or three that stand together."""
    parts = [by_name[name] for name in names]
    unit = " of 100" if all(part["says"].endswith(" of 100") for part in parts) else ""
    before = [part.get("before rounding", "") for part in parts]
    table.append((title, where, listed([part["says"] for part in parts]) + unit, listed([part["counted"] for part in parts]) + unit,
                  "; ".join(filter(None, before))))


def other(title, where, says, counted, before=""):
    table.append((title, where, says, counted, before))


def both(title, *names):
    row(title, "answer, desks", *(f"Everyone: {name}" for name in names))


row("Operations counted", "every page", "Operations counted")
row("New knees, and new hips", "README", "of them knees", "of them hips")
row("Hospitals", "every page", "Hospitals")
row("Of 100 who had the operation, how many are counted", "home page, answer",
    "Of 100 who had a first operation, how many are in the files")
row("People whose age and sex are blanked out", "home page, README", "People whose age and sex are blanked out")
row("Of 100 people, how many are blanked out: hospitals with fewer than 30 people, with 100 to 299, with 1,000 or more", "home page",
    *(f"Blanked out at hospitals with {size}" for size in ("fewer than 30 people", "100 to 299 people", "1,000 people or more")))
cells = found["cells"]
other("Cells in which the hidden sums equal a direct count", "README, /check/", "56,925", f"{cells['the same']:,}", f"of {cells['cells']:,}")
row("How many people like them a typical patient finds: at their own hospital, and in England", "home page, README",
    "People like them at their own hospital, typical patient", "People like them in all of England, typical patient")

where = "README, answer"
row("The example: women with a disability who could not kneel before", where,
    "Women with a disability who could not kneel before, and answered after")
row("**Could kneel with little or no difficulty**", where, "Of 100 of them, could kneel with little or no difficulty")
row("30 more could, but with more difficulty", where, "30 more could, but with more difficulty")
row("58 could not", where, "58 could not")
row("Give or take", "answer", "Give or take")
ages = [(round(age["people"] * age["of 100"] / 100), age["people"], age["of 100"]) for age in found["age"]["the example"].values()]
other("The example under 60, from 60 to 69, from 70 to 79, and at 80 or over", "answer", "10, 10, 14 and 15 of 100",
      listed([str(of100(share / 100)) for _, _, share in ages]) + " of 100", "; ".join(f"{can:,} of {people:,} = {share:.2f}" for can, people, share in ages))
held = found["widths"]["held for, of 100 people"]
least = min(share for years in held.values() for share in years.values())
other("Of 100 people of each later year, for how many the range of every question held at least", "How sure is this?", "95",
      f"{95 if least >= 95 else least:.0f}", f"{least:.1f} for the lowest")
wider = found["widths"]["points wider on each side"]
other("How many points wider than for chance alone it is on each side for kneeling, and for knee pain", "research/README", "2.5 and 4.5",
      " and ".join(f"{wider[name]:g}" for name in ("knee-kneel", "knee-pain")))

row("**Everyone: kneel down and get up again**", "home page, answer", "Everyone: knee-kneel")
row("Everyone: could, but with more difficulty, and could not", "home page, answer",
    "Everyone: 41 more could kneel, but with more difficulty", "Everyone: 29 could not kneel")
worse = found["missing"]["if everybody we don't see did like them"]["knee-kneel"]["had help with the second form"]["it would be"]
other("Everyone could kneel, if the missing people had done as much worse as those who needed help with the form", "How sure is this?",
      "25 of 100", f"{of100(worse / 100)} of 100", f"{worse:.2f}")
row("Everyone could kneel, year by year", "How sure is this?", "Everyone, year by year: of 100, how many could kneel")
row("Everyone had little or no knee pain, year by year", "How sure is this?",
    "Everyone, year by year: of 100, how many had little or no knee pain")
row("Knee pain less than before, the same, more", "every answer", "Less knee pain than before, the same, more")
row("Hip pain less than before, the same, more", "every answer", "Less hip pain than before, the same, more")
both("Have little or no pain: knee, hip", "knee-pain", "hip-pain")
both("Sleep without pain: knee, hip", "knee-night", "hip-night")
both("Walk for more than a quarter of an hour: knee, hip", "knee-walk", "hip-walk")
both("Walk down stairs with a new knee, climb them with a new hip", "knee-stairs", "hip-stairs")
both("Do my own shopping: knee, hip", "knee-shop", "hip-shop")
both("Wash and dry myself: knee, hip", "knee-wash", "hip-wash")
both("Get in and out of a car, or take the bus: knee, hip", "knee-transport", "hip-transport")
both("Get on with my usual work: knee, hip", "knee-work", "hip-work")
both("Stand up from a chair without it hurting: knee, hip", "knee-stand", "hip-stand")
both("Walk without a limp: knee, hip", "knee-limp", "hip-limp")
both("Put on my own socks (hip), trust my knee not to give way", "hip-socks", "knee-giveway")
both("Feel much better overall: knee, hip", "knee-better", "hip-better")
both("Be pleased with the result: knee, hip", "knee-result", "hip-result")
both("Went wrong after a new knee: another operation on it, back in hospital, trouble with the wound", "knee-again", "knee-readmitted", "knee-wound")
both("The same after a new hip", "hip-again", "hip-readmitted", "hip-wound")
typical = found["unseen"]["2024/25, from both years before"]["typical goal (median of 24)"]
other("In a year nobody here had looked at: points off for a typical goal, and chance alone", "README, /check/", "0.9 and 0.6",
      f"{typical['off by']:.1f} and {typical['chance alone']:.1f}", f"{typical['off by']:.2f}; {typical['chance alone']:.2f}")
row("Of 100 who could kneel before the operation, how many no longer could", "research/README", "Of 100 of them, no longer could")

if __name__ == "__main__":
    print("| | What | Where it stands | It says | Counted again | Before rounding |\n| ---: | --- | --- | --- | --- | --- |")
    for number, (title, where, says, counted, before) in enumerate(table, 1):
        print(f"| {number} | {title} | {where} | {says} | {counted if says == counted else f'**{counted}**'} | {before} |")
    different = [title for title, _, says, counted, _ in table if says != counted]
    print(f"\n{len(table) - len(different)} of {len(table)} the same. Not the same: {'; '.join(different) or 'none'}.")
