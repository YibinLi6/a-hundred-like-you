#!/usr/bin/env python3
"""A hospital desk in Python. It does for one hospital what `node desk.mjs` does, and it opens a region.

  python desk.py keys --code NORTH --name "North Eye Clinic" --out north
  python desk.py publish --private north/desk.private.json --roster roster.json --catalogue catalogue.json
                         --answers answers.csv --site site           a first look: nothing is written
  python desk.py publish ... --list "8473 2c19 ..."                  writes the folder site/north
  python desk.py open site --csv totals.csv                          a folder or a web address

It needs Python 3.10 or later, and one package: pip install cryptography
../PROTOCOL.md says what each file holds, byte by byte. This program was written from our documents, without
looking at the JavaScript in ../lib. So the two can check each other.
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
import secrets
import struct
import sys
import urllib.request
from collections import Counter
from itertools import product
from pathlib import Path

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature, encode_dss_signature
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

FORMAT = "outcome-desk/1"
ROUND = 65_536  # all sums start again at 0 here
MOST_PEOPLE = 49_151  # a sum above this stands for less than nobody


class Stop(Exception):
    """Something doesn't fit. The message says what, in words for people."""


# Bytes and texts

def sha256(data):
    return hashlib.sha256(data).hexdigest()


def to_text(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def to_bytes(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def compact(value):
    """JSON without spaces, letter by letter as JavaScript writes it. Lists are hashed and signed in this form."""
    if isinstance(value, list):
        return "[" + ",".join(map(compact, value)) + "]"
    if isinstance(value, dict):
        # JavaScript puts keys that are whole numbers first, from small to large.
        numbers = sorted((key for key in value if re.fullmatch("0|[1-9][0-9]{0,9}", key) and int(key) < 2**32 - 1), key=int)
        keys = numbers + [key for key in value if key not in numbers]
        return "{" + ",".join(f"{compact(key)}:{compact(value[key])}" for key in keys) + "}"
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return json.dumps(value, ensure_ascii=False)


def in_bytes(value):
    return compact(value).encode("utf-8", "backslashreplace")


def shown(text):
    """A text from somebody else's file, without the signs that could wipe lines off the screen."""
    return "".join(sign if sign.isprintable() else " " for sign in str(text))


def in_fours(digits):
    return " ".join(re.findall("....", digits))


def fingerprint(desk):
    """Short enough to read out, so that a desk can tell others which keys are its own."""
    return in_fours(sha256(f"{desk['agree']}.{desk['sign']}".encode())[:20])


# Keys

def new_key():
    key = ec.generate_private_key(ec.SECP256R1())
    private = key.private_bytes(serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    return {"public": public_text(key), "private": to_text(private)}


def private_key(pair):
    return serialization.load_der_private_key(to_bytes(pair["private"]), None)


def public_text(key):
    return to_text(key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint))


def public_key(text):
    return ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), to_bytes(text))


def sign(key, statement):
    r, s = decode_dss_signature(key.sign(in_bytes(statement), ec.ECDSA(hashes.SHA256())))
    return to_text(r.to_bytes(32, "big") + s.to_bytes(32, "big"))


def is_signed(statement, key):
    signature = to_bytes(statement["signature"])
    unsigned = {field: value for field, value in statement.items() if field != "signature"}
    pair = encode_dss_signature(int.from_bytes(signature[:32], "big"), int.from_bytes(signature[32:], "big"))
    try:
        public_key(key).verify(pair, in_bytes(unsigned), ec.ECDSA(hashes.SHA256()))
        return len(signature) == 64
    except InvalidSignature:
        return False


# The list of desks and the questions

def list_hash(region):
    """Stands for everything that the desks agreed on. region.json has more fields, which don't belong to it."""
    agreed = {field: region[field] for field in ("format", "id", "name", "epoch", "catalogue", "noise")}
    agreed["desks"] = [{field: desk[field] for field in ("code", "name", "agree", "sign")} for desk in region["desks"]]
    return sha256(in_bytes(agreed))


def check_list(region, catalogue):
    """Both files come from somebody else. So look at them before anything in them is used."""
    desks = region["desks"]
    codes = [desk["code"] for desk in desks]
    keys = [desk[use] for desk in desks for use in ("agree", "sign")]
    if region["format"] != FORMAT:
        raise Stop(f"The list of desks is not in the format {FORMAT}.")
    if len(desks) < 3:
        raise Stop("A region needs at least 3 desks. With two, each could work out the other's table.")
    if not all(re.fullmatch("[A-Za-z0-9]+", code) for code in codes):
        raise Stop("A desk's code may only have letters and digits.")
    if len({code.lower() for code in codes}) < len(codes) or len(set(keys)) < len(keys) or len({desk["name"] for desk in desks}) < len(desks):
        raise Stop("Two desks in the list have the same code, name or key.")
    if isinstance(region["noise"], str) or not 0 <= region["noise"] <= 100:
        raise Stop("The noise has to be a number from 0 to 100.")
    if sha256(in_bytes(catalogue)) != region["catalogue"]:
        raise Stop("These are not the questions that the list of desks was made for.")
    left_out = {}
    for question in catalogue["questions"]:
        if not re.fullmatch("[a-z0-9-]+", question["id"]):
            raise Stop("The id of a question may only have small letters, digits and hyphens.")
        out = [code for code in codes if is_left_out(question, code)]
        answers = question.get("joint"), question["after"]
        if len(codes) - len(out) < 3 or left_out.setdefault(answers, out) != out:
            raise Stop(f'The question "{question["id"]}" leaves out desks in a way that would uncover the table of one desk.')


def is_left_out(question, code):
    return code.startswith(tuple(question.get("leaveOut", ())))


# Counting

def cells(catalogue, question):
    """The names of a table's cells in their order: the first trait turns slowest, the answer fastest."""
    return list(product(*(catalogue["traits"][trait]["bins"] for trait in question["traits"]), question["levels"]))


def bin_of(trait, question, row):
    """The group in which a trait puts a person."""
    if "countOf" in trait:
        yes = sum(row[column] == trait["equals"] for column in trait["countOf"])
        return next(name for name in trait["bins"] if name == str(yes) or name.endswith("+") and yes >= int(name[:-1]))
    if "column" in trait:
        return next((name for name, values in trait["map"].items() if row[trait["column"]] in values), "?")
    return row[question["before"]] if row[question["before"]] in trait["bins"] else "?"


def count(catalogue, question, rows):
    traits = [catalogue["traits"][trait] for trait in question["traits"]]
    found = Counter((*(bin_of(trait, question, row) for trait in traits), row[question["after"]]) for row in rows)
    return [found[cell] for cell in cells(catalogue, question)]


def read_csv(path):
    text = Path(path).read_bytes().decode("utf-8-sig")
    separator = max(",;\t", key=text.partition("\n")[0].count)
    names, *lines = (line for line in csv.reader(io.StringIO(text, newline=""), delimiter=separator, strict=True) if line)
    if any(len(line) != len(names) for line in lines):
        raise Stop(f"In {path}, some lines have more or fewer values than the first line has names.")
    return names, [dict(zip(names, line)) for line in lines]


def rows_to_count(path, catalogue, questions, code):
    """The rows of a file that the catalogue wants counted. Stops when the file can't be what it should be."""
    names, rows = read_csv(path)
    rule = catalogue.get("rows", {})
    traits = [catalogue["traits"][trait] for question in questions for trait in question["traits"]]
    wanted = {rule["column"]} if "column" in rule else set()
    wanted |= {question[when] for question in questions for when in ("before", "after") if when in question}
    wanted |= {column for trait in traits for column in trait.get("countOf", [trait["column"]] if "column" in trait else [])}
    if missing := sorted(wanted - set(names)):
        raise Stop(f'{path} has no column "{missing[0]}".')
    if others := sorted({row[rule["deskColumn"]] for row in rows} - {code} if rule.get("deskColumn") in names else ()):
        raise Stop(f"{path} has rows of another desk: {shown(others[0])}.")
    return [row for row in rows if "column" not in rule or row[rule["column"]] in rule["keep"]]


def unknown_answers(catalogue, questions, rows):
    """Answers that the catalogue doesn't name, by column. They count as no answer, or as "?" in a trait."""
    known = {}
    for question in questions:
        for column in question["after"], question.get("before"):
            known.setdefault(column, set()).update(question["levels"])
        for trait in (catalogue["traits"][name] for name in question["traits"]):
            if "column" in trait:
                known.setdefault(trait["column"], set()).update(*trait["map"].values())
    for column in filter(None, known):
        given = [row[column] for row in rows if row[column] and row[column] not in catalogue.get("noAnswer", ())]
        strange = [answer for answer in given if answer not in known[column]]
        if strange:
            yield column, strange[0], len(strange), len(given)


# Hiding

def random_numbers(key, how_many):
    """Two random bytes for each number, the low one first: AES-256 in counter mode, started at 0."""
    stream = Cipher(algorithms.AES(key), modes.CTR(bytes(16))).encryptor().update(bytes(2 * how_many))
    return struct.unpack(f"<{how_many}H", stream)


def derive(secret, region, info):
    return HKDF(hashes.SHA256(), 32, region["epoch"].encode(), f"{FORMAT}|{info}".encode()).derive(secret)


def hide(counts, question, region, code, secrets_with):
    """Two desks share the same random numbers. One adds them and the other takes them away."""
    hidden = list(counts)
    for other, secret in secrets_with.items():
        first, second = sorted((code, other))
        key = derive(secret, region, f"hide|{list_hash(region)}|{question}|{first}|{second}")
        way = 1 if code == first else -1
        hidden = [(cell + way * number) % ROUND for cell, number in zip(hidden, random_numbers(key, len(counts)))]
    return struct.pack(f"<{len(hidden)}H", *hidden)


def noise(region, question, how_many, seed):
    """This desk's share of the noise: for each cell the difference of two draws from a Poisson distribution.

    It comes from the seed in the private file, so whoever runs publish twice gets the same noise twice.
    """
    mean = region["noise"] ** 2 / 2 / len(region["desks"])
    stream = Cipher(algorithms.AES(derive(seed, region, f"noise|{list_hash(region)}|{question}")), modes.CTR(bytes(16))).encryptor()

    def draw():
        events, time = -1, 0.0
        while time <= mean:  # the time between two events, one after the other, until the time is up
            events, time = events + 1, time - math.log((int.from_bytes(stream.update(bytes(8)), "big") + 1) / 2**64)
        return events

    return [draw() - draw() if mean else 0 for _ in range(how_many)]


# What a desk does

def write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content if isinstance(content, bytes) else (json.dumps(content, ensure_ascii=False, indent=1) + "\n").encode())
    return sha256(path.read_bytes())


def write_private(path, content):
    """Nobody else on this computer may read it. The old file stays until the new one is complete."""
    new = path.with_name(path.name + ".new")
    with open(os.open(new, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as file:
        file.write(json.dumps(content, ensure_ascii=False, indent=1) + "\n")
    new.replace(path)


def keys(code, name, out):
    out = Path(out)
    if not re.fullmatch("[A-Za-z0-9]+", code):
        raise Stop("A desk's code may only have letters and digits.")
    if (out / "desk.private.json").exists():
        raise Stop(f"{out} has a private key file already. Take a new folder, or the old tables could never be opened again.")
    agree, signing = new_key(), new_key()
    out.mkdir(parents=True, exist_ok=True)
    write_private(out / "desk.private.json", {
        "format": FORMAT, "keep": "Never share this file. Whoever has it can uncover the tables of this desk.",
        "code": code, "name": name, "agree": agree, "sign": signing, "noise": to_text(secrets.token_bytes(32)), "published": {}})
    write(out / "desk.public.json", {"format": FORMAT, "code": code, "name": name, "agree": agree["public"], "sign": signing["public"]})
    print(f"Made the keys of {name} ({code}).\n\n  {out}/desk.private.json   never leaves this desk"
          f"\n  {out}/desk.public.json    goes to whoever makes the region's list")


def publish(private, roster, catalogue, answers, site, list_number=None, statement="", accept_unknown=False):
    mine, region, catalogue = (json.loads(Path(path).read_bytes()) for path in (private, roster, catalogue))
    check_list(region, catalogue)
    code, agree, signing = mine["code"], private_key(mine["agree"]), private_key(mine["sign"])
    me = next((desk for desk in region["desks"] if desk["code"] == code), None)
    if not me or (me["agree"], me["sign"]) != (public_text(agree), public_text(signing)):
        raise Stop(f"The list of desks doesn't have {code} with the keys in {private}.")

    # Which file has which answers: --answers file.csv, or --answers knee=knees.csv if the questions name a joint
    joints = {question.get("joint") for question in catalogue["questions"]}
    files = [(path.partition("=")[::2] if path.partition("=")[0] in joints else (None, path)) for path in answers]
    tables, too_strange = {}, False
    print(f"{shown(me['name'])} ({code}), edition {shown(region['epoch'])}\n\n{'':20}  people   before    after")
    for joint in sorted(joints, key=str):
        questions = [question for question in catalogue["questions"] if question.get("joint") == joint]
        rows = [row for name, path in files if name in (None, joint) for row in rows_to_count(path, catalogue, questions, code)]
        for question in questions:
            answered = [row for row in rows if row[question["after"]] in question["levels"]]
            of_100 = [f"{100 * sum(row[question[when]] in question['counted'] for row in answered) / len(answered):.0f}"
                      if when in question and answered else "" for when in ("before", "after")]
            print(f"  {question['id']:18}{len(answered):8}{of_100[0]:>9}{of_100[1]:>9}")
            counted = [] if is_left_out(question, code) else rows
            tables[question["id"]] = count(catalogue, question, counted)
        for column, example, some, given in unknown_answers(catalogue, questions, rows):
            too_strange |= some > given / 20
            print(f'\n  "{column}": {some} of {given} answers are not in the catalogue, such as "{shown(example)}".')
    if too_strange and not accept_unknown:
        raise Stop("Too many answers are not in the catalogue. They would count as no answer. If that is right, add --accept-unknown.")

    number = list_hash(region)[:40]
    if list_number is None:
        print(f"\nOnly you see these counts. Do they look right? Nothing is written yet.\n\n{shown(region['name'])}: "
              f"{len(region['desks'])} desks, noise of {region['noise']}\n")
        for desk in region["desks"]:
            print(f"  {desk['code']:8} {fingerprint(desk)}  {shown(desk['name'])}")
        return print(f"\nList number: {in_fours(number)}\n\nMake sure that each of them is a real clinic, and read the number to each"
                     " of them yourself. If all have the same, run this again with --list and the number.")
    if re.sub(r"\s", "", list_number).lower() != number:
        raise Stop("That is not the number of this list. Somebody has another list, and must not publish with it.")

    # Two tables behind the same random numbers would show what changed. So the private file remembers the first.
    note = sha256(in_bytes(tables))
    if mine["published"].setdefault(region["epoch"], note) != note:
        raise Stop("This desk has already published other answers in this edition. New answers need a new edition with new keys.")
    write_private(Path(private), mine)

    shared = {desk["code"]: agree.exchange(ec.ECDH(), public_key(desk["agree"])) for desk in region["desks"] if desk is not me}
    folder = Path(site) / code.lower()
    hashes_of = {}
    for question, counts in tables.items():
        blurred = [cell + extra for cell, extra in zip(counts, noise(region, question, len(counts), to_bytes(mine["noise"])))]
        hashes_of[question] = write(folder / "tables" / f"{question}.bin", hide(blurred, question, region, code, shared))
    own = write(folder / "own.json", {"format": FORMAT, "code": code, "epoch": region["epoch"], "figures": None})
    says = {"format": FORMAT, "code": code, "name": me["name"], "statement": statement, "region": region["id"], "epoch": region["epoch"],
            "catalogue": region["catalogue"], "roster": list_hash(region), "noise": region["noise"], "agree": me["agree"],
            "sign": me["sign"], "own": own, "tables": hashes_of}
    write(folder / "desk.json", {**says, "signature": sign(signing, says)})
    print(f"\nWritten to {folder}, all of it safe to publish. Delete {private} once the region has been packed and checked.")


# What anyone can do

def open_region(site):
    """Check a region and add it up. Gives its list of desks, its questions and {question: counts}."""
    def read(name, whose=None):
        try:
            if re.match("https?://", str(site)):
                with urllib.request.urlopen(f"{str(site).rstrip('/')}/{name}") as answer:
                    return answer.read()
            return (Path(site) / name).read_bytes()
        except OSError:
            raise Stop(f"{whose} is missing: there is no {name}. Without all desks nothing cancels." if whose else f"There is no {name} in {site}.")

    region, catalogue = json.loads(read("region.json")), json.loads(read("catalogue.json"))
    check_list(region, catalogue)
    agreed = {"region": region["id"], "roster": list_hash(region)} | {field: region[field] for field in ("format", "epoch", "catalogue", "noise")}
    signed = {}
    for desk in region["desks"]:
        code, name = desk["code"], f"{desk['code'].lower()}/desk.json"
        content = read(name, whose=code)
        says = signed[code] = json.loads(content)
        if not is_signed(says, desk["sign"]):
            raise Stop(f"The signature of {code} is wrong. Somebody else wrote or changed {name}.")
        if any(says[field] != value for field, value in (agreed | {field: desk[field] for field in ("code", "name", "agree", "sign")}).items()):
            raise Stop(f"{code} signed for another list of desks. With another list, nothing cancels.")
        if sha256(content) != desk["sha256"] or sha256(read(f"{code.lower()}/own.json", whose=code)) != says["own"]:
            raise Stop(f"The files of {code} are not the ones that were packed.")

    totals = {}
    for question in catalogue["questions"]:
        name, size = question["id"], len(cells(catalogue, question))
        bundle = read(f"bundles/{name}.bin")
        if len(bundle) != 2 * size * len(region["desks"]):
            raise Stop(f"bundles/{name}.bin doesn't have a table of {size} cells for each of the {len(region['desks'])} desks.")
        tables = [bundle[start:start + 2 * size] for start in range(0, len(bundle), 2 * size)]
        for desk, table in zip(region["desks"], tables):
            if sha256(table) != signed[desk["code"]]["tables"].get(name):
                raise Stop(f'The table of {desk["code"]} for "{name}" is not the one that it signed.')
        sums = [sum(numbers) % ROUND for numbers in zip(*(struct.unpack(f"<{size}H", table) for table in tables))]
        totals[name] = [number - ROUND if number > MOST_PEOPLE else number for number in sums]
        if min(totals[name]) < -12 * region["noise"]:
            raise Stop(f'The sum for "{name}" makes no sense. At least one desk hid its table in another way.')
    return region, catalogue, totals


def show_region(site, to_csv=None):
    region, catalogue, totals = open_region(site)
    print(f"{shown(region['name'])}, edition {shown(region['epoch'])}\n{len(region['desks'])} desks. All signatures are right, "
          f"and all {len(region['desks']) * len(totals)} hidden tables are the ones that were signed.\n")
    lines = []
    for question in catalogue["questions"]:
        named = list(zip(cells(catalogue, question), totals[question["id"]]))
        people, counted = sum(totals[question["id"]]), sum(number for cell, number in named if cell[-1] in question["counted"])
        print(f"  {question['id']:18}{math.floor(100 * counted / people + 0.5) if people > 0 else '?':>4} of 100   {counted} of {people} people")
        lines += [{"question": question["id"], **dict(zip(question["traits"], cell)), "answer": cell[-1], "people": number} for cell, number in named]
    if to_csv:
        with open(to_csv, "w", encoding="utf-8", newline="") as file:
            table = csv.DictWriter(file, ["question", *catalogue["traits"], "answer", "people"])
            table.writeheader()
            table.writerows(lines)
        print(f"\nEvery cell of the totals is in {to_csv}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("keys", help="make a desk's keys: one file to keep, one to share")
    for option in "--code", "--name", "--out":
        make.add_argument(option, required=True)
    hidden = commands.add_parser("publish", help="turn a desk's answers into hidden tables")
    for option in "--private", "--roster", "--catalogue", "--site":
        hidden.add_argument(option, required=True)
    hidden.add_argument("--answers", required=True, action="append", help="the answers as CSV, or knee=knees.csv. Repeat it for several files")
    hidden.add_argument("--list", dest="list_number", help="the list number. Leave it out for a first look")
    hidden.add_argument("--statement", default="", help="who runs this desk and where the answers come from")
    hidden.add_argument("--accept-unknown", action="store_true", help="go on although many answers are not in the catalogue")
    whole = commands.add_parser("open", help="check a region and add it up")
    whole.add_argument("site", help="a folder or a web address")
    whole.add_argument("--csv", dest="to_csv", help="write every cell of the totals to this file")
    options = vars(parser.parse_args())
    try:
        {"keys": keys, "publish": publish, "open": show_region}[options.pop("command")](**options)
    except Stop as reason:
        sys.exit(f"\nStopped. {reason}")


if __name__ == "__main__":
    main()
