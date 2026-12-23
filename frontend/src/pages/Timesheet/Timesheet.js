import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  MenuItem,
  TextField,
  Tab,
  Tabs,
  Tooltip,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import moment from "moment";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";
import {
  MONTHS,
  STATUS_COLORS,
  STATUS_LABELS,
  addTimesheetEntry,
  createTimesheet,
  deleteTimesheetEntry,
  exportTimesheetCsv,
  getTimesheet,
  listTimesheets,
  submitTimesheet,
  timesheetSummary,
  updateTimesheetEntry,
} from "APIs/timesheet";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";
import AddEntryDialog from "./AddEntryDialog";
import TimesheetReview from "./TimesheetReview";

const pad = (n) => String(n).padStart(2, "0");

function EmptyState({ title, text }) {
  return (
    <div className="px-5 py-14 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-link">
        <PendingActionsOutlinedIcon />
      </span>
      <p className="m-0 mt-4 text-base font-semibold">{title}</p>
      {text && <p className="m-0 mt-1 text-sm text-muted">{text}</p>}
    </div>
  );
}

export default function Timesheet() {
  const isHr = Boolean(useInstance(AI_getUserData)?.data?.user?.is_access_to_employee);
  const [tab, setTab] = useState("mine");

  if (!isHr) return <MyTimesheet />;
  return (
    <>
      <Tabs value={tab} onChange={(_event, value) => setTab(value)} sx={{ mb: 1 }}>
        <Tab value="mine" label="My timesheet" />
        <Tab value="team" label="Team approvals" />
      </Tabs>
      {tab === "mine" ? <MyTimesheet /> : <TimesheetReview />}
    </>
  );
}

function MyTimesheet() {
  useStorePageName({ data: "Timesheet" });

  const today = moment();
  const [months, setMonths] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [projects, setProjects] = useState([]);
  const [newMonth, setNewMonth] = useState(today.month() + 1);
  const [newYear, setNewYear] = useState(today.year());

  const loadMonths = useCallback(async () => {
    const [list, counts] = await Promise.all([
      listTimesheets().catch(() => ({})),
      timesheetSummary().catch(() => ({})),
    ]);
    const rows = list?.rows ?? [];
    setMonths(rows);
    setSummary(counts?.summary ?? {});
    return rows;
  }, []);

  const openSheet = useCallback(async (id) => {
    if (!id) {
      setSheet(null);
      return;
    }
    const data = await getTimesheet(id).catch(() => null);
    setSheet(data?.timesheet ?? null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const rows = await loadMonths();
      if (cancelled) return;
      // Land on the current month when there is one, otherwise the newest.
      const current =
        rows.find(
          (row) => row.year === today.year() && row.month === today.month() + 1
        ) || rows[0];
      await openSheet(current?.id);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadMonths, openSheet]);

  // The project picker is only needed once the dialog opens.
  useEffect(() => {
    if (!dialogOpen || projects.length) return;
    fetch(`${process.env.REACT_APP_API}/project-names`, {
      headers: { Authorization: localStorage.getItem("token") },
    })
      .then((res) => res.json())
      .then((data) => setProjects(data?.rows ?? []))
      .catch(() => {});
  }, [dialogOpen, projects.length]);

  const refresh = async (id) => {
    await loadMonths();
    await openSheet(id ?? sheet?.id);
  };

  const onCreateMonth = async () => {
    setBusy(true);
    try {
      const data = await createTimesheet(newYear, newMonth);
      await loadMonths();
      setSheet(data?.timesheet ?? null);
    } catch {
      /* toasted */
    } finally {
      setBusy(false);
    }
  };

  const onSaveEntry = async (entry) => {
    if (editing) {
      await updateTimesheetEntry(editing.id, entry);
      await refresh();
      return;
    }
    const data = await addTimesheetEntry(entry);
    // The month comes back whole, so the day groups re-render without a
    // second round trip. A line dated into another month lands elsewhere,
    // and then the list is what has to change.
    if (data?.timesheet?.id === sheet?.id) {
      setSheet(data.timesheet);
      timesheetSummary().then((c) => setSummary(c?.summary ?? {})).catch(() => {});
    } else {
      await refresh(data?.timesheet?.id);
    }
  };

  const onDeleteEntry = async (entry) => {
    setBusy(true);
    try {
      await deleteTimesheetEntry(entry.id);
      await refresh();
    } catch {
      /* toasted */
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async () => {
    setBusy(true);
    try {
      const data = await submitTimesheet(sheet.id);
      setSheet(data?.timesheet ?? sheet);
      await loadMonths();
    } catch {
      /* toasted */
    } finally {
      setBusy(false);
    }
  };

  const monthBounds = useMemo(() => {
    if (!sheet) return {};
    const start = moment(`${sheet.year}-${pad(sheet.month)}-01`);
    return {
      min: start.format("YYYY-MM-DD"),
      max: start.clone().endOf("month").format("YYYY-MM-DD"),
    };
  }, [sheet]);

  const years = useMemo(() => {
    const set = new Set([today.year(), today.year() - 1]);
    months.forEach((row) => set.add(row.year));
    return [...set].sort((a, b) => b - a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months]);

  const editable = Boolean(sheet?.can_edit);

  const chips = [
    { label: `${summary.hours_this_month ?? 0}h this month`, color: "primary" },
    summary.draft ? { label: `${summary.draft} in draft`, color: "info" } : null,
    summary.submitted
      ? { label: `${summary.submitted} awaiting approval`, color: "warning" }
      : null,
    summary.approved ? { label: `${summary.approved} approved`, color: "success" } : null,
    summary.rejected ? { label: `${summary.rejected} sent back`, color: "error" } : null,
  ].filter(Boolean);

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Timesheet</h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            Write down what you worked on each day and how long it took, then submit
            the month for approval. You can also tell EVA: “add 2 hours on the
            payment gateway today”.
          </p>
        </div>
        {editable && (
          <Button
            variant="contained"
            size="large"
            startIcon={<AddIcon />}
            onClick={openAdd}
            sx={{ width: { xs: "100%", sm: "auto" } }}
          >
            Add entry
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <StatusPill key={chip.label} label={chip.label} color={chip.color} />
        ))}
      </div>

      <section className="overflow-hidden card-soft">
        {/* ---------------------------------------------- month selection */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-0 border-b border-solid border-border/60 p-4">
          <TextField
            select
            size="small"
            label="Month"
            value={sheet?.id ?? ""}
            onChange={(event) => openSheet(event.target.value)}
            sx={{ width: { xs: "100%", sm: 240 } }}
          >
            {months.map((row) => (
              <MenuItem key={row.id} value={row.id}>
                {row.period_label} · {row.total_hours}h
              </MenuItem>
            ))}
            {!months.length ? <MenuItem value="">No timesheets yet</MenuItem> : null}
          </TextField>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <TextField
              select
              size="small"
              label="New month"
              value={newMonth}
              onChange={(event) => setNewMonth(Number(event.target.value))}
              sx={{ flex: { xs: 1, sm: "none" }, minWidth: 130 }}
            >
              {MONTHS.map((name, index) => (
                <MenuItem key={name} value={index + 1}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Year"
              value={newYear}
              onChange={(event) => setNewYear(Number(event.target.value))}
              sx={{ minWidth: 100 }}
            >
              {years.map((year) => (
                <MenuItem key={year} value={year}>
                  {year}
                </MenuItem>
              ))}
            </TextField>
            <Button
              variant="outlined"
              onClick={onCreateMonth}
              disabled={busy}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              Create timesheet
            </Button>
          </div>
        </div>

        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={28} />
          </Box>
        ) : !sheet ? (
          <EmptyState
            title="No timesheet yet"
            text="Pick a month above and create one, then write your first day."
          />
        ) : (
          <>
            {/* ------------------------------------------- sheet header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-0 border-b border-solid border-border/60 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="m-0 text-lg font-bold">{sheet.period_label}</h2>
                  <StatusPill
                    label={STATUS_LABELS[sheet.status] || sheet.status}
                    color={STATUS_COLORS[sheet.status]}
                  />
                </div>
                <p className="m-0 mt-1 text-sm text-muted">
                  {sheet.total_hours}h over {sheet.days_logged}{" "}
                  {sheet.days_logged === 1 ? "day" : "days"}
                </p>
                {sheet.status === "rejected" && sheet.review_note ? (
                  <p className="m-0 mt-1 text-sm text-danger">Sent back: {sheet.review_note}</p>
                ) : null}
                {sheet.status === "approved" ? (
                  <p className="m-0 mt-1 text-sm text-muted">
                    Approved
                    {sheet.reviewed_by ? ` by ${sheet.reviewed_by.name || "HR"}` : ""}
                    {sheet.reviewed_at
                      ? ` on ${moment(sheet.reviewed_at).format("DD MMM YYYY")}`
                      : ""}
                    .
                  </p>
                ) : null}
                {sheet.status === "submitted" ? (
                  <p className="m-0 mt-1 text-sm text-muted">
                    Submitted{" "}
                    {sheet.submitted_at ? moment(sheet.submitted_at).format("DD MMM YYYY") : ""}.
                    Nothing can be changed until it is reviewed.
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outlined"
                  startIcon={<FileDownloadOutlinedIcon />}
                  onClick={() =>
                    exportTimesheetCsv(
                      sheet.id,
                      `timesheet-${sheet.year}-${pad(sheet.month)}.csv`
                    )
                  }
                >
                  Export CSV
                </Button>
                {sheet.can_submit ? (
                  <Button
                    variant="contained"
                    startIcon={<SendOutlinedIcon />}
                    onClick={() => setConfirmSubmit(true)}
                    disabled={busy}
                  >
                    Submit for approval
                  </Button>
                ) : null}
              </div>
            </div>

            {/* ---------------------------------------- day-wise entries */}
            {!(sheet.days || []).length ? (
              <EmptyState
                title={`Nothing written for ${sheet.period_label} yet`}
                text={editable ? "Add your first entry to start the month." : ""}
              />
            ) : (
              sheet.days.map((day) => (
                <div key={day.date}>
                  <div className="flex items-center justify-between gap-3 bg-page px-4 py-2 text-sm font-semibold">
                    <h3 className="m-0 text-sm font-semibold">
                      {moment(day.date).format("ddd, DD MMM")}
                    </h3>
                    <span className="text-muted">{day.hours}h</span>
                  </div>
                  <ul className="m-0 list-none p-0">
                    {day.entries.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-start gap-3 border-0 border-b border-solid border-border/60 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="m-0 break-words text-base font-semibold">{entry.task_title}</p>
                          {entry.project_title || entry.work_type ? (
                            <p className="m-0 mt-0.5 text-sm text-muted">
                              {[entry.project_title, entry.work_type].filter(Boolean).join(" · ")}
                            </p>
                          ) : null}
                          {entry.description ? (
                            <p className="m-0 mt-1 whitespace-pre-line break-words text-sm">
                              {entry.description}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 py-1 font-semibold">{entry.hours}h</span>
                        {editable ? (
                          <div className="flex shrink-0">
                            <Tooltip title="Edit">
                              <IconButton
                                size="small"
                                aria-label={`Edit ${entry.task_title}`}
                                onClick={() => {
                                  setEditing(entry);
                                  setDialogOpen(true);
                                }}
                              >
                                <EditOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Remove">
                              <IconButton
                                size="small"
                                color="error"
                                aria-label={`Remove ${entry.task_title}`}
                                onClick={() => setRemoving(entry)}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </>
        )}
      </section>

      <ConfirmDeleteDialog
        openStatus={Boolean(removing)}
        loading={busy}
        confirmText={`Remove "${removing?.task_title ?? ""}" from your timesheet?`}
        confirmAction={async (yes) => {
          if (yes) await onDeleteEntry(removing);
          setRemoving(null);
        }}
      />
      <ConfirmDeleteDialog
        openStatus={confirmSubmit}
        loading={busy}
        icon={<SendOutlinedIcon color="primary" sx={{ fontSize: 48 }} />}
        btnLable="Submit"
        confirmText={`Submit ${sheet?.period_label ?? "this month"}? You cannot change it until HR reviews it.`}
        confirmAction={async (yes) => {
          if (yes) await onSubmit();
          setConfirmSubmit(false);
        }}
      />
      <AddEntryDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditing(null);
        }}
        onSave={onSaveEntry}
        projects={projects}
        entry={editing}
        defaultDate={
          sheet && !(sheet.year === today.year() && sheet.month === today.month() + 1)
            ? monthBounds.min
            : today.format("YYYY-MM-DD")
        }
        minDate={editing ? monthBounds.min : undefined}
        maxDate={editing ? monthBounds.max : undefined}
      />
    </div>
  );
}
