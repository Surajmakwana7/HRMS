import React, { useState, useEffect } from "react";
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
  Chip,
  Button,
  Box,
  ToggleButtonGroup,
  ToggleButton,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useNavigate } from "react-router-dom";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getExcelLeaveDiscrepancies,
  AI_resolveDiscrepancy,
} from "APIs/excelLeaveBalance";
import { useStorePageName } from "utils/CustomHook";
import NoDataFound from "components/common-component/NoDataFound";

const useStyles = makeStyles((theme) => ({
  root: { padding: "20px" },
  th: {
    background: theme.palette.primary.main,
    color: "rgb(var(--color-on-primary)) !important",
    fontWeight: "600 !important",
    padding: "8px 14px !important",
    whiteSpace: "nowrap",
  },
  td: { padding: "6px 14px !important", whiteSpace: "nowrap" },
  resolvedRow: { opacity: 0.5 },
}));

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const FIELD_LABELS = {
  leave_taken: "Leave Taken",
  paid_leave: "Paid Leave",
  leave_balance: "Leave Balance",
  extra_days: "Extra Days",
};

export default function Discrepancies() {
  const classes = useStyles();
  const navigate = useNavigate();
  useStorePageName({ data: "Leave Discrepancies" });

  const [filter, setFilter] = useState("unresolved");
  const [resolvingId, setResolvingId] = useState(null);
  const [records, setRecords] = useState([]);

  const discState = useInstance(AI_getExcelLeaveDiscrepancies);

  useEffect(() => {
    const params = filter === "all" ? {} : { resolved: filter === "resolved" ? "true" : "false" };
    AI_getExcelLeaveDiscrepancies.call({ params });
  }, [filter]);

  useEffect(() => {
    const d = discState?.data;
    if (Array.isArray(d)) setRecords(d);
    else if (Array.isArray(d?.data)) setRecords(d.data);
    else setRecords([]);
  }, [discState?.data]);

  const handleResolve = async (id) => {
    setResolvingId(id);
    await AI_resolveDiscrepancy.call({ id });
    setResolvingId(null);
    const params = filter === "all" ? {} : { resolved: filter === "resolved" ? "true" : "false" };
    AI_getExcelLeaveDiscrepancies.call({ params });
  };

  const loading = discState?.loading;

  return (
    <Grid className={classes.root}>
      <Grid container alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <Grid item>
          <Button startIcon={<ArrowBackIcon />} size="small" onClick={() => navigate("/excel-leave-balance")}>
            Back
          </Button>
        </Grid>
        <Grid item>
          <Typography variant="h3">Leave Balance Discrepancies</Typography>
        </Grid>
      </Grid>
      <Divider sx={{ mb: 2 }} />

      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, p: 1.5, mb: 2, background: "rgb(var(--color-tone-yellow-soft))", borderRadius: 2, border: "1px solid rgb(var(--color-tone-yellow) / 0.5)" }}>
        <HelpOutlineIcon color="warning" fontSize="small" sx={{ mt: 0.2 }} />
        <Typography variant="body2">
          A discrepancy is flagged when the Excel's <strong>Leave Balance</strong> doesn't match{" "}
          <em>prev_balance + paid_leave + extra_days − leave_taken</em>. This can happen due to
          manual adjustments or opening-balance credits. Mark as <strong>Resolved</strong> once reviewed.
        </Typography>
      </Box>

      <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 2 }}>
        <ToggleButtonGroup size="small" value={filter} exclusive onChange={(_, v) => v && setFilter(v)}>
          <ToggleButton value="unresolved">Unresolved</ToggleButton>
          <ToggleButton value="resolved">Resolved</ToggleButton>
          <ToggleButton value="all">All</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="caption" color="text.secondary">
          {records.length} record{records.length !== 1 ? "s" : ""}
        </Typography>
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>
      ) : records.length === 0 ? (
        <NoDataFound />
      ) : (
        <TableContainer component={Paper} elevation={2}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell className={classes.th}>#</TableCell>
                <TableCell className={classes.th}>Employee</TableCell>
                <TableCell className={classes.th}>Month / Year</TableCell>
                <TableCell className={classes.th}>Field</TableCell>
                <TableCell className={classes.th}>Excel Value</TableCell>
                <TableCell className={classes.th}>Expected Value</TableCell>
                <TableCell className={classes.th}>Difference</TableCell>
                <TableCell className={classes.th}>Upload</TableCell>
                <TableCell className={classes.th}>Status</TableCell>
                <TableCell className={classes.th}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((rec, idx) => {
                const diff = (rec.excel_value - rec.db_value).toFixed(1);
                const isResolving = resolvingId === rec.id;
                const empName = rec.employee
                  ? `${rec.employee.first_name || ""} ${rec.employee.last_name || ""}`.trim()
                  : "—";
                return (
                  <TableRow key={rec.id} hover className={rec.resolved ? classes.resolvedRow : ""}>
                    <TableCell className={classes.td}>{idx + 1}</TableCell>
                    <TableCell className={classes.td}>{empName}</TableCell>
                    <TableCell className={classes.td}>{MONTH_NAMES[rec.month - 1]} {rec.year}</TableCell>
                    <TableCell className={classes.td}>
                      <Chip label={FIELD_LABELS[rec.field] || rec.field} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell className={classes.td}><strong>{rec.excel_value}</strong></TableCell>
                    <TableCell className={classes.td}>{rec.db_value}</TableCell>
                    <TableCell className={classes.td} sx={{ color: Number(diff) !== 0 ? "rgb(var(--color-tone-red))" : "inherit" }}>
                      {Number(diff) > 0 ? `+${diff}` : diff}
                    </TableCell>
                    <TableCell className={classes.td}>
                      <Tooltip title={rec.excel_leave_upload?.filename || ""}>
                        <span>{rec.excel_leave_upload?.financial_year || "—"}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell className={classes.td}>
                      {rec.resolved
                        ? <Chip label="Resolved" size="small" color="success" />
                        : <Chip label="Open" size="small" color="warning" />
                      }
                    </TableCell>
                    <TableCell className={classes.td}>
                      {!rec.resolved && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="success"
                          startIcon={isResolving ? <CircularProgress size={12} /> : <CheckCircleIcon fontSize="small" />}
                          disabled={isResolving}
                          onClick={() => handleResolve(rec.id)}
                        >
                          Resolve
                        </Button>
                      )}
                    </TableCell>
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
