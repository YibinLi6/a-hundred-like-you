#!/usr/bin/env python3
"""A hospital desk in Python. It does for one hospital what `node desk.mjs` does, and it opens a region.

  python desk.py keys --code NORTH --name "North Eye Clinic" --out north
  python desk.py publish --private north/desk.private.json --roster roster.json --catalogue catalogue.json
                         --answers answers.csv --site site      a first look, nothing is written
  python desk.py publish ... --list "8473 2c19 ..."             writes site/north
  python desk.py open site --csv totals.csv                     a folder or a web address

Python 3.10 or later, and one package: pip install cryptography

../PROTOCOL.md describes every file, byte by byte. This program was written from our documents and from the
files that the JavaScript in ../lib writes, but without opening that code. So each can check the other.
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
import urllib.request
from collections import Counter
from itertools import product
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


class Stop(Exception):
    """Something doesn't fit. The message says what, in words for people."""


def need(holds, otherwise):
    if not holds:
        raise Stop(otherwise)


# Files, texts and bytes

def read(place, name=""):
    """A file from a folder or from a web address."""
    try:
        if re.match("https?://", str(place)):
            with urllib.request.urlopen(f"{place.rstrip('/')}/{name}", timeout=60) as answer:
                return answer.read()
        return Path(place, name).read_bytes()
    except OSError:
        raise Stop(f"There is no {name} in {place}." if name else f"There is no file {place}.") from None


def read_json(place, name=""):
    try:
        return json.loads(read(place, name))
    except ValueError:
        raise Stop(f"{name or place} is not valid JSON. It may be cut short, or not the file you meant.") from None


def write(path, content, mode=0o644):
    """Writes a file and gives its hash. An old one stays until the new one is complete."""
    if not isinstance(content, bytes):
        content = (json.dumps(content, ensure_ascii=False, indent=1) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    new = path.with_name(path.name + ".new")
    with open(os.open(new, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, mode), "wb") as file:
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
    return json.dumps(in_order(value), ensure_ascii=False, separators=(",", ":")).encode("utf-8", "backslashreplace")


def sha256(content):
    return hashlib.sha256(content).hexdigest()


def to_text(content):
    return base64.urlsafe_b64encode(content).rstrip(b"=").decode()


def to_bytes(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def in_fours(digits):
    return " ".join(re.findall("....", digits))


def shown(text):
    """A text from somebody else's file, without the signs that could wipe lines off the screen."""
    return "".join(sign if sign.isprintable() else " " for sign in str(text))


# Keys and signatures, all on the curve P-256

def make_key():
    key = ec.generate_private_key(ec.SECP256R1())
    return {"public": public_text(key), "private": to_text(key.private_bytes(Encoding.DER, PrivateFormat.PKCS8, NoEncryption()))}


def private_key(pair):
    return load_der_private_key(to_bytes(pair["private"]), None)


def public_text(key):
    return to_text(key.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint))


def public_key(text):
    return ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), to_bytes(text))


def fingerprint(desk):
    """Short enough to read out, so that a desk can tell others which keys are its own."""
    return in_fours(sha256(f"{desk['agree']}.{desk['sign']}".encode())[:20])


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


def is_code(code):
    """A code becomes the name of a folder, next to one called bundles."""
    return re.fullmatch("[A-Za-z0-9-]{1,40}", code) and code.lower() != "bundles"


def is_left_out(question, code):
    return code.startswith(tuple(question.get("leaveOut") or ()))


def cells(catalogue, question):
    """The cells of a table in their order: a group for each trait, then the answer. The last one changes fastest."""
    return list(product(*(catalogue["traits"][trait]["bins"] for trait in question["traits"]), question["levels"]))


def check_list(region, catalogue):
    """Both files come from somebody else, so look at them before anything in them is used."""
    codes, questions, left_out = [desk["code"] for desk in region["desks"]], catalogue["questions"], {}
    need(region["format"] == FORMAT, f"The list of desks is not in the format {FORMAT}.")
    need(len(codes) >= 3, "A region needs at least 3 desks. With two, each could work out the other's table.")
    need(all(map(is_code, codes)), "A desk's code can only be up to 40 letters, digits and hyphens, and not bundles.")
    for field in "code", "name", "agree", "sign":
        need(len({desk[field].lower() for desk in region["desks"]}) == len(codes), f"Two desks have the same {field}.")
    need(type(region["noise"]) in (int, float) and 0 <= region["noise"] <= 100, "Noise is a number from 0 to 100.")
    need(sha256(compact(catalogue)) == region["catalogue"], "These are not the questions that the list was made for.")
    need(len({question["id"] for question in questions}) == len(questions), "Two questions have the same id.")
    for question in questions:
        need(re.fullmatch("[a-z0-9-]{1,60}", question["id"]), "A question's id is small letters, digits and hyphens.")
        groups = math.prod(len(catalogue["traits"][trait]["bins"]) for trait in question["traits"])
        need(groups * len(question["levels"]) <= 20_000, f"The table of {question['id']} has more than 20,000 cells.")
        # Take two totals of the same answers. If one leaves out a desk more, what is between them is that desk's table.
        out = [code for code in codes if is_left_out(question, code)]
        same = left_out.setdefault((question.get("joint"), question["after"]), out)
        need(len(codes) - len(out) >= 3 and same == out, f"{question['id']} leaves out desks so that one could be uncovered.")


# Counting

class Row(dict):
    def __missing__(self, column):
        raise Stop(f'The file with the answers has no column "{column}".')


def read_csv(name, content):
    text = content.decode("utf-8-sig")
    need(text.strip(), f"{name} is empty.")
    first = text.strip().splitlines()[0]
    separator = max(",;\t", key=lambda sign: len(next(csv.reader([first], delimiter=sign))))
    columns, *lines = (line for line in csv.reader(io.StringIO(text, newline=""), delimiter=separator, strict=True) if line)
    columns = [column.strip() for column in columns]
    need(len(set(columns)) == len(columns), f"{name} has two columns with the same name.")
    need(all(len(line) == len(columns) for line in lines), f"In {name}, a line has more or fewer values than the first one.")
    return [Row(zip(columns, line)) for line in lines]


def read_answers(files, catalogue, code):
    """The rows that count, by joint. A file is given as file.csv, or as knee=file.csv if the questions name a joint."""
    rows, rule, seen = {question.get("joint"): [] for question in catalogue["questions"]}, catalogue.get("rows", {}), []
    for file in files:
        joint, _, name = (None, None, file) if None in rows else file.partition("=")
        need(joint in rows, f"Say what is in {file}, such as --answers {next(iter(rows))}={file}")
        content = read(name)
        need((joint, content) not in seen, f"{name} is there twice. Everybody in it would count twice.")
        seen.append((joint, content))
        for row in read_csv(name, content):
            need(row.get(rule.get("deskColumn"), code) == code, f"{name} has rows of another desk than {code}.")
            if "column" not in rule or row[rule["column"]] in rule["keep"]:
                rows[joint].append(row)
    return rows


def group_of(row, trait, question):
    """The group in which a trait puts somebody."""
    if "countOf" in trait:
        yes = sum(row[column] == trait["equals"] for column in trait["countOf"])
        return next(group for group in trait["bins"] if group == str(yes) or group[-1] == "+" and yes >= int(group[:-1]))
    if "column" in trait:
        return next((group for group, answers in trait["map"].items() if row[trait["column"]] in answers), "?")
    return row[question["before"]] if row[question["before"]] in trait["bins"] else "?"


def count(rows, question, catalogue):
    """The table of a question, one number for each cell."""
    traits = [catalogue["traits"][trait] for trait in question["traits"]]
    people = Counter((*(group_of(row, trait, question) for trait in traits), row[question["after"]]) for row in rows)
    return [people[cell] for cell in cells(catalogue, question)]


def strange_answers(rows, question, catalogue):
    """Answers that the catalogue doesn't name count as none. Gives an example for each column, how many, and of how many."""
    named = {question["after"]: question["levels"], question.get("before"): question["levels"]}
    named |= {trait["column"]: sum(trait["map"].values(), []) for trait in map(catalogue["traits"].get, question["traits"])
              if "column" in trait}
    for column, answers in named.items():
        given = [row[column] for row in rows if column and row[column] not in ("", *catalogue.get("noAnswer", ()))]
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
        some = rows[question.get("joint")]
        answered = [row for row in some if row[question["after"]] in question["levels"]]
        before, after = (of_100(sum(row[column] in question["counted"] for row in answered), len(answered)) if column else ""
                         for column in (question.get("before"), question["after"]))
        print(f"  {question['id']:24}{len(answered):8}{before:>9}{after:>9}"
              f"{'   the catalogue leaves this desk out' if is_left_out(question, code) else ''}")
        strange.update(strange_answers(some, question, catalogue))
    for column, (example, how_many, given) in strange.items():
        print(f'\n  "{column}": {how_many} of {given} answers are not in the catalogue, such as "{shown(example)}".')
    return all(how_many <= given / 20 for _, how_many, given in strange.values())


# Hiding

def random_bytes(secret, region, purpose):
    """As many as you ask for, always the same for the same secret: HKDF, then AES-256 in counter mode from 0."""
    key = HKDF(SHA256(), 32, region["epoch"].encode(), f"{FORMAT}|{purpose}".encode()).derive(secret)
    stream = Cipher(algorithms.AES(key), modes.CTR(bytes(16))).encryptor()
    return lambda how_many: stream.update(bytes(how_many))


def hide(counts, question, region, code, secrets):
    """Two desks share the same random numbers. The one whose code sorts first adds them, the other takes them away."""
    for other, secret in secrets.items():
        first, second = sorted((code, other))
        numbers = random_bytes(secret, region, f"hide|{list_hash(region)}|{question}|{first}|{second}")(2 * len(counts))
        way = 1 if code == first else -1
        counts = [(cell + way * number) % ROUND for cell, number in zip(counts, struct.unpack(f"<{len(counts)}H", numbers))]
    return struct.pack(f"<{len(counts)}H", *counts)


def noise(how_many, question, region, seed):
    """This desk's share of the noise: for each cell, the difference of two draws from a Poisson distribution.

    It comes out of the seed in the private file. So whoever publishes twice adds the same noise twice.
    """
    mean = region["noise"] ** 2 / 2 / len(region["desks"])
    numbers = random_bytes(seed, region, f"noise|{list_hash(region)}|{question}")

    def draw():
        """How often something happens in a while, if it happens `mean` times on average."""
        times, passed = -1, 0.0
        while passed <= mean:
            times, passed = times + 1, passed - math.log((int.from_bytes(numbers(8), "big") + 1) / 2**64)
        return times

    return [draw() - draw() if mean else 0 for _ in range(how_many)]


# What a desk does

def keys(code, name, out):
    private, public, agree, signing = Path(out, "desk.private.json"), Path(out, "desk.public.json"), make_key(), make_key()
    need(is_code(code), "A desk's code can only be up to 40 letters, digits and hyphens, and not bundles.")
    need(not private.exists(), f"{private} is there already. Every edition gets new keys in a new folder.")
    write(private, {
        "format": FORMAT, "keep": "Never share this file. Whoever has it can uncover the tables of this desk.",
        "code": code, "name": name, "agree": agree, "sign": signing, "noise": to_text(os.urandom(32)), "published": {}}, 0o600)
    shared = {"format": FORMAT, "code": code, "name": name, "agree": agree["public"], "sign": signing["public"]}
    write(public, shared)
    print(f"Made the keys of {name} ({code}). Fingerprint: {fingerprint(shared)}\n\n"
          f"  {private}   never leaves this desk\n  {public}    goes to whoever makes the region's list")


def publish(private, roster, catalogue, answers, site, list_number, statement, accept_unknown):
    mine, region, catalogue = map(read_json, (private, roster, catalogue))
    check_list(region, catalogue)
    code, agree, signing = mine["code"], private_key(mine["agree"]), private_key(mine["sign"])
    me = next((desk for desk in region["desks"] if desk["code"] == code), {})
    need((me.get("agree"), me.get("sign")) == (public_text(agree), public_text(signing)),
         f"The list of desks doesn't have {code} with the keys in {private}.")
    print(f"{shown(me['name'])} ({code}), edition {shown(region['epoch'])}\n")
    rows = read_answers(answers, catalogue, code)
    need(show_counts(rows, catalogue, code) or accept_unknown,
         "Too many answers are not in the catalogue, and count as none. Every letter has to be the same, also capitals"
         " and spaces.\nIf everything is as it should be, run this again with --accept-unknown")

    number = list_hash(region)[:40]
    if not list_number:
        print(f"\n{shown(region['name'])}: {len(region['desks'])} desks, noise of {region['noise']}\n")
        for desk in region["desks"]:
            print(f"  {desk['code']:8} {fingerprint(desk)}  {shown(desk['name'])}")
        print(f"\nList number: {in_fours(number)}\n\nNothing is written yet. Only you see the counts above. Do they look right? Once they are hidden,"
              "\nnobody can notice a mistake. Make sure that every name is a real clinic, and compare the number with"
              "\neach of them yourself. If all have the same one, run this again with --list and the number.")
        return 1
    need("".join(list_number.lower().split()) == number, "This list has another number. Don't publish with it.")

    tables = {question["id"]: count([] if is_left_out(question, code) else rows[question.get("joint")], question, catalogue)
              for question in catalogue["questions"]}
    need(max(map(max, tables.values())) <= 32_767, "More than 32,767 people in one cell are too many.")
    # Two tables behind the same random numbers would show what changed. So the private file remembers what was published.
    published = {region["epoch"]: sha256(compact(tables))}
    need(mine["published"] in ({}, published), "This key file has published before: other answers, another edition, or with the "
         "program in JavaScript.\nEvery edition needs new keys.")
    write(Path(private), {**mine, "published": published}, 0o600)

    folder, secrets = Path(site, code.lower()), {
        desk["code"]: agree.exchange(ec.ECDH(), public_key(desk["agree"])) for desk in region["desks"] if desk is not me}
    for name, counts in tables.items():
        blurred = map(sum, zip(counts, noise(len(counts), name, region, to_bytes(mine["noise"]))))
        tables[name] = write(folder / "tables" / f"{name}.bin", hide(list(blurred), name, region, code, secrets))
    own = write(folder / "own.json", {"format": FORMAT, "code": code, "epoch": region["epoch"], "figures": None})
    says = {"format": FORMAT, "code": code, "name": me["name"],
            "statement": statement or f"{me['name']} counted its own answers and published this desk.",
            "region": region["id"], "epoch": region["epoch"], "catalogue": region["catalogue"], "roster": list_hash(region),
            "noise": region["noise"], "agree": me["agree"], "sign": me["sign"], "own": own, "tables": tables}
    write(folder / "desk.json", {**says, "signature": sign(signing, says)})
    print(f"\nWritten to {folder}, all of it safe to publish. Delete {private}\nonce the region has been packed and checked.")


# What anybody can do

def open_region(site):
    """Checks a region and adds it up. Gives its list of desks, its questions, and {question: counts}."""
    region, catalogue, signed, totals = read_json(site, "region.json"), read_json(site, "catalogue.json"), {}, {}
    check_list(region, catalogue)
    agreed = {**{field: region[field] for field in ("format", "epoch", "catalogue", "noise")},
              "region": region["id"], "roster": list_hash(region)}
    for desk in region["desks"]:
        code, folder = desk["code"], desk["code"].lower()
        try:
            says = signed[code] = read_json(site, f"{folder}/desk.json")
        except Stop as reason:
            raise Stop(f"The desk of {code} is missing, and without it nothing cancels. {reason}") from None
        need(is_signed(says, desk["sign"]), f"The signature of {code} is wrong. Somebody else wrote or changed its desk.json.")
        need(all(says[field] == value for field, value in agreed.items()),
             f"{code} signed for another list of desks. Then nothing cancels.")
        need(sha256(read(site, f"{folder}/desk.json")) == desk["sha256"] and sha256(read(site, f"{folder}/own.json")) == says["own"],
             f"The files of {code} are not the ones that were packed.")
    for question in catalogue["questions"]:
        name, size = question["id"], len(cells(catalogue, question))
        bundle, total = read(site, f"bundles/{name}.bin"), [0] * size
        need(len(bundle) == 2 * size * len(signed), f"bundles/{name}.bin has the wrong length for {len(signed)} desks.")
        for place, (code, says) in enumerate(signed.items()):
            table = bundle[2 * size * place:2 * size * (place + 1)]
            need(sha256(table) == says["tables"][name], f"The table of {code} for {name} is not the one that it signed.")
            total = [(sum_ + cell) % ROUND for sum_, cell in zip(total, struct.unpack(f"<{size}H", table))]
        totals[name] = [cell - ROUND if cell > MOST_PEOPLE else cell for cell in total]
        need(min(totals[name]) >= -12 * region["noise"],
             f"The sum for {name} makes no sense. At least one desk has hidden its table in another way.")
    return region, catalogue, totals


def show_region(site, to_csv):
    region, catalogue, totals = open_region(site)
    print(f"{shown(region['name'])}, edition {shown(region['epoch'])}\n{len(region['desks'])} desks. All signatures are right, and all "
          f"{len(region['desks']) * len(totals)} hidden tables are the ones that were signed.\n")
    lines = []
    for question in catalogue["questions"]:
        total = dict(zip(cells(catalogue, question), totals[question["id"]]))
        people, counted = sum(total.values()), sum(total[cell] for cell in total if cell[-1] in question["counted"])
        print(f"  {question['id']:24}{of_100(counted, people):>4} of 100   {counted} of {people} people")
        lines += [{"question": question["id"], **dict(zip(question["traits"], cell)), "answer": cell[-1], "people": total[cell]}
                  for cell in total]
    if to_csv:
        with open(to_csv, "w", encoding="utf-8", newline="") as file:
            table = csv.DictWriter(file, ["question", *catalogue["traits"], "answer", "people"])
            table.writeheader()
            table.writerows(lines)
        print(f"\nEvery cell of the totals is in {to_csv}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(metavar="keys, publish or open", required=True)
    for run, name, needed in ((keys, "keys", ("--code", "--name", "--out")),
                              (publish, "publish", ("--private", "--roster", "--catalogue", "--site")),
                              (show_region, "open", ("site",))):
        command = commands.add_parser(name)
        command.set_defaults(run=run)
        for option in needed:
            command.add_argument(option, **({"required": True} if option.startswith("--") else {}))
        if run is publish:
            command.add_argument("--answers", required=True, action="append", help="once for each CSV file")
            command.add_argument("--list", dest="list_number", help="the list number. Leave it out for a first look")
            command.add_argument("--statement", help="who runs this desk, and where the answers come from")
            command.add_argument("--accept-unknown", action="store_true", help="go on with answers not in the catalogue")
        if run is show_region:
            command.add_argument("--csv", dest="to_csv", help="write every cell of the totals to this file")
    options = vars(parser.parse_args())
    try:
        sys.exit(options.pop("run")(**options))
    except Stop as reason:
        sys.exit(f"\nStopped. {reason}")
    except (ValueError, KeyError, TypeError, AttributeError, csv.Error) as fault:
        sys.exit(f"\nStopped. One of the files is not what ../PROTOCOL.md describes: {fault!r}")


if __name__ == "__main__":
    main()
