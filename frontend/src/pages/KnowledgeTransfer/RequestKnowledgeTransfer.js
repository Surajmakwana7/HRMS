import React, { useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { requestKnowledgeTransfer } from "APIs/knowledgeTransfer";

/** Label above the control: it stays visible once the field is filled. */
export function Field({ id, label, hint, children }) {
  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Typography component="label" htmlFor={id} sx={{ display: "block", mb: 0.75, fontWeight: 600 }}>
        {label}
        {hint && (
          <Typography component="span" color="text.secondary"> ({hint})</Typography>
        )}
      </Typography>
      {children}
    </Box>
  );
}

const EMPTY = {
  title: "",
  topic: "",
  summary: "",
  code_explanation: "",
  reference_links: "",
};

export default function RequestKnowledgeTransfer({
  open,
  onClose,
  onCreated,
  colleagues = [],
  projects = [],
}) {
  const isPhone = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const [form, setForm] = useState(EMPTY);
  const [receiver, setReceiver] = useState(null);
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY);
    setReceiver(null);
    setProject(null);
    setFiles([]);
  }, [open]);

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const canSubmit = useMemo(
    () => Boolean(form.title.trim() && receiver && !saving),
    [form.title, receiver, saving]
  );

  const addFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    setFiles((prev) => [...prev, ...picked]);
    // Reset the input so picking the same file twice still fires a change.
    event.target.value = "";
  };

  const submit = async () => {
    setSaving(true);
    try {
      const created = await requestKnowledgeTransfer({
        ...form,
        to_employee_id: receiver.id,
        project_id: project?.project_id || project?.id || "",
        files,
      });
      onCreated?.(created.knowledge_transfer);
      onClose?.();
    } catch {
      // The API module has already toasted the reason.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" fullScreen={isPhone}>
      <DialogTitle sx={{ pr: 6 }}>
        Share knowledge
        <Typography variant="body2" color="text.secondary">
          They will be asked to accept it, and it stays on the record once they do.
        </Typography>
        <IconButton
          onClick={onClose}
          sx={{ position: "absolute", right: 12, top: 12 }}
          aria-label="Close"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Field id="kt-receiver" label="Share with" hint="required">
            <Autocomplete
              id="kt-receiver"
              options={colleagues}
              value={receiver}
              onChange={(_event, value) => setReceiver(value)}
              getOptionLabel={(option) =>
                option.name || `${option.first_name || ""} ${option.last_name || ""}`.trim()
              }
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderInput={(params) => (
                <TextField {...params} placeholder="Choose a colleague" />
              )}
            />
          </Field>
          <Field id="kt-title" label="Title" hint="required">
            <TextField
              id="kt-title"
              placeholder="Payments service — retries and reconciliation"
              value={form.title}
              onChange={set("title")}
              fullWidth
            />
          </Field>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Field id="kt-topic" label="Topic" hint="optional">
              <TextField
                id="kt-topic"
                placeholder="Payments"
                value={form.topic}
                onChange={set("topic")}
                fullWidth
              />
            </Field>
            <Field id="kt-project" label="Related project" hint="optional">
              <Autocomplete
                id="kt-project"
                sx={{ width: "100%" }}
                options={projects}
                value={project}
                onChange={(_event, value) => setProject(value)}
                getOptionLabel={(option) => option.title || ""}
                isOptionEqualToValue={(option, value) =>
                  (option.project_id || option.id) === (value.project_id || value.id)
                }
                renderInput={(params) => (
                  <TextField {...params} placeholder="Choose a project" />
                )}
              />
            </Field>
          </Stack>
          <Field id="kt-summary" label="What they need to know">
            <TextField
              id="kt-summary"
              value={form.summary}
              onChange={set("summary")}
              multiline
              minRows={4}
              fullWidth
            />
          </Field>
          <Field id="kt-code" label="Code explanation" hint="optional">
            <TextField
              id="kt-code"
              placeholder="Which files, which entry points, what to watch out for"
              value={form.code_explanation}
              onChange={set("code_explanation")}
              multiline
              minRows={4}
              fullWidth
            />
          </Field>
          <Field id="kt-links" label="Reference links" hint="optional">
            <TextField
              id="kt-links"
              placeholder="One per line — repos, dashboards, docs"
              value={form.reference_links}
              onChange={set("reference_links")}
              multiline
              minRows={2}
              fullWidth
            />
          </Field>

          <Box>
            <Button
              component="label"
              variant="outlined"
              startIcon={<AttachFileIcon />}
              size="small"
            >
              Attach documents
              <input hidden multiple type="file" onChange={addFiles} />
            </Button>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1.5, gap: 1 }}>
              {files.map((file, index) => (
                <Chip
                  key={`${file.name}-${index}`}
                  label={file.name}
                  onDelete={() =>
                    setFiles((prev) => prev.filter((_item, i) => i !== index))
                  }
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" disabled={!canSubmit} onClick={submit}>
          {saving ? "Sending…" : "Request transfer"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
