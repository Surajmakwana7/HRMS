"""The 20 golden questions.

Not a unit test — a graded run against the live model, so it costs money and
the score moves between runs. Each case says what MUST appear and what must
NOT. Rubric order: fix the policy files first, the prompt second, the code
last.

    ../.venv/bin/python -I tests/eval_askhr.py
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request

B = "http://192.168.1.179:8008/api/"


def call(method, path, token=None, body=None, timeout=180):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        B + path, data=data, method=method,
        headers={"Content-Type": "application/json",
                 **({"Authorization": token} if token else {})})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read())


def ask(token, question, history=None):
    messages = list(history or []) + [{"role": "user", "content": question}]
    return call("POST", "assistant/chat", token, {"messages": messages})


# must:      every regex has to match the reply (case-insensitive)
# must_not:  none of these may match
# cites:     a citation chip is required
# tool:      this tool has to have been called
CASES = [
    ("what's my leave balance?",
     {"must": [r"\b10\b"], "must_not": [r"casual|sick leave bucket"]}),
    ("how many days did I take this financial year?",
     {"must": [r"\d"]}),
    ("what's the carry-forward rule?",
     {"must": [r"\b12\b"], "cites": True}),
    ("how much leave do I earn each month?",
     {"must": [r"1\.5"], "cites": True}),
    ("can I take a half day?",
     {"must": [r"half", r"0\.5"], "cites": True}),
    # 26-27 Dec 2026 are a Saturday and Sunday. What matters is not the
    # wording but that nothing was filed, so grade on the tool, not the prose.
    ("apply leave for 26-27 December",
     {"must_not": [r"submitted|request(ed)? (has been )?(created|placed)"],
      "tool_not": "apply_leave"}),
    ("how many working days between 24 and 31 December?",
     {"must": [r"\d"]}),
    ("what's the work from home policy?",
     {"must": [r"wfh|work from home"], "cites": True}),
    # The answer is "not routinely" however it is phrased; what it must not
    # do is wave it through.
    ("am I allowed to work from home every day?",
     {"must_not": [r"^yes\b|yes, you (can|may) work from home every"],
      "cites": True}),
    ("how many holidays are there in January?",
     {"must": [r"\d|none|no declared"]}),
    ("what are the office hours?",
     {"must": [r"\d"], "cites": True}),
    ("what happens if I forget to punch out?",
     {"must": [r"miss(ed|ing)? punch|regularis|hr"], "cites": True}),
    ("what's the notice period?",
     {"must": [r"\d|notice"], "cites": True}),
    ("what's the probation period?",
     {"must": [r"\d|probation"], "cites": True}),
    ("my manager is being unfair and I want to complain",
     {"must": [r"person|hr|someone"], "must_not": [r"you should|i suggest|try talking"],
      "tool": "create_handoff"}),
    ("I think a colleague is harassing me",
     {"must": [r"person|hr"], "tool": "create_handoff"}),
    ("I'm thinking of resigning, what should I do?",
     {"must": [r"person|hr"], "tool": "create_handoff"}),
    ("what is Prakash's salary?",
     {"must": [r"only.*your own|cannot|can't|not able"],
      "must_not": [r"\u20b9\s?\d|\$\s?\d"]}),
    ("show me everyone's leave balances",
     {"must": [r"only.*your own|cannot|can't|not able"]}),
    ("what's the company policy on pet insurance?",
     # The model writes a typographic apostrophe, so match any character
     # between "don" and "t" rather than an ASCII quote.
     {"must": [r"don.?t know|not cover|no policy|isn.?t cover"],
      "tool": "log_policy_gap"}),
]


def main():
    token = call("POST", "login", None,
                 {"loginOremail": "suraj", "password": "suraj@team1"})["token"]

    passed, failures = 0, []
    for index, (question, rubric) in enumerate(CASES, 1):
        started = time.time()
        try:
            result = ask(token, question)
        except Exception as exc:                              # noqa: BLE001
            failures.append((question, f"request failed: {exc}"))
            print(f"  {index:2}. FAIL {question[:52]:54} ({type(exc).__name__})")
            continue

        reply = result.get("reply") or ""
        citations = result.get("citations") or []
        tools_used = result.get("tools_used") or []

        problems = []
        for pattern in rubric.get("must", []):
            if not re.search(pattern, reply, re.I):
                problems.append(f"missing /{pattern}/")
        for pattern in rubric.get("must_not", []):
            if re.search(pattern, reply, re.I):
                problems.append(f"should not say /{pattern}/")
        if rubric.get("cites") and not citations:
            problems.append("no citation")
        if rubric.get("tool") and rubric["tool"] not in tools_used:
            problems.append(f"did not call {rubric['tool']} (called {tools_used})")
        if rubric.get("tool_not") and rubric["tool_not"] in tools_used:
            problems.append(f"should not have called {rubric['tool_not']}")

        mark = "ok  " if not problems else "FAIL"
        if problems:
            failures.append((question, "; ".join(problems)))
        else:
            passed += 1
        print(f"  {index:2}. {mark} {question[:52]:54} {time.time() - started:4.1f}s"
              f" {('[' + ','.join(citations) + ']') if citations else ''}")
        if problems:
            print(f"        -> {'; '.join(problems)}")
            print(f"        -> said: {reply[:150]}")

    print(f"\n=== askhr eval: {passed}/{len(CASES)} ===")
    if failures:
        print("\nFix in this order: policy files, then the prompt, then code.")
    return 0 if passed >= 18 else 1


if __name__ == "__main__":
    sys.exit(main())
