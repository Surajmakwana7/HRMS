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
    margin: "8px 0px",
    padding: "8px 16px",
    display: "grid",
    gridTemplateColumns: "0.5fr 1.5fr 1fr 1fr 1fr 1fr 1fr 1fr 0.5fr",
    alignItems: "center",
    justifyContent: "flex-start",
    "& > div": {
      display: "grid",
      alignItems: "center",
      justifyContent: "flex-start",
      marginRight: "12px",
    },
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
    margin: "16px 0px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    "& > div": {
      display: "flex",
      // justifyContent: "space-between",
      alignItems: "center",
      background: "#EDEDED",
    },
  },
}));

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
        <Grid
          container
          // className={classes.leaveBalanceHeadingRow}
          className={classes.leaveBalanceRowContainer}
          id="LeaveBalanceHeadingRow"
        >
          <Grid item xs={0.5}>
            <Typography
              style={{
                width: "4rem",
              }}
            >
              Sr.
            </Typography>
          </Grid>
          <Grid
            item
            xs={2}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "14rem",
              }}
            >
              Name
            </Typography>
          </Grid>
          <Grid
            item
            xs={1.5}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Previous Leave Balance
            </Typography>
          </Grid>
          <Grid
            item
            xs={1.5}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Paid Leave (+)
            </Typography>
          </Grid>
          <Grid
            item
            xs={1.5}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Leave Taken (-)
            </Typography>
          </Grid>
          <Grid
            item
            xs={1.5}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Extra Days (+)
            </Typography>
          </Grid>
          <Grid
            item
            xs={1.5}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Paid Days
            </Typography>
          </Grid>
          <Grid
            item
            xs={1}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Leave Balance
            </Typography>
          </Grid>
          <Grid
            item
            xs={1}
            style={{
              justifyContent: "start",
            }}
          >
            <Typography
              style={{
                width: "10rem",
              }}
            >
              Comment
            </Typography>
          </Grid>
          <Grid item xs={1.5}></Grid>
        </Grid>
      );
    } else if (type == "edit") {
      return (
        <Grid
          container
          className={classes.leaveBalanceRowContainer}
          style={{
            backgroundColor:
              (data.comment !== "" && data.is_edited) || !data.first_update
                ? "#FF9536"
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
                ? "rgb(251, 175, 175)"
                : index % 2 === 0
                ? "#EEEEEE"
                : "transparent",
          }}
        >
          <Grid item xs={0.5}>
            <Typography>{index + 1}</Typography>
          </Grid>
          <Grid
            item
            xs={2}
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
          <Grid item xs={1.5} className={classes.leaveBalanceRowInput}>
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
          <Grid item xs={1.5} className={classes.leaveBalanceRowInput}>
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
          <Grid item xs={1.5} className={classes.leaveBalanceRowInput}>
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
          <Grid item xs={1.5} className={classes.leaveBalanceRowInput}>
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
              justifyContent: "center",
              marginLeft: "2rem",
              color: flagVal ? "green" : "red",
            }}
            item
            xs={1.5}
            className={classes.leaveBalanceRowInput}
          >
            <Typography>{data?.paid_days}</Typography>
          </Grid>
          <Grid
            style={{
              display: "grid",
              alignItems: "center",
              justifyContent: "center",
              marginLeft: "2rem",
            }}
            item
            xs={1}
          >
            <Typography
              style={{
                marginLeft: "2rem",
              }}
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
              marginLeft: "2rem",
              width: "10rem", // Fixed width to prevent shifting
            }}
            item
            xs={2}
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
                    border: "1px solid #ccc",
                    fontSize: "14px",
                  }}
                ></textarea>
              </div>
            ) : (
              <Typography
                style={{
                  marginLeft: "2rem",
                }}
              >
                {data.comment ?? "-"}
              </Typography>
            )}
          </Grid>

          <Grid item xs={1}>
            <Typography>{data.edited ? "Unsaved Changes" : ""}</Typography>
          </Grid>
        </Grid>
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
              marginRight: "2rem",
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
