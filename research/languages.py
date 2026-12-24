"""Which languages people speak who live in England and speak little or no English, from Census 2021.

    python research/languages.py

The page's languages are chosen from this. It asks the Office for National Statistics, so it needs the internet, and
run_all.py leaves it out. It needs none of the records.
"""
import json
from datetime import date
from urllib.request import Request, urlopen

from common import OneLine, points, write

LANGUAGE, ENGLISH, AGE = "main_language_detailed_26a", "english_proficiency", "resident_age_4b"
ADDRESS = ("https://api.beta.ons.gov.uk/v1/population-types/UR/census-observations"
           f"?area-type=ctry,E92000001&dimensions={LANGUAGE},{ENGLISH},{AGE}")
PROGRAM = "census-languages/1.0"  # the office wants programs to have a name: developer.ons.gov.uk/bots
NOT_WELL, NOT_AT_ALL = "Cannot speak English well", "Cannot speak English"
GROUPS = {"aged_65_and_over": "Aged 65 years and over", "aged_50_to_64": "Aged 50 to 64 years"}


def by_language(observations, age):
    """For each main language, how many people of this age said they speak English "not well" or "not at all"."""
    people = {}
    for one in observations:
        said = {part["dimension_id"]: part["option"] for part in one["dimensions"]}
        how_well = said[ENGLISH].split(": ")[-1]
        if said[AGE] == age and how_well in (NOT_WELL, NOT_AT_ALL):
            people.setdefault(said[LANGUAGE], {})[how_well] = one["observation"]
    together = {language: found[NOT_WELL] + found[NOT_AT_ALL] for language, found in people.items()}
    everyone = sum(together.values())
    order = sorted((language for language in people if together[language]), key=lambda language: -together[language])
    return {"people": everyone, "by_main_language": [OneLine(
        language=language, people=together[language], of_100=points(together[language] / everyone),
        not_well=people[language][NOT_WELL], not_at_all=people[language][NOT_AT_ALL]) for language in order]}


def main():
    with urlopen(Request(ADDRESS, headers={"User-Agent": PROGRAM}), timeout=60) as reply:
        observations = json.load(reply)["observations"]
    return write(
        "languages",
        "How many people in England speak little or no English, by their main language, from Census 2021.",
        source={
            "from": "Office for National Statistics, Census 2021 (21 March 2021), all usual residents of England",
            "address": ADDRESS,
            "asked_on": date.today().isoformat(),
            "licence": "Open Government Licence v3.0",
        },
        how_to_read={
            "people": "Main language is not English, and speaks English not well or not at all.",
            "of_100": "Of 100 of these people of that age, how many have this main language.",
            "who": "Everybody of that age, not only people who think about a new hip or knee.",
        },
        **{name: by_language(observations, age) for name, age in GROUPS.items()},
    )


if __name__ == "__main__":
    print(main())
