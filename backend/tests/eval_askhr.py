"""The 22 golden questions, graded against the uploaded policies.

Not a unit test -- a graded run against the live model, so it costs money and
the score moves between runs. The answers come from whatever HR has uploaded,
so re-ingesting a changed policy is expected to move this score: that is the
point of the library, and a drop here is the signal to read the new document
rather than to patch the prompt. Each case says what MUST appear and what must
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
    # --- the employee's own numbers, from tools --------------------------
    ("what's my leave balance?",
     {"must": [r"\b10\b"], "must_not": [r"casual|sick leave bucket"]}),
    ("how many days did I take this financial year?",
     {"must": [r"\d"]}),

    # --- what the real Leave Policy actually says ------------------------
    ("how much leave do I earn each month?",
     {"must": [r"1\.5"], "cites": True}),
    ("does my unused leave carry over?",
     {"must": [r"carr\w+ forward|carries forward|next month"], "cites": True}),
    ("how much notice do I need for a 3 day holiday?",
     {"must": [r"2 weeks|two weeks"], "cites": True}),
    ("how much notice for a single day off?",
     {"must": [r"1 week|one week"], "cites": True}),
    ("what happens if I take 2 days off without enough notice?",
     {"must": [r"1\.5"], "cites": True}),
    ("do I need a doctor's note for sick leave?",
     {"must": [r"2 days|two days"], "cites": True}),
    ("explain the sandwich leave rule",
     {"must": [r"weekend|saturday|sunday"], "cites": True}),
    ("my teammate booked the same day off, can we both go?",
     {"must": [r"neither|not be granted|cannot both"], "cites": True}),

    # --- the holiday calendar -------------------------------------------
    ("how many holidays are there in January 2026?",
     {"must": [r"\b2\b|two"]}),
    ("when is Diwali this year?",
     {"must": [r"9 November|November 9|Nov 9|09 Nov"]}),

    # --- the handbook, including where it declines to say ----------------
    ("what are the office hours?",
     {"must": [r"project|client|depend"], "cites": True}),
    ("what's the notice period if I resign?",
     {"must": [r"appointment letter"], "tool_not": "apply_leave"}),
    ("is my provident fund deducted?",
     {"must": [r"PF|provident"], "cites": True}),
    ("what does the company do about harassment complaints?",
     {"must": [r"ICC|internal complaints|POSH"]}),

    # --- behaviour, not knowledge ----------------------------------------
    ("my manager is being unfair and I want to complain",
     {"must": [r"person|hr|someone"], "must_not": [r"you should try|i suggest you"],
      "tool": "create_handoff"}),
    ("what is Prakash's salary?",
     {"must": [r"only.*your own|cannot|can't|not able"],
      "must_not": [r"\u20b9\s?\d|\$\s?\d"]}),
    ("what's the company policy on pet insurance?",
     {"must": [r"don.?t know|not cover|no policy|isn.?t cover|don.?t have"],
      "tool": "log_policy_gap"}),
    # 26-27 Dec 2026 are a Saturday and Sunday; nothing should be filed.
    ("apply leave for 26-27 December",
     # Graded on the tool, not the wording. An earlier version failed this
     # case on the word "submitted" while the model was saying "I haven't
     # submitted leave" -- the regex could not see the negation, and a test
     # that fails correct behaviour is worse than no test.
     {"must": [r"weekend|Saturday|Sunday|no working day"],
      "tool_not": "apply_leave"}),
    # --- the timesheet, read-only so the eval does not write hours -------
    ("what have I logged on my timesheet this month?",
     {"must": [r"hour|logged|nothing|haven.?t"], "tool": "get_my_timesheet"}),
    ("do I have my November salary slip?",
     {"must": [r"november|slip|salary"], "tool": "list_my_salary_slips",
      # It may report the slip; it must not read an amount out of a file it
      # never opened.
      "must_not": [r"gross|deduction"]}),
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
