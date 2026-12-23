import React, { useEffect, useState } from "react";
import {
  Box,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import moment from "moment";
import { useStorePageName } from "utils/CustomHook";
import { AI_punch_analysis } from "APIs/user";
import { useInstance } from "easy-redux-http-call";

const OFFICE_COLORS = {
  "502":  { bg: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" },
  "509":  { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" },
  "503D": { bg: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))" },
};

const useStyles = makeStyles(() => ({
  root: { padding: "20px" },
  statCard: {
    padding: "16px 20px",
    borderRadius: "12px !important",
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  tableWrap: {
    overflowX: "auto",
    borderRadius: "12px",
    border: "1px solid rgb(var(--color-border))",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
  },
  th: {
    textAlign: "left",
    padding: "10px 14px",
    background: "rgb(var(--color-page))",
    fontWeight: 600,
    fontSize: "12px",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "rgb(var(--color-muted))",
    borderBottom: "1px solid rgb(var(--color-border))",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "10px 14px",
    borderBottom: "1px solid rgb(var(--color-border))",
    verticalAlign: "middle",
  },
  row: {
    cursor: "pointer",
    "&:last-child td": { borderBottom: "none" },
    "&:hover": { background: "rgb(var(--color-surface))" },
  },
  badge: {
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: "99px",
    fontSize: "11px",
    fontWeight: 700,
  },
  sessionRow: {
    "&:last-child td": { borderBottom: "none" },
  },
  timelineItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    paddingBottom: "10px",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    marginTop: 5,
    flexShrink: 0,
  },
  timelineLine: {
    width: 2,
    flexGrow: 1,
    minHeight: 20,
    marginLeft: 4,
    background: "rgb(var(--color-border))",
  },
}));

// Lunch and real out-of-office time per employee. The server splits every gap around the fixed
// 1:30-2:30 PM lunch window; the fallbacks keep older API responses working.
const getLunchMinutes = (e) =>
  e.lunch_minutes ?? (e.gaps || []).filter((g) => g.is_lunch_break).reduce((a, g) => a + g.gap_minutes, 0);
const getOutOfOfficeMinutes = (e) =>
  e.out_of_office_minutes ?? (e.total_gap_minutes || 0) - getLunchMinutes(e);

function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || minutes < 0) return "—";
  if (minutes === 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function StatCard({ label, value, icon, tone }) {
  const classes = useStyles();
  return (
    <Card className={classes.statCard} elevation={1}>
      <Box className={classes.iconBox} sx={{ background: `rgb(var(--color-tone-${tone}-soft))` }}>
        {React.cloneElement(icon, { sx: { color: `rgb(var(--color-tone-${tone}))`, fontSize: 24 } })}
      </Box>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
          {value ?? "—"}
        </Typography>
        <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
          {label}
        </Typography>
      </Box>
    </Card>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function DetailModal({ emp, date, open, onClose }) {
  const classes = useStyles();
  if (!emp) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {emp.full_name}
            <Typography component="span" variant="body2" sx={{ ml: 1.5, color: "rgb(var(--color-muted))", fontWeight: 400 }}>
              #{emp.emp_code}
            </Typography>
          </Typography>
          <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
            {emp.dept_name || "—"} &nbsp;·&nbsp; {date}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {/* Miss-punch warning banner */}
        {emp.miss_punch_count > 0 && (
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 2, p: 1.5, borderRadius: "8px", background: "rgb(var(--color-tone-orange-soft))", border: "1px solid rgb(var(--color-tone-orange) / 0.5)" }}>
            <WarningAmberIcon sx={{ color: "rgb(var(--color-tone-orange))", fontSize: 20, mt: 0.1, flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, color: "rgb(var(--color-tone-orange))" }}>
                {emp.miss_punch_count} missed punch{emp.miss_punch_count !== 1 ? "es" : ""} detected
              </Typography>
              <Typography variant="caption" sx={{ color: "rgb(var(--color-tone-orange))" }}>
                {emp.miss_punches.map((mp, i) => (
                  <span key={i}>
                    {mp.time} — {mp.type === "missing_in" ? "no IN scan before this OUT" : "no OUT scan before this IN"} ({mp.terminal_alias})
                    {i < emp.miss_punches.length - 1 ? " · " : ""}
                  </span>
                ))}
              </Typography>
            </Box>
          </Box>
        )}

        {/* Summary chips */}
        {(() => {
          const lunchMinutes = getLunchMinutes(emp);
          const otherGapMinutes = getOutOfOfficeMinutes(emp);
          return (
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mb: 3 }}>
              <Chip
                icon={<AccessTimeIcon />}
                label={`In Office: ${formatDuration(emp.total_in_minutes)}`}
                sx={{ background: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))", fontWeight: 600 }}
                size="small"
              />
              {lunchMinutes > 0 && (
                <Chip
                  label={`Lunch: ${formatDuration(lunchMinutes)}`}
                  sx={{ background: "rgb(var(--color-tone-yellow-soft))", color: "rgb(var(--color-tone-orange))", fontWeight: 600 }}
                  size="small"
                />
              )}
              {otherGapMinutes > 0 && (
                <Chip
                  icon={<LogoutOutlinedIcon />}
                  label={`Out of Office: ${formatDuration(otherGapMinutes)}`}
                  sx={{ background: "rgb(var(--color-tone-red-soft))", color: "rgb(var(--color-tone-orange))", fontWeight: 600 }}
                  size="small"
                />
              )}
              {emp.no_lunch_half_day && (
                <Chip label="Half day: no lunch break" sx={{ background: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))", fontWeight: 600 }} size="small" />
              )}
              <Chip
                label={`${emp.session_count} session${emp.session_count !== 1 ? "s" : ""}`}
                sx={{ background: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))", fontWeight: 600 }}
                size="small"
              />
              {emp.is_in_office ? (
                <Chip label="Currently In Office" sx={{ background: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))", fontWeight: 700 }} size="small" />
              ) : (
                <Chip label="Checked Out" sx={{ background: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))", fontWeight: 700 }} size="small" />
              )}
            </Box>
          );
        })()}

        <Grid container spacing={2.5}>
          {/* Sessions table */}
          <Grid item xs={12} sm={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: "rgb(var(--color-text))" }}>
              Sessions
            </Typography>
            <Box sx={{ border: "1px solid rgb(var(--color-border))", borderRadius: "8px", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr>
                    {["Entry", "Exit", "Duration", ""].map((h, i) => (
                      <th key={i} style={{ textAlign: "left", padding: "8px 12px", background: "rgb(var(--color-page))", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", color: "rgb(var(--color-muted))", borderBottom: "1px solid rgb(var(--color-border))" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {emp.sessions.length === 0 ? (
                    <tr><td colSpan={4} style={{ padding: "16px 12px", color: "rgb(var(--color-muted))", textAlign: "center" }}>No sessions</td></tr>
                  ) : (
                    emp.sessions.map((s, i) => (
                      <tr key={i} className={classes.sessionRow} style={{ borderBottom: "1px solid rgb(var(--color-border))", background: s.miss_punch ? "rgb(var(--color-tone-orange-soft))" : "transparent" }}>
                        <td style={{ padding: "8px 12px", fontFamily: "monospace" }}>{s.entry}</td>
                        <td style={{ padding: "8px 12px", fontFamily: "monospace" }}>
                          {s.is_open ? (
                            <span style={{ color: "rgb(var(--color-tone-green))", fontWeight: 600, fontSize: "12px" }}>{s.exit}</span>
                          ) : s.exit}
                        </td>
                        <td style={{ padding: "8px 12px", fontWeight: 600, color: "rgb(var(--color-tone-blue))" }}>
                          {formatDuration(s.duration_minutes - (s.lunch_minutes || 0))}
                          {s.lunch_minutes > 0 && (
                            <span style={{ display: "block", fontSize: "11px", fontWeight: 500, color: "rgb(var(--color-tone-orange))" }}>
                              excl. {formatDuration(s.lunch_minutes)} lunch
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "8px 12px" }}>
                          {s.miss_punch === "out" && (
                            <Tooltip title="No OUT scan — exit time is estimated from next IN scan">
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "11px", fontWeight: 700, color: "rgb(var(--color-tone-orange))" }}>
                                <WarningAmberIcon sx={{ fontSize: 13 }} /> Miss out
                              </span>
                            </Tooltip>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Box>
          </Grid>

          {/* Gaps table */}
          <Grid item xs={12} sm={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: "rgb(var(--color-text))" }}>
              Out-of-Office Gaps
            </Typography>
            <Box sx={{ border: "1px solid rgb(var(--color-border))", borderRadius: "8px", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr>
                    {["Left at", "Returned", "Gap", "Type"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "8px 12px", background: "rgb(var(--color-page))", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", color: "rgb(var(--color-muted))", borderBottom: "1px solid rgb(var(--color-border))" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {emp.gaps.length === 0 ? (
                    <tr><td colSpan={4} style={{ padding: "16px 12px", color: "rgb(var(--color-muted))", textAlign: "center" }}>No gaps recorded</td></tr>
                  ) : (
                    emp.gaps.map((g, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid rgb(var(--color-border))", background: g.is_lunch_break ? "rgb(var(--color-tone-yellow-soft))" : "transparent" }}>
                        <td style={{ padding: "8px 12px", fontFamily: "monospace" }}>{g.out_at}</td>
                        <td style={{ padding: "8px 12px", fontFamily: "monospace" }}>{g.in_at}</td>
                        <td style={{ padding: "8px 12px", fontWeight: 600, color: g.is_lunch_break ? "rgb(var(--color-tone-orange))" : "rgb(var(--color-tone-orange))" }}>
                          {formatDuration(g.gap_minutes)}
                        </td>
                        <td style={{ padding: "8px 12px" }}>
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {g.is_lunch_break && (
                              <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 700, background: "rgb(var(--color-tone-yellow-soft))", color: "rgb(var(--color-tone-orange))" }}>
                                Lunch {g.lunch_minutes != null ? formatDuration(g.lunch_minutes) : "Break"}
                              </span>
                            )}
                            {g.is_lunch_break && g.out_of_office_minutes > 0 && (
                              <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 700, background: "rgb(var(--color-tone-red-soft))", color: "rgb(var(--color-tone-orange))" }}>
                                Out {formatDuration(g.out_of_office_minutes)}
                              </span>
                            )}
                            {g.miss_punch === "in" && (
                              <Tooltip title="No IN scan — employee was back in office but forgot to scan in">
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 700, background: "rgb(var(--color-tone-orange-soft))", color: "rgb(var(--color-tone-orange))" }}>
                                  <WarningAmberIcon sx={{ fontSize: 12 }} /> Miss in
                                </span>
                              </Tooltip>
                            )}
                            {!g.is_lunch_break && !g.miss_punch && (
                              <span style={{ color: "rgb(var(--color-muted))", fontSize: "12px" }}>—</span>
                            )}
                          </Box>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Box>
          </Grid>

          {/* Punch timeline */}
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5, color: "rgb(var(--color-text))" }}>
              Raw Punch Timeline
            </Typography>
            {emp.timeline.some((t) => t.in_lunch) && (
              <Typography variant="caption" sx={{ display: "block", mb: 1.5, color: "rgb(var(--color-tone-orange))" }}>
                Punches between 1:30 PM and 2:30 PM are only recorded (highlighted). They are never counted in
                any total; the whole hour is lunch.
              </Typography>
            )}
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {emp.timeline.map((t, i) => {
                const isIn = t.device_type === "in";
                if (t.is_dummy) {
                  const tipText = t.dummy_type === "missing_in"
                    ? "Missing IN scan — employee was outside twice without scanning back in"
                    : "Missing OUT scan — employee scanned in twice without scanning out";
                  return (
                    <Tooltip key={i} title={tipText}>
                      <Box sx={{
                        display: "flex", alignItems: "center", gap: 0.75,
                        px: 1.5, py: 0.5, borderRadius: "8px",
                        border: "1.5px dashed rgb(var(--color-tone-orange))",
                        background: "rgb(var(--color-tone-orange-soft))",
                        cursor: "help",
                      }}>
                        <WarningAmberIcon sx={{ fontSize: 13, color: "rgb(var(--color-tone-orange))" }} />
                        <Typography variant="caption" sx={{ fontFamily: "monospace", fontWeight: 700, color: "rgb(var(--color-tone-orange))", fontStyle: "italic" }}>
                          {t.dummy_type === "missing_in" ? "MISSED IN" : "MISSED OUT"}
                        </Typography>
                      </Box>
                    </Tooltip>
                  );
                }
                const chip = (
                  <Box
                    key={i}
                    sx={{
                      display: "flex", alignItems: "center", gap: 0.75,
                      px: 1.5, py: 0.5, borderRadius: "8px",
                      border: t.in_lunch ? "1.5px dashed rgb(var(--color-tone-yellow))" : `1px solid ${isIn ? "rgb(var(--color-tone-green) / 0.5)" : "rgb(var(--color-tone-blue) / 0.5)"}`,
                      background: t.in_lunch ? "rgb(var(--color-tone-yellow-soft))" : isIn ? "rgb(var(--color-tone-green-soft))" : "rgb(var(--color-tone-blue-soft))",
                      opacity: t.is_double_scan ? 0.45 : 1,
                    }}
                  >
                    {isIn
                      ? <LoginOutlinedIcon sx={{ fontSize: 14, color: "rgb(var(--color-tone-green))" }} />
                      : <LogoutOutlinedIcon sx={{ fontSize: 14, color: "rgb(var(--color-tone-blue))" }} />
                    }
                    <Typography variant="caption" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                      {t.time}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))", fontSize: "11px" }}>
                      {t.terminal_alias}
                    </Typography>
                  </Box>
                );
                return t.in_lunch ? (
                  <Tooltip key={i} title="Recorded during the lunch break (1:30 - 2:30 PM). Not counted.">
                    {chip}
                  </Tooltip>
                ) : (
                  chip
                );
              })}
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function PunchAnalysis() {
  useStorePageName({ data: "Punch Analysis" });
  const classes = useStyles();
  const apiData = useInstance(AI_punch_analysis);

  const [date, setDate] = useState(todayStr());
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  const fetchData = (d) => {
    AI_punch_analysis.call({ params: { att_date: d } });
  };

  useEffect(() => {
    fetchData(date);
  }, []);

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setDate(newDate);
    if (newDate) fetchData(newDate);
  };

  const data = apiData?.data;
  const loading = apiData?.loading;
  const employees = data?.employees ?? [];

  const departments = ["all", ...Array.from(new Set(employees.map((e) => e.dept_name).filter(Boolean))).sort()];

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const sortIndicator = (col) => {
    if (sortCol !== col) return <span style={{ opacity: 0.25, marginLeft: 4 }}>↕</span>;
    return <span style={{ marginLeft: 4 }}>{sortDir === "asc" ? "▲" : "▼"}</span>;
  };

  const filtered = employees.filter((e) => {
    const matchSearch =
      !search ||
      e.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      String(e.emp_code).includes(search);
    const matchDept = deptFilter === "all" || e.dept_name === deptFilter;
    return matchSearch && matchDept;
  });

  const getGapExclLunch = (e) => getOutOfOfficeMinutes(e);

  const sortedFiltered = sortCol
    ? [...filtered].sort((a, b) => {
        let av, bv;
        if (sortCol === "gap_excl_lunch") {
          av = getGapExclLunch(a);
          bv = getGapExclLunch(b);
        } else if (sortCol === "is_in_office") {
          av = a.is_in_office ? 1 : 0;
          bv = b.is_in_office ? 1 : 0;
        } else {
          av = a[sortCol] ?? "";
          bv = b[sortCol] ?? "";
        }
        const cmp = typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
        return sortDir === "asc" ? cmp : -cmp;
      })
    : filtered;

  const totalInMinutes  = employees.reduce((s, e) => s + (e.total_in_minutes || 0), 0);
  const totalGapMinutes = employees.reduce((s, e) => s + getOutOfOfficeMinutes(e), 0);
  const stillInCount    = employees.filter((e) => e.is_in_office).length;

  return (
    <Box className={classes.root}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2.5, flexWrap: "wrap", gap: 1.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Punch Analysis
          </Typography>
          {data?.as_of && (
            <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
              Data as of {moment(data.as_of).format("D MMM YYYY, HH:mm")}
            </Typography>
          )}
        </Box>
        <TextField
          type="date"
          size="small"
          value={date}
          onChange={handleDateChange}
          inputProps={{ max: todayStr() }}
          sx={{ width: 170 }}
        />
      </Box>

      {/* Summary cards */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Employees Tracked"
            value={employees.length || (loading ? "…" : 0)}
            icon={<PeopleAltOutlinedIcon />}
            tone="purple"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Still In Office"
            value={stillInCount || (loading ? "…" : 0)}
            icon={<LoginOutlinedIcon />}
            tone="green"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total In-Office Time"
            value={loading ? "…" : formatDuration(totalInMinutes)}
            icon={<AccessTimeIcon />}
            tone="blue"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total Gap (excl. Lunch)"
            value={loading ? "…" : formatDuration(totalGapMinutes)}
            icon={<LogoutOutlinedIcon />}
            tone="orange"
          />
        </Grid>
      </Grid>

      {/* Filters */}
      <Box sx={{ display: "flex", gap: 1.5, mb: 2, flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          size="small"
          placeholder="Search name or emp code…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 220 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: "rgb(var(--color-muted))" }} />
              </InputAdornment>
            ),
          }}
        />
        <Select
          size="small"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          sx={{ minWidth: 170, fontSize: "13px" }}
        >
          <MenuItem value="all">All Departments</MenuItem>
          {departments.filter((d) => d !== "all").map((d) => (
            <MenuItem key={d} value={d}>{d}</MenuItem>
          ))}
        </Select>
        <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))", ml: "auto" }}>
          Click any row to see detailed punch timeline
        </Typography>
      </Box>

      {/* Table */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={36} />
        </Box>
      ) : (
        <Box className={classes.tableWrap}>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={classes.th}>#</th>
                {[
                  { label: "Emp Code",        col: "emp_code" },
                  { label: "Name",            col: "full_name" },
                  { label: "Department",      col: "dept_name" },
                  { label: "First Entry",     col: "first_entry" },
                  { label: "Last Event",      col: "last_event" },
                  { label: "Status",          col: "is_in_office" },
                  { label: "Sessions",        col: "session_count" },
                  { label: "In-Office Time",  col: "total_in_minutes" },
                  { label: "Gap (excl. Lunch)", col: "gap_excl_lunch" },
                  { label: "Punches",         col: "miss_punch_count" },
                ].map(({ label, col }) => (
                  <th
                    key={label}
                    className={classes.th}
                    onClick={() => handleSort(col)}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    {label}{sortIndicator(col)}
                  </th>
                ))}
                <th className={classes.th}></th>
              </tr>
            </thead>
            <tbody>
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td className={classes.td} colSpan={12} style={{ textAlign: "center", color: "rgb(var(--color-muted))", padding: "40px" }}>
                    {employees.length === 0
                      ? "No punch data found for this date"
                      : "No records match your filters"}
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((emp, idx) => (
                  <tr
                    key={emp.emp_code}
                    className={classes.row}
                    onClick={() => setSelectedEmp(emp)}
                  >
                    <td className={classes.td} style={{ color: "rgb(var(--color-muted))", width: 40 }}>{idx + 1}</td>
                    <td className={classes.td} style={{ fontWeight: 600 }}>{emp.emp_code}</td>
                    <td className={classes.td}>{emp.full_name}</td>
                    <td className={classes.td} style={{ color: "rgb(var(--color-muted))" }}>{emp.dept_name || "—"}</td>
                    <td className={classes.td} style={{ fontFamily: "monospace" }}>{emp.first_entry || "—"}</td>
                    <td className={classes.td} style={{ fontFamily: "monospace" }}>{emp.last_event || "—"}</td>
                    <td className={classes.td}>
                      {emp.is_in_office ? (
                        <span className={classes.badge} style={{ background: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" }}>
                          In Office
                        </span>
                      ) : (
                        <span className={classes.badge} style={{ background: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" }}>
                          Checked Out
                        </span>
                      )}
                    </td>
                    <td className={classes.td} style={{ textAlign: "center" }}>
                      <span style={{
                        display: "inline-block", padding: "2px 10px", borderRadius: "99px",
                        fontSize: "12px", fontWeight: 700,
                        background: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))",
                      }}>
                        {emp.session_count}
                      </span>
                    </td>
                    <td className={classes.td} style={{ fontWeight: 600, color: "rgb(var(--color-tone-green))" }}>
                      {formatDuration(emp.total_in_minutes)}
                    </td>
                    <td className={classes.td} style={{ fontWeight: 600, color: "rgb(var(--color-tone-orange))" }}>
                      {(() => {
                        const other = getOutOfOfficeMinutes(emp);
                        return other > 0 ? formatDuration(other) : <span style={{ color: "rgb(var(--color-muted))" }}>—</span>;
                      })()}
                    </td>
                    <td className={classes.td}>
                      {emp.miss_punch_count > 0 ? (
                        <Tooltip title={`${emp.miss_punch_count} missed punch${emp.miss_punch_count !== 1 ? "es" : ""} — click row to see details`}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 700, background: "rgb(var(--color-tone-orange-soft))", color: "rgb(var(--color-tone-orange))", cursor: "pointer" }}>
                            <WarningAmberIcon sx={{ fontSize: 12 }} /> {emp.miss_punch_count}
                          </span>
                        </Tooltip>
                      ) : (
                        <span style={{ color: "rgb(var(--color-muted))", fontSize: "12px" }}>—</span>
                      )}
                    </td>
                    <td className={classes.td}>
                      <Tooltip title="View details">
                        <IconButton
                          size="small"
                          onClick={(e) => { e.stopPropagation(); setSelectedEmp(emp); }}
                          sx={{ color: "rgb(var(--color-muted))", "&:hover": { color: "rgb(var(--color-tone-blue))" } }}
                        >
                          <OpenInNewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Box>
      )}

      {sortedFiltered.length > 0 && (
        <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))", mt: 1, display: "block" }}>
          Showing {sortedFiltered.length} of {employees.length} employees
        </Typography>
      )}

      <DetailModal
        emp={selectedEmp}
        date={date}
        open={!!selectedEmp}
        onClose={() => setSelectedEmp(null)}
      />
    </Box>
  );
}
