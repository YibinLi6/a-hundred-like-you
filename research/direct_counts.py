"""Count every cell of every table straight from the records.

The site gets the same numbers another way: by adding up tables that each hospital has hidden.
The build is tested against this file, so the two were written apart. The layout here follows
docs/ARCHITECTURE.md, not the site's code.

One cell for each combination of a question's traits and its answer levels. The first trait
changes slowest and the answer level fastest. A row without an answer after the operation is not
counted.
"""
import hashlib

import numpy as np

from common import CATALOGUE, answered, codes, questions, records, regions, trait_bins, write


def region_tables(question, region_ids):
    rows, _ = answered(question)
    region = rows["Provider Code"].map(regions())
    index = region.map({r: i for i, r in enumerate(region_ids)}).to_numpy()
    shape = [len(region_ids)]
    for trait, code in codes(rows, question["traits"], question).items():
        shape.append(len(trait_bins(trait)))
        index = index * shape[-1] + code
    level = rows[question["after"]].map({value: i for i, value in enumerate(question["levels"])}).to_numpy()
    shape.append(len(question["levels"]))
    index = index * shape[-1] + level
    return np.bincount(index, minlength=int(np.prod(shape))).reshape(len(region_ids), -1), len(rows)


def main():
    desks = {}
    for joint in ("knee", "hip"):
        for code in records(joint)["Provider Code"].unique():
            desks.setdefault(regions()[code], set()).add(code)
    region_ids = sorted(desks)

    tables = {}
    for question in questions():
        counts, people = region_tables(question, region_ids)
        tables[question["id"]] = {
            "traits": question["traits"],
            "shape": [len(trait_bins(t)) for t in question["traits"]] + [len(question["levels"])],
            "people": people,
            "regions": {region: counts[i].tolist() for i, region in enumerate(region_ids)},
        }

    return write(
        "direct_counts",
        "Every cell of every table, counted straight from the published records, for the test that "
        "the hidden tables add up to the same numbers.",
        layout="One number per combination of the question's traits and answer levels, first trait "
               "slowest, answer level fastest. 'shape' gives the number of bins of each trait, then of levels.",
        catalogue_sha256=hashlib.sha256(CATALOGUE.read_bytes()).hexdigest(),
        operations={joint: len(records(joint)) for joint in ("knee", "hip")},
        desks={region: len(desks[region]) for region in region_ids},
        questions=tables,
    )


if __name__ == "__main__":
    print(main())
