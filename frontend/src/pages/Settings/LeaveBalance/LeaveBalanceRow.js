import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { makeStyles } from "@mui/styles";
import { Grid, IconButton, Typography, Button, Input } from "@mui/material";
import CommonTexField from "components/common-component/textField";

import CommonButton from "components/common-component/Button";
import * as XLSX from "xlsx";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  leaveBalanceRowContainer: {
    // Fixed columns, so the heading always sits above its values.
    display: "grid",
    gridTemplateColumns: "32px 150px repeat(4, 160px) 80px 110px 170px 130px",
    columnGap: 16,
    alignItems: "center",
    width: "max-content",
    minWidth: "100%",
    minHeight: 56,
    padding: "10px 20px",
    borderBottom: "1px solid rgb(var(--color-border))",
    borderLeft: "4px solid transparent",
  },
  leaveBalanceRowInput: {
    "& > div": {
      marginTop: "0px !important",
    },
  },
  datePickerStyle: {
    "& > div": {
      padding: "0px",
      marginTop: "0px !important",
      width: "100%",
      "& > div": {
        width: "100%",
      },
      "& .MuiInputBase-input": {
        padding: "8.5px 8px 7.5px 12px !important",
      },
    },
  },
  addLeaveBalanceRowContainer: {
    padding: "12px 20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
}));

const HEADINGS = [
  "Sr.",
  "Name",
  "Previous Leave Balance",
  "Paid Leave (+)",
  "Leave Taken (-)",
  "Extra Days (+)",
  "Paid Days",
  "Leave Balance",
  "Comment",
];

// A row that does not match the uploaded verification file.
const MISMATCH = {
  background: "rgb(var(--color-tone-red-soft))",
  borderLeftColor: "rgb(var(--color-tone-red))",
};

const LeaveBalanceRow = forwardRef(
  (
    {
      type,
      data,
      index,
      editMode,
      UnSavedCount,
      updateLoading,
      handleUpdate = () => {},
      handleSubmit = () => {},
      handleSaveComment = () => {},
      handleDiscardComment = () => {},
      handleOpenConfirmDailog = () => {},
      selectedMonthYear,
      // leaveBalanceData,
      excelData,
      setExcelData,
      count,
      setCount,
    },
    ref
  ) => {

    const classes = useStyle();
    function getNumberOfDaysInMonth(month) {
      month = Number(month);
      const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (month < 1 || month > 12) {
        return "Invalid month number";
      }
      if (month === 2 && isLeapYear()) {
        return 29;
      }
      return daysInMonth[month - 1];
    }

    function isLeapYear() {
      const year = moment().year();
      return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    }

    var flagVal;
    if (selectedMonthYear) {
      var daysInMonth = getNumberOfDaysInMonth(selectedMonthYear.month() + 1);
      if (daysInMonth === data?.paid_days) {
        flagVal = true;
      } else {
        flagVal = false;
      }
    }

    const mismatchedRows = useMemo(() => {
      if (!excelData || excelData.length === 0) return [];
      return excelData.reduce((acc, row, index) => {
        const employeeMatch =
          Number(row?.code) === Number(data?.employee?.employee_code);
        const leaveMismatch =
          Number(row?.leave_taken) !== Number(data?.leave_taken);
        const leaveBalance = Number(row?.leave_balance) || 0;
        var daysInMonth = getNumberOfDaysInMonth(
          selectedMonthYear?.month() + 1
        );

        let balanceMismatch =
          leaveBalance < 0
            ? Number(data?.paid_days) !== daysInMonth + leaveBalance
            : leaveBalance !== Number(data?.leave_balance);

        if (employeeMatch && (leaveMismatch || balanceMismatch)) {
          setCount((prev) => prev + 1);
          acc.push(row);
        }
        return acc;
      }, []);
    }, [excelData, data]);

    const handleFileUploadAndVerify = (event, data) => {
      const file = event.target.files[0];
      const reader = new FileReader();

      reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const parsedData = XLSX.utils.sheet_to_json(sheet);

        const headerRow = parsedData[0];

        const monthYear = Object.keys(headerRow).find((key) =>
          key.includes("-")
        );

        const formattedData = parsedData.slice(2).map((row) => ({
          code: row.__EMPTY_1,
          employee_name: row.__EMPTY_2,
          leave_taken: row[monthYear] || 0,
          leave_balance: row.__EMPTY_3,
        }));

        const validData = formattedData.filter(
          (row) =>
            row.code !== undefined &&
            row.employee_name !== undefined &&
            row.leave_taken !== undefined &&
            row.leave_balance !== undefined &&
            !isNaN(row.leave_taken) &&
            !isNaN(row.leave_balance)
        );

        if (validData.length === 0) {
          console.error("Error: No valid data found in Excel file.");
          return;
        }

        setExcelData(validData);
      };

      reader.readAsArrayBuffer(file);
    };
    useImperativeHandle(ref, () => ({
      triggerFileUpload: handleFileUploadAndVerify,
    }));
    if (type == "heading") {
      return (
        <div className={classes.leaveBalanceRowContainer} id="LeaveBalanceHeadingRow">
          {HEADINGS.map((heading) => (
            <Typography
              key={heading}
              sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "common.white" }}
            >
              {heading}
            </Typography>
          ))}
        </div>
      );
    } else if (type == "edit") {
      return (
        <div
          className={classes.leaveBalanceRowContainer}
          style={
              (data.comment !== "" && data.is_edited) || !data.first_update
                ? { borderLeftColor: "rgb(var(--color-tone-orange))" }
                : excelData.length > 0 &&
                  excelData.some((row) => {
                    const employeeMatch =
                      Number(row?.code) ===
                      Number(data.employee?.employee_code);

                    if (!employeeMatch) return false;

                    const leaveMismatch =
                      Number(row?.leave_taken) !== Number(data.leave_taken);

                    const leaveBalance = Number(row?.leave_balance);
                    var daysInMonth = getNumberOfDaysInMonth(
                      selectedMonthYear.month() + 1
                    );

                    let balanceMismatch = false;
                    if (leaveBalance < 0) {
                      balanceMismatch =
                        Number(data.paid_days) !== daysInMonth + leaveBalance;
                    } else {
                      balanceMismatch =
                        leaveBalance !== Number(data.leave_balance);
                    }

                    return leaveMismatch || balanceMismatch;
                  })
                ? MISMATCH
                : undefined
          }
        >
          <Grid item>
            <Typography>{index + 1}</Typography>
          </Grid>
          <Grid
            item
            style={{
              justifyContent: "start",
              width: "10rem",
            }}
          >
            <Typography
              style={{
                width: "10rem",
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "flex-start",
              }}
            >
              {data.employee.first_name} {data.employee.last_name}
            </Typography>
          </Grid>
          <Grid item className={classes.leaveBalanceRowInput}>
            <CommonTexField
              name="prev_leave_balance"
              type="text"
              style={{
                width: "10rem",
              }}
              placeholder="Enter Taken Leaves"
              value={data?.prev_leave_balance}
              disabled={!editMode}
              onChange={(e) => {
                let inputValue = e.target.value;
                if (inputValue < 0) {
                  inputValue = 0;
                } else if (inputValue > 32) {
                  inputValue = 32;
                }
                handleUpdate({
                  ...data,
                  prev_leave_balance: inputValue,
                });
              }}
            />
          </Grid>
          <Grid item className={classes.leaveBalanceRowInput}>
            <CommonTexField
              name="paid_leave"
              type="text"
              style={{
                width: "10rem",
              }}
              placeholder="Enter Paid Leaves"
              value={data?.paid_leave ?? 1}
              disabled={!editMode}
              onChange={(e) => {
                let inputValue = e.target.value;
                if (inputValue < 0) {
                  inputValue = 0;
                }
                handleUpdate({
                  ...data,
                  paid_leave: inputValue,
                });
              }}
            />
          </Grid>
          <Grid item className={classes.leaveBalanceRowInput}>
            <CommonTexField
              name="leave_taken"
              type="text"
              style={{
                width: "10rem",
              }}
              placeholder="Enter Taken Leaves"
              value={data?.leave_taken}
              disabled={!editMode}
              onChange={(e) => {
                let inputValue = e.target.value;
                if (inputValue < 0) {
                  inputValue = 0;
                } else if (inputValue > 32) {
                  inputValue = 32;
                }
                handleUpdate({
                  ...data,
                  leave_taken: inputValue,
                });
              }}
            />
          </Grid>
          <Grid item className={classes.leaveBalanceRowInput}>
            <CommonTexField
              name="extra_days"
              type="text"
              style={{
                width: "10rem",
              }}
              placeholder="Enter Extra Days"
              value={data?.extra_days}
              disabled={!editMode}
              onChange={(e) => {
                let inputValue = e.target.value;
                if (inputValue < 0) {
                  inputValue = 0;
                } else if (inputValue > 32) {
                  inputValue = 32;
                }
                handleUpdate({
                  ...data,
                  extra_days: inputValue,
                });
              }}
            />
          </Grid>
          <Grid
            style={{
              display: "grid",
              alignItems: "center",
              justifyContent: "start",
              color: flagVal ? "rgb(var(--color-tone-green))" : "rgb(var(--color-tone-red))",
            }}
            item
            className={classes.leaveBalanceRowInput}
          >
            <Typography>{data?.paid_days}</Typography>
          </Grid>
          <Grid
            style={{
              display: "grid",
              alignItems: "center",
              justifyContent: "start",
              fontWeight: 600,
            }}
            item
          >
            <Typography
            >
              {data.leave_balance}
            </Typography>
          </Grid>
          <Grid
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "10rem", // Fixed width to prevent shifting
            }}
            item
          >
            {editMode ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: "100%", // Ensure the container takes full width
                }}
              >
                <textarea
                  name="comment"
                  placeholder="Enter Comment"
                  rows={2}
                  value={data.comment ?? ""}
                  onChange={(e) =>
                    handleUpdate({
                      ...data,
                      comment: e.target.value,
                      edited: true,
                      comment_saved: false,
                    })
                  }
                  onBlur={() => {
                    if (data.edited && data.comment && !data.comment_saved) {
                      handleSaveComment(data);
                    }
                  }}
                  style={{
                    width: "10rem",
                    resize: "vertical",
                    padding: "0.5rem",
                    borderRadius: "4px",
                    border: "1px solid rgb(var(--color-border))",
                    fontSize: "14px",
                    fontFamily: "inherit",
                    background: "rgb(var(--color-surface))",
                    color: "rgb(var(--color-text))",
                  }}
                ></textarea>
              </div>
            ) : (
              <Typography
              >
                {data.comment ?? "-"}
              </Typography>
            )}
          </Grid>

          <Grid item>
            <Typography>{data.edited ? "Unsaved Changes" : ""}</Typography>
          </Grid>
        </div>
      );
    } else if (type == "submit" && editMode) {
      // =============================================================

      return (
        <Grid
          id="LeaveBalanceSubmitRow"
          container
          className={classes.addLeaveBalanceRowContainer}
        >
          <CommonButton
            loading={updateLoading}
            disabled={UnSavedCount == 0}
            onClick={() => handleSubmit()}
          >
            Save {UnSavedCount > 0 ? `(${UnSavedCount})` : ""}
          </CommonButton>
          <CommonButton
            loading={updateLoading}
            onClick={() => handleOpenConfirmDailog()}
            style={{
              marginRight: "4rem", // clears the round chat button
            }}
          >
            All Reports Submit
          </CommonButton>
        </Grid>
      );
    } else return null;
  }
);

export default LeaveBalanceRow;
