# SURHRMS

A working clone of the HRMS single-page app at `hrms.iihglobal.net`.

The deployed build shipped its webpack source maps, so the **frontend is the
original source**, not a visual re-creation: 433 of 434 application modules
were recovered byte-for-byte, plus every CSS file, SVG, image and theme token.
The **backend is a Django reconstruction** — the server was not recoverable, so
it was rebuilt from the API surface the client demands.

```
frontend/           CRA app (React 18 + MUI 5 + Redux Toolkit + easy-redux-http-call)
  src/              433 recovered modules — 139 pages, 42 API modules, 43 reducers
  public/           index.html, favicon, manifest, service-worker
  .env              REACT_APP_API / REACT_APP_URL / VAPID key
backend/            Django 5 + DRF, 9 apps, ~50 models (see backend/README.md)
  tests/            smoke suites for every endpoint
docker-compose.yml  Postgres 16 on :5434
```

## Run

```bash
docker compose up -d

cd backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py seed          # admin / admin12345
../.venv/bin/python manage.py runserver 8008

cd ../frontend
npm install
npm start                                   # :3000, or `npm run build`
```

`frontend/.env` already points at `http://localhost:8008/api`.

## Scope

55 routes · 139 page components · 42 API modules · 43 reducers · 180 endpoints
· full MUI theme (palette, typography, shadows, 17 component overrides)
· Kanban board, PDF/Excel export, org chart, attendance charts, time-log
viewer, credential vault, leave calendar, web push, party menu.

## Verified

| Check | Result |
|---|---|
| `npm run build` | compiles clean (warnings only) |
| GET endpoints | 78/78 return 200 (`backend/tests/smoke_reads.sh`) |
| Write flows | 59/59 create/update/delete pass (`backend/tests/smoke_writes.py`) |
| Routes walked in a browser | 47, zero console errors, zero failed API calls |
| Leave arithmetic | 1 full day + 1 half day = 1.5 deducted |

See `LIMITATIONS.md` for what is reconstructed rather than recovered.
