"""Drop the approval step: a sheet is shared with HR, not submitted to it.

The old flow had HR approve or reject a month. It does not any more -- an
employee sends the finished month and that is the end of it -- so the three
review columns go and the four statuses collapse into two.

The data mapping: anything that had been sent to HR (submitted or approved)
is `shared`; anything HR had sent back (rejected) is a `draft` again, which
is what rejecting it meant.
"""

from django.db import migrations, models


def to_shared(apps, schema_editor):
    Timesheet = apps.get_model("timesheet", "Timesheet")
    Timesheet.objects.filter(status__in=["submitted", "approved"]).update(status="shared")
    Timesheet.objects.filter(status="rejected").update(status="draft")


def back_to_submitted(apps, schema_editor):
    Timesheet = apps.get_model("timesheet", "Timesheet")
    Timesheet.objects.filter(status="shared").update(status="submitted")


class Migration(migrations.Migration):

    dependencies = [("timesheet", "0001_initial")]

    operations = [
        # Rename first, so the timestamp of a month already sent to HR is kept
        # rather than dropped and recreated empty.
        migrations.RenameField("timesheet", "submitted_at", "shared_at"),
        migrations.RunPython(to_shared, back_to_submitted),
        migrations.RemoveField("timesheet", "reviewed_at"),
        migrations.RemoveField("timesheet", "reviewed_by"),
        migrations.RemoveField("timesheet", "review_note"),
        migrations.AlterField(
            model_name="timesheet",
            name="status",
            field=models.CharField(
                choices=[("draft", "Draft"), ("shared", "Shared with HR")],
                default="draft", max_length=20),
        ),
    ]
