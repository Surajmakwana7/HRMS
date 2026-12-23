import React, { useEffect, useState, useCallback } from "react";
import { makeStyles } from "@mui/styles";
import {
  Grid,
  Typography,
  Divider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  TextField,
  Chip,
  IconButton,
  CircularProgress,
  InputAdornment,
  Box,
  Button,
} from "@mui/material";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import moment from "moment";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getExcelLeaveList,
  AI_updateExcelLeave,
} from "APIs/excelLeaveBalance";
import { useStorePageName } from "utils/CustomHook";
import NoDataFound from "components/common-component/NoDataFound";

const useStyles = makeStyles((theme) => ({
  root: { padding: "20px" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" },
  headerActions: { display: "flex", gap: "10px", alignItems: "center" },
  tableWrapper: { overflowX: "auto", marginTop: "16px" },
  th: {
    background: theme.palette.primary.main,
    color: "rgb(var(--color-on-primary)) !important",
    fontWeight: "600 !important",
    whiteSpace: "nowrap",
    padding: "10px 14px !important",
  },
  thSub: {
    background: theme.palette.primary.light || "rgb(var(--color-primary-soft))",
    fontWeight: "600 !important",
    whiteSpace: "nowrap",
    padding: "8px 14px !important",
  },
  tdName: { whiteSpace: "nowrap", fontWeight: "600 !important", minWidth: 140 },
  td: { padding: "6px 14px !important", whiteSpace: "nowrap" },
  negativeBalance: { color: "rgb(var(--color-tone-red))", fontWeight: "bold" },
  editedChip: { height: "18px !important", fontSize: "10px !important" },
}));

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function EditableCell({ value, onSave, field }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value ?? "");

  useEffect(() => { setVal(value ?? ""); }, [value]);

  if (!editing) {
    return (
      <Box display="flex" alignItems="center" gap={0.5}>
        <span>{val}</span>
        <IconButton size="small" onClick={() => setEditing(true)}>
          <EditIcon fontSize="inherit" />
        </IconButton>
      </Box>
    );
  }

  return (
    <Box display="flex" alignItems="center" gap={0.5}>
      <TextField
        size="small"
        type="number"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        inputProps={{ step: 0.5, style: { width: 60, padding: "4px 6px" } }}
        autoFocus
      />
      <IconButton size="small" color="success" onClick={() => { onSave(field, Number(val)); setEditing(false); }}>
        <CheckIcon fontSize="inherit" />
      </IconButton>
      <IconButton size="small" color="error" onClick={() => { setVal(value ?? ""); setEditing(false); }}>
        <CloseIcon fontSize="inherit" />
      </IconButton>
    </Box>
  );
}

export default function ExcelLeaveBalance() {
  const classes = useStyles();
  const navigate = useNavigate();
  useStorePageName({ data: "HR Leave Report" });

  const now = moment();
  const [selectedDate, setSelectedDate] = useState(now);
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [records, setRecords] = useState([]);

  const leaveState = useInstance(AI_getExcelLeaveList);
  const updateState = useInstance(AI_updateExcelLeave);

  const month = selectedDate.month() + 1;
  const year = selectedDate.year();

  useEffect(() => {
    AI_getExcelLeaveList.call({
      params: {
        month,
        year,
        ...(search ? { employee_name: search } : {}),
      },
    });
  }, [month, year, search]);

  useEffect(() => {
    const d = leaveState?.data;
    if (Array.isArray(d)) setRecords(d);
    else if (Array.isArray(d?.data)) setRecords(d.data);
    else setRecords([]);
  }, [leaveState?.data]);

  const handleSave = useCallback(async (record, field, value) => {
    setSavingId(record.id);
    await AI_updateExcelLeave.call({ id: record.id }, { [field]: value });
    setSavingId(null);
    // Refresh
    AI_getExcelLeaveList.call({ params: { month, year, ...(search ? { employee_name: search } : {}) } });
  }, [month, year, search]);

  const loading = leaveState?.loading;

  return (
    <Grid className={classes.root}>
      {/* Header */}
      <Grid className={classes.header}>
        <Typography variant="h3">HR Leave Report</Typography>
        <Box className={classes.headerActions}>
          <Button
            variant="outlined"
            color="warning"
            startIcon={<WarningAmberIcon />}
            size="small"
            onClick={() => navigate("/excel-leave-discrepancies")}
          >
            Discrepancies
          </Button>
          <Button
            variant="contained"
            startIcon={<FileUploadIcon />}
            size="small"
            onClick={() => navigate("/excel-leave-upload")}
          >
            Upload Excel
          </Button>
        </Box>
      </Grid>
      <Divider sx={{ mb: 2 }} />

      {/* Filters */}
      <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Grid item>
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <DatePicker
              label="Month / Year"
              views={["month", "year"]}
              value={selectedDate}
              onChange={(val) => val && setSelectedDate(val)}
              slotProps={{ textField: { size: "small" } }}
            />
          </LocalizationProvider>
        </Grid>
        <Grid item>
          <TextField
            size="small"
            placeholder="Search employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid item>
          <Typography variant="body2" color="text.secondary">
            {MONTH_NAMES[month - 1]} {year} — {records.length} employee{records.length !== 1 ? "s" : ""}
          </Typography>
        </Grid>
      </Grid>

      {/* Table */}
      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>
      ) : records.length === 0 ? (
        <NoDataFound />
      ) : (
        <TableContainer component={Paper} className={classes.tableWrapper} elevation={2}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell className={classes.th} rowSpan={2}>#</TableCell>
                <TableCell className={classes.th} rowSpan={2}>Employee</TableCell>
                <TableCell className={classes.th} align="center" colSpan={6}>
                  {MONTH_NAMES[month - 1]} {year}
                </TableCell>
                <TableCell className={classes.th} align="center" colSpan={2}>Computed</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className={classes.thSub}>Prev Balance</TableCell>
                <TableCell className={classes.thSub}>Leave Taken</TableCell>
                <TableCell className={classes.thSub}>Paid Leave</TableCell>
                <TableCell className={classes.thSub}>Extra Days</TableCell>
                <TableCell className={classes.thSub}>Leave Balance</TableCell>
                <TableCell className={classes.thSub}>Status</TableCell>
                <TableCell className={classes.thSub}>Deficit</TableCell>
                <TableCell className={classes.thSub}>Paid Days</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((rec, idx) => {
                const isSaving = savingId === rec.id;
                const isNegative = rec.leave_balance < 0;
                const empName = rec.employee
                  ? `${rec.employee.first_name || ""} ${rec.employee.last_name || ""}`.trim()
                  : "—";
                return (
                  <TableRow key={rec.id} hover>
                    <TableCell className={classes.td}>{idx + 1}</TableCell>
                    <TableCell className={classes.tdName}>
                      {empName}
                      {rec.is_edited && (
                        <Chip label="edited" size="small" color="info" className={classes.editedChip} sx={{ ml: 0.5 }} />
                      )}
                    </TableCell>
                    <TableCell className={classes.td}>{rec.prev_leave_balance}</TableCell>

                    <TableCell className={classes.td}>
                      {isSaving ? <CircularProgress size={14} /> : (
                        <EditableCell value={rec.leave_taken} field="leave_taken" onSave={(f, v) => handleSave(rec, f, v)} />
                      )}
                    </TableCell>
                    <TableCell className={classes.td}>
                      {isSaving ? <CircularProgress size={14} /> : (
                        <EditableCell value={rec.paid_leave} field="paid_leave" onSave={(f, v) => handleSave(rec, f, v)} />
                      )}
                    </TableCell>
                    <TableCell className={classes.td}>
                      {isSaving ? <CircularProgress size={14} /> : (
                        <EditableCell value={rec.extra_days} field="extra_days" onSave={(f, v) => handleSave(rec, f, v)} />
                      )}
                    </TableCell>
                    <TableCell className={`${classes.td} ${isNegative ? classes.negativeBalance : ""}`}>
                      {isSaving ? <CircularProgress size={14} /> : (
                        <EditableCell value={rec.leave_balance} field="leave_balance" onSave={(f, v) => handleSave(rec, f, v)} />
                      )}
                    </TableCell>

                    <TableCell className={classes.td}>
                      {isNegative ? (
                        <Chip label="Pay Cut" size="small" color="error" />
                      ) : (
                        <Chip label="OK" size="small" color="success" />
                      )}
                    </TableCell>
                    <TableCell className={`${classes.td} ${rec.deficit > 0 ? classes.negativeBalance : ""}`}>
                      {rec.deficit > 0 ? `-${rec.deficit}` : "0"}
                    </TableCell>
                    <TableCell className={classes.td}>{rec.paid_days}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Grid>
  );
}
