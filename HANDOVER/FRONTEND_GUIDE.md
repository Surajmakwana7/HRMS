# Frontend guide

React 18 (Create React App), MUI 5, Redux Toolkit, and **`easy-redux-http-call`**
for every API call. That last one shapes the whole codebase, so start there.

## Configure

```bash
cp HANDOVER/env/frontend.env.example frontend/.env
```

| Variable | Value |
|---|---|
| `REACT_APP_API` | `http://localhost:8008/api` — no trailing slash |
| `REACT_APP_URL` | Public base URL. Can stay empty locally |
| `REACT_APP_WEB_PUSH_PUBLIC_KEY` | VAPID key. Push is not wired up, so leave empty |
| `GENERATE_SOURCEMAP` | `false`. Keep it false — this app was itself recovered from shipped source maps |
| `DISABLE_ESLINT_PLUGIN` | `true` |

```bash
cd frontend && npm install && npm start      # dev, :3000
npm run build                                # production bundle
npx serve -s build -l tcp://0.0.0.0:3100     # serve the bundle on the LAN
```

Changing `REACT_APP_API` means **rebuilding** — CRA inlines env values at build
time.

## Layout

```
src/
  APIs/         one module per backend area — every call is declared here
  pages/        screens, grouped by area
  components/   shared UI, including AskHR/
  reducers/     redux slices; most are created by easy-redux-http-call
  routes/       MainRoutes.js (authenticated) and LoginRoutes.js
  menu-items/   sidebar definitions, filtered by the user's access flags
  layout/       shell, header, sidebar
  utils/        helpers, including NotificationMiddleWare (the toasts)
  store.js      redux store
```

## How a call is declared

Every endpoint is an instance, not an inline `fetch`:

```js
export const AI_updateHolidays = apiBase.createInstance({
  endpoint: "/holidays/{id}",      // {id} is filled from the params you pass
  method: "put",
  reducer: "holidaysReducer",
  reduxKey: "HolidaysData",
  action: "UPDATE_HOLIDAYS",
  middleware: notificationMiddleWare,   // toasts the server's message
  onSuccess: (data) => data.data,
});
```

In a component:

```js
const dispatch = useDispatch();
const { HolidaysData } = useSelector((s) => s.holidaysReducer);

useEffect(() => { dispatch(AI_getHolidaysList.action()); }, []);
dispatch(AI_addHolidays.action({ name: "Republic Day", date: "2026-01-26" }));
```

### Adding an endpoint

1. Add the backend route in `backend/surhrms_api/api_urls.py` and its view.
2. Add an instance to the matching `src/APIs/*.js`.
3. Dispatch it. If the reducer is new, register it in `src/reducers/`.
4. Add the request to `HANDOVER/postman/SURHRMS.postman_collection.json` so the
   collection stays complete.

### Rules you cannot break

- **`state.data` is the raw body.** `listPath: "data.rows"` resolves to
  `body.rows`. A `{data: ...}` envelope puts everything out of reach.
- **`validateHttpResponse: (res) => res.status` reads the body's `status`
  field**, not the HTTP status code. That is why a business failure is a 200
  with `status: false`.
- **`deleteAction(id)` matches the row by the instance's `key`** (usually
  `"id"`), so a delete response must carry `deleted_id`.
- **Error messages must exist at two depths.** Screens reading the raw body
  take `error.message`; screens reading through the redux wrapper need a
  top-level `message`. The server sends both.

## Auth

`src/APIs/index.js` owns it:

- Token and refresh token live in `localStorage`.
- The header is the **bare token** — `Authorization: <token>`, no `Bearer`.
  The exceptions are five upload routes that bypass `apiBase` and `fetch`
  directly (`upload-image`, `upload-logo`, `uploadCV`, `document-upload`),
  which send `Bearer`. Multipart on its own does *not* mean `Bearer` — the
  credential modal and the AskHR attachment both post files with the bare
  token.
- **Any 401 is treated as an expired session.** One shared refresh promise
  fires (concurrent 401s do not stampede), and if the refresh fails the client
  calls `logout()` and reloads. So a 401 for a business reason logs the user
  out — the server must never do that.
- Logged out, the client sends the literal string `"null"` as the token. The
  server reads that as "no token".

## Menus and permissions

`src/menu-items/` filters by the user's access flags from `GET /getuser`. The
UI hiding a button is **not** a security boundary — every one of those actions
is independently gated server-side (`core/permissions.py`), and
`backend/tests/smoke_authz_sweep.py` probes all of them as a low-privilege
account. If you add a privileged screen, add the guard and a probe too.

## AskHR

`src/components/AskHR/`:

| File | Does |
|---|---|
| `AskHR.js` | The drawer — messages, attach button, mic, streaming send |
| `TaskSteps.js` | The plan checklist; after the turn it becomes "What I did" |
| `DoneCard.js` | The ✅ completion card with its "check it" button |
| `useVoice.js` | Speech input. Reports `unavailableBecause` |
| `src/APIs/assistant.js` | `askHR`, `streamAskHR` (SSE), `uploadAttachment` |

Two things to know:

- **Streaming is server-sent events**, read with a manual reader buffering on
  `\n\n`. Events are `{type: "plan" | "step" | "done"}`.
- **The mic needs a secure context.** `http://192.168.1.179:3100` is not one,
  so voice is dead over plain HTTP on the LAN — it works on `localhost` or over
  HTTPS. `run-https.sh` in the repo root serves both halves over TLS with a
  self-signed certificate.

## Knowledge transfer

`src/pages/KnowledgeTransfer/` with `src/APIs/knowledgeTransfer.js`. Like
AskHR, it calls the API directly rather than through `apiBase.createInstance`:
the screen is a workflow with its own local state (tabs, a drawer, an upload
queue), so a reducer per verb would buy nothing. It still toasts through the
same `SEND_NOTIFICATION` action the redux middleware uses, so it behaves like
the rest of the app.

The sidebar entry comes from **two** places — `menu-items/employeeType.js` for
employees, and the drawer's admin branch in
`layout/MainLayout/Drawer/index.js`. That branch runs for every user, not just
admins, so its entry is guarded on `only_employee_view`; dropping the guard
puts the item in the sidebar twice. `docs/KNOWLEDGE_TRANSFER.md` has the flow
and the permission rules.

## Timesheet and Salary Slips

`src/pages/Timesheet/` and `src/pages/SalarySlips/`, with
`src/APIs/timesheet.js` and `src/APIs/salarySlips.js`. Same pattern as
knowledge transfer: direct `fetch`, local state, toasts through
`SEND_NOTIFICATION`. Both add their sidebar entry in the same two places, with
the same `only_employee_view` guard on the drawer branch.

Two things that are not like the rest of the app:

- **Both pages download a file, and neither can use `<a href>`.** The CSV
  export and the salary-slip file both sit behind routes that need the auth
  header, which an anchor cannot send. Both helpers fetch with the header and
  hand the browser a blob (`exportTimesheetCsv`, `downloadSalarySlip`). Copy
  that whenever you add a download.
- **A salary slip's `download_url` is an API path, not a media path.** Those
  bytes are not under `/media/` at all — see `docs/SALARY_SLIPS.md`. Do not
  "simplify" it into a static URL; there is nothing at one.

Salary-slip amounts render as `••••••` behind a per-row eye toggle, and the
reveal is cleared whenever the list is refetched. It is a shoulder-surfing
guard, not access control: the API still sends the numbers to whoever is
entitled to the row.

The timesheet's add-entry call sends `return: "sheet"`, which asks the server
for the whole month back so the day groups re-render from one response. Drop
it and you need a refetch after every line.

## Before you commit

```bash
cd frontend && npm run build
```

It catches unused imports and leftover state after refactors, which `tsc` alone
would not. The current build is clean apart from warnings.

## Known gaps

`docs/LIMITATIONS.md` lists them. The short version: no SMTP (interview email
only stamps a timestamp), web push is not wired up, and there is no admin panel
yet — `docs/ADMIN_BACKLOG.md` is the spec for it, including a policy-library
screen whose API is already built and gated.
