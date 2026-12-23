# The policy library

Everything AskHR knows about policy comes from documents HR uploads. Adding
or correcting a policy is an upload, never a code change. This file is how
it works; `ASKHR.md` covers the assistant itself.

## Uploading

Until the admin panel exists, use the API or the management command.

```bash
# from backend/
../.venv/bin/python manage.py ingest_policy "Leave Policy" leave-2026.pdf --doc-version 2026
../.venv/bin/python manage.py ingest_policy --list
```

```
POST /api/policy-document/upload     multipart: title, file, version?, effective_from?, id?
GET  /api/policy-documents
GET  /api/policy-document/sections?id=N     what the model actually sees
POST /api/policy-document/reingest          after a parser fix
POST /api/policy-document/set-active        withdraw without deleting
POST /api/policy-document/delete
```

All of them need people access. Passing `id` to upload supersedes that
document: the old row is deactivated, not overwritten, so an answer given
last month can still be explained against the version that was live then.

PDF, DOCX, Markdown and plain text. A scanned PDF has no text layer, and
rather than ingesting silence the upload fails and says to run OCR first.

## How a file becomes citable

`assistant/ingest.py` extracts the text, then splits it on the document's own
numbering — `4.2 Statutory Deductions` becomes a section that an answer can
cite as `Employee Handbook §4.2`, which is the heading the employee will find
when they open the PDF. Page numbers are tracked so a citation can resolve.

Two things it handles that look like details and are not:

**Ligatures.** pypdf returns `U+FB01` for "fi", so an un-normalised corpus
contains "Beneﬁts", and no search for "benefits" will ever match it.

**Tables.** A holiday table reads as `1 Makar Sankranti Jan 14` ... `10
Christmas Day`, which matches the heading pattern perfectly and would become
ten empty sections. Runs of consecutively numbered bare lines are folded back
into the heading that introduces them.

## Writing a policy the bot can use well

- Number the sections. Unnumbered text still ingests, but it can only be
  cited by document name, which is much weaker.
- Say the number. "Up to 8 days" can be answered; "as determined by company
  needs" cannot, and the bot will correctly say it does not know.
- One live version per policy. Retire the old one rather than leaving two
  active documents that disagree.
- Text-based PDFs, not scans.

## Checking a bad answer

`GET /api/policy-document/sections?id=N` returns exactly what the model was
given. Nearly every wrong answer is a wrong or missing passage, so read that
before touching the prompt. The build order is: fix the document, then the
prompt, then the code.

`PolicyGap` rows record every question the handbook could not answer — that
list is the backlog of what to write next.

## What is loaded now

`Leave Policy` (2026) and `Employee Handbook`, both uploaded from the files
HR supplied. The invented placeholder policies that preceded them have been
deleted; they contradicted the real documents, including a carry-forward
limit that was simply wrong.
