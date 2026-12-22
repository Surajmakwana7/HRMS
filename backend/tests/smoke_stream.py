"""The streaming turn: does it report as it goes, or all at the end?

The whole point of the plan checklist is that events arrive while the work
happens. A stream that buffers and flushes at the end would look identical
in a screenshot and be useless, so the timing is asserted, not just the
content.
"""
import json
import time
import urllib.request

B = "http://192.168.1.179:8008/api/"
ok_n = fail_n = 0


def check(label, condition, extra=""):
    global ok_n, fail_n
    if condition:
        ok_n += 1
        print(f"  ok   {label}")
    else:
        fail_n += 1
        print(f"  FAIL {label}  {extra}")


def login():
    request = urllib.request.Request(
        B + "login", method="POST",
        data=json.dumps({"loginOremail": "suraj", "password": "suraj@team1"}).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read())["token"]


def stream(token, question):
    """Return [(seconds_since_start, event)]."""
    request = urllib.request.Request(
        B + "assistant/chat/stream", method="POST",
        data=json.dumps({"messages": [{"role": "user", "content": question}]}).encode(),
        headers={"Content-Type": "application/json", "Authorization": token,
                 "Accept": "text/event-stream"})
    started = time.time()
    seen = []
    with urllib.request.urlopen(request, timeout=180) as response:
        content_type = response.headers.get("Content-Type", "")
        for raw in response:
            line = raw.decode().strip()
            if line.startswith("data: "):
                seen.append((time.time() - started, json.loads(line[6:])))
    return content_type, seen


token = login()
content_type, events = stream(
    token, "check my leave balance and how many holidays are in January")

check("served as an event stream", "text/event-stream" in content_type, content_type)

kinds = [event["type"] for _, event in events]
check("a plan arrives before the answer",
      "plan" in kinds and kinds.index("plan") < kinds.index("done"), kinds)
check("steps are reported", kinds.count("step") >= 2, kinds)
check("exactly one done event", kinds.count("done") == 1, kinds)

plan = next(event for _, event in events if event["type"] == "plan")
check("every planned step is named in words",
      all(step["label"] and not step["label"].startswith("Running ")
          for step in plan["steps"]),
      [s["label"] for s in plan["steps"]])
check("the plan starts as pending",
      all(step["state"] == "pending" for step in plan["steps"]))

# Each planned step must reach a terminal state, or the UI spins forever.
done_indexes = {event["index"] for _, event in events
                if event["type"] == "step" and event["state"] in ("done", "failed")}
check("every planned step finishes",
      {step["index"] for step in plan["steps"]} <= done_indexes,
      f"planned={[s['index'] for s in plan['steps']]} finished={sorted(done_indexes)}")

final_at, final = events[-1]
check("the answer comes last", final["type"] == "done", final["type"])
check("the answer is not empty", bool(final.get("reply")))

# The real assertion: the plan lands meaningfully before the answer. If the
# server buffered, every event would carry the same arrival time.
plan_at = next(at for at, event in events if event["type"] == "plan")
check("events arrive during the work, not in one flush at the end",
      final_at - plan_at > 0.5,
      f"plan at {plan_at:.2f}s, done at {final_at:.2f}s")

print(f"\n=== stream: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
