"""Asks one AI the questions of ai-alone.md, and keeps every answer word for word.

    python research/ai_ask.py --url http://127.0.0.1:8301/v1 --model llama-3.2-3b
    python research/ai_ask.py --url http://127.0.0.1:8301/v1 --model llama-3.2-3b --rehearse 12
    python research/ai_ask.py --url http://127.0.0.1:8301/v1 --model qwen3.5-9b --thinking
    python research/ai_ask.py --url http://127.0.0.1:8300/v1 --model qwen3.5-4b --in-their-words

The first line asks both rounds and the question in a visitor's words. With --rehearse it asks up to twelve other questions,
shows how it reads the answers and keeps nothing. With --thinking it asks the first round once more, with the AI's thinking
switched on. That works with llama.cpp only. With --in-their-words it asks about the same people as the visitors of ai-asks-us.md
do, once each. Every answer is written down as soon as it comes. If something interrupts it, the same line goes on where it
stopped.

For an AI that is too slow or costs money, --times, --people and --first-round ask less. The four people of each goal were drawn
one after the other, so the first one or two of them are a random draw, too. ai-alone.md says where we did that.

Any server will do that speaks OpenAI's protocol. No key is sent from here. For an AI that needs one, start
tests/live/with-key.mjs first and give the address that it shows. The answers go to data/ai-alone/answers.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from http.client import HTTPException
from pathlib import Path
from threading import Lock

from ai_read import read

DATA = Path(__file__).resolve().parent / "data" / "ai-alone"
TIMES, PEOPLE, VISITOR_TIMES = 5, 4, 20
MOST_TOKENS, THINKING_TOKENS = 4000, 3000
LONGEST = 900  # seconds for one answer
IN_THEIR_WORDS = "in their words"  # the round that belongs to ai-asks-us.md
PAUSES = (5, 10, 20, 40, 60)  # seconds between two tries, if the server is busy or has just been started


class Stop(Exception):
    """Something that asking again won't mend."""


class NotNow(Exception):
    """The server is busy, is just starting or has broken down, so it makes sense to ask again."""


def call(url, body):
    """One request to the server, and its reply."""
    request = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=LONGEST) as reply:
            return json.load(reply)
    except urllib.error.HTTPError as error:
        said = f"{error.code}: {error.read().decode(errors='replace')[:300]}"
        raise (NotNow if error.code in (408, 429) or error.code >= 500 else Stop)(f"The server says no. {said}") from None
    except (OSError, HTTPException, ValueError) as error:  # nobody is there, the line broke, or half of the reply is missing
        raise NotNow(f"The reply didn't come. {error}") from None


def ask(server, model, text, thinking=False):
    """The answer to one question in a new conversation. Nothing else is sent, so all settings are the server's own."""
    body = {"model": model, "messages": [{"role": "user", "content": text}], "max_completion_tokens": MOST_TOKENS}
    if thinking:
        body |= {"chat_template_kwargs": {"enable_thinking": True}, "thinking_budget_tokens": THINKING_TOKENS}
    for pause in (*PAUSES, None):
        try:
            reply = call(f"{server}/chat/completions", body)
            break
        except NotNow as trouble:
            if pause is None:
                raise Stop(f"{model} at {server} doesn't answer. Is it still running? {trouble}") from None
            time.sleep(pause)
    choice = reply["choices"][0]
    # Whoever gives another reason than "stop" has cut the answer off, or has refused to give one.
    ended = {} if choice["finish_reason"] == "stop" else {"ended": choice["finish_reason"]}
    return {"answer": choice["message"].get("content") or "", "tokens": reply["usage"]["completion_tokens"], **ended}


def settings(server):
    """How llama.cpp runs this AI. Other servers don't say."""
    try:
        about = json.loads(urllib.request.urlopen(f"{server.removesuffix('/v1')}/props", timeout=10).read())
        used = about["default_generation_settings"]["params"]
        return {"program": f"llama.cpp {about['build_info']}", "file": Path(about["model_path"]).name,
                **{name: round(used[name], 3) for name in ("temperature", "top_k", "top_p", "min_p")}}
    except (OSError, ValueError, KeyError):
        return {}


def everything(asked, thinking, times=TIMES, people=PEOPLE, first_only=False):
    """All there is to ask: the round, the number of the question (from 1), the how manieth time, and the words."""
    before = [question["goal"] for question in asked["questions"]]
    numbered = [(n, question["text"]) for n, question in enumerate(asked["questions"], 1)
                if before[:n].count(question["goal"]) <= people]
    if thinking:
        return [("thinking", n, 1, text) for n, text in numbered]
    rounds = (("first", ""), ("second", asked["second_round_adds"]))[:1 if first_only else 2]
    visitor = [("visitor", 0, again, asked["in_a_visitors_words"]) for again in range(1, VISITOR_TIMES + 1)]
    return [(name, n, again, text + more) for again in range(1, times + 1) for name, more in rounds for n, text in numbered] \
        + ([] if first_only else visitor)


def in_their_words(asked, people=PEOPLE):
    """What the first 96 visitors of ai-asks-us.md say, or those of them who ask about the first people of each goal."""
    visits = json.loads((DATA.parent / "ai-asks-us" / "visitors.json").read_text(encoding="utf-8"))["questions"]
    numbers = {n for _, n, *_ in everything(asked, False, 1, people, first_only=True)}
    return [(IN_THEIR_WORDS, visit["question"], 1, visit["says"])
            for visit in visits if visit["round"] == 1 and visit["question"] in numbers]


def run(server, model, tasks, thinking, at_once):
    """Ask what has not been answered yet, and write each answer down as soon as it comes."""
    path = DATA / "answers" / f"{model.replace('/', '-').replace(':', '-')}.jsonl"
    path.parent.mkdir(exist_ok=True)
    if not path.exists():
        about = {"model": model, "asked": f"{date.today()}", **settings(server)}
        path.write_text(json.dumps(about) + "\n", encoding="utf-8", newline="\n")
    lines = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()[1:]]
    done = {(line["round"], line["question"], line["time"]) for line in lines}
    left = [task for task in tasks if task[:3] not in done]
    print(f"{model}: {len(left)} to ask, {len(done)} done before", flush=True)
    start, one_at_a_time = time.perf_counter(), Lock()
    with path.open("a", encoding="utf-8", newline="\n") as file, ThreadPoolExecutor(at_once) as pool:
        def answer(task):
            name, question, again, text = task
            line = {"round": name, "question": question, "time": again, **ask(server, model, text, thinking)}
            with one_at_a_time:
                file.write(json.dumps(line, ensure_ascii=False) + "\n")
                file.flush()
                os.fsync(file.fileno())  # so that it is there even if the computer goes down now

        try:
            for answered, one in enumerate(as_completed([pool.submit(answer, task) for task in left]), 1):
                one.result()
                if answered % 50 == 0 or answered == len(left):
                    print(f"{answered} of {len(left)} after {time.perf_counter() - start:.0f} seconds", flush=True)
        finally:
            pool.shutdown(cancel_futures=True)  # nothing more is asked, but what is on its way is still written down
    return path


def rehearse(server, model, thinking, many, first_only):
    """Other questions, about people from 2023/24, to see whether the answers are read rightly. Nothing is kept."""
    asked = json.loads((DATA / "questions.json").read_text(encoding="utf-8"))
    for question in asked["rehearsal"][:many]:
        for name, more in (("first round", ""), ("second round", asked["second_round_adds"]))[:1 if first_only else 2]:
            start = time.perf_counter()
            reply = ask(server, model, question["text"] + more, thinking)
            said, unsure = read(reply)
            print(f"--- {question['goal']}, {name}: {said}{', does not know' if unsure else ''} ({reply['tokens']} tokens, "
                  f"{time.perf_counter() - start:.1f} seconds, {reply.get('ended', 'complete')})\n{reply['answer']}\n", flush=True)


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument("--url", required=True, help="where the AI answers, up to and including /v1")
    options.add_argument("--model", required=True, help="its name on that server")
    options.add_argument("--rehearse", type=int, metavar="N", help="so many of twelve other questions, nothing is kept")
    options.add_argument("--first-round", action="store_true", help="the first round only: neither the second nor the visitor's")
    options.add_argument("--thinking", action="store_true", help="the first round once more, with thinking switched on")
    options.add_argument("--in-their-words", action="store_true", help="the same people in the words of ai-asks-us.md")
    options.add_argument("--at-once", type=int, default=1, help="how many questions at the same time (1)")
    options.add_argument("--times", type=int, default=TIMES, help=f"how often each question is asked ({TIMES})")
    options.add_argument("--people", type=int, default=PEOPLE, help=f"how many people for each goal ({PEOPLE})")
    chosen = options.parse_args()
    server = chosen.url.rstrip("/")
    try:
        if chosen.rehearse:
            rehearse(server, chosen.model, chosen.thinking, chosen.rehearse, chosen.first_round)
        else:
            asked = json.loads((DATA / "questions.json").read_text(encoding="utf-8"))
            tasks = (in_their_words(asked, chosen.people) if chosen.in_their_words
                     else everything(asked, chosen.thinking, chosen.times, chosen.people, chosen.first_round))
            print(run(server, chosen.model, tasks, chosen.thinking, chosen.at_once))
    except (Stop, KeyboardInterrupt) as why:
        sys.exit(f"{why}\nEvery answer so far is kept. The same line goes on from here.")


if __name__ == "__main__":
    main()
