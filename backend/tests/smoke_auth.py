"""The sign-in surface: login, password change, forgot/reset.

The client's fetch layer treats **any 401 as an expired session** — it tries a
silent token refresh and then calls `logout()`. So a business failure such as
a wrong password must answer **200 with `status: false`**, or the user is
signed out and shown nothing.
"""
import json, urllib.request, urllib.error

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
        except Exception: return e.code, {"_html": True}

def check(l, c, e=""):
    global ok_n, fail_n
    if c: ok_n += 1; print(f"  ok   {l} {e}")
    else: fail_n += 1; print(f"  FAIL {l} {e}")

USER, PW = "suraj", "suraj@team1"
TEMP = "surajTemp9"

# ---- login
code, res = call("POST", "login", None, {"loginOremail": USER, "password": "definitelywrong"})
check("a wrong password is NOT 401", code == 200, f"-> {code}")
check("it reports status false", res.get("status") is False)
check("the message is readable at both depths",
      res.get("message") == "Invalid credentials."
      and res.get("error", {}).get("message") == "Invalid credentials.")

code, res = call("POST", "login", None, {"loginOremail": USER, "password": PW})
tok = res.get("token")
check("a correct password signs in", code == 200 and tok and res.get("refreshToken"))
check("the session carries the user", bool(res.get("user", {}).get("id")))

# ---- changing your own password
code, res = call("POST", "change-password", tok,
                 {"old_password": "nottherightone", "new_password": TEMP,
                  "confirm_new_password": TEMP})
check("a wrong current password is refused", code != 200, f"-> {code}")

code, _ = call("POST", "change-password", tok,
               {"old_password": PW, "new_password": TEMP, "confirm_new_password": TEMP})
check("the password changes", code == 200, f"-> {code}")
check("the new one signs in",
      call("POST", "login", None, {"loginOremail": USER, "password": TEMP})[1].get("status") is True)
check("the old one no longer does",
      call("POST", "login", None, {"loginOremail": USER, "password": PW})[1].get("status") is False)

# put it back the way the documentation says it is
tok2 = call("POST", "login", None, {"loginOremail": USER, "password": TEMP})[1]["token"]
call("POST", "change-password", tok2,
     {"old_password": TEMP, "new_password": PW, "confirm_new_password": PW})
check("restored", call("POST", "login", None,
                       {"loginOremail": USER, "password": PW})[1].get("status") is True)

# ---- forgot and reset
code, res = call("POST", "forgot-password", None, {"email": "nobody@nowhere.invalid"})
check("an unknown address does not reveal itself",
      code == 200 and "exists" in (res.get("message") or ""), res.get("message"))

call("POST", "forgot-password", None, {"email": "suraj@example.com"})
import subprocess
token = subprocess.run(
    ["../.venv/bin/python", "manage.py", "shell", "-c",
     "from accounts.models import User;print(User.objects.get(username='suraj').reset_token)"],
    capture_output=True, text=True).stdout.strip().splitlines()[-1]
check("a reset token is issued", len(token) > 20, token[:12] + "...")

check("a bogus token is rejected",
      call("PUT", "reset-password/notarealtoken", None,
           {"password": "abcd1234", "confirmPassword": "abcd1234"})[0] == 410)
check("mismatched confirmation is rejected",
      call("PUT", f"reset-password/{token}", None,
           {"password": "abcd1234", "confirmPassword": "nope5678"})[0] != 200)
check("a short password is rejected",
      call("PUT", f"reset-password/{token}", None,
           {"password": "abc", "confirmPassword": "abc"})[0] != 200)
check("a valid reset works",
      call("PUT", f"reset-password/{token}", None,
           {"password": PW, "confirmPassword": PW})[0] == 200)
check("the token cannot be used twice",
      call("PUT", f"reset-password/{token}", None,
           {"password": "zzzz9999", "confirmPassword": "zzzz9999"})[0] == 410)
check("cleaned up — the documented password still works",
      call("POST", "login", None, {"loginOremail": USER, "password": PW})[1].get("status") is True)

print(f"\n=== auth: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
