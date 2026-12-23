import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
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
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import moment from "moment";
import MainCard from "components/MainCard";
import { useStorePageName } from "utils/CustomHook";
import {
  acknowledgeSalarySlip,
  downloadSalarySlip,
  listSalarySlips,
  money,
  publishSalarySlip,
  salarySlipSummary,
  withdrawSalarySlip,
} from "APIs/salarySlips";
import PublishSlipDialog from "./PublishSlipDialog";

const nameOf = (employee) =>
  employee?.name ||
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() ||
  "—";

export default function SalarySlips() {
  useStorePageName({ data: "Salary Slips" });

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [year, setYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [employees, setEmployees] = useState([]);

  const isHr = Boolean(summary.is_hr);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, counts] = await Promise.all([
        listSalarySlips({ year }),
        salarySlipSummary(),
      ]);
      setRows(list?.rows ?? []);
      setSummary(counts?.summary ?? {});
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  // Only HR ever opens the publish dialog, so the employee list is fetched
  // when it opens rather than on every visit.
  useEffect(() => {
    if (!dialogOpen || employees.length) return;
    fetch(`${process.env.REACT_APP_API}/employee-with-name`, {
      headers: { Authorization: localStorage.getItem("token") },
    })
      .then((res) => res.json())
      .then((data) => setEmployees(data?.employee ?? []))
      .catch(() => {});
  }, [dialogOpen, employees.length]);

  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch {
      /* toasted */
    } finally {
      setBusy(false);
    }
  };

  const years = useMemo(() => summary.years ?? [], [summary]);

  return (
    <MainCard
      title="Salary Slips"
      secondary={
        isHr ? (
          <Button
            variant="contained"
            startIcon={<UploadFileOutlinedIcon />}
            onClick={() => setDialogOpen(true)}
          >
            Share a slip
          </Button>
        ) : null
      }
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {isHr
          ? "Every slip shared with an employee, and whether they have confirmed receipt."
          : "Your salary slips, month by month. Open one, then mark it received so HR knows it reached you."}
      </Typography>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip size="small" label={`${summary.total ?? 0} slips`} />
          {summary.unread ? (
            <Chip
              size="small"
              color="warning"
              label={`${summary.unread} not yet confirmed`}
            />
          ) : null}
        </Stack>
        <TextField
          select
          size="small"
          label="Year"
          value={year}
          onChange={(event) => setYear(event.target.value)}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">All years</MenuItem>
          {years.map((value) => (
            <MenuItem key={value} value={value}>
              {value}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : !rows.length ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {isHr
              ? "No salary slips shared yet."
              : "No salary slips have been shared with you yet."}
          </Typography>
        </Paper>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Month</TableCell>
              {isHr ? <TableCell>Employee</TableCell> : null}
              <TableCell align="right">Gross</TableCell>
              <TableCell align="right">Deductions</TableCell>
              <TableCell align="right">Net pay</TableCell>
              <TableCell>Shared</TableCell>
              <TableCell>Received</TableCell>
              <TableCell align="right" width={120} />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((slip) => (
              <TableRow key={slip.id} hover>
                <TableCell>
                  <Typography variant="body2">{slip.period_label}</Typography>
                  {slip.note ? (
                    <Typography variant="caption" color="text.secondary">
                      {slip.note}
                    </Typography>
                  ) : null}
                </TableCell>
                {isHr ? <TableCell>{nameOf(slip.employee)}</TableCell> : null}
                <TableCell align="right">{money(slip.gross_pay)}</TableCell>
                <TableCell align="right">{money(slip.deductions)}</TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight={600}>
                    {money(slip.net_pay)}
                  </Typography>
                </TableCell>
                <TableCell>
                  {slip.published_at
                    ? moment(slip.published_at).format("DD MMM YYYY")
                    : "—"}
                </TableCell>
                <TableCell>
                  {slip.acknowledged ? (
                    <Chip
                      size="small"
                      color="success"
                      icon={<CheckCircleOutlineIcon />}
                      label={moment(slip.acknowledged_at).format("DD MMM")}
                    />
                  ) : slip.is_mine ? (
                    <Button
                      size="small"
                      onClick={() => act(() => acknowledgeSalarySlip(slip.id))}
                      disabled={busy}
                    >
                      Mark received
                    </Button>
                  ) : (
                    <Chip size="small" label="Not yet" />
                  )}
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Download">
                    <IconButton
                      size="small"
                      onClick={() => downloadSalarySlip(slip)}
                    >
                      <FileDownloadOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {isHr ? (
                    <Tooltip title="Withdraw">
                      <IconButton
                        size="small"
                        onClick={() => act(() => withdrawSalarySlip(slip.id))}
                        disabled={busy}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <PublishSlipDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onPublish={async (payload) => {
          await publishSalarySlip(payload);
          await load();
        }}
        employees={employees}
      />
    </MainCard>
  );
}
