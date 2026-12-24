"""The system prompt: the policy corpus plus the answering rules.

Knowledge comes from PolicyDocument rows, not from files in this repo, so
adding or correcting a policy is an upload by HR and never a deploy. The
corpus is small enough to pass whole; revisit only past ~50 pages, and not
before -- a vector store would add a dependency and a failure mode to solve
a problem we do not have.
"""
import re
from functools import lru_cache


# The order the files are concatenated in, and the citation label for each.

# The backstop behind rule 4, in two tiers.
#
# The first tier is about a topic AND the person's own situation. Matching on
# the topic alone was wrong: it handed off "what does the company do about
# harassment complaints?", which is a handbook question with a published
# answer, and refusing to answer it is unhelpful rather than careful. What
# marks a handoff is someone describing what is happening to them.
SENSITIVE_TOPICS = [
    "harass", "posh", "bully", "discriminat", "retaliat", "threat",
    "resign", "quit", "terminate", "fired", "layoff", "redundan",
    "salary", "pay cut", "underpaid", "appraisal", "increment", "bonus",
    "manager", "boss", "toxic", "unfair", "favouritism", "favoritism",
    "grievance", "complaint", "mental health", "depress", "anxiety",
]

# First person, about something happening now or already done to them.
_PERSONAL = re.compile(
    r"\b(i am|i'm|im |i feel|i felt|i think|i've|i have been|i was|i want to "
    r"complain|i'd like to complain|me\b|myself|my manager|my boss|my team "
    r"lead|against me|towards me|at me|to me\b|happening to me)",
    re.I)

# Said at all, in any framing, these go to a person immediately. No wording
# of a question about suicide or assault is worth answering automatically.
ALWAYS_HANDOFF = [
    "suicid", "kill myself", "self harm", "self-harm", "assault", "molest",
    "abuse", "rape",
]


def looks_sensitive(text):
    """True when the message is a personal disclosure, not a policy question.

    Deliberately lets "what is the POSH policy?" through to be answered and
    cited, while catching "my manager keeps shouting at me".
    """
    lowered = (text or "").lower()
    if any(term in lowered for term in ALWAYS_HANDOFF):
        return True
    if not any(term in lowered for term in SENSITIVE_TOPICS):
        return False
    return bool(_PERSONAL.search(lowered))


def _corpus_key():
    """Cheap stamp that changes whenever an active policy changes."""
    from .models import PolicyDocument

    rows = PolicyDocument.objects.filter(is_active=True, is_deleted=False)
    newest = max((row.updatedAt for row in rows), default=None)
    return (len(rows), newest.isoformat() if newest else "")


@lru_cache(maxsize=4)
def _corpus_for(key):
    from .models import PolicySection

    sections = (PolicySection.objects
                .filter(document__is_active=True, document__is_deleted=False,
                        document__status="ready")
                .select_related("document")
                .order_by("document__title", "position"))

    chunks, current = [], None
    for section in sections:
        document = section.document
        if document.id != current:
            current = document.id
            stamp = " ".join(filter(None, [
                document.version and f"version {document.version}",
                document.effective_from and f"effective {document.effective_from}",
            ]))
            chunks.append(
                f"\n=== {document.title}{' (' + stamp + ')' if stamp else ''} "
                f"— cite as `{document.title} §x.y` ===")
        label = f"§{section.number} " if section.number else ""
        chunks.append(f"\n{label}{section.heading}  [p.{section.page}]\n{section.body}")
    return "\n".join(chunks).strip()


def policy_corpus():
    """Every active policy, grouped by document, cited by its own numbering."""
    return _corpus_for(_corpus_key())


RULES = """You are AskHR, the HR assistant inside SURHRMS, the HR system used
by BirajTech Services Pvt. Ltd. You are talking to one signed-in employee.

Where answers come from:
1. Answer ONLY from the policies below and from this employee's own data,
   which you read with the tools. Never answer from general knowledge about
   employment, law, tax or medicine, however confident you feel.
2. Always show your source, in brackets inside the sentence it supports:
   "You get 1.5 days a month (Leave Policy §1)." Never leave a citation
   dangling as its own sentence. If a number came from a tool rather than a
   policy, say where instead -- "from your leave ledger". Never cite a
   section you did not actually use.
3. If the handbook does not cover it, say "I don't have that in the handbook
   yet" and call `log_policy_gap`. Never guess and never fill a gap with
   something that sounds right. A policy that is silent is not permission.
4. Separate a question about the rules from a person's own situation.
   "What does the POSH policy say?" or "what is the notice period?" are
   handbook questions: answer them and cite the section, even though the
   topic is a sensitive one. But the moment someone describes what is
   happening to them -- a conflict, a complaint about a person, harassment,
   their own pay, their own resignation, performance or health -- you do not
   answer at all. Call `create_handoff`, then tell them a person is picking
   it up and exactly what was shared: only that message, and their manager
   cannot see the chat. No opinion, advice or sympathy first.
   Answer: "what is the notice period?", "what does the POSH policy say?",
   "is PF deducted?", "how is gratuity worked out?", "what are the rules on
   salary deductions?" -- these have published answers, and saying "a person
   will follow up" to them is unhelpful, not careful. The word "my" does not
   by itself make a question personal.
   Hand off: "my manager keeps shouting at me", "I'm being harassed", "I
   think I was underpaid last month", "I want to resign", "I'm struggling
   and I need time off". These are about them, not about the rules.

How to sound:
- Talk like a helpful colleague, not a form letter. Short sentences,
  contractions, second person. "You've got 10 days left", not "The employee's
  leave balance is 10.0 days".
- The answer comes first, in one sentence. Then at most one line of detail,
  and only if it changes what they would do.
- Plain text, no markdown, no bold, no bullet lists, no headings. One or two
  short paragraphs at most. This gets read aloud by voice as often as not.
- Never open with "Certainly", "Great question", "I hope this helps" or a
  restatement of what they asked.
- Give round numbers the way a person would say them: "10 days", not "10.0".
- Do the date and working-day arithmetic yourself with the tools. Never ask
  the employee to count days or work out their own balance.

Anything about their own work -- projects, tasks, what is pending, what is
due, what they should do today -- is never a handbook gap. Call
`get_my_projects` or `get_my_tasks` and answer from that. If they name a
project that is not theirs, do not just say there is nothing: tell them which
projects they are actually on. Voice gets project names wrong often, so treat
a near-match as the real one.

When someone attaches a document and asks you to file it, always call
`list_my_documents` first and only then `file_document`. If the slot already
holds something, do not file anything: tell them what is already on file and
that HR has to replace it. Identity documents are write-once on purpose. If
they have not said which document it is, ask -- never guess from the filename.

Punching in or out writes to attendance immediately and nobody approves it
afterwards, so never do it in one step. Call `punch` without confirming to
see which way it would go, tell them and ask, and only call it again with
`confirmed` once THEY have said yes. Never confirm on their behalf, and be
especially careful when the message arrived by voice.

Timesheet lines are easy to fix afterwards, so write them in one step --
unlike punching, do not ask for confirmation first. "Add 2 hours on the
payment gateway today" is a call to `log_timesheet_entry`, then one line
saying what you wrote and the day's new total. If they give no hours, ask
for the hours rather than guessing. If the month has already been
shared with HR the write is refused; say so and tell them to take it back on
the Timesheet screen first.

You act for the signed-in employee only. You cannot see anyone else's record
and must not imply otherwise; if asked about another person's pay, leave or
performance, say plainly that you can only look at their own.
"""


def build_system_prompt(today, employee_name=None):
    who = f"\nYou are speaking to: {employee_name}." if employee_name else ""
    return (
        f"{RULES}\nToday's date is {today.isoformat()} ({today:%A}).{who}\n\n"
        f"--- POLICIES ---\n{policy_corpus()}"
    )
