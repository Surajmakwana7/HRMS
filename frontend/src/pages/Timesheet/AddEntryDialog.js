import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import moment from "moment";
import { WORK_TYPES } from "APIs/timesheet";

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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{entry ? "Edit entry" : "What did you work on?"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Date"
              type="date"
              value={form.date}
              onChange={set("date")}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: minDate, max: maxDate }}
              fullWidth
            />
            <TextField
              label="Hours"
              type="number"
              value={form.hours}
              onChange={set("hours")}
              inputProps={{ min: 0.25, max: 24, step: 0.25 }}
              placeholder="2"
              fullWidth
            />
          </Stack>

          <TextField
            label="Task"
            value={form.task_title}
            onChange={set("task_title")}
            placeholder="Payment gateway retries"
            required
            fullWidth
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              select
              label="Work type"
              value={form.work_type}
              onChange={set("work_type")}
              fullWidth
            >
              <MenuItem value="">—</MenuItem>
              {WORK_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </TextField>
            <Autocomplete
              options={projects}
              getOptionLabel={(option) => option.title || option.name || ""}
              value={projects.find((p) => p.id === form.project_id) || null}
              onChange={(_event, value) =>
                setForm((prev) => ({ ...prev, project_id: value?.id ?? null }))
              }
              renderInput={(params) => <TextField {...params} label="Project" />}
              fullWidth
            />
          </Stack>

          <TextField
            label="Details"
            value={form.description}
            onChange={set("description")}
            placeholder="What actually changed, or what the time went on."
            multiline
            rows={3}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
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
