import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import moment from "moment";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  exportTimesheetCsv,
  getTimesheet,
  listTimesheets,
} from "APIs/timesheet";
import { Initials } from "pages/dashboard/Panels";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";

const nameOf = (employee) =>
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() || "—";

// HR only reads here: nobody approves a timesheet, and changing
// somebody's hours is not possible, on purpose.
export default function TimesheetReview() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await listTimesheets({ scope: "all", status: "shared" }).catch(() => ({}));
    // The newest share comes first.
    setRows(
      [...(data?.rows ?? [])].sort((a, b) =>
        (b.shared_at || "").localeCompare(a.shared_at || "")
      )
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const open = async (row) => {
    const data = await getTimesheet(row.id).catch(() => null);
    setSheet(data?.timesheet ?? null);
  };

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Team timesheets</h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            Months your team has shared with HR. Open one to see each day.
          </p>
        </div>
      </div>

      <section className="overflow-hidden card-soft">
        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}><CircularProgress size={28} /></Box>
        ) : !rows.length ? (
          <p className="m-0 px-5 py-14 text-center text-muted">
            Nobody has shared a timesheet yet.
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
                    {row.shared_at
                      ? `, shared ${moment(row.shared_at).format("DD MMM")}`
                      : ""}
                  </p>
                </div>
                <StatusPill label={STATUS_LABELS[row.status]} color={STATUS_COLORS[row.status]} />
                <Button size="small" variant="outlined" onClick={() => open(row)}>
                  View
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
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
          <Button onClick={() => exportTimesheetCsv(sheet.id)}>Export CSV</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
