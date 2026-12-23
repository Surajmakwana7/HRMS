import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";
import { useStorePageName } from "utils/CustomHook";
import {
  deletePolicy,
  listPolicies,
  policySections,
  setPolicyActive,
  uploadPolicy,
} from "APIs/policyLibrary";

const BLANK = { title: "", version: "", file: null, replaces: null };

function pillOf(row) {
  if (row.status === "failed") return { label: "Could not be read", color: "error" };
  return row.is_active
    ? { label: "In use", color: "success" }
    : { label: "Retired", color: "default" };
}

export default function PolicyLibrary() {
  useStorePageName({ data: "Policy Library" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);
  const [reading, setReading] = useState(null);
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async () => {
    const data = await listPolicies().catch(() => ({}));
    setRows(data?.rows ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
      setForm(null);
    } catch {
      /* toasted */
    } finally {
      // A file that could not be read is still listed, with the reason.
      await load();
      setBusy(false);
    }
  };

  const read = async (row) => {
    const data = await policySections(row.id).catch(() => null);
    if (data) setReading({ title: row.title, sections: data.rows ?? [] });
  };

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Policy library</h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            EVA answers policy questions from these documents. Upload one and EVA can use it
            straight away.
          </p>
        </div>
        <Button
          variant="contained"
          size="large"
          startIcon={<UploadFileOutlinedIcon />}
          onClick={() => setForm(BLANK)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Upload policy
        </Button>
      </div>

      <section className="overflow-hidden card-soft">
        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}><CircularProgress size={28} /></Box>
        ) : !rows.length ? (
          <p className="m-0 px-5 py-14 text-center text-muted">No policies uploaded yet.</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center gap-3 border-0 border-b border-solid border-border/60 p-4 last:border-b-0"
              >
                <div className="min-w-[12rem] flex-1">
                  <p className="m-0 break-words font-semibold">
                    {row.title} {row.version}
                  </p>
                  <p className="m-0 mt-0.5 text-sm text-muted">
                    {row.error || `${row.section_count} sections, ${row.original_name}`}
                  </p>
                </div>
                <StatusPill {...pillOf(row)} />
                <div className="flex flex-wrap gap-1">
                  <Button size="small" onClick={() => read(row)}>Read</Button>
                  <Button
                    size="small"
                    onClick={() => setForm({ ...BLANK, title: row.title, replaces: row.id })}
                  >
                    Replace
                  </Button>
                  <Button
                    size="small"
                    disabled={busy}
                    onClick={() => act(() => setPolicyActive(row.id, !row.is_active))}
                  >
                    {row.is_active ? "Retire" : "Use again"}
                  </Button>
                  <Button size="small" color="error" onClick={() => setRemoving(row)}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?.replaces ? "Replace policy" : "Upload policy"}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            margin="normal"
            label="Title"
            value={form?.title ?? ""}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Version (optional)"
            value={form?.version ?? ""}
            onChange={(event) => setForm({ ...form, version: event.target.value })}
          />
          <Button component="label" variant="outlined" fullWidth sx={{ mt: 1 }}>
            {form?.file?.name || "Choose a PDF, Word or text file"}
            <input
              hidden
              type="file"
              accept=".pdf,.docx,.md,.txt"
              onChange={(event) => setForm({ ...form, file: event.target.files[0] ?? null })}
            />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={busy || !form?.file || !form?.title.trim()}
            onClick={() => act(() => uploadPolicy(form))}
          >
            Upload
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(reading)} onClose={() => setReading(null)} fullWidth maxWidth="md">
        <DialogTitle>{reading?.title}</DialogTitle>
        <DialogContent dividers>
          {(reading?.sections ?? []).map((section) => (
            <div key={section.id} className="mb-4">
              <h2 className="m-0 text-base font-semibold">{section.number} {section.heading}</h2>
              <p className="m-0 mt-1 whitespace-pre-line text-sm text-muted">{section.body}</p>
            </div>
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReading(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDeleteDialog
        openStatus={Boolean(removing)}
        loading={busy}
        confirmText={`Delete "${removing?.title ?? ""}"? EVA will stop using it.`}
        confirmAction={async (yes) => {
          if (yes) await act(() => deletePolicy(removing.id));
          setRemoving(null);
        }}
      />
    </div>
  );
}
