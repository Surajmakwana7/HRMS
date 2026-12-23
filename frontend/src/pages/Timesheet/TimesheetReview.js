import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from "@mui/material";
import moment from "moment";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  exportTimesheetCsv,
  getTimesheet,
  listTimesheets,
  reopenTimesheet,
  reviewTimesheet,
} from "APIs/timesheet";
import { Initials } from "pages/dashboard/Panels";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";

const nameOf = (employee) =>
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() || "—";

// HR reads and decides here. Changing somebody's hours is not possible, on purpose.
export default function TimesheetReview() {
  const [status, setStatus] = useState("submitted");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await listTimesheets({ scope: "all", status }).catch(() => ({}));
    // Whoever has waited longest comes first.
    setRows(
      [...(data?.rows ?? [])].sort((a, b) =>
        (a.submitted_at || "").localeCompare(b.submitted_at || "")
      )
    );
    setLoading(false);
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const open = async (row) => {
    const data = await getTimesheet(row.id).catch(() => null);
    setNote("");
    setSheet(data?.timesheet ?? null);
  };

  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
      setSheet(null);
      await load();
    } catch {
      /* toasted */
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Team timesheets</h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            Open a month to see each day, then approve it or send it back with a reason.
          </p>
        </div>
        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          sx={{ width: { xs: "100%", sm: 200 } }}
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <MenuItem key={value} value={value}>{label}</MenuItem>
          ))}
        </TextField>
      </div>

      <section className="overflow-hidden card-soft">
        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}><CircularProgress size={28} /></Box>
        ) : !rows.length ? (
          <p className="m-0 px-5 py-14 text-center text-muted">
            No timesheets with this status.
          </p>
        ) : (
          <ul className="m-0 list-none p-0">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center gap-3 border-0 border-b border-solid border-border/60 p-4 last:border-b-0"
              >
                <Initials name={nameOf(row.employee)} />
                <div className="min-w-0 flex-1">
                  <p className="m-0 font-semibold">{nameOf(row.employee)}</p>
                  <p className="m-0 mt-0.5 text-sm text-muted">
                    {row.period_label}, {row.total_hours}h over {row.days_logged}{" "}
                    {row.days_logged === 1 ? "day" : "days"}
                    {row.submitted_at
                      ? `, sent ${moment(row.submitted_at).format("DD MMM")}`
                      : ""}
                  </p>
                </div>
                <StatusPill label={STATUS_LABELS[row.status]} color={STATUS_COLORS[row.status]} />
                <Button size="small" variant="outlined" onClick={() => open(row)}>
                  {row.can_review ? "Review" : "View"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={Boolean(sheet)} onClose={() => setSheet(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {nameOf(sheet?.employee)}, {sheet?.period_label} ({sheet?.total_hours}h)
        </DialogTitle>
        <DialogContent dividers>
          {(sheet?.days ?? []).map((day) => (
            <div key={day.date} className="mb-3">
              <p className="m-0 flex justify-between text-sm font-semibold">
                <span>{moment(day.date).format("ddd, DD MMM")}</span>
                <span className="text-muted">{day.hours}h</span>
              </p>
              {day.entries.map((entry) => (
                <p key={entry.id} className="m-0 mt-1 break-words text-sm text-muted">
                  {entry.hours}h {entry.task_title}
                  {entry.project_title ? ` (${entry.project_title})` : ""}
                </p>
              ))}
            </div>
          ))}
          {sheet?.review_note ? (
            <p className="m-0 text-sm">Reviewer note: {sheet.review_note}</p>
          ) : null}
          {sheet?.can_review && (
            <TextField
              fullWidth
              multiline
              minRows={2}
              margin="normal"
              label="Note to the employee"
              helperText="Needed when you send it back."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
          <Button onClick={() => exportTimesheetCsv(sheet.id)}>Export CSV</Button>
          {sheet?.status === "approved" && (
            <Button disabled={busy} onClick={() => act(() => reopenTimesheet(sheet.id))}>
              Reopen
            </Button>
          )}
          {sheet?.can_review && (
            <>
              <Button
                color="error"
                disabled={busy || !note.trim()}
                onClick={() => act(() => reviewTimesheet(sheet.id, "reject", note.trim()))}
              >
                Send back
              </Button>
              <Button
                variant="contained"
                disabled={busy}
                onClick={() => act(() => reviewTimesheet(sheet.id, "approve", note.trim()))}
              >
                Approve
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </div>
  );
}
