"""Load a policy file from disk into the library.

The HTTP endpoint is how HR will do this from the admin panel; this is the
same pipeline for seeding, migrations and a shell when a file is already on
the server.

    manage.py ingest_policy "Leave Policy" leave.pdf --doc-version 2026
    manage.py ingest_policy --list
"""
from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand, CommandError

from assistant.ingest import ingest
from assistant.models import PolicyDocument


class Command(BaseCommand):
    help = "Ingest a policy document so AskHR can cite it."

    def add_arguments(self, parser):
        parser.add_argument("title", nargs="?")
        parser.add_argument("path", nargs="?")
        parser.add_argument("--doc-version", default="",
                            help="Policy version label, e.g. 2026.")
        parser.add_argument("--effective-from", default=None)
        parser.add_argument("--list", action="store_true")
        parser.add_argument("--replace", action="store_true",
                            help="Deactivate existing documents with this title.")

    def handle(self, *args, **options):
        if options["list"]:
            for row in PolicyDocument.objects.filter(is_deleted=False):
                flag = "active " if row.is_active else "retired"
                self.stdout.write(
                    f"  #{row.id} {flag} {row.title!r} v{row.version or '-'} "
                    f"{row.page_count}p {row.sections.count()}s {row.status}")
            return

        title, path = options["title"], options["path"]
        if not (title and path):
            raise CommandError("Give a title and a file path, or use --list.")
        source = Path(path)
        if not source.exists():
            raise CommandError(f"No such file: {source}")

        if options["replace"]:
            count = (PolicyDocument.objects
                     .filter(title=title, is_deleted=False, is_active=True)
                     .update(is_active=False))
            if count:
                self.stdout.write(f"  retired {count} earlier version(s) of {title!r}")

        with source.open("rb") as handle:
            document = PolicyDocument.objects.create(
                title=title,
                file=File(handle, name=source.name),
                original_name=source.name,
                version=options["doc_version"],
                effective_from=options["effective_from"] or None,
            )

        count = ingest(document)
        document.refresh_from_db()
        if document.status == PolicyDocument.STATUS_FAILED:
            raise CommandError(document.error)
        self.stdout.write(self.style.SUCCESS(
            f"  {title!r}: {document.page_count} pages, {count} sections"))
