import React, { useEffect } from "react";
import {
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import moment from "moment";
import { useInstance } from "easy-redux-http-call";
import { useStorePageName } from "utils/CustomHook";
import { AI_missedPunchHistory } from "APIs/missedPunchAlert";

const MissedPunchHistory = () => {
  useStorePageName({ data: "Missed Punch Alerts" });
  const historyState = useInstance(AI_missedPunchHistory);

  useEffect(() => {
    AI_missedPunchHistory.call({ params: { limit: 60, page: 0 } });
  }, []);

  const rows = historyState?.data?.rows || [];

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Result</TableCell>
            <TableCell>Employees with no punch-in (as of 12:00 PM)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={3}>
                <Typography align="center">
                  {historyState?.loading ? "Loading..." : "No alerts recorded"}
                </Typography>
              </TableCell>
            </TableRow>
          )}
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{moment(row.alert_date).format("DD MMMM YYYY, dddd")}</TableCell>
              <TableCell>
                {row.status === "failed" ? (
                  <Chip size="small" color="error" label="Check failed" />
                ) : (
                  <Chip size="small" color="warning" label={`${row.employees.length} missing`} />
                )}
              </TableCell>
              <TableCell>
                {row.status === "failed"
                  ? row.error_message || "-"
                  : row.employees.map((emp) => emp.name).join(", ")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default MissedPunchHistory;
