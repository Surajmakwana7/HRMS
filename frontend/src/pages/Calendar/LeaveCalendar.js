import React, { useState, useEffect, useCallback } from "react";
import { makeStyles } from "@mui/styles";
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Chip,
  LinearProgress,
  Alert,
  Tooltip,
  Switch,
  FormControlLabel,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import TodayIcon from "@mui/icons-material/Today";
import { useStorePageName } from "utils/CustomHook";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const useStyles = makeStyles((theme) => ({
  root: { padding: "20px" },
  calendarGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(7, 1fr)",
    border: "1px solid rgb(var(--color-border))",
    borderRight: "none",
    borderBottom: "none",
  },
  dayHeader: {
    display: "grid",
    gridTemplateColumns: "repeat(7, 1fr)",
    marginBottom: 4,
  },
  cell: {
    minHeight: 110,
    padding: "4px 6px",
    borderRight: "1px solid rgb(var(--color-border))",
    borderBottom: "1px solid rgb(var(--color-border))",
    overflow: "hidden",
    verticalAlign: "top",
  },
  emptyCell: {
    background: "rgb(var(--color-page))",
  },
  weekendCell: {
    background: "rgb(var(--color-page))",
  },
  sandwichWeekendCell: {
    background: "rgb(var(--color-tone-purple-soft))",
  },
  todayNum: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    background: theme.palette.primary.main,
    color: "rgb(var(--color-on-primary))",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 700,
    marginLeft: "auto",
  },
  dateNum: {
    width: 24,
    height: 24,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    marginLeft: "auto",
  },
}));

function buildCalendarWeeks(month, year) {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const weeks = [];
  let week = [];

  for (let i = 0; i < firstDay.getDay(); i++) week.push(null);

  for (let d = 1; d <= lastDay.getDate(); d++) {
    week.push(d);
    if (week.length === 7) { weeks.push(week); week = []; }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}

function fmt(d) {
  return d.toISOString().split("T")[0];
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// ── Chip styles per status/leaveType ─────────────────────────────────────────
function getChipStyle(status, leaveType) {
  const isHalf = leaveType === "firstHalf" || leaveType === "secondHalf";
  const halfPrefix = isHalf ? "½ " : "";

  if (status === "sandwich") {
    return { bg: "rgb(var(--color-border))", color: "rgb(var(--color-muted))", border: "none", prefix: "", italic: true };
  }
  if (status === "approved") {
    return isHalf
      ? { bg: "rgb(var(--color-tone-orange))", color: "rgb(var(--color-surface))", border: "none", prefix: halfPrefix, italic: false }
      : { bg: "rgb(var(--color-tone-green))", color: "rgb(var(--color-surface))", border: "none", prefix: "", italic: false };
  }
  if (status === "approved_with_changes") {
    return { bg: "rgb(var(--color-tone-orange))", color: "rgb(var(--color-surface))", border: "none", prefix: halfPrefix, italic: false };
  }
  // request (applied)
  return isHalf
    ? { bg: "rgb(var(--color-tone-orange-soft))", color: "rgb(var(--color-tone-orange))", border: "1px solid rgb(var(--color-tone-orange))", prefix: halfPrefix, italic: false }
    : { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))", border: "1px solid rgb(var(--color-tone-green))", prefix: "", italic: false };
}

function LeaveChip({ entry }) {
  const { bg, color, border, prefix, italic } = getChipStyle(entry.status, entry.leaveType);
  const label = `${prefix}${entry.name}`;
  return (
    <Tooltip title={entry.name} arrow>
      <Box
        sx={{
          background: bg,
          color,
          border,
          borderRadius: "3px",
          fontSize: "10px",
          px: "4px",
          py: "1px",
          mb: "2px",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontStyle: italic ? "italic" : "normal",
          cursor: "default",
        }}
      >
        {label}
      </Box>
    </Tooltip>
  );
}

const LEGEND = [
  { label: "Approved (Full Day)", bg: "rgb(var(--color-tone-green))", color: "rgb(var(--color-surface))", border: "none" },
  { label: "Approved (Half Day)", bg: "rgb(var(--color-tone-orange))", color: "rgb(var(--color-surface))", border: "none" },
  { label: "Partially Approved", bg: "rgb(var(--color-tone-orange))", color: "rgb(var(--color-surface))", border: "none" },
  { label: "Applied", bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))", border: "1px solid rgb(var(--color-tone-green))" },
  { label: "Sandwich Leave", bg: "rgb(var(--color-border))", color: "rgb(var(--color-muted))", border: "none" },
];

export default function LeaveCalendar() {
  const classes = useStyles();
  useStorePageName({ data: "Leave Calendar" });

  const today = new Date();
  const u = useInstance(AI_getUserData)?.data?.user;
  // Users who have only the Leave Calendar permission (not HR/admin) cannot go to past months
  const isRestricted =
    !!(u?.is_access_to_leaveCalendar &&
      !u?.is_access_to_leaveDetails &&
      !u?.is_access_to_employee &&
      !u?.is_admin_role);
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [data, setData] = useState({ leavesByDate: {}, noticePeriod: [], birthdays: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedDay, setExpandedDay] = useState(null);
  // map of "YYYY-MM-DD" → holiday description
  const [holidayMap, setHolidayMap] = useState({});

  // Persistent display toggles — default true; persisted in localStorage so they survive refresh
  const [showHolidays, setShowHolidays] = useState(
    () => localStorage.getItem("calendarShowHolidays") !== "false"
  );
  const [showBirthdays, setShowBirthdays] = useState(
    () => localStorage.getItem("calendarShowBirthdays") !== "false"
  );

  const handleToggleHolidays = (e) => {
    const val = e.target.checked;
    setShowHolidays(val);
    localStorage.setItem("calendarShowHolidays", val);
  };

  const handleToggleBirthdays = (e) => {
    const val = e.target.checked;
    setShowBirthdays(val);
    localStorage.setItem("calendarShowBirthdays", val);
  };

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token") || "";
      const res = await fetch(
        `${process.env.REACT_APP_API}/leave-calendar?month=${month}&year=${year}`,
        { headers: { Authorization: token } }
      );
      const json = await res.json();
      if (json.status) {
        setData(json.data);
      } else {
        setError(json.message || "Failed to load calendar data.");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  const fetchHolidays = useCallback(async () => {
    try {
      const token = localStorage.getItem("token") || "";
      const res = await fetch(
        `${process.env.REACT_APP_API}/get-holidays?year=${year}`,
        { headers: { Authorization: token } }
      );
      const json = await res.json();
      if (json.status && json.data && Array.isArray(json.data.holidays)) {
        const map = {};
        json.data.holidays.forEach((h) => {
          if (h.date) {
            const d = new Date(h.date);
            if (!isNaN(d)) {
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              map[key] = h.description || "Holiday";
            }
          }
        });
        setHolidayMap(map);
      } else {
        setHolidayMap({});
      }
    } catch {
      setHolidayMap({});
    }
  }, [year]);

  useEffect(() => {
    fetchCalendar();
    setExpandedDay(null);
  }, [fetchCalendar]);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const isAtCurrentMonth =
    month === today.getMonth() + 1 && year === today.getFullYear();

  const handlePrev = () => {
    if (isRestricted && isAtCurrentMonth) return;
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };

  const handleNext = () => {
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const handleGoToday = () => {
    setMonth(today.getMonth() + 1);
    setYear(today.getFullYear());
  };

  const weeks = buildCalendarWeeks(month, year);

  const getCellBg = (day, colIdx, dateStr) => {
    if (!day) return "rgb(var(--color-page))";
    if (showHolidays && dateStr && holidayMap[dateStr]) return "rgb(var(--color-tone-blue-soft))";
    if (showBirthdays && dateStr && data.birthdays?.[dateStr]) return "rgb(var(--color-tone-red-soft))";
    const isWeekend = colIdx === 0 || colIdx === 6;
    const entries = data.leavesByDate[dateStr] || [];
    const hasSandwich = entries.some((e) => e.status === "sandwich");
    if (isWeekend && hasSandwich) return "rgb(var(--color-tone-purple-soft))";
    if (isWeekend) return "rgb(var(--color-page))";
    return "rgb(var(--color-surface))";
  };

  return (
    <Box className={classes.root}>

      {/* Notice Period Strip */}
      {data.noticePeriod.length > 0 && (
        <Paper elevation={1} sx={{ p: 2, mb: 2, background: "rgb(var(--color-tone-yellow-soft))", borderLeft: "4px solid rgb(var(--color-tone-yellow))" }}>
          <Typography variant="h6" sx={{ mb: 1, fontWeight: 600, color: "rgb(var(--color-tone-orange))" }}>
            On Notice Period This Month
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {data.noticePeriod.map((emp) => (
              <Chip
                key={emp.id}
                label={`${emp.name} — ${formatDisplayDate(emp.start)} to ${formatDisplayDate(emp.end)}`}
                size="small"
                sx={{
                  background: "rgb(var(--color-tone-yellow-soft))",
                  border: "1px solid rgb(var(--color-tone-yellow))",
                  color: "rgb(var(--color-tone-orange))",
                  fontWeight: 500,
                }}
              />
            ))}
          </Box>
        </Paper>
      )}

      {/* Calendar Card */}
      <Paper elevation={1} sx={{ p: 2 }}>
        {/* Navigation Header */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: !isRestricted ? 1 : 2 }}>
          <IconButton
            onClick={handlePrev}
            size="small"
            disabled={isRestricted && isAtCurrentMonth}
          >
            <ChevronLeftIcon />
          </IconButton>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              {MONTH_NAMES[month - 1]} {year}
            </Typography>
            {(month !== today.getMonth() + 1 || year !== today.getFullYear()) && (
              <Tooltip title="Go to current month">
                <IconButton size="small" onClick={handleGoToday}>
                  <TodayIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          <IconButton onClick={handleNext} size="small">
            <ChevronRightIcon />
          </IconButton>
        </Box>

        {/* Display toggles — admin / HR only, persisted in localStorage */}
        {!isRestricted && (
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mb: 1 }}>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={showHolidays}
                  onChange={handleToggleHolidays}
                  color="primary"
                />
              }
              label={<Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>Holidays</Typography>}
              sx={{ mr: 0 }}
            />
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={showBirthdays}
                  onChange={handleToggleBirthdays}
                  color="secondary"
                />
              }
              label={<Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>Birthdays</Typography>}
              sx={{ mr: 0 }}
            />
          </Box>
        )}

        {loading && <LinearProgress sx={{ mb: 1 }} />}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* Day of week headers */}
        <Box className={classes.dayHeader}>
          {DAY_LABELS.map((d, i) => (
            <Box
              key={d}
              sx={{
                textAlign: "center",
                py: "6px",
                fontSize: 12,
                fontWeight: 600,
                color: i === 0 || i === 6 ? "rgb(var(--color-muted))" : "rgb(var(--color-text))",
              }}
            >
              {d}
            </Box>
          ))}
        </Box>

        {/* Calendar grid */}
        <Box className={classes.calendarGrid}>
          {weeks.flatMap((week, wi) =>
            week.map((day, di) => {
              const padM = String(month).padStart(2, "0");
              const padD = String(day).padStart(2, "0");
              const dateStr = day ? `${year}-${padM}-${padD}` : null;
              const entries = dateStr ? data.leavesByDate[dateStr] || [] : [];
              const isToday =
                day &&
                today.getDate() === day &&
                today.getMonth() + 1 === month &&
                today.getFullYear() === year;
              const isExpanded = expandedDay === dateStr;
              const SHOW_LIMIT = 3;
              const displayed = isExpanded ? entries : entries.slice(0, SHOW_LIMIT);
              const overflow = entries.length - SHOW_LIMIT;

              return (
                <Box
                  key={`${wi}-${di}`}
                  className={classes.cell}
                  sx={{ background: getCellBg(day, di, dateStr) }}
                >
                  {day && (
                    <>
                      {/* Date number */}
                      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: "3px" }}>
                        <Box className={isToday ? classes.todayNum : classes.dateNum}
                          sx={{ color: !isToday && (di === 0 || di === 6) ? "rgb(var(--color-muted))" : undefined }}>
                          {day}
                        </Box>
                      </Box>

                      {/* Holiday label */}
                      {showHolidays && dateStr && holidayMap[dateStr] && (
                        <Box
                          sx={{
                            fontSize: "10px",
                            fontWeight: 600,
                            color: "rgb(var(--color-tone-blue))",
                            mb: "3px",
                            lineHeight: 1.3,
                            wordBreak: "break-word",
                            whiteSpace: "normal",
                          }}
                        >
                          {holidayMap[dateStr]}
                        </Box>
                      )}

                      {/* Birthday labels (admin/HR only — backend omits this for restricted users) */}
                      {showBirthdays && dateStr && data.birthdays?.[dateStr]?.map((b) => (
                        <Tooltip key={b.id} title={`🎂 ${b.name}'s Birthday`} arrow>
                          <Box
                            sx={{
                              fontSize: "10px",
                              fontWeight: 600,
                              color: "rgb(var(--color-tone-purple))",
                              mb: "2px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              cursor: "default",
                            }}
                          >
                            🎂 {b.name}
                          </Box>
                        </Tooltip>
                      ))}

                      {/* Leave chips */}
                      {displayed.map((entry, i) => (
                        <LeaveChip key={`${entry.id}-${i}`} entry={entry} />
                      ))}

                      {/* Overflow toggle */}
                      {!isExpanded && overflow > 0 && (
                        <Box
                          onClick={() => setExpandedDay(dateStr)}
                          sx={{
                            fontSize: "10px",
                            color: "rgb(var(--color-tone-blue))",
                            cursor: "pointer",
                            mt: "2px",
                            "&:hover": { textDecoration: "underline" },
                          }}
                        >
                          +{overflow} more
                        </Box>
                      )}
                      {isExpanded && entries.length > SHOW_LIMIT && (
                        <Box
                          onClick={() => setExpandedDay(null)}
                          sx={{
                            fontSize: "10px",
                            color: "rgb(var(--color-muted))",
                            cursor: "pointer",
                            mt: "2px",
                            "&:hover": { textDecoration: "underline" },
                          }}
                        >
                          show less
                        </Box>
                      )}
                    </>
                  )}
                </Box>
              );
            })
          )}
        </Box>
      </Paper>

      {/* Legend */}
      <Box sx={{ mt: 2, display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center" }}>
        {LEGEND.map((l) => (
          <Box key={l.label} sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Box
              sx={{
                width: 14,
                height: 14,
                borderRadius: "2px",
                background: l.bg,
                border: l.border,
                flexShrink: 0,
              }}
            />
            <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
              {l.label}
            </Typography>
          </Box>
        ))}
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Box sx={{ width: 14, height: 14, borderRadius: "2px", background: "rgb(var(--color-tone-purple-soft))", flexShrink: 0 }} />
          <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
            Sandwich Weekend
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Box sx={{ width: 14, height: 14, borderRadius: "2px", background: "rgb(var(--color-tone-blue-soft))", border: "1px solid rgb(var(--color-tone-blue) / 0.5)", flexShrink: 0 }} />
          <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
            Holiday
          </Typography>
        </Box>
        {!isRestricted && (
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Box sx={{ width: 14, height: 14, borderRadius: "2px", background: "rgb(var(--color-tone-red-soft))", border: "1px solid rgb(var(--color-tone-red) / 0.5)", flexShrink: 0 }} />
            <Typography variant="caption" sx={{ color: "rgb(var(--color-muted))" }}>
              Birthday
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}
