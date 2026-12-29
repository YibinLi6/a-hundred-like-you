#!/usr/bin/env python3
"""A hospital desk in Python. It does for one hospital what `node desk.mjs` does, and it opens a region.

  python desk.py keys --code NORTH --name "North Eye Clinic" --out north
  python desk.py publish --private north/desk.private.json --roster roster.json --catalogue catalogue.json
                         --answers answers.csv --site site      a first look, nothing is written
  python desk.py publish ... --list "8473 2c19 ..."             writes site/north
  python desk.py open site --csv totals.csv                     a folder or a web address

Python 3.10 or later, and one package: pip install cryptography

A CSV file has to be in UTF-8, have one row for each patient, use the words of the catalogue, and have no line
with sums.

../PROTOCOL.md describes every file, byte by byte. This program was written from our documents and from the
files that the JavaScript in ../lib writes. Its writer opened that code only when this one had added up whole
regions, so that each can check the other. What the documents lacked then stands in them now.
"""
import argparse
import base64
import csv
import hashlib
import io
import json
import math
import os
import re
import struct
import sys
import unicodedata
import urllib.request
from collections import Counter
from itertools import islice, product
from pathlib import Path

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature, encode_dss_signature
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import (Encoding, NoEncryption, PrivateFormat, PublicFormat,
                                                          load_der_private_key)

FORMAT = "outcome-desk/1"
ROUND = 65_536  # every sum starts again at 0 here
MOST_PEOPLE = 49_151  # a sum above this stands for less than nobody
CODE = re.compile("(?!bundles$)[a-z0-9][a-z0-9-]{0,39}", re.ASCII | re.IGNORECASE)  # it becomes a folder's name
ID = "[a-z0-9][a-z0-9-]{0,59}"  # of a region or a question, and the label of an edition
# Signs that take up no room, though Python calls them printable: the rest of Unicode's Default_Ignorable_Code_Point.
UNSEEN = re.compile("[\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180d\u180f\u3164\ufe00-\ufe0f\uffa0\U000e0100-\U000e01ef]")


class Stop(Exception):
    """Something doesn't fit. The message says what, in words for people."""


def need(holds, otherwise):
    if not holds:
        raise Stop(otherwise)


# Files, texts and bytes

def read(place, name="", why=""):
    """A file from a folder or from a web address."""
    try:
        if re.match("https?://", str(place)):
            with urllib.request.urlopen(f"{place.rstrip('/')}/{name}", timeout=60) as answer:
                return answer.read()
        return Path(place, name).read_bytes()
    except OSError:
        file = f"{name} in {place}" if name else f"file {place}"
        raise Stop(f"There is no {file}, or it can't be read. {why}".strip()) from None


def read_json(place, name="", why=""):
    try:
        return json.loads(read(place, name, why))
    except ValueError:
        raise Stop(f"{name or place} is not valid JSON. It may be cut short, or not the file you meant.") from None


def write(path, content, mode=0o644):
    """Writes a file and gives its hash. An old one stays until the new one is complete."""
    if not isinstance(content, bytes):
        content = (json.dumps(content, ensure_ascii=False, indent=1) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    new = path.with_name(path.name + ".new")
    with open(new, "wb", opener=lambda name, flags: os.open(name, flags, mode)) as file:
        file.write(content)
    new.replace(path)
    return sha256(content)


def in_order(value):
    """JavaScript puts keys that are whole numbers first, from small to large, and writes 5.0 as 5."""
    if isinstance(value, list):
        return [in_order(part) for part in value]
    if isinstance(value, dict):
        whole = [key for key in value if re.fullmatch("0|[1-9][0-9]{0,9}", key) and int(key) < 2**32 - 1]
        others = [key for key in value if key not in whole]
        return {key: in_order(value[key]) for key in sorted(whole, key=int) + others}
    return int(value) if isinstance(value, float) and value.is_integer() else value


def compact(value):
    """JSON without spaces, letter by letter as JavaScript writes it. This is what gets hashed and signed."""
    text = json.dumps(in_order(value), ensure_ascii=False, separators=(",", ":"))
    return text.encode("utf-8", "backslashreplace")


def sha256(content):
    return hashlib.sha256(content).hexdigest()


def to_text(content):
    return base64.urlsafe_b64encode(content).rstrip(b"=").decode()


def to_bytes(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def one_line(text):
    """What somebody typed, with one space at a time and none at the ends."""
    return " ".join(text.split())


def is_visible(text):
    return text.isprintable() and not UNSEEN.search(text)


def is_name(text):
    """Whether a name is just what it looks like. A sign such as 😀 counts as two here, as it does in JavaScript."""
    return is_visible(text) and text == one_line(text) and 0 < len(text.encode("utf-16-le")) <= 200


def shown(text):
    """A text from somebody else's file, without the signs that could wipe lines off the screen."""
    return "".join(sign if sign.isprintable() else " " for sign in str(text))


# Keys and signatures, all on the curve P-256

def make_key():
    key = ec.generate_private_key(ec.SECP256R1())
    return {"public": to_text(key.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)),
            "private": to_text(key.private_bytes(Encoding.DER, PrivateFormat.PKCS8, NoEncryption()))}


def private_key(pair):
    return load_der_private_key(to_bytes(pair["private"]), None)


def public_key(text):
    point = to_bytes(text)
    need(len(point) == 65 and to_text(point) == text, "A public key is not written the way that all desks write it.")
    return ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), point)


def sign(key, statement):
    r, s = decode_dss_signature(key.sign(compact(statement), ec.ECDSA(SHA256())))
    return to_text(r.to_bytes(32, "big") + s.to_bytes(32, "big"))


def is_signed(statement, key):
    signature = to_bytes(statement.get("signature", ""))
    r, s = int.from_bytes(signature[:32], "big"), int.from_bytes(signature[32:], "big")
    unsigned = {field: value for field, value in statement.items() if field != "signature"}
    try:
        public_key(key).verify(encode_dss_signature(r, s), compact(unsigned), ec.ECDSA(SHA256()))
        return len(signature) == 64
    except InvalidSignature:
        return False


# The list of desks and the questions

def list_hash(region):
    """Stands for everything that the desks agreed on. What region.json has on top doesn't belong to it."""
    agreed = {field: region[field] for field in ("format", "id", "name", "epoch", "catalogue", "noise")}
    desks = [{field: desk[field] for field in ("code", "name", "agree", "sign")} for desk in region["desks"]]
    return sha256(compact({**agreed, "desks": desks}))


def fingerprint(desk):
    """Stands for both keys of a desk. People can compare it, and `node desk.mjs` shows the same one."""
    return " ".join(re.findall("....", sha256(f"{desk['agree']}.{desk['sign']}".encode())[:20]))


def is_left_out(question, code):
    return code.startswith(tuple(question.get("leaveOut") or ()))


def cells(catalogue, question):
    """The cells of a table in their order: a group for each trait, then the answer, which changes fastest."""
    groups = [catalogue["traits"][trait]["bins"] for trait in question["traits"]]
    return list(product(*groups, question["levels"]))


def check_list(region, catalogue):
    """Both files come from somebody else, so look at them before anything in them is used."""
    desks, left_out = region["desks"], {}
    codes, names = [desk["code"] for desk in desks], [desk["name"] for desk in desks]
    need(region["format"] == FORMAT, f"The list of desks is not in the format {FORMAT}.")
    need(len(codes) >= 3, "A region needs at least 3 desks. With two, each could work out the other's table.")
    need(all(map(CODE.fullmatch, codes)), "A code in the list of desks is not one: letters, digits and hyphens.")
    need(re.fullmatch(ID, region["id"]) and re.fullmatch(ID + "[.][0-9a-f]{32}", region["epoch"]),
         "The id or the edition of the region is not written the way that desk.mjs writes it.")
    need(all(map(is_name, [region["name"], *names])),
         "A name in the list of desks is too long, or has signs in it that nobody can see.")
    for marks in codes, names, [desk[key] for desk in desks for key in ("agree", "sign")]:
        alike = {unicodedata.normalize("NFKC", mark).lower() for mark in marks}
        need(len(alike) == len(marks), "Two desks have the same code, the same name or the same key.")
    need(type(region["noise"]) in (int, float) and 0 <= region["noise"] <= 100, "Noise is a number from 0 to 100.")
    need(sha256(compact(catalogue)) == region["catalogue"], "The list of desks was made for other questions.")
    for question in catalogue["questions"]:
        name, traits = question["id"], [catalogue["traits"][trait] for trait in question["traits"]]
        need(re.fullmatch(ID, name), "The id of a question is not one.")
        size = len(question["levels"]) * math.prod(len(trait["bins"]) for trait in traits)
        need(size <= 20_000, f"The table for {name} has more than 20,000 cells.")
        # Two totals of the same answers, one of them without a desk: what lies between them is that desk's table.
        out = [code for code in codes if is_left_out(question, code)]
        same = left_out.setdefault((question.get("joint"), question["after"]), out)
        need(len(codes) - len(out) not in (1, 2) and same == out,
             f"{name} leaves out desks in a way that could uncover the table of one of them.")


# Counting

HELP = 'README.md says under "A desk in Python" how to get a file that fits.'


class Row(dict):
    def __missing__(self, column):
        raise Stop(f'The file with the answers has no column "{column}".\n{HELP}')


def is_filled(line):
    """Whether there is anything in a line. Excel writes an empty one as nothing but separators."""
    return any(map(str.strip, line))


def read_csv(name, content):
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise Stop(f'{name} is not in UTF-8. In Excel, choose "CSV UTF-8" when you save it.\n{HELP}') from None
    need(text.strip(" \t\r\n,;"), f"{name} is empty.\n{HELP}")

    def fit(separator):
        """A name of a column can hold a comma, too. The right separator makes the lines below just as long."""
        lines = filter(is_filled, csv.reader(io.StringIO(text, newline=""), delimiter=separator))
        first, *others = (len(line) for line in islice(lines, 50))
        return others.count(first) if first > 1 else -1, first

    lines = csv.reader(io.StringIO(text, newline=""), delimiter=max("\t;,", key=fit), strict=True)
    columns, *lines = filter(is_filled, lines)
    columns = [column.strip() for column in columns]
    need(len(set(columns)) == len(columns), f"{name} has two columns with the same name.")
    need(all(len(line) == len(columns) for line in lines),
         f"A line of {name} is longer or shorter than the first.\n{HELP}")
    return [Row(zip(columns, line)) for line in lines]


def read_answers(files, catalogue, code):
    """The rows that count, by joint. A file is given as file.csv, or as knee=file.csv if the questions say so."""
    rows = {question.get("joint"): [] for question in catalogue["questions"]}
    rule, seen = catalogue.get("rows", {}), []
    need(None not in rows or len(rows) == 1,
         "Some questions have a joint, and some have none. Those without one would count nobody.")
    for file in files:
        joint, _, name = (None, None, file) if None in rows else file.partition("=")
        need(joint in rows, f"Say what is in {file}, such as --answers {next(iter(rows))}={file}")
        content = read(name)
        need((joint, content) not in seen, f"{name} is there twice. Everybody in it would count twice.")
        seen.append((joint, content))
        for row in read_csv(name, content):
            if "column" not in rule or row[rule["column"]] in rule["keep"]:
                need(row.get(rule.get("deskColumn"), code) == code, f"{name} has rows of another desk than {code}.")
                rows[joint].append(row)
    return rows


def group_of(row, trait, question):
    """The group in which a trait puts somebody."""
    if "countOf" in trait:
        yes = sum(row[column] == trait["equals"] for column in trait["countOf"])
        return str(yes) if str(yes) in trait["bins"] else trait["bins"][-1]
    answer = row[trait.get("column") or question["before"]]
    if "map" in trait:
        return next((group for group, answers in trait["map"].items() if answer in answers), "?")
    return answer if answer in trait["bins"] else "?"


def count(rows, question, catalogue):
    """The table of a question, one number for each cell."""
    traits = [catalogue["traits"][trait] for trait in question["traits"]]
    people = Counter((*(group_of(row, trait, question) for trait in traits), row[question["after"]]) for row in rows)
    table = [people[cell] for cell in cells(catalogue, question)]
    need(max(table) <= 32_767, f"{question['id']} has more people in one cell than the format can hold.")
    return table


def strange_answers(rows, question, catalogue):
    """Answers that the catalogue doesn't name count as none. By column: an example, how many, and of how many."""
    named, none = {question["after"]: [*question["levels"]]}, {"", "?", *catalogue.get("noAnswer", ())}
    for trait in (catalogue["traits"][name] for name in question["traits"]):
        if "countOf" not in trait:
            groups = trait.get("map", {"": trait["bins"]})
            named.setdefault(trait.get("column") or question["before"], []).extend(sum(groups.values(), []))
            none.update(groups.get("?", ()))
    for column, answers in named.items():
        given = [row[column] for row in rows if row[column] not in none]
        strange = [answer for answer in given if answer not in answers]
        if strange:
            yield column, (strange[0], len(strange), len(given))


def of_100(some, people):
    return (200 * some + people) // (2 * people) if people > 0 else "?"


def show_counts(rows, catalogue, code):
    """What only this desk may see. Says whether nearly all answers are in the catalogue."""
    strange = {}
    print(f"{'':28}people   before    after")
    for question in catalogue["questions"]:
        if is_left_out(question, code):
            print(f"  {question['id']:24}   the catalogue leaves this desk out")
            continue
        some = rows[question.get("joint")]
        answered = [row for row in some if row[question["after"]] in question["levels"]]
        before, after = (of_100(sum(row[column] in question["counted"] for row in answered), len(answered))
                         if column else "" for column in (question.get("before"), question["after"]))
        print(f"  {question['id']:24}{len(answered):8}{before:>9}{after:>9}")
        strange.update(strange_answers(some, question, catalogue))
    for column, (example, how_many, given) in strange.items():
        print(f'\n  "{column}": {how_many} of {given} answers are not in the catalogue, such as "{shown(example)}".')
    return all(how_many <= given / 20 for _, how_many, given in strange.values())


# Hiding

def random_bytes(secret, region, purpose):
    """As many as you ask for, and always the same for one secret: HKDF, then AES-256 in counter mode from 0."""
    key = HKDF(SHA256(), 32, region["epoch"].encode(), f"{FORMAT}|{purpose}".encode()).derive(secret)
    stream = Cipher(algorithms.AES(key), modes.CTR(bytes(16))).encryptor()
    return lambda how_many: stream.update(bytes(how_many))


def hide(counts, question, region, code, secrets):
    """Two desks share the same random numbers. The one whose code sorts first adds them, the other subtracts them."""
    for other, secret in secrets.items():
        first, second = sorted((code, other))
        random = random_bytes(secret, region, f"hide|{list_hash(region)}|{question}|{first}|{second}")
        numbers, way = struct.unpack(f"<{len(counts)}H", random(2 * len(counts))), 1 if code == first else -1
        counts = [(cell + way * number) % ROUND for cell, number in zip(counts, numbers)]
    return struct.pack(f"<{len(counts)}H", *counts)


def noise(how_many, question, region, seed):
    """This desk's share of the noise: for each cell, the difference of two draws from a Poisson distribution.

    It comes out of the seed in the private file. So whoever publishes twice adds the same noise twice.
    """
    mean = region["noise"] ** 2 / 2 / len(region["desks"])
    random = random_bytes(seed, region, f"noise|{list_hash(region)}|{question}")

    def draw():
        """How often something happens in a while, if it happens `mean` times on average."""
        times, passed = -1, 0.0
        while passed <= mean:
            times, passed = times + 1, passed - math.log((int.from_bytes(random(8), "big") + 1) / 2**64)
        return times

    return [draw() - draw() if mean else 0 for _ in range(how_many)]


# What a desk does

def keys(code, name, out):
    name, private, public = one_line(name), Path(out, "desk.private.json"), Path(out, "desk.public.json")
    need(CODE.fullmatch(code), "A code is up to 40 letters, digits and hyphens. It can't be bundles.")
    need(is_name(name), "A name has between 1 and 100 signs, and people can see all of them.")
    need(not private.exists(), f"{private} is there already. Every edition gets new keys in a new folder.")
    agree, signing = make_key(), make_key()
    warning = "Never share this file. Whoever has it can uncover the tables of this desk."
    write(private, {"format": FORMAT, "keep": warning, "code": code, "name": name, "agree": agree, "sign": signing,
                    "noise": to_text(os.urandom(32)), "published": {}}, mode=0o600)
    shared = {"format": FORMAT, "code": code, "name": name, "agree": agree["public"], "sign": signing["public"]}
    write(public, shared)
    print(f"Made the keys of {name} ({code}).\n\n  {private}   never leaves this desk"
          f"\n  {public}    goes to whoever makes the region's list\n\nFingerprint: {fingerprint(shared)}")


def check_desk(mine, region, private, site):
    """What has to be right before a desk counts at all. Gives the desk's own part of the list."""
    code = mine["code"]
    need(Path(site).resolve() not in Path(private).resolve().parents,
         f"{private} lies inside {site}, the folder that gets published. Move it somewhere else first.")
    me = next((desk for desk in region["desks"] if desk["code"] == code), {})
    need((me.get("agree"), me.get("sign")) == (mine["agree"]["public"], mine["sign"]["public"]),
         f"The list of desks doesn't have {code} with the keys in {private}.")
    last, editions = Path(site, code.lower(), "desk.json"), {region["epoch"], *mine["published"]}
    if last.exists() and read_json(last)["region"] == region["id"]:
        editions.add(read_json(last)["epoch"])
    need(len(editions) == 1, f"{code} has published another edition before. If the same people are counted in both,\n"
         "anybody can take one total away from the other. What changed is left, such as one hospital's table or\n"
         "one patient's answers. It is safe for other people, if the list has an id of its own. It is safe, too, if\n"
         "the old edition was given up because a desk never published, and that desk told you so itself. Both\n"
         "times, use new keys and a new folder.")
    return me


def publish(private, roster, catalogue, answers, site, list_number, statement, accept_unknown, accept_large):
    mine, region, catalogue = map(read_json, (private, roster, catalogue))
    check_list(region, catalogue)
    me, code = check_desk(mine, region, private, site), mine["code"]
    statement = one_line(statement or f"{me['name']} counted its own answers and published this desk.")
    need(is_visible(statement), "The statement has signs in it that nobody can see.")
    print(f"{shown(me['name'])} ({code}), edition {shown(region['epoch'])}\n")
    rows, tables = read_answers(answers, catalogue, code), {}
    need(show_counts(rows, catalogue, code) or accept_unknown,
         "Too many answers are not in the catalogue. They would count as none. Every letter has to be the same,\n"
         f"also capitals and spaces. {HELP}\n"
         "If everything is as it should be, run this again with --accept-unknown")
    room = MOST_PEOPLE - 10 * region["noise"]
    share = room // len(region["desks"])
    for question in catalogue["questions"]:
        name, counted = question["id"], [] if is_left_out(question, code) else rows[question.get("joint")]
        tables[name] = count(counted, question, catalogue)
        need(max(tables[name]) <= share or accept_large,
             f"{max(tables[name]):,} people here are alike in everything that {name} compares. This desk's share of\n"
             f"the total is {share:,.0f}. A total that is too large starts again at 0, and nobody would notice.\n"
             "Use one more trait, or count a shorter time. Or ask the others. If all desks together have at most\n"
             f"{room:,.0f} people, run this again with --accept-large")

    # Two tables behind the same random numbers show what changed. So the key file notes what was published.
    number, published = list_hash(region)[:40], {region["epoch"]: sha256(compact(tables))}
    need(not list_number or "".join(list_number.lower().split()) == number,
         "This list has another number. Don't publish with it.")
    need(mine["published"] in ({}, published), "This key file has published before, with other answers or with the "
         "program in JavaScript.\nEvery edition needs new keys.")
    need(list_number or not mine["published"], "You have published just these answers already, with this list.\n"
         f'If you need the files once more, run this again with --list "{number}"')
    if not list_number:
        print(f"\n{shown(region['name'])}: {len(region['desks'])} desks, noise of {region['noise']}\n")
        width = max(len(desk["code"]) for desk in region["desks"])
        for desk in region["desks"]:
            print(f"  {desk['code']:{width}}  {fingerprint(desk)}  {shown(desk['name'])}")
        print("\nList number:", *re.findall("....", number))
        print("\nNothing is written yet. Only you see the counts above. Do they look right? Once they are hidden,\n"
              "nobody can notice a mistake. This program doesn't notice when best and worst are swapped, or when a\n"
              "patient has two rows.\n\n"
              "Did you ever publish the answers of these same people before? Then stop here.\n\n"
              "Make sure that every name in the list is a real clinic, and compare the number with each of them\n"
              "yourself. If all have the same one, run this again with --list and the number.")
        return 1

    write(Path(private), {**mine, "published": published}, mode=0o600)
    folder = Path(site, code.lower())
    write_desk(folder, me, mine, region, tables, statement)
    print(f"\nWritten to {folder}. Only this folder goes online.\n"
          f"Delete {private} once the region has been packed and checked.")


def write_desk(folder, me, mine, region, tables, statement):
    """Hides the tables and signs what the desk says about them."""
    code, seed, agree = me["code"], to_bytes(mine["noise"]), private_key(mine["agree"])
    secrets = {desk["code"]: agree.exchange(ec.ECDH(), public_key(desk["agree"]))
               for desk in region["desks"] if desk is not me}
    hashes = {}
    for name, counts in tables.items():
        blurred = [cell + extra for cell, extra in zip(counts, noise(len(counts), name, region, seed))]
        hashes[name] = write(folder / "tables" / f"{name}.bin", hide(blurred, name, region, code, secrets))
    own = write(folder / "own.json", {"format": FORMAT, "code": code, "epoch": region["epoch"], "figures": None})
    says = {"format": FORMAT, "code": code, "name": me["name"],
            "statement": statement, "region": region["id"], "epoch": region["epoch"],
            "catalogue": region["catalogue"], "roster": list_hash(region), "noise": region["noise"],
            "agree": me["agree"], "sign": me["sign"], "own": own, "tables": hashes}
    write(folder / "desk.json", {**says, "signature": sign(private_key(mine["sign"]), says)})


# What anybody can do

def open_region(site):
    """Checks a region and adds it up. Gives its list of desks, its questions, and one number per cell for each."""
    region, catalogue = read_json(site, "region.json"), read_json(site, "catalogue.json")
    check_list(region, catalogue)
    signed, totals = {}, {}
    agreed = {**{field: region[field] for field in ("format", "epoch", "catalogue", "noise")},
              "region": region["id"], "roster": list_hash(region)}
    for desk in region["desks"]:
        code, folder = desk["code"], desk["code"].lower()
        file = f"{folder}/desk.json"
        says = signed[code] = read_json(site, file, f"The desk of {code} is missing, and without it nothing cancels.")
        expected = {**agreed, **{field: desk[field] for field in ("code", "name", "agree", "sign")}}
        need(is_signed(says, desk["sign"]), f"The signature of {code} is wrong. Somebody else changed {file}.")
        need(all(says[field] == value for field, value in expected.items()),
             f"{code} signed for another list of desks. Then nothing cancels.")
        need(sha256(read(site, file)) == desk["sha256"] and sha256(read(site, f"{folder}/own.json")) == says["own"],
             f"The files of {code} are not the ones that were packed.")
    for question in catalogue["questions"]:
        name, size = question["id"], len(cells(catalogue, question))
        bundle, total = read(site, f"bundles/{name}.bin"), [0] * size
        need(len(bundle) == 2 * size * len(signed), f"bundles/{name}.bin has not one table for each desk.")
        for place, (code, says) in enumerate(signed.items()):
            table = bundle[2 * size * place:2 * size * (place + 1)]
            need(sha256(table) == says["tables"][name], f"The table of {code} for {name} is not the one it signed.")
            total = [(so_far + cell) % ROUND for so_far, cell in zip(total, struct.unpack(f"<{size}H", table))]
        totals[name] = [cell - ROUND if cell > MOST_PEOPLE else cell for cell in total]
        need(min(totals[name]) >= (-10 * region["noise"] - 10 if region["noise"] else 0),
             f"The sum for {name} makes no sense. At least one desk has hidden its table in another way.")
    return region, catalogue, totals


def show_region(site, to_csv):
    region, catalogue, totals = open_region(site)
    desks, lines = len(region["desks"]), []
    print(f"{shown(region['name'])}, edition {shown(region['epoch'])}\n{desks} desks. All signatures are right, and "
          f"all {desks * len(totals)} hidden tables are the ones that were signed.\n")
    for question in catalogue["questions"]:
        total = dict(zip(cells(catalogue, question), totals[question["id"]]))
        people, counted = sum(total.values()), sum(total[cell] for cell in total if cell[-1] in question["counted"])
        print(f"  {question['id']:24}{of_100(counted, people):>4} of 100   {counted} of {people} people")
        lines += [{"question": question["id"], **dict(zip(question["traits"], cell)), "answer": cell[-1],
                   "people": total[cell]} for cell in total]
    if to_csv:
        with open(to_csv, "w", encoding="utf-8", newline="") as file:
            table = csv.DictWriter(file, ["question", *catalogue.get("traits", ()), "answer", "people"])
            table.writeheader()
            table.writerows(lines)
        print(f"\nEvery cell of the totals is in {to_csv}")
    print(f"\nSHA-256 of region.json: {sha256(read(site, 'region.json'))}\nWhoever sees another one got other files.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", metavar="keys, publish or open", required=True)
    make, hidden, whole = map(commands.add_parser, ("keys", "publish", "open"))
    for option in "--code", "--name", "--out":
        make.add_argument(option, required=True)
    for option in "--private", "--roster", "--catalogue", "--site":
        hidden.add_argument(option, required=True)
    hidden.add_argument("--answers", required=True, action="append", help="a CSV file. Use this once for each")
    hidden.add_argument("--list", dest="list_number", help="the list number. Leave it out for a first look")
    hidden.add_argument("--statement", help="who runs this desk, and where the answers come from")
    hidden.add_argument("--accept-unknown", action="store_true", help="go on with many answers not in the catalogue")
    hidden.add_argument("--accept-large", action="store_true", help="go on when so many people here are alike")
    whole.add_argument("site", help="a folder or a web address")
    whole.add_argument("--csv", dest="to_csv", help="write every cell of the totals to this file")
    options = vars(parser.parse_args())
    sys.stdout.reconfigure(errors="replace")  # not every screen can show every name
    try:
        sys.exit({"keys": keys, "publish": publish, "open": show_region}[options.pop("command")](**options))
    except Stop as reason:
        sys.exit(f"\nStopped. {reason}")
    except (ValueError, KeyError, TypeError, AttributeError, csv.Error) as fault:
        sys.exit(f"\nStopped. One of the files is not what ../PROTOCOL.md describes. {type(fault).__name__}: {fault}")


if __name__ == "__main__":
    main()
