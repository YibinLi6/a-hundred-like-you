"""A second look at the hidden tables, by code that shares nothing with the kit.

This was written from one section of kit/README.md, "How a table is hidden", with Python's standard
library alone. If the kit did something else than its README says, this would not work.

    npm run data && npm run build
    python tests/second-look/second_look.py

It answers two questions:

1. Does a desk's table hold what the README says? The script opens tables with the desk's own
   private key and compares every cell with a count straight from the files of NHS England.
2. What does everybody else see? It looks at all published tables, then at every region with one
   desk missing, and asks whether they can be told from noise.
"""

import argparse
import base64
import csv
import functools
import hashlib
import hmac
import json
import random
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WRAP = 65_536  # the arithmetic of the tables wraps around here


# --- The curve P-256, for the secret that two desks share ---

P = 0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF
A = P - 3
B = 0x5AC635D8AA3A93E7B3EBBD55769886BC651D06B0CC53B0F63BCE3C3E27D2604B
ORDER = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551
BASE = (
    0x6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296,
    0x4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5,
)


def add_points(p, q):
    if p is None or q is None:
        return p or q
    if p[0] == q[0] and (p[1] + q[1]) % P == 0:
        return None
    if p == q:
        slope = (3 * p[0] ** 2 + A) * pow(2 * p[1], -1, P)
    else:
        slope = (q[1] - p[1]) * pow(q[0] - p[0], -1, P)
    x = (slope**2 - p[0] - q[0]) % P
    return x, (slope * (p[0] - x) - p[1]) % P


def multiply(times, point):
    result = None
    while times:
        if times & 1:
            result = add_points(result, point)
        point = add_points(point, point)
        times >>= 1
    return result


def from_base64url(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def public_point(text):
    raw = from_base64url(text)
    x, y = int.from_bytes(raw[1:33], "big"), int.from_bytes(raw[33:65], "big")
    if len(raw) != 65 or raw[0] != 4 or (y**2 - x**3 - A * x - B) % P:
        raise ValueError("not a public key on P-256")
    return x, y


def private_number(text):
    """The secret number inside a PKCS 8 key: 32 bytes after the marks for "version 1, 32 bytes"."""
    raw = from_base64url(text)
    start = raw.index(bytes.fromhex("0201010420")) + 5
    return int.from_bytes(raw[start : start + 32], "big")


# --- HKDF with SHA-256, then AES-256 in counter mode, for the shared run of random numbers ---


def hkdf(secret, salt, info):
    """32 bytes, which HKDF makes in a single step."""
    key = hmac.digest(salt, secret, hashlib.sha256)
    return hmac.digest(key, info + b"\x01", hashlib.sha256)


def double(byte):
    return ((byte << 1) ^ (0x1B if byte & 0x80 else 0)) & 0xFF


def make_substitutions():
    def rotate(byte, by):
        return ((byte << by) | (byte >> (8 - by))) & 0xFF

    box = [0x63] * 256
    p = q = 1
    while True:
        p ^= double(p)
        for shift in (1, 2, 4):
            q ^= (q << shift) & 0xFF
        q ^= 0x09 if q & 0x80 else 0
        box[p] = q ^ rotate(q, 1) ^ rotate(q, 2) ^ rotate(q, 3) ^ rotate(q, 4) ^ 0x63
        if p == 1:
            return box


SUBSTITUTE = make_substitutions()


def round_keys(key):
    words = [list(key[i : i + 4]) for i in range(0, 32, 4)]
    constant = 1
    for i in range(8, 60):
        word = words[i - 1]
        if i % 8 == 0:
            word = [SUBSTITUTE[byte] for byte in word[1:] + word[:1]]
            word[0] ^= constant
            constant = double(constant)
        elif i % 8 == 4:
            word = [SUBSTITUTE[byte] for byte in word]
        words.append([a ^ b for a, b in zip(words[i - 8], word)])
    return [sum(words[i : i + 4], []) for i in range(0, 60, 4)]


def encrypt_block(keys, block):
    state = [a ^ b for a, b in zip(block, keys[0])]
    for number, key in enumerate(keys[1:], start=1):
        state = [SUBSTITUTE[state[(i + 4 * (i % 4)) % 16]] for i in range(16)]
        if number < 14:
            mixed = []
            for start in range(0, 16, 4):
                column = state[start : start + 4]
                every = column[0] ^ column[1] ^ column[2] ^ column[3]
                mixed += [column[i] ^ every ^ double(column[i] ^ column[(i + 1) % 4]) for i in range(4)]
            state = mixed
        state = [a ^ b for a, b in zip(state, key)]
    return bytes(state)


def check_aes():
    """The example that the standard, FIPS 197, gives for AES with a key of 256 bits."""
    keys = round_keys(bytes(range(32)))
    if encrypt_block(keys, bytes.fromhex("00112233445566778899aabbccddeeff")).hex() != "8ea2b7ca516745bfeafc49904b496089":
        raise SystemExit("AES is wrong in this file: the example of the standard comes out differently.")


def shared_numbers(secret, epoch, info, count):
    keys = round_keys(hkdf(secret, epoch.encode(), info.encode()))
    blocks = (2 * count + 15) // 16
    run = b"".join(encrypt_block(keys, i.to_bytes(16, "big")) for i in range(blocks))
    return struct.unpack(f"<{count}H", run[: 2 * count])


# --- The desks ---


def read_json(path):
    return json.loads(path.read_text("utf-8"))


def read_cells(raw):
    return struct.unpack(f"<{len(raw) // 2}H", raw)


def secrets_of(code, region, private):
    """The secret this desk shares with each other desk of its region."""
    mine = private_number(private["agree"]["private"])
    desks = {desk["code"]: public_point(desk["agree"]) for desk in region["desks"]}
    if multiply(mine, BASE) != desks.pop(code):
        raise ValueError(f"the private key of {code} does not belong to its public one")
    return {other: multiply(mine, point)[0].to_bytes(32, "big") for other, point in desks.items()}


def list_hash(region):
    """The hash of what the desks agreed on: the region without its bundles and without the hash of each desk."""
    roster = {name: region[name] for name in ("format", "id", "name", "epoch", "catalogue", "noise")}
    roster["desks"] = [{name: desk[name] for name in ("code", "name", "agree", "sign")} for desk in region["desks"]]
    return hashlib.sha256(json.dumps(roster, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()


def open_table(hidden, code, secrets, region, question_id):
    """Takes this desk's random numbers off again."""
    cells = list(hidden)
    agreed = list_hash(region)
    for other, secret in secrets.items():
        first, second = sorted([code, other])
        info = f"outcome-desk/1|hide|{agreed}|{question_id}|{first}|{second}"
        run = shared_numbers(secret, region["epoch"], info, len(cells))
        sign = 1 if code == first else -1
        cells = [(cell - sign * number) % WRAP for cell, number in zip(cells, run)]
    return cells


@functools.cache
def operations(joint):
    rows = []
    for source in (one for one in read_json(ROOT / "tools/sources.json")["files"] if one["joint"] == joint):
        with open(ROOT / "data/raw" / source["file"], encoding="utf-8-sig", newline="") as file:
            rows += [row for row in csv.DictReader(file) if row["Revision Flag"] == "0"]
    return rows


def count_directly(code, question, traits):
    """The table as anybody would count it from the public file, one row at a time."""

    def bins_of(name):
        return [*question["levels"], "?"] if name == "now" else traits[name]["bins"]

    def bin_of(row, name):
        if name == "now":
            before = row[question["before"]]
            return before if before in question["levels"] else "?"
        trait = traits[name]
        if "countOf" in trait:
            said_yes = sum(row[column] == trait["equals"] for column in trait["countOf"])
            return "2+" if said_yes > 1 else str(said_yes)
        return next((bin for bin, values in trait["map"].items() if row[trait["column"]] in values), "?")

    levels = question["levels"]
    size = len(levels)
    for name in question["traits"]:
        size *= len(bins_of(name))
    table = [0] * size
    if code.startswith(tuple(question["leaveOut"])):
        return table
    for row in operations(question["joint"]):
        if row["Provider Code"] != code or row[question["after"]] not in levels:
            continue
        place = 0
        for name in question["traits"]:
            place = place * len(bins_of(name)) + bins_of(name).index(bin_of(row, name))
        table[place * len(levels) + levels.index(row[question["after"]])] += 1
    return table


# --- The two questions ---


def compare_with_records(site, codes):
    region = read_json(site / "region.json")
    catalogue = read_json(ROOT / "shared/catalogue/catalogue.json")
    wrong = 0
    for code in codes or random.sample([desk["code"] for desk in region["desks"]], 2):
        private = read_json(ROOT / ".private/desks" / code / "desk.private.json")
        secrets = secrets_of(code, region, private)
        cells = people = 0
        for question in catalogue["questions"]:
            hidden = read_cells((site / code.lower() / "tables" / f"{question['id']}.bin").read_bytes())
            opened = open_table(hidden, code, secrets, region, question["id"])
            counted = count_directly(code, question, catalogue["traits"])
            wrong += sum(a != b for a, b in zip(opened, counted, strict=True))
            cells += len(opened)
            people += sum(counted)
        print(f"{code}: {cells:,} cells of 40 tables opened, {people:,} answers in them. Cells that differ from the records: {wrong}")
    return wrong == 0


def look_for_patterns(sites):
    """Noise falls into 256 equal drawers equally often. The score says how far off that is."""
    alone, one_missing = [0] * 256, [0] * 256
    for site in sites:
        desks = len(read_json(site / "region.json")["desks"])
        for path in sorted((site / "bundles").glob("*.bin")):
            cells = read_cells(path.read_bytes())
            size = len(cells) // desks
            total = [sum(cells[cell::size]) for cell in range(size)]
            for i, cell in enumerate(cells):
                alone[cell >> 8] += 1
                one_missing[(total[i % size] - cell) % WRAP >> 8] += 1
    fine = True
    for name, drawers in (("Every table by itself", alone), ("Every region with one desk missing", one_missing)):
        expected = sum(drawers) / 256
        score = (sum((n - expected) ** 2 for n in drawers) / expected - 255) / 510**0.5
        fine &= abs(score) < 4
        print(f"{name}: {sum(drawers):,} cells, {abs(score):.1f} standard deviations from perfect noise")
    return fine


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    parser.add_argument("codes", nargs="*", help="codes of the desks to open. Without any, two are drawn by lot")
    parser.add_argument("--region", default="london")
    options = parser.parse_args()
    dist = ROOT / "dist/local"
    if not (dist / f"desks-{options.region}" / "region.json").exists() or not (ROOT / "data/raw").exists():
        sys.exit(f'There are no tables of "{options.region}" here. Run "npm run data" and then "npm run build" first.')
    check_aes()
    fits = compare_with_records(dist / f"desks-{options.region}", [code.upper() for code in options.codes])
    noise = look_for_patterns(sorted(dist.glob("desks-*")))
    sys.exit(0 if fits and noise else 1)


if __name__ == "__main__":
    main()
