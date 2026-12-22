"""Turn an uploaded policy file into cited, searchable sections.

The point of this module is that adding or correcting a policy is an upload,
never a code change. Everything the assistant knows about policy comes from
PolicyDocument rows, so HR owns the content and we own the plumbing.

Supported: PDF, DOCX, Markdown and plain text. Scanned PDFs are images with
no text layer -- we detect that and say so rather than ingesting silence.
"""
import io
import re
import unicodedata

# A heading looks like "4.2 Statutory Deductions" or "1. Paid Leave (PL,SL,CL):"
# It must be short and must not read like a sentence, or numbered list items
# inside a paragraph get mistaken for headings.
_HEADING = re.compile(r"^\s*(\d+(?:\.\d+)*)\.?\s+(\S.*?)\s*$")
_MAX_HEADING_LEN = 90


def extract(upload_name, blob):
    """Return (text, pages) where pages is a list of per-page strings."""
    name = (upload_name or "").lower()
    if name.endswith(".pdf"):
        return _from_pdf(blob)
    if name.endswith(".docx"):
        return _from_docx(blob)
    if name.endswith((".md", ".txt", ".markdown")):
        text = _normalise(blob.decode("utf-8", errors="replace"))
        return text, [text]
    raise ValueError(
        "Unsupported file type. Upload a PDF, DOCX, Markdown or text file.")


def _from_pdf(blob):
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(blob))
    pages = [_normalise(page.extract_text() or "") for page in reader.pages]
    text = "\n".join(pages)
    if not text.strip():
        raise ValueError(
            "No text found in this PDF. It is probably a scan; run OCR on it "
            "or upload a text-based copy.")
    return text, pages


def _from_docx(blob):
    import docx

    document = docx.Document(io.BytesIO(blob))
    lines = [p.text for p in document.paragraphs]
    for table in document.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells]
            if any(cells):
                lines.append(" | ".join(cells))
    text = _normalise("\n".join(lines))
    if not text.strip():
        raise ValueError("That DOCX file has no text in it.")
    return text, [text]


def _normalise(text):
    """Flatten the ligatures and quotes PDF extraction leaves behind.

    pypdf returns U+FB01 for "fi", so an un-normalised corpus contains
    "Beneﬁts", which no search for "benefits" will ever match.
    """
    text = unicodedata.normalize("NFKC", text)
    for bad, good in (("\u2018", "'"), ("\u2019", "'"), ("\u201c", '"'),
                      ("\u201d", '"'), ("\u2013", "-"), ("\u2014", "-"),
                      ("\xa0", " ")):
        text = text.replace(bad, good)
    return text


def _is_heading(line):
    match = _HEADING.match(line)
    if not match:
        return None
    number, title = match.group(1), match.group(2)
    if len(line) > _MAX_HEADING_LEN or title.endswith((".", ",", ";")):
        return None
    # "2026 Holidays List" is a title, not section 2026: keep the line as a
    # heading but give it no section number, so nothing cites "§2026".
    if "." not in number and int(number) >= 1900:
        return "", line.strip()
    # "1.5 days of paid leave every month" is a value, not a section.
    if re.match(r"^(days?|hours?|%|of|to|and|or)\b", title, re.I):
        return None
    return number, title.rstrip(":").strip()


def split_sections(text, pages):
    """Split into [{number, heading, body, page}], in document order.

    Text before the first numbered heading becomes a preamble section so a
    document with no numbering at all still yields one citable chunk.
    """
    page_of = _page_index(pages)
    sections, current = [], None

    for offset, line in _lines_with_offsets(text):
        heading = _is_heading(line)
        if heading:
            if current:
                sections.append(current)
            current = {"number": heading[0], "heading": heading[1],
                       "body": [], "page": page_of(offset)}
        elif current is not None:
            current["body"].append(line)
        elif line.strip():
            current = {"number": "", "heading": "Preamble",
                       "body": [line], "page": page_of(offset)}

    if current:
        sections.append(current)

    sections = _merge_tables(sections)

    out = []
    for section in sections:
        body = "\n".join(section["body"]).strip()
        if not (body or section["number"]):
            continue
        out.append({"number": section["number"], "heading": section["heading"],
                    "body": body, "page": section["page"]})
    return out


_TABLE_RUN = 3


def _merge_tables(sections):
    """Fold a numbered list or table back into the section that introduces it.

    A holiday table reads as "1 Makar Sankranti Jan 14" ... "10 Christmas
    Day", which matches the heading pattern perfectly. The giveaway is that
    the numbers run consecutively from 1; real sections rarely restart, and
    each carries body text. The last row often picks up a page footer, so
    the run is detected on the numbering and the trailing text is kept.
    """
    out = []
    index = 0
    while index < len(sections):
        run = _run_length(sections, index)
        if run >= _TABLE_RUN and out:
            for row in sections[index:index + run]:
                out[-1]["body"].append(f"{row['number']}. {row['heading']}")
                out[-1]["body"].extend(row["body"])
            index += run
            continue
        out.append(sections[index])
        index += 1
    return out


def _run_length(sections, start):
    """How many sections from `start` form a 1,2,3... run of bare rows."""
    length = 0
    for offset, section in enumerate(sections[start:]):
        number = section["number"]
        if not number.isdigit() or int(number) != offset + 1:
            break
        # A row may trail a page footer, but it never holds a paragraph.
        if len("".join(section["body"]).strip()) > 200:
            break
        length += 1
    return length


def _lines_with_offsets(text):
    offset = 0
    for line in text.splitlines():
        yield offset, line
        offset += len(line) + 1


def _page_index(pages):
    """Map a character offset in the joined text back to a 1-based page."""
    bounds, running = [], 0
    for page in pages:
        running += len(page) + 1
        bounds.append(running)

    def lookup(offset):
        for index, end in enumerate(bounds):
            if offset < end:
                return index + 1
        return len(bounds) or 1

    return lookup


def ingest(document):
    """(Re)build a document's sections from its stored file. Returns a count.

    Failure is recorded on the row rather than raised, so a bad upload shows
    up in the admin list as "failed" with the reason, instead of a 500 and no
    trace of what was attempted.
    """
    from .models import PolicySection

    try:
        with document.file.open("rb") as handle:
            text, pages = extract(document.original_name or document.file.name,
                                  handle.read())
        sections = split_sections(text, pages)
        if not sections:
            raise ValueError("No readable sections found in this file.")
    except Exception as exc:                                   # noqa: BLE001
        document.status = document.STATUS_FAILED
        document.error = str(exc)[:500]
        document.save(update_fields=["status", "error", "updatedAt"])
        PolicySection.objects.filter(document=document).delete()
        return 0

    PolicySection.objects.filter(document=document).delete()
    PolicySection.objects.bulk_create([
        PolicySection(document=document, position=index, number=section["number"],
                      heading=section["heading"][:300], body=section["body"],
                      page=section["page"])
        for index, section in enumerate(sections)
    ])
    document.text = text
    document.page_count = len(pages)
    document.status = document.STATUS_READY
    document.error = ""
    document.save(update_fields=["text", "page_count", "status", "error", "updatedAt"])
    return len(sections)
