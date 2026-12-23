# Knowledge transfer

One employee hands knowledge to another — a service, a process, a piece of
code — with the documents attached and a record that it actually landed.

## Why it is in the HRMS at all

People can already send a document over chat. The thing chat cannot do is
answer, six months later, *"who knows the payments service now?"*, or
*"did anyone ever hand this over before they left?"*. The transfer is not the
point. The **record** of it is: who explained what to whom, which files went
with it, that the receiver confirmed they had it, and when.

That is also why it does not try to be a chat tool. It is a filing cabinet
with a signature on the front.

## The flow

```
sender writes it up, attaches documents  ──▶  requested
receiver accepts (or declines)           ──▶  accepted / declined
receiver works through it, then signs off──▶  completed
```

| Who | May |
|---|---|
| Sender | Write it, attach documents, edit it **before acceptance**, cancel it, delete it |
| Receiver | Accept, decline, add a note, mark it complete |
| HR (people access) | Read every transfer in the organisation (`?scope=all`) |
| Anyone else | Nothing. A transfer they are not on returns **404**, not 403 — whether two colleagues have a transfer open is not a third party's business |

### Three rules worth stating

- **Only the receiver can mark it complete.** A sender who could close their
  own transfer would be certifying themselves, which is the habit this
  feature exists to replace.
- **The content freezes on acceptance.** The receiver accepted something
  specific; a record that can be rewritten afterwards records nothing. The
  sender may still *add* material — a handover call usually turns up one more
  thing — but not change what was agreed, and not remove a file.
- **Nobody can send a transfer to themselves.** The picker hides the viewer
  and the API refuses it.

Every one of these is enforced server-side and probed in
`backend/tests/smoke_knowledge.py` (40 checks). The UI hides the buttons that
do not apply, which is a convenience, not the boundary.

## Where it lives

| Part | Path |
|---|---|
| Models | `backend/knowledge/models.py` |
| Endpoints | `backend/knowledge/views.py` — nine routes, listed in `HANDOVER/API.md` |
| Tests | `backend/tests/smoke_knowledge.py` |
| Screen | `frontend/src/pages/KnowledgeTransfer/` |
| API client | `frontend/src/APIs/knowledgeTransfer.js` |
| Sidebar | `menu-items/employeeType.js` (employees), `layout/MainLayout/Drawer/index.js` (admins) |

Both sides of the app get the item, from two different places — the employee
menu is a static list, the admin menu is assembled in the drawer. Adding it to
both unconditionally puts it in the sidebar twice; the drawer entry is guarded
on `only_employee_view` for exactly that reason.

## Notifications

The receiver is notified on request; the sender is notified on accept,
decline, cancel and completion. They land in the existing bell, linking back
to `/knowledge-transfer`.

## Known gaps

- **Attachments are served from `/media/` without authentication**, like every
  other upload in this app. Anyone who can reach the server and guess the file
  name can read a transfer's documents. See `LIMITATIONS.md`.
- **No HR oversight screen yet.** `?scope=all` works and is gated, but nothing
  in the UI calls it. It is in `ADMIN_BACKLOG.md`.
- **No discussion thread.** The receiver gets one note, not a conversation.
  If teams start pasting questions into that note, that is the signal to add
  one.
