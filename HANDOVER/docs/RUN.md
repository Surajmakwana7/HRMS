# Running SURHRMS on the office network

Both services bind to all interfaces, so anyone on the same network can reach
them. The LAN address of this machine is **192.168.1.179**.

| Service | URL |
|---|---|
| App | http://192.168.1.179:3100 |
| API | http://192.168.1.179:8008/api |
| Postgres | localhost:5434 (docker compose, not exposed to the LAN) |

## Logins

| User | Password | Sees |
|---|---|---|
| `suraj` | `suraj@team1` | Employee view — My Projects, Leave, Attendance, Personal |
| `admin` | `admin12345` | Admin view — Employees, Projects, Departments, Interviews |

## Open the firewall once

`ufw` is enabled on this machine, so colleagues cannot reach the ports even
though both services listen on every interface. Allow them for the office
subnet only — not the whole world:

```bash
sudo ufw allow from 192.168.1.0/24 to any port 3100 proto tcp
sudo ufw allow from 192.168.1.0/24 to any port 8008 proto tcp
sudo ufw status
```

If it is still unreachable afterwards, the access point is probably using
client isolation (common on guest WiFi), which stops devices talking to each
other regardless of the firewall. That has to be changed on the router.

## Start

```bash
docker compose up -d

cd backend
../.venv/bin/python manage.py runserver 0.0.0.0:8008

cd ../frontend
npx serve -s build -l tcp://0.0.0.0:3100
```

If the machine's IP changes, update `ALLOWED_HOSTS` in `backend/.env` and
`REACT_APP_API` in `frontend/.env`, then rebuild the frontend.

## Before this goes anywhere beyond the office network

This is a development setup and is **not** hardened:

- `DEBUG=1` — a stack trace with source and settings is returned on any error.
- `SECRET_KEY` is the placeholder `dev-only-change-me`, which makes session
  and token signing forgeable.
- `CORS_ALLOW_ALL=1` — any origin may call the API.
- Plain HTTP, so logins and tokens cross the network in the clear.
- Django's `runserver` is single-threaded and not meant to face real traffic.

Fine for showing colleagues on a trusted LAN. Not fine for the public
internet, or for real employee data.

## Voice: use HTTPS, or localhost

The microphone is not a permission you can grant on `http://192.168.1.179`.
Chrome treats a plain-HTTP page from anything but localhost as an insecure
context and removes `navigator.mediaDevices` entirely, so no prompt ever
appears. Two ways round it:

**On the server machine** — open `http://localhost:3100`. localhost counts as
secure, so dictation works with no certificate at all.

**For everyone else** — `./run-https.sh`, then

    app  https://192.168.1.179:3443
    api  https://192.168.1.179:8443/api

The certificate is self-signed, so the first time each person must open
**both** links and click through the warning. The API one matters as much as
the app's: miss it and every request fails with nothing in the console.

The plain HTTP setup on :3100 keeps running; use it when you do not need
voice.

