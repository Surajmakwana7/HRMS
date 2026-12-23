import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import moment from "moment";
import MainCard from "components/MainCard";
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
import AddEntryDialog from "./AddEntryDialog";

const pad = (n) => String(n).padStart(2, "0");

export default function Timesheet() {
  useStorePageName({ data: "Timesheet" });

  const today = moment();
  const [months, setMonths] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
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

  return (
    <MainCard
      title="Timesheet"
      secondary={
        sheet ? (
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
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
            {editable ? (
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                Add entry
              </Button>
            ) : null}
          </Stack>
        ) : null
      }
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Write down what you worked on each day and how long it took. One sheet
        per month — export it as CSV, or submit it for approval when the month
        is done. You can also just tell AskHR: “add 2 hours on the payment
        gateway today”.
      </Typography>

      <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        <Chip
          size="small"
          label={`${summary.hours_this_month ?? 0}h this month`}
          color="primary"
        />
        {summary.draft ? (
          <Chip size="small" label={`${summary.draft} in draft`} />
        ) : null}
        {summary.submitted ? (
          <Chip
            size="small"
            color="warning"
            label={`${summary.submitted} awaiting approval`}
          />
        ) : null}
        {summary.approved ? (
          <Chip size="small" color="success" label={`${summary.approved} approved`} />
        ) : null}
        {summary.rejected ? (
          <Chip size="small" color="error" label={`${summary.rejected} sent back`} />
        ) : null}
      </Stack>

      {/* ------------------------------------------------ month selection */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        alignItems={{ md: "center" }}
        sx={{ mb: 2 }}
      >
        <TextField
          select
          size="small"
          label="Month"
          value={sheet?.id ?? ""}
          onChange={(event) => openSheet(event.target.value)}
          sx={{ minWidth: 220 }}
        >
          {months.map((row) => (
            <MenuItem key={row.id} value={row.id}>
              {row.period_label} · {row.total_hours}h
            </MenuItem>
          ))}
          {!months.length ? <MenuItem value="">No timesheets yet</MenuItem> : null}
        </TextField>

        <Divider flexItem orientation="vertical" sx={{ display: { xs: "none", md: "block" } }} />

        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            select
            size="small"
            label="Create"
            value={newMonth}
            onChange={(event) => setNewMonth(Number(event.target.value))}
            sx={{ minWidth: 130 }}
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
          <Button variant="outlined" onClick={onCreateMonth} disabled={busy}>
            Create timesheet
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : !sheet ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            No timesheet yet. Pick a month above and create one — then write
            your first day.
          </Typography>
        </Paper>
      ) : (
        <>
          {/* --------------------------------------------- sheet header */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ sm: "center" }}
              spacing={1}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography variant="h5">{sheet.period_label}</Typography>
                <Chip
                  size="small"
                  label={STATUS_LABELS[sheet.status] || sheet.status}
                  color={STATUS_COLORS[sheet.status] || "default"}
                />
              </Stack>
              <Stack direction="row" spacing={3} alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Total hours
                  </Typography>
                  <Typography variant="h5">{sheet.total_hours}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Days logged
                  </Typography>
                  <Typography variant="h5">{sheet.days_logged}</Typography>
                </Box>
                {sheet.can_submit ? (
                  <Button
                    variant="contained"
                    startIcon={<SendOutlinedIcon />}
                    onClick={onSubmit}
                    disabled={busy}
                  >
                    Submit for approval
                  </Button>
                ) : null}
              </Stack>
            </Stack>

            {sheet.status === "rejected" && sheet.review_note ? (
              <Typography variant="body2" color="error" sx={{ mt: 1.5 }}>
                Sent back: {sheet.review_note}
              </Typography>
            ) : null}
            {sheet.status === "approved" ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Approved
                {sheet.reviewed_by
                  ? ` by ${sheet.reviewed_by.name || "HR"}`
                  : ""}
                {sheet.reviewed_at
                  ? ` on ${moment(sheet.reviewed_at).format("DD MMM YYYY")}`
                  : ""}
                .
              </Typography>
            ) : null}
            {sheet.status === "submitted" ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Submitted{" "}
                {sheet.submitted_at
                  ? moment(sheet.submitted_at).format("DD MMM YYYY")
                  : ""}{" "}
                — nothing can be changed until it is reviewed.
              </Typography>
            ) : null}
          </Paper>

          {/* ------------------------------------------ day-wise entries */}
          {!(sheet.days || []).length ? (
            <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                Nothing written for {sheet.period_label} yet.
              </Typography>
            </Paper>
          ) : (
            (sheet.days || []).map((day) => (
              <Box key={day.date} sx={{ mb: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 0.5 }}
                >
                  <Typography variant="subtitle1">
                    {moment(day.date).format("ddd, DD MMM")}
                  </Typography>
                  <Typography variant="subtitle2" color="text.secondary">
                    {day.hours}h
                  </Typography>
                </Stack>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Task</TableCell>
                      <TableCell>Project</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell align="right">Hours</TableCell>
                      <TableCell align="right" width={96} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {day.entries.map((entry) => (
                      <TableRow key={entry.id} hover>
                        <TableCell>
                          <Typography variant="body2">{entry.task_title}</Typography>
                          {entry.description ? (
                            <Typography variant="caption" color="text.secondary">
                              {entry.description}
                            </Typography>
                          ) : null}
                        </TableCell>
                        <TableCell>{entry.project_title || "—"}</TableCell>
                        <TableCell>{entry.work_type || "—"}</TableCell>
                        <TableCell align="right">{entry.hours}</TableCell>
                        <TableCell align="right">
                          {editable ? (
                            <>
                              <Tooltip title="Edit">
                                <IconButton
                                  size="small"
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
                                  onClick={() => onDeleteEntry(entry)}
                                  disabled={busy}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            ))
          )}
        </>
      )}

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
    </MainCard>
  );
}
