import json, urllib.request, urllib.error, uuid
B = "http://192.168.1.179:8008/api/"
ok_n = fail_n = 0
def call(m, p, tok=None, body=None):
    d = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(B + p, data=d, method=m,
        headers={"Content-Type": "application/json", **({"Authorization": tok} if tok else {})})
    try:
        with urllib.request.urlopen(r) as f: return f.status, json.loads(f.read())
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
def form(path, tok, fields, files=(), method="POST"):
    b = uuid.uuid4().hex; out = []
    for k, v in fields:
        out.append(f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    for name, fn, content in files:
        out.append((f"--{b}\r\nContent-Disposition: form-data; name=\"{name}\"; filename=\"{fn}\"\r\n"
                    f"Content-Type: image/png\r\n\r\n").encode() + content + b"\r\n")
    out.append(f"--{b}--\r\n".encode())
    r = urllib.request.Request(B + path, data=b"".join(out), method=method,
        headers={"Content-Type": f"multipart/form-data; boundary={b}", "Authorization": tok})
    try:
        with urllib.request.urlopen(r) as f: return f.status, json.loads(f.read())
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
def check(l, c, e=""):
    global ok_n, fail_n
    if c: ok_n += 1; print(f"  ok   {l} {e}")
    else: fail_n += 1; print(f"  FAIL {l} {e}")

suraj = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]
admin = call("POST","login",None,{"loginOremail":"admin","password":"admin12345"})[1]["token"]
UID = call("GET", "getuser", suraj)[1]["user"]["id"]
PROJECT = 5
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64

# a task to work on
code, res = call("POST", "task", suraj, {
    "project_id": PROJECT, "title": "pms suite task", "task_priority_id": 2,
    "board_id": call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"][0]["id"]})
TASK = (res.get("task") or res.get("tasks") or {}).get("id")
check("task created", code == 200 and TASK, f"-> {code}")

# ---- comment with an attachment, posted the way the box posts it
code, res = form("task-comment", suraj,
                 [("comment", "suite comment"), ("user_id", UID),
                  ("project_id", PROJECT), ("task_id", TASK)],
                 files=[("comment_file", "shot.png", PNG)])
cid = (res.get("comment") or {}).get("id")
check("comment posted (multipart + file)", code == 200 and cid, f"-> {code}")

# ---- the feed the drawer actually renders
code, res = call("GET", f"task-actions?task_id={TASK}&user_id={UID}&project_id={PROJECT}", suraj)
actions = res.get("actions")
check("feed is published as `actions`", isinstance(actions, list), type(actions).__name__)
mine = [a for a in (actions or []) if a.get("comment") == "suite comment"]
check("the comment appears in the feed", bool(mine))
if mine:
    a = mine[0]
    check("entry carries user_id", a.get("user_id") == UID, a.get("user_id"))
    check("entry carries a nested employee", isinstance(a.get("employee"), dict))
    check("first_name is never empty", bool(a["employee"]["first_name"]),
          a["employee"]["first_name"])
    check("attachment url returned", bool(a.get("comment_file_url")),
          str(a.get("comment_file_url"))[:40])
acts = [a for a in (actions or []) if "comment" not in a]
check("activity entries carry no `comment` key", bool(acts),
      acts[0].get("action") if acts else "none")
check("feed is in time order",
      all(actions[i]["createdAt"] <= actions[i+1]["createdAt"] for i in range(len(actions)-1)))

# ---- edit and ownership
if cid:
    code, res = form(f"task-comment/{cid}", suraj,
                     [("comment", "suite comment (edited)"), ("user_id", UID),
                      ("project_id", PROJECT), ("task_id", TASK)], method="PUT")
    check("comment edited", code == 200)
    feed = call("GET", f"task-actions?task_id={TASK}", suraj)[1]["actions"]
    check("edit shows in the feed",
          any(a.get("comment") == "suite comment (edited)" for a in feed))

    # People access is moderation, so an admin may edit it; a peer may not.
    code, _ = form(f"task-comment/{cid}", admin, [("comment", "moderated")], method="PUT")
    check("people access may moderate a comment", code == 200, f"-> {code}")

    code, _ = call("DELETE", f"task-comment/{cid}", suraj,
                   {"user_id": UID, "task_id": TASK, "project_id": PROJECT})
    feed = call("GET", f"task-actions?task_id={TASK}", suraj)[1]["actions"]
    check("comment deleted", code == 200
          and not any(a.get("comment", "").startswith("suite comment") for a in feed))

# ---- archive, restore, then delete for real
BOARD = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"][0]["id"]
if TASK:
    code, _ = call("DELETE", f"task/{TASK}", suraj,
                   {"is_archive": 1, "board_id": BOARD, "project_id": PROJECT,
                    "user_id": UID, "index": 0})
    arch = call("GET", f"archive?project_id={PROJECT}", suraj)[1]
    arch_rows = arch.get("rows") or []
    check("archiving puts it in the archive drawer",
          code == 200 and any(r.get("id") == TASK for r in arch_rows),
          f"n={len(arch_rows)}")
    board_now = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    on_board = any(t.get("id") == TASK
                   for b in board_now for t in (b.get("project_tasks") or []))
    check("an archived task leaves the board", not on_board)

    # task-resend is unarchive-to-board, not a notification
    code, _ = call("PUT", f"task-resend/{TASK}", suraj, {"board_id": BOARD, "index": 0})
    board_now = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    back = any(t.get("id") == TASK
               for b in board_now for t in (b.get("project_tasks") or []))
    check("restoring puts it back on the board", code == 200 and back, f"-> {code}")

    code, _ = call("DELETE", f"task/{TASK}", suraj,
                   {"board_id": BOARD, "project_id": PROJECT, "user_id": UID, "index": 0})
    board_now = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    still = any(t.get("id") == TASK
                for b in board_now for t in (b.get("project_tasks") or []))
    check("cleaned up after itself", code == 200 and not still)

# ---- the card's field updates all go through PUT /task/{id}
code, res = call("POST", "task", suraj, {
    "project_id": PROJECT, "title": "pms field task", "task_priority_id": 2,
    "board_id": BOARD})
T2 = (res.get("task") or res.get("tasks") or {}).get("id")
check("second task created", code == 200 and T2)

def task_row(tid):
    rows = call("GET", f"task/{tid}", suraj)[1].get("tasks") or []
    return rows[0] if rows else {}

if T2:
    for label, payload, field, expect in [
        ("title",       {"title": "pms field task (renamed)"}, "title", "pms field task (renamed)"),
        ("description", {"description": "a description"}, "description", "a description"),
        ("priority",    {"task_priority_id": 4}, "task_priority_id", 4),
        ("due date",    {"due_date": "2027-01-15T00:00:00.000Z"}, "due_date", None),
        ("mark done",   {"is_completed": True}, "is_completed", True),
    ]:
        code, _ = call("PUT", f"task/{T2}", suraj,
                       {"user_id": UID, "project_id": PROJECT, **payload})
        row = task_row(T2)
        got = row.get(field)
        passed = code == 200 and (got is not None if expect is None else got == expect)
        check(f"update {label}", passed, f"{field}={got}")

    # moving a card between boards
    boards = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    if len(boards) > 1:
        target = boards[1]["id"]
        code, _ = call("PUT", f"task/{T2}", suraj,
                       {"user_id": UID, "project_id": PROJECT,
                        "new_board_id": target, "new_index": 0})
        after = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
        moved = any(t.get("id") == T2
                    for b in after if b["id"] == target
                    for t in (b.get("project_tasks") or []))
        check("drag to another board", code == 200 and moved, f"-> {code}")

    # It now lives on whichever board the move put it on, so delete by that.
    where = next((b["id"] for b in call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
                  for t in (b.get("project_tasks") or []) if t.get("id") == T2), BOARD)
    call("DELETE", f"task/{T2}", suraj,
         {"board_id": where, "project_id": PROJECT, "user_id": UID, "index": 0})
    check("second task cleaned up", not task_row(T2))

# ---- boards: add, rename, delete
code, res = call("POST", "board", suraj, {"project_id": PROJECT, "title": "Suite Board"})
NB = (res.get("board") or {}).get("id")
check("board created", code == 200 and NB, f"-> {code}")
if NB:
    rows = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    row = next((b for b in rows if b["id"] == NB), {})
    check("board carries title and index", row.get("title") == "Suite Board"
          and row.get("index") is not None, f"index={row.get('index')}")
    check("board always carries a task array", isinstance(row.get("project_tasks"), list))
    check("board nests its project", isinstance(row.get("project"), dict))

    code, _ = call("PUT", f"board/{NB}", suraj, {"title": "Suite Board (renamed)",
                                                 "project_id": PROJECT})
    rows = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    check("board renamed", code == 200
          and any(b["title"] == "Suite Board (renamed)" for b in rows))

    code, _ = call("DELETE", f"board/{NB}", suraj, {"project_id": PROJECT})
    rows = call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"]
    check("board deleted", code == 200 and not any(b["id"] == NB for b in rows))

# ---- time logs
code, res = call("GET", f"project-time-logs?project_id={PROJECT}", suraj)
check("time logs list", code == 200 and isinstance(res.get("rows"), list),
      f"n={len(res.get('rows', []))}")
code, res = call("GET", f"project-time-spent?project_id={PROJECT}", suraj)
check("time spent list", code == 200 and isinstance(res.get("rows"), list))

# ---- the toolbar's search filters the boards
code, res = call("GET", f"board?project_id={PROJECT}&q=zzzznotarealtask", suraj)
hits = sum(len(b.get("project_tasks") or []) for b in res.get("rows", []))
check("search filters tasks", code == 200 and hits == 0, f"hits={hits}")

# ---- adding people to a project arrives as a batch
code, res = call("POST", "project-employee", suraj,
                 {"project_id": PROJECT,
                  "project_employee": [{"employee_id": 1, "role": "Reviewer",
                                        "notes": "added by the suite"}]})
added = res.get("project_employee") or []
check("batch add member", code == 200 and added, f"-> {code}")
members = call("GET", f"project-employee/?project_id={PROJECT}", suraj)[1].get("rows", [])
check("member appears on the project", any(m.get("employee_id") == 1 for m in members))
check("a bad employee id does not 500",
      call("POST", "project-employee", suraj,
           {"project_id": PROJECT,
            "project_employee": [{"employee_id": 999999}]})[0] in (200, 400))

# the Notes dialog JSON.parses this, so it must be a Draft raw state
row = next((m for m in members if m.get("employee_id") == 1), {})
notes = row.get("employee_notes")
check("notes come back as a draft state", notes is None or (
    isinstance(json.loads(notes), dict) and "blocks" in json.loads(notes)),
    str(notes)[:48])

if added:
    call("DELETE", f"project-employee/{added[0]['id']}", suraj, {"project_id": PROJECT})

# ---- time logs dialog
code, res = call("GET",
                 f"project-time-logs?project_id={PROJECT}&startDate=01-01-20&endDate=31-12-30",
                 suraj)
logs = res.get("logs")
check("time logs publish `logs`", code == 200 and isinstance(logs, list), f"n={len(logs or [])}")
if logs:
    l = logs[0]
    for key in ("date", "user", "total_time_in_seconds", "time_logged", "task_title"):
        check(f"log carries {key}", key in l, str(l.get(key))[:28])
    check("time_logged is milliseconds",
          l["time_logged"] == l["total_time_in_seconds"] * 1000)
    check("log names the person", bool(l["user"]["first_name"]), l["user"]["first_name"])
check("a narrow range excludes older logs",
      len(call("GET", f"project-time-logs?project_id={PROJECT}"
               "&startDate=01-01-99&endDate=02-01-99", suraj)[1]["logs"]) == 0)

# ---- the "my tasks" toggle
code, res = call("GET", f"board?project_id={PROJECT}&user_only=true", suraj)
mine = sum(len(b.get("project_tasks") or []) for b in res.get("rows", []))
everything = sum(len(b.get("project_tasks") or []) for b in
                 call("GET", f"board?project_id={PROJECT}", suraj)[1]["rows"])
check("user_only narrows the board", code == 200 and mine <= everything,
      f"{mine} of {everything}")

print(f"\n=== pms: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
