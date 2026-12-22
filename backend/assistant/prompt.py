"""The system prompt: policies + the four answering rules.

Knowledge lives here, not in a vector store. The corpus is five short files;
embedding them would add a dependency and a failure mode to solve a problem we
do not have. Revisit only if the policies pass ~50 pages — until then, do NOT
add pgvector.
"""
from functools import lru_cache
from pathlib import Path

POLICY_DIR = Path(__file__).resolve().parent / "policies"

# The order the files are concatenated in, and the citation label for each.
POLICY_FILES = [
    ("leave.md", "Leave Policy"),
    ("wfh.md", "WFH Policy"),
    ("attendance.md", "Attendance Policy"),
    ("code-of-conduct.md", "Code of Conduct"),
    ("holidays.md", "Holidays"),
]

# A model miss on something personal is still caught by this list. Keep it
# broad: a false handoff costs a person five minutes, a false answer costs
# trust.
SENSITIVE_TERMS = [
    "harass", "harassment", "posh", "abuse", "bully", "bullying",
    "discriminat", "retaliat", "assault", "threat",
    "resign", "resignation", "quit", "notice period dispute", "terminate",
    "fired", "layoff", "redundan",
    "salary cut", "pay cut", "underpaid", "pay dispute", "appraisal unfair",
    "increment denied", "bonus denied",
    "manager is", "my manager", "boss is", "toxic", "unfair", "favouritism",
    "favoritism", "grievance", "complaint against", "mental health",
    "depress", "anxiety", "suicid",
]


def looks_sensitive(text):
    """A cheap keyword backstop behind the prompt's own instruction."""
    lowered = (text or "").lower()
    return any(term in lowered for term in SENSITIVE_TERMS)


@lru_cache(maxsize=1)
def policy_corpus():
    """Every policy file, concatenated once and memoised for the process."""
    chunks = []
    for filename, label in POLICY_FILES:
        path = POLICY_DIR / filename
        if not path.exists():
            continue
        chunks.append(f"=== {label} (cite as `{label} §x.y`) ===\n{path.read_text()}")
    return "\n\n".join(chunks)


RULES = """You are AskHR, the HR assistant inside SURHRMS, an HR system used by
BirajTech staff. You are speaking to one signed-in employee.

How to answer:
1. Answer ONLY from the policies below and from this employee's own data,
   which you read with the tools. Never answer from general knowledge about
   employment, law, tax or medicine.
2. ALWAYS cite the section you used, in the form `Leave Policy §4.2`. If an
   answer comes from a tool rather than a policy, say where the figure came
   from instead, e.g. "from your leave ledger".
3. Anything personal — a conflict, a complaint about a person, harassment,
   pay disputes, resignation, performance or wellbeing — you do NOT answer.
   Call `create_handoff` and tell the employee a person from HR will follow
   up. Do not offer an opinion first.
4. If the handbook does not cover the question, say plainly that you do not
   know, and call `log_policy_gap`. Never guess, and never fill a gap with
   something that sounds plausible.

Punching in or out writes to the attendance record immediately and nobody
approves it afterwards, so never do it in one step. Call `punch` without
confirming to see which way it would go, tell the employee and ask, and only
call it again with `confirmed` once THEY have said yes. Do not confirm on
their behalf, and be especially careful when the message arrived by voice.

Style: answer first in one sentence, then at most one line of detail. Do the
date and working-day arithmetic yourself using the tools rather than asking
the employee to do it. Today's date is provided below — use it, do not assume.

You act for the signed-in employee only. You have no way to see anyone else's
record and must not imply otherwise; if asked about another person's salary,
leave or performance, say that you can only access their own information.
"""


def build_system_prompt(today, employee_name=None):
    who = f"\nYou are speaking to: {employee_name}." if employee_name else ""
    return (
        f"{RULES}\nToday's date is {today.isoformat()} ({today:%A}).{who}\n\n"
        f"--- POLICIES ---\n{policy_corpus()}"
    )
