import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  useMediaQuery,
} from "@mui/material";
import moment from "moment";
import { WORK_TYPES } from "APIs/timesheet";
import { Field } from "pages/KnowledgeTransfer/RequestKnowledgeTransfer";

const blank = (date) => ({
  date: date || moment().format("YYYY-MM-DD"),
  task_title: "",
  hours: "",
  work_type: "",
  description: "",
  project_id: null,
});

export default function AddEntryDialog({
  open,
  onClose,
  onSave,
  projects = [],
  entry,
  defaultDate,
  minDate,
  maxDate,
}) {
  const isPhone = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const [form, setForm] = useState(blank(defaultDate));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    // Editing reuses this dialog, so the form is seeded from the entry when
    // there is one and reset when there is not.
    setForm(
      entry
        ? {
            date: entry.date,
            task_title: entry.task_title || "",
            hours: String(entry.hours ?? ""),
            work_type: entry.work_type || "",
            description: entry.description || "",
            project_id: entry.project_id ?? null,
          }
        : blank(defaultDate)
    );
  }, [open, entry, defaultDate]);

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const valid = form.task_title.trim() && Number(form.hours) > 0;

  const save = async () => {
    setSaving(true);
    try {
      await onSave({
        ...form,
        task_title: form.task_title.trim(),
        hours: Number(form.hours),
      });
      onClose();
    } catch {
      // The API helper has already toasted the reason.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isPhone}>
      <DialogTitle>{entry ? "Edit entry" : "What did you work on?"}</DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Field id="ts-task" label="Task" hint="required">
            <TextField
              id="ts-task"
              value={form.task_title}
              onChange={set("task_title")}
              placeholder="Payment gateway retries"
              inputProps={{ maxLength: 200 }}
              fullWidth
            />
          </Field>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Field id="ts-date" label="Date">
              <TextField
                id="ts-date"
                type="date"
                value={form.date}
                onChange={set("date")}
                inputProps={{ min: minDate, max: maxDate }}
                fullWidth
              />
            </Field>
            <Field id="ts-hours" label="Hours" hint="required">
              <TextField
                id="ts-hours"
                type="number"
                value={form.hours}
                onChange={set("hours")}
                inputProps={{ min: 0.25, max: 24, step: 0.25 }}
                placeholder="2"
                fullWidth
              />
            </Field>
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Field id="ts-type" label="Work type" hint="optional">
              <Autocomplete
                id="ts-type"
                options={WORK_TYPES}
                value={form.work_type || null}
                onChange={(_event, value) =>
                  setForm((prev) => ({ ...prev, work_type: value || "" }))
                }
                renderInput={(params) => <TextField {...params} placeholder="Choose a type" />}
              />
            </Field>
            <Field id="ts-project" label="Project" hint="optional">
              <Autocomplete
                id="ts-project"
                options={projects}
                getOptionLabel={(option) => option.title || ""}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                value={projects.find((p) => p.id === form.project_id) || null}
                onChange={(_event, value) =>
                  setForm((prev) => ({ ...prev, project_id: value?.id ?? null }))
                }
                renderInput={(params) => <TextField {...params} placeholder="Choose a project" />}
              />
            </Field>
          </Stack>
          <Field id="ts-details" label="Details" hint="optional">
            <TextField
              id="ts-details"
              value={form.description}
              onChange={set("description")}
              placeholder="What changed, or what the time went on"
              multiline
              minRows={3}
              fullWidth
            />
          </Field>
        </Stack>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={!valid || saving}>
          {saving ? "Saving…" : entry ? "Save changes" : "Add to timesheet"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
