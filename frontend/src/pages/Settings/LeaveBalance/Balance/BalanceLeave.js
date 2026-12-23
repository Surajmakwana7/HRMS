import React, { useState, useEffect } from "react";
import {
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from "@mui/material";
import moment from "moment";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { AI_LeaveBalanceEmployee } from "APIs/leaveBalance";
import { useAIEventHandler } from "easy-redux-http-call";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import { useParams } from "../../../../../node_modules/react-router-dom/dist/index";
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);

const months = [
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "January",
  "February",
  "March",
];

const ListedYear = [
  { id: "2025-2026", label: "2025-2026" },
  { id: "2026-2027", label: "2026-2027" },
  { id: "2027-2028", label: "2027-2028" },
  { id: "2028-2029", label: "2028-2029" },
  { id: "2029-2030", label: "2029-2030" },
  { id: "2030-2031", label: "2030-2031" },
];

// Financial year starts in April: Jan-Mar still belong to the year that began the previous April
const currentFinancialYearStart = () => {
  const now = moment();
  return now.month() >= 3 ? now.year() : now.year() - 1;
};

const COLUMNS = [
  "Sr.",
  "Month",
  "Previous Leave Balance",
  "Paid Leave (+)",
  "Leave Taken (-)",
  "Extra Days (+)",
  "Paid Days",
  "Leave Balance",
];

// Colour only the values that changed the balance; zeros stay quiet.
const toneOf = (value, tone) =>
  Number(value) > 0
    ? { color: `rgb(var(--color-tone-${tone}))`, fontWeight: 600 }
    : { color: "text.secondary" };

const BalanceLeave = ({admin}) => {
  const {employeeid} = useParams()
  useStorePageName({ data: "Balance" });

  const [selectedYear, setSelectedYear] = useState(
    `${currentFinancialYearStart()}-${currentFinancialYearStart() + 1}`
  );
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [leaveBalanceCount, setLeaveBalanceCount] = useState(0);
  const [totalLeaveTaken,setTotalLeaveTaken ] = useState(0);
  const [totalPaidDays,setTotalPaidDays] = useState(0);
  const getUserData = useInstance(AI_getUserData);
  const [loading, setLoading] = useState(false);

  const employeeId = admin ? employeeid : getUserData?.data?.user?.employee_id;

  useEffect(() => {
    AI_getUserData.call();
  }, []);

  // Fetch whenever the employee or the selected financial year changes
  useEffect(() => {
    if (!employeeId) return;
    setLoading(true);
    AI_LeaveBalanceEmployee.call({
      urlParams: { id: employeeId },
      params: { year: parseInt(selectedYear.split("-")[0], 10) },
    });
  }, [employeeId, selectedYear]);

  useAIEventHandler(AI_LeaveBalanceEmployee, {
    onSuccess: (res) => {
      const sortedData = [...(res.data.leaveBalance || [])].sort((a, b) =>
        a.year !== b.year ? a.year - b.year : a.month - b.month
      );
      setLeaveBalanceData(sortedData);
      setLoading(false);
    },
    onError: () => {
      setLeaveBalanceData([]);
      setLoading(false);
    },
  });

  // Summary card: latest month's balance and totals across the months shown
  useEffect(() => {
    const rows = Array.isArray(leaveBalanceData) ? leaveBalanceData : [];
    setLeaveBalanceCount(rows.length ? rows[rows.length - 1].leave_balance || 0 : 0);
    setTotalLeaveTaken(rows.reduce((acc, m) => acc + (m.leave_taken || 0), 0));
    setTotalPaidDays(rows.reduce((acc, m) => acc + (m.paid_days || 0), 0));
  }, [leaveBalanceData]);

  const totals = [
    { label: "Total Leave Balance", value: leaveBalanceCount, tone: "card-green" },
    { label: "Total Leave Taken", value: totalLeaveTaken, tone: "card-orange" },
    { label: "Total Paid Days", value: totalPaidDays, tone: "card-blue" },
  ];

  return (
    <div className="text-text" style={admin ? { marginTop: 50 } : undefined}>
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {totals.map(({ label, value, tone }) => (
          <div key={label} className={`card-brand ${tone} p-5`}>
            <p className="m-0 text-2xl font-bold leading-tight">{value}</p>
            <p className="m-0 mt-1 text-sm">{label}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden card-soft">
        <div className="border-0 border-b border-solid border-border/60 p-4">
          <TextField
            select
            size="small"
            label="Financial year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            sx={{ width: { xs: "100%", sm: 200 } }}
          >
            {ListedYear.map(({ id, label }) => (
              <MenuItem key={id} value={id}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </div>
        <TableContainer>
          <Table>
            <TableHead sx={{ background: "var(--gradient-sidebar)" }}>
              <TableRow>
                {COLUMNS.map((column) => (
                  <TableCell key={column} sx={{ color: "common.white" }}>
                    {column}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading &&
                leaveBalanceData.map((row, index) => (
                  <TableRow hover key={`${row.year}-${row.month}`}>
                    <TableCell sx={{ color: "text.secondary" }}>{index + 1}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {months[(row.month - 4 + 12) % 12]}
                    </TableCell>
                    <TableCell>{row.prev_leave_balance}</TableCell>
                    <TableCell sx={toneOf(row.paid_leave, "green")}>{row.paid_leave}</TableCell>
                    <TableCell sx={toneOf(row.leave_taken, "red")}>{row.leave_taken}</TableCell>
                    <TableCell sx={toneOf(row.extra_days, "orange")}>{row.extra_days}</TableCell>
                    <TableCell sx={toneOf(row.paid_days, "blue")}>{row.paid_days}</TableCell>
                    <TableCell sx={{ color: "rgb(var(--color-link))", fontWeight: 700 }}>
                      {row.leave_balance}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
        {loading && <p className="m-0 p-6 text-center text-sm text-muted">Fetching data...</p>}
        {!loading && leaveBalanceData.length === 0 && <NoDataFound />}
      </section>
    </div>
  );
};

export default BalanceLeave;
