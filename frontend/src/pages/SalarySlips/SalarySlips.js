import React, { useCallback, useEffect, useMemo, useState } from "react";
import RowActions from "components/common-component/RowActions";
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  useMediaQuery,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import moment from "moment";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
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
import { Initials } from "pages/dashboard/Panels";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";
import PublishSlipDialog from "./PublishSlipDialog";

// Pay is covered up until somebody asks for it. Salary is the one figure on
// any of these screens that a colleague walking past should not read off a
// shoulder, and the eye is per row: revealing March does not reveal April.
const MASK = "••••••";

const nameOf = (employee) =>
  employee?.name ||
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() ||
  "—";

export default function SalarySlips() {
  useStorePageName({ data: "Salary Slips" });

  const isCompact = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [year, setYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [withdrawing, setWithdrawing] = useState(null);
  const [revealed, setRevealed] = useState(() => new Set());

  const toggleReveal = (id) =>
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const amount = (slip, field) => (revealed.has(slip.id) ? money(slip[field]) : MASK);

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
      // A reveal is for the moment it was asked for: reloading the list
      // covers the figures again rather than carrying the reveal over.
      setRevealed(new Set());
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

  const received = (slip) =>
    slip.acknowledged ? (
      <StatusPill
        color="success"
        label={`Received ${moment(slip.acknowledged_at).format("DD MMM")}`}
      />
    ) : slip.is_mine ? (
      <Button
        size="small"
        variant="outlined"
        onClick={() => act(() => acknowledgeSalarySlip(slip.id))}
        disabled={busy}
      >
        Mark received
      </Button>
    ) : (
      <StatusPill color="warning" label="Not confirmed" />
    );

  const actions = (slip) => (
    <RowActions
      name={`${slip.period_label} slip`}
      actions={[
        {
          label: revealed.has(slip.id) ? "Hide amounts" : "Show amounts",
          icon: revealed.has(slip.id) ? (
            <VisibilityOffOutlinedIcon fontSize="small" />
          ) : (
            <VisibilityOutlinedIcon fontSize="small" />
          ),
          onClick: () => toggleReveal(slip.id),
        },
        {
          label: "Download",
          icon: <FileDownloadOutlinedIcon fontSize="small" />,
          onClick: () => downloadSalarySlip(slip),
        },
        isHr && {
          label: "Withdraw",
          icon: <DeleteOutlineIcon fontSize="small" />,
          onClick: () => setWithdrawing(slip),
          danger: true,
        },
      ]}
    />
  );

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Salary slips</h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            {isHr
              ? "Every slip shared with an employee, and whether they have confirmed receipt. Amounts are hidden until you tap the eye."
              : "Your salary slips, month by month. Amounts are hidden until you tap the eye. Mark each one received so HR knows it reached you."}
          </p>
        </div>
        {isHr && (
          <Button
            variant="contained"
            size="large"
            startIcon={<UploadFileOutlinedIcon />}
            onClick={() => setDialogOpen(true)}
            sx={{ width: { xs: "100%", sm: "auto" } }}
          >
            Share a slip
          </Button>
        )}
      </div>

      <section className="overflow-hidden card-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-0 border-b border-solid border-border/60 p-4">
          <div className="flex flex-wrap gap-2">
            <StatusPill
              color="default"
              label={`${summary.total ?? 0} ${summary.total === 1 ? "slip" : "slips"}`}
            />
            {summary.unread ? (
              <StatusPill color="warning" label={`${summary.unread} for you to confirm`} />
            ) : null}
          </div>
          <TextField
            select
            size="small"
            label="Year"
            value={year}
            onChange={(event) => setYear(event.target.value)}
            InputLabelProps={{ shrink: true }}
            SelectProps={{ displayEmpty: true }}
            sx={{ width: { xs: "100%", sm: 160 } }}
          >
            <MenuItem value="">All years</MenuItem>
            {years.map((value) => (
              <MenuItem key={value} value={value}>
                {value}
              </MenuItem>
            ))}
          </TextField>
        </div>

        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={28} />
          </Box>
        ) : !rows.length ? (
          <div className="px-5 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-link">
              <ReceiptLongOutlinedIcon />
            </span>
            <p className="m-0 mt-4 text-base font-semibold">
              {isHr
                ? "No salary slips shared yet"
                : "No salary slips have been shared with you yet"}
            </p>
          </div>
        ) : isCompact ? (
          <ul className="m-0 list-none p-0">
            {rows.map((slip) => (
              <li
                key={slip.id}
                className="border-0 border-b border-solid border-border/60 p-4 last:border-b-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 text-base font-semibold">{slip.period_label}</p>
                    {isHr && <p className="m-0 text-sm">{nameOf(slip.employee)}</p>}
                    <p className="m-0 mt-0.5 text-sm text-muted">
                      Net pay {amount(slip, "net_pay")}
                    </p>
                    {slip.note && (
                      <p className="m-0 mt-0.5 break-words text-sm text-muted">{slip.note}</p>
                    )}
                  </div>
                  <div className="flex shrink-0">{actions(slip)}</div>
                </div>
                <div className="mt-2">{received(slip)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Month</TableCell>
                  {isHr ? <TableCell>Employee</TableCell> : null}
                  <TableCell align="right">Gross</TableCell>
                  <TableCell align="right">Deductions</TableCell>
                  <TableCell align="right">Net pay</TableCell>
                  <TableCell>Shared</TableCell>
                  <TableCell>Receipt</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((slip) => (
                  <TableRow key={slip.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {slip.period_label}
                      {slip.note ? (
                        <span className="block text-sm font-normal text-muted">{slip.note}</span>
                      ) : null}
                    </TableCell>
                    {isHr ? (
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          <Initials
                            name={nameOf(slip.employee)}
                            className="h-8 w-8 rounded-lg text-xs"
                          />
                          {nameOf(slip.employee)}
                        </span>
                      </TableCell>
                    ) : null}
                    <TableCell align="right">{amount(slip, "gross_pay")}</TableCell>
                    <TableCell align="right">{amount(slip, "deductions")}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      {amount(slip, "net_pay")}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {slip.published_at ? moment(slip.published_at).format("DD MMM YYYY") : "—"}
                    </TableCell>
                    <TableCell>{received(slip)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      {actions(slip)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </section>

      <ConfirmDeleteDialog
        openStatus={Boolean(withdrawing)}
        loading={busy}
        btnLable="Withdraw"
        confirmText={`Withdraw the ${withdrawing?.period_label ?? ""} slip from ${nameOf(withdrawing?.employee)}?`}
        confirmAction={async (yes) => {
          if (yes) await act(() => withdrawSalarySlip(withdrawing.id));
          setWithdrawing(null);
        }}
      />
      <PublishSlipDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onPublish={async (payload) => {
          await publishSalarySlip(payload);
          await load();
        }}
        employees={employees}
      />
    </div>
  );
}
