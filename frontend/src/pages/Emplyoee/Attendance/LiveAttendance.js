import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Card,
  Chip,
  CircularProgress,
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
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import { useStorePageName } from "utils/CustomHook";
import { AI_live_attendance } from "APIs/user";
import { useInstance } from "easy-redux-http-call";
import moment from "moment";

const AUTO_REFRESH_SECONDS = 120;

const OFFICE_COLORS = {
  "502":  { bg: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" },
  "509":  { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" },
  "503D": { bg: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))" },
};

const useStyles = makeStyles(() => ({
  root: { padding: "20px" },
  statCard: {
    padding: "18px 22px",
    borderRadius: "12px !important",
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  iconBox: {
    width: 48,
    height: 48,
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
    "&:last-child td": { borderBottom: "none" },
    "&:hover": { background: "rgb(var(--color-page))" },
  },
  badge: {
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: "99px",
    fontSize: "11px",
    fontWeight: 700,
  },
}));

const clock = (time) => (time ? moment(time).format("HH:mm") : "—");

function formatDuration(minutes) {
  if (!minutes || minutes < 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function StatCard({ label, value, icon, tone }) {
  const classes = useStyles();
  return (
    <Card className={classes.statCard} elevation={1}>
      <Box className={classes.iconBox} sx={{ background: `rgb(var(--color-tone-${tone}-soft))` }}>
        {React.cloneElement(icon, { sx: { color: `rgb(var(--color-tone-${tone}))`, fontSize: 26 } })}
      </Box>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
          {value ?? "—"}
        </Typography>
        <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
          {label}
        </Typography>
      </Box>
    </Card>
  );
}

function OfficeChip({ office }) {
  if (!office || office === "unknown") return <span style={{ color: "rgb(var(--color-muted))" }}>—</span>;
  const c = OFFICE_COLORS[office] ?? { bg: "rgb(var(--color-page))", color: "rgb(var(--color-muted))" };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: "99px",
        fontSize: "11px",
        fontWeight: 700,
        background: c.bg,
        color: c.color,
      }}
    >
      {office}
    </span>
  );
}

// Break down in-office count by office
function officeBreakdown(rows) {
  const counts = {};
  rows.forEach((r) => {
    const o = r.last_office || "unknown";
    counts[o] = (counts[o] || 0) + 1;
  });
  return counts;
}

export default function LiveAttendance() {
  useStorePageName({ data: "Live Attendance" });
  const classes = useStyles();
  const liveData = useInstance(AI_live_attendance);

  const [view, setView] = useState("in_office");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [officeFilter, setOfficeFilter] = useState("all");
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const timerRef = useRef(null);

  const fetchData = () => {
    AI_live_attendance.call({});
    setCountdown(AUTO_REFRESH_SECONDS);
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchData();
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const data = liveData?.data;
  const loading = liveData?.loading;

  const rows = view === "in_office" ? (data?.in_office ?? []) : (data?.checked_out ?? []);

  const breakdown = officeBreakdown(data?.in_office ?? []);

  const departments = ["all", ...Array.from(new Set(rows.map((r) => r.dept_name).filter(Boolean))).sort()];
  const offices     = ["all", ...Object.keys(OFFICE_COLORS)];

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

  const filtered = rows.filter((r) => {
    const matchSearch =
      !search ||
      r.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      String(r.emp_code).includes(search);
    const matchDept   = deptFilter   === "all" || r.dept_name   === deptFilter;
    const matchOffice = officeFilter === "all" || r.last_office === officeFilter;
    return matchSearch && matchDept && matchOffice;
  });

  const sortedFiltered = sortCol
    ? [...filtered].sort((a, b) => {
        const av = a[sortCol] ?? "";
        const bv = b[sortCol] ?? "";
        const cmp = typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
        return sortDir === "asc" ? cmp : -cmp;
      })
    : filtered;

  return (
    <Box className={classes.root}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Live Attendance
          </Typography>
          {data?.as_of && (
            <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
              Last updated: {moment(data.as_of).format("D MMM, HH:mm")}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
            Auto-refresh in {countdown}s
          </Typography>
          <Tooltip title="Refresh now">
            <IconButton onClick={fetchData} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Summary stat cards */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="In Office Now"
            value={data?.total_in_office}
            icon={<LoginOutlinedIcon />}
            tone="green"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Checked Out"
            value={data?.total_checked_out}
            icon={<LogoutOutlinedIcon />}
            tone="blue"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Absent Today"
            value={data?.total_absent_today}
            icon={<HourglassEmptyOutlinedIcon />}
            tone="red"
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total Office Staff"
            value={data?.total_office_employees}
            icon={<PeopleAltOutlinedIcon />}
            tone="purple"
          />
        </Grid>
      </Grid>

      {/* Per-office in-office breakdown */}
      {data?.in_office?.some((row) => row.last_office) && (
        <Box sx={{ display: "flex", gap: 1.5, mb: 2.5, flexWrap: "wrap" }}>
          {Object.entries(OFFICE_COLORS).map(([office, c]) => (
            <Box
              key={office}
              sx={{
                display: "flex", alignItems: "center", gap: 0.75,
                px: 2, py: 0.75, borderRadius: "8px",
                background: c.bg, cursor: "pointer",
                border: officeFilter === office ? `2px solid ${c.color}` : "2px solid transparent",
              }}
              onClick={() => setOfficeFilter(officeFilter === office ? "all" : office)}
            >
              <Typography sx={{ fontWeight: 700, fontSize: "20px", color: c.color, lineHeight: 1 }}>
                {breakdown[office] ?? 0}
              </Typography>
              <Typography sx={{ fontSize: "12px", color: c.color, fontWeight: 600 }}>
                in {office}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      {/* Controls */}
      <Box sx={{ display: "flex", gap: 1.5, mb: 2, flexWrap: "wrap", alignItems: "center" }}>
        <Box sx={{ display: "flex", border: "1px solid rgb(var(--color-border))", borderRadius: "8px", overflow: "hidden" }}>
          {[
            { key: "in_office",   label: `In Office (${data?.total_in_office ?? 0})` },
            { key: "checked_out", label: `Checked Out (${data?.total_checked_out ?? 0})` },
          ].map(({ key, label }) => (
            <Box
              key={key}
              onClick={() => { setView(key); setSearch(""); setDeptFilter("all"); setOfficeFilter("all"); }}
              sx={{
                px: 2, py: 0.75, cursor: "pointer", fontSize: "13px", fontWeight: 600,
                background: view === key ? "rgb(var(--color-primary))" : "transparent",
                color: view === key ? "rgb(var(--color-on-primary))" : "rgb(var(--color-muted))",
                transition: "all .2s",
              }}
            >
              {label}
            </Box>
          ))}
        </Box>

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
          sx={{ minWidth: 160, fontSize: "13px" }}
        >
          <MenuItem value="all">All Departments</MenuItem>
          {departments.filter((d) => d !== "all").map((d) => (
            <MenuItem key={d} value={d}>{d}</MenuItem>
          ))}
        </Select>

        <Select
          size="small"
          value={officeFilter}
          onChange={(e) => setOfficeFilter(e.target.value)}
          sx={{ minWidth: 130, fontSize: "13px" }}
        >
          <MenuItem value="all">All Offices</MenuItem>
          {offices.filter((o) => o !== "all").map((o) => (
            <MenuItem key={o} value={o}>Office {o}</MenuItem>
          ))}
        </Select>
      </Box>

      {/* Table */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress size={36} />
        </Box>
      ) : (
        <Box className={classes.tableWrap}>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={classes.th}>#</th>
                {[
                  { label: "Emp Code",   col: "emp_code" },
                  { label: "Name",       col: "full_name" },
                  { label: "Department", col: "dept_name" },
                  { label: "Office",     col: "last_office" },
                  { label: "Last Device",col: null },
                  { label: "First In",   col: "first_punch" },
                  { label: "Last Entry", col: "last_entry" },
                  { label: "Last Punch", col: "last_punch" },
                ].map(({ label, col }) => (
                  <th
                    key={label}
                    className={classes.th}
                    onClick={col ? () => handleSort(col) : undefined}
                    style={col ? { cursor: "pointer", userSelect: "none" } : undefined}
                  >
                    {label}{col && sortIndicator(col)}
                  </th>
                ))}
                {view === "in_office" && (
                  <th
                    className={classes.th}
                    onClick={() => handleSort("minutes_since_entry")}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    Duration{sortIndicator("minutes_since_entry")}
                  </th>
                )}
                <th className={classes.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td
                    className={classes.td}
                    colSpan={view === "in_office" ? 11 : 10}
                    style={{ textAlign: "center", color: "rgb(var(--color-muted))", padding: "32px" }}
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((emp, idx) => (
                  <tr key={emp.emp_code} className={classes.row}>
                    <td className={classes.td} style={{ color: "rgb(var(--color-muted))", width: 40 }}>{idx + 1}</td>
                    <td className={classes.td} style={{ fontWeight: 600 }}>{emp.emp_code}</td>
                    <td className={classes.td}>{emp.full_name}</td>
                    <td className={classes.td} style={{ color: "rgb(var(--color-muted))" }}>{emp.dept_name || "—"}</td>
                    <td className={classes.td}><OfficeChip office={emp.last_office} /></td>
                    <td className={classes.td}>
                      <Chip
                        label={emp.last_terminal_alias || "—"}
                        size="small"
                        sx={{
                          fontSize: "11px", height: 22, fontWeight: 600,
                          background: emp.last_device_type === "inside" ? "rgb(var(--color-tone-yellow-soft))" : "rgb(var(--color-tone-red-soft))",
                          color:      emp.last_device_type === "inside" ? "rgb(var(--color-tone-yellow))" : "rgb(var(--color-tone-red))",
                        }}
                      />
                    </td>
                    <td className={classes.td} style={{ fontFamily: "monospace" }}>{clock(emp.first_punch)}</td>
                    <td className={classes.td} style={{ fontFamily: "monospace" }}>{clock(emp.last_entry)}</td>
                    <td className={classes.td} style={{ fontFamily: "monospace" }}>{clock(emp.last_punch)}</td>
                    {view === "in_office" && (
                      <td className={classes.td} style={{ color: "rgb(var(--color-text))", fontWeight: 500 }}>
                        {formatDuration(emp.minutes_since_entry)}
                      </td>
                    )}
                    <td className={classes.td}>
                      {view === "in_office" ? (
                        <span className={classes.badge} style={{ background: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" }}>
                          In Office
                        </span>
                      ) : (
                        <span className={classes.badge} style={{ background: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" }}>
                          Checked Out
                        </span>
                      )}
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
          Showing {sortedFiltered.length} of {rows.length} employees
        </Typography>
      )}
    </Box>
  );
}
