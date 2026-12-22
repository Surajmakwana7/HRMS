import React, { useEffect, useMemo, useRef, useState } from "react";
import { makeStyles } from "@mui/styles";
import { Grid } from "@mui/material";
import { useStorePageName } from "utils/CustomHook";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getLeaveBalanceList,
  AI_getLeaveBalanceSheet,
  AI_updateLeaveBalance,
  AI_recomputeLeaveBalance,
} from "APIs/leaveBalance";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import LeaveBalanceRow from "./LeaveBalanceRow";
import { CircularProgress } from "../../../../node_modules/@mui/material/index";
import NoDataFound from "components/common-component/NoDataFound";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import DownloadIcon from "@mui/icons-material/Download";
import { exportToExcel } from "utils/HelperFuncation";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import ConfirmEditDialog from "../../../components/common-component/ConfirmEditDialog";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import SURHRMS_LOGO from "../../../../src/assets/images/SURHRMS_Logo.png";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import { saveAs } from "file-saver";
import { ToWords } from "to-words";

import { Input, Button } from "@mui/material";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import DoneAllIcon from "@mui/icons-material/DoneAll";

import "jspdf-autotable";
import * as XLSX from "xlsx";
import { result } from "lodash";

const useStyle = makeStyles((theme) => ({
  button: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    marginTop: 10,
  },
  loadingText: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    padding: "10px",
    marginTop: "50px",
  },
  datePickerStyle: {
    // width: "100%",
    bottom: "8px",
    "& .MuiInputBase-input": {
      // padding: "8.5px 8px 7.5px 12px !important",
    },
  },
  datePickerContainer: {
    display: "flex",
    height: "90px",
    gap: "5px",
    width: "100%",
    [theme.breakpoints.down("md")]: {
      "&>div": {
        width: "100%",
      },
    },
  },
  printButton: {
    marginTop: "15px",
    display: "flex",
    justifyContent: "space-between",
  },
  fullNameStyle: {
    cursor: "pointer",
  },
  leaveBalanceListContainer: {
    marginTop: 16,
    maxHeight: "calc(100vh - 180px)",
    overflow: "auto",
    "& > #LeaveBalanceHeadingRow": {
      background: "rgb(250, 250, 251)",
      borderBottom: "1px solid #EEE",
      position: "sticky",
      top: 0,
      zIndex: 1,
      marginTop: 0,
      paddingBottom: "1rem",
    },
    "& > #LeaveBalanceSubmitRow": {
      background: "rgb(250, 250, 251)",
      position: "sticky",
      bottom: -1,
      zIndex: 1,
      marginBottom: 0,
      paddingTop: 8,
      borderTop: "1px solid #EEE",
    },
  },
  Loader: {
    minHeight: 200,
    width: "86%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  mainContainer: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftContainer: {
    display: "flex",
    flexDirection: "row",
  },
}));

const LeaveBalance = () => {
  // css
  const classes = useStyle();

  // for save page name on redux
  useStorePageName({ data: "Leave Balance" });
  const prevMonthDate = useMemo(() => {
    var currentDate = moment();
    var previousMonth = currentDate.clone().subtract(1, "months");
    return previousMonth;
  });

  const leaveBalanceReduxState = useInstance(AI_getLeaveBalanceList);
  const leaveBalanceUpdateReduxState = useInstance(AI_updateLeaveBalance);
  const leaveBalanceRecomputeReduxState = useInstance(AI_recomputeLeaveBalance);

  const [selectedMonthYear, setselectedMonthYear] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [openDailog, setOpenDailog] = useState(false);
  const [openRecomputeDailog, setOpenRecomputeDailog] = useState(false);
  const [excelData, setExcelData] = useState([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (leaveBalanceReduxState?.data?.rows?.length > 0) {
      setLeaveBalanceData(leaveBalanceReduxState?.data?.rows);
    } else setLeaveBalanceData([]);
  }, [leaveBalanceReduxState?.data?.rows]);

  const [UnSavedChanges, UnSavedCount] = useMemo(() => {
    let tempData = leaveBalanceData
      .filter((a) => a.edited)
      .map((a) => {
        return {
          id: a.id,
          leave_balance: a.leave_balance,
          leave_taken: a.leave_taken,
          extra_days: a.extra_days,
          prev_leave_balance: a.prev_leave_balance,
          paid_leave: a.paid_leave,
          employee_id: a.employee_id,
          paid_days: a.paid_days,
          first_update: false,
        };
      });
    return [tempData, tempData.length];
  }, [leaveBalanceData]);

  const getCalenderData = (date) => {
    let dateObj = moment(date);
    setselectedMonthYear(dateObj);

    // let prevMonth = prevMonthDate;
    let prevMonth = moment().subtract(1, "months");
    if (
      prevMonth.month() == dateObj.month() &&
      prevMonth.year() == dateObj.year()
    ) {
      setEditMode(false);
    } else {
      setEditMode(true);
    }

    AI_getLeaveBalanceList.call({
      params: {
        year: dateObj.year(),
        month: dateObj.month() + 1,
      },
    });
  };

  useEffect(() => {
    getCalenderData(moment().subtract(1, "months"));
  }, []);

  // Disable Edit mode when all Reports Are submitted for that Month
  useEffect(() => {
    if (leaveBalanceData[0]?.all_report_submit === true) {
      setEditMode(false);
    } else {
      setEditMode(true);
    }
  }, [leaveBalanceData]);

  // function getNumberOfDaysInMonth() {
  //   const current = moment().subtract(1, "months");
  //   const currentMonth = current.month() + 1;
  //   const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  //   if (currentMonth < 1 || currentMonth > 12) {
  //     return "Invalid month number";
  //   }
  //   const year = moment().year();
  //   var leapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  //   // Check if it's February and if it's a leap year
  //   if (currentMonth === 2 && leapYear) {
  //     return 29;
  //   }
  //   return daysInMonth[currentMonth - 1];
  // }

  const UpdateDataOfRow = (data) => {
    let leave_balance =
      Number(data.prev_leave_balance) +
      Number(data.paid_leave ?? 1) -
      Number(data.leave_taken) +
      Number(data.extra_days);

    let paid_days;
    const daysInCurrentMonth = moment(selectedMonthYear).daysInMonth();
    // const numberOfdays = getNumberOfDaysInMonth();
    if (leave_balance <= 0) {
      // paid_days = numberOfdays + leave_balance;
      paid_days = daysInCurrentMonth + leave_balance;
      leave_balance = 0;
    } else {
      paid_days = daysInCurrentMonth;
    }

    // if (
    //   paid_days === undefined ||
    //   paid_days === null ||
    //   paid_days > 31
    // ) {
    //   paid_days = 0;
    // }

    let updatedData = {
      ...data,
      paid_days,
      leave_balance,
    };
    if (updatedData.hasOwnProperty("edited")) {
      delete updatedData.edited;
    }
    if (
      JSON.stringify(updatedData) !=
      JSON.stringify(
        leaveBalanceReduxState?.data?.rows?.find((a) => a.id == data.id)
      )
    ) {
      updatedData.edited = true;
    }
    return updatedData;
  };

  const handleUpdate = (data) => {
    setLeaveBalanceData((prev) => {
      return prev?.map((h) => {
        if (h.id == data.id) {
          return UpdateDataOfRow(data);
        } else return h;
      });
    });
  };

  const handleSubmit = async () => {
    try {
      await AI_updateLeaveBalance.call({
        params: {
          data: UnSavedChanges,
        },
      });

      setLeaveBalanceData((prev) =>
        prev.map((row) => {
          const updatedRow = UnSavedChanges.find((u) => u.id === row.id);
          if (updatedRow) {
            return {
              ...row,
              first_update: false,
            };
          }
          return row;
        })
      );
    } catch (err) {
      console.error("Error saving data:", err);
    }
  };

  const handleSaveComment = (rowData) => {
    setLeaveBalanceData((prev) => {
      const updatedData = prev.map((item) => {
        if (item.id === rowData.id) {
          return {
            ...item,
            is_edited: true,
            comment: rowData.comment,
            edited: false,
            comment_saved: true,
          };
        }
        return item;
      });

      const dataToSave = updatedData
        .filter((item) => item.id === rowData.id)
        .map((item) => ({
          id: item.id,
          is_edited: item.is_edited || false,
          comment: item.comment || null,
        }));

  

      AI_updateLeaveBalance.call({
        params: {
          data: dataToSave,
        },
        onSuccess: (response) => {
          alert("Comment saved successfully!");
        },
        onError: (error) => {
          alert("Failed to save comment. Please try again.");

          setLeaveBalanceData((prevState) =>
            prevState.map((item) =>
              item.id === rowData.id
                ? {
                    ...item,
                    edited: true,
                    comment_saved: false,
                  }
                : item
            )
          );
        },
      });

      return updatedData;
    });
  };

  const handleDiscardComment = (rowData) => {
    setLeaveBalanceData((prev) => {
      const updatedData = prev.map((item) => {
        if (item.id === rowData.id) {
          return {
            ...item,
            is_edited: false,
            comment: null,
            edited: false,
          };
        }
        return item;
      });

      const dataToSave = updatedData
        .filter((item) => item.id === rowData.id)
        .map((item) => ({
          id: item.id,
          is_edited: false,
          comment: null,
        }));


      AI_updateLeaveBalance.call({
        params: {
          data: dataToSave,
        },
        onSuccess: (response) => {
          alert("Comment discarded successfully!");
        },
        onError: (error) => {
          alert("Failed to discard comment. Please try again.");
        },
      });

      return updatedData;
    });
  };
  const handleAllReportSubmit = (status) => {
    if (status === true) {
      let temp = [];
      leaveBalanceData.forEach((data) => {
        let obj = { ...data };
        // ===============================================================
        obj.all_report_submit = true;
        temp.push(obj);
      });
      AI_updateLeaveBalance.call({
        params: {
          data: temp,
        },
      });
    }
    setOpenDailog(false);
  };

  const handleOpenConfirmDailog = () => {
    setOpenDailog(true);
  };

  const handleOpenRecomputeDailog = () => {
    setOpenRecomputeDailog(true);
  };

  const handleRecompute = (status) => {
    if (status === true) {
      AI_recomputeLeaveBalance.call({
        params: {
          month: selectedMonthYear.month() + 1,
          year: selectedMonthYear.year(),
        },
        onSuccess: () => {
          getCalenderData(selectedMonthYear);
        },
      });
    }
    setOpenRecomputeDailog(false);
  };

  const handlePrintData = (data) => {
    const leaveBalanceData = data.map((leave_balance) => {
      let leaveRow = {};
      leaveRow["Employee Name"] = leave_balance.name;
      leave_balance.leaves.map((leave) => {
        leaveRow[`${moment(`${leave.year}-${leave.month}`).format("MMM-yy")}`] =
          leave.leave_balance;
        leaveRow[`Paid Days ${moment(`${leave.month}`).format("MMM")}`] =
          leave.paid_days;
      });
      return leaveRow;
    });
    return leaveBalanceData;
  };

  useAIEventHandler(AI_getLeaveBalanceSheet, {
    onSuccess: (res) => {
      exportToExcel(
        handlePrintData(res?.data?.rows),
        `Leave_Balance_${moment()}`
      );
    },
  });

  const fetchSheetData = () => {
    if (editMode) {
      const data = leaveBalanceReduxState?.data?.rows.map((row) => {
        let leave_balance = {};
        leave_balance.name =
          row.employee.first_name + " " + row.employee.last_name;

        leave_balance.leaves = [];

        leave_balance.leaves.push({
          month: row.month,
          year: row.year,
          leave_balance: row.leave_balance,
          paid_days: row.paid_days,
        });
        return leave_balance;
      });
      exportToExcel(handlePrintData(data), `Leave_Balance_${moment()}`);
    } else {
      AI_getLeaveBalanceSheet.call({
        params: {
          year: selectedMonthYear.year(),
          month: selectedMonthYear.month() + 1,
        },
      });
    }
  };

  const formatNumber = (value) => {
    return !isNaN(parseFloat(value)) ? parseFloat(value).toFixed(2) : '0.00';
  };

  // Convert Excel serial number to Date
  function excelSerialToDate(serial) {
    const startDate = new Date(1900, 0, 1); // Excel's start date is January 1, 1900
    const millisecondsInDay = 86400000; // Number of milliseconds in a day

    // Excel stores dates as the number of days since 1/1/1900, so we multiply by the milliseconds in a day
    return new Date(startDate.getTime() + (serial - 2) * millisecondsInDay); // Subtract 2 to adjust for Excel's leap year bug
  }

  // Convert Date object to DD-MM-YYYY format
  function formatDateToDDMMYYYY(date) {
    const day = String(date.getDate()).padStart(2, "0"); // Get day and pad with leading zero if needed
    const month = String(date.getMonth() + 1).padStart(2, "0"); // Get month (0-based, so add 1)
    const year = date.getFullYear(); // Get the full year

    return `${day}/${month}/${year}`; // Return in DD-MM-YYYY format
  }

  // Combine the two functions
  function convertExcelSerialToFormattedDate(serial) {
    const date = excelSerialToDate(serial); // Convert serial number to Date object
    return formatDateToDDMMYYYY(date); // Format the Date object to DD-MM-YYYY format
  }

  const generatePDFsAndZip = async (rows, fileName, type) => {
    const zip = new JSZip(); // Create a new zip instance

    rows.forEach((row) => {
      const pdf = new jsPDF();

      const logoBase64 = SURHRMS_LOGO;
      const logoWidth = 50; // Width of the logo
      const logoHeight = 22; // Height of the logo
      const logoX = 150; // X-position for the logo
      const logoY = 10; // Y-position for the logo
      pdf.addImage(logoBase64, "PNG", logoX, logoY, logoWidth, logoHeight);

      const marginAfterLogo = 12; // Margin below the logo
      const itClr = [226, 117, 52]; // #E27534 (orange)

      // Add Company Name
      const companyName = "INTELLIGENT IT HUB PRIVATE LIMITED";
      pdf.setFont("Cambria", "bold"); // Use Cambria font
      pdf.setFontSize(18); // Font size for company name
      pdf.setTextColor(0, 0, 0); // Black color

      // Add Company Details
      const companyDetails =
        process.env.REACT_APP_COMPANY_DETAILS ||
        "SURHRMS  |  www.example.com  |  info@example.com";
      pdf.setFontSize(10);

      // Add Pay Slip Title
      pdf.setFontSize(12);
      pdf.setTextColor(itClr[0], itClr[1], itClr[2]); // Orange
      pdf.setFont("helvetica", "bold");
      pdf.text(
        `Pay Slip for the Month of ${row.month || "N/A"}`,
        105,
        60,
        null,
        null,
        "center"
      );

      // Employee Details Table
      const empTableData = [
        [
          { content: "Employee Name", colSpan: 1 },
          { content: row.employeeName || "N/A", colSpan: 3 },
        ],
        ['Gender', row.gender || 'N/A', 'Employee ID', row.empCode || 'N/A'],
        ['PAN', row.panNo || 'N/A', 'UAN', row.pfNo || 'N/A'],
        ['Salary (CTC)', formatNumber(Number(row.ctc)) || 'N/A', 'Salary (Gross)', formatNumber(Number(row.gross)) || 'N/A'],
        ['Paid Days', row.paidDays || 'N/A', 'Date of Joining', convertExcelSerialToFormattedDate(row.dateOfJoining) || 'N/A'],
        ['Bank Account No.', row.bankAccountNo || 'N/A', 'IFSC Code', row.ifscCode || 'N/A']
        ,
        [
          { content: "Name of Bank", colSpan: 1 },
          { content: row.bankName || "N/A", colSpan: 3 },
        ],
        [
          { content: "Designation", colSpan: 1 },
          { content: row.designation || "N/A", colSpan: 3 },
        ],
      ];

      pdf.autoTable({
        body: empTableData,
        padding: { top: 0.5, bottom: 0.5, left: 2 }, // Zero margin for top and bottom
        startY: 70,
        styles: {
          fontSize: 10,
          halign: "justify",
          valign: "middle",
          lineWidth: 0.1, // Set thin border
          lineColor: [0, 0, 0], // Black border
          fillColor: [255, 255, 255], // Set the row background color to white
        },
        columnStyles: { 0: { fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 45.5, fontSize: 10 }, 1: { fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 40, fontSize: 10 }, 2: { fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 52.5, fontSize: 10 }, 3: { fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 45.5, fontSize: 10 } }
      });

      // Earnings and Deductions Table
      let earningsDeductionsTable = [
        ['EARNINGS', 'AMOUNT', 'DEDUCTIONS', 'AMOUNT'],
        ['Basic Salary', formatNumber(Number(row.basic)), 'Professional Tax', formatNumber(Number(row.pt))],
        ['Statutory Bonus', formatNumber(Number(row.statutoryBonus)), 'Employee Contribution ESIC', formatNumber(Number(row.esic))],
        ['House Rent Allowance', formatNumber(Number(row.hra)), 'Employee Contribution PF', formatNumber(Number(row.pf))],
        ['Conveyance Allowance', formatNumber(Number(row.conveyance)), 'Employee Contribution LWF', formatNumber(Number(row.lwf))],
        ['Medical Allowance', formatNumber(Number(row.medical)), 'TDS', formatNumber(Number(row.tds))],
        ['Other Allowance', formatNumber(Number(row.otherAllowance)), 'Deposit', formatNumber(Number(row.deposit))],
        ['Gross Earnings', formatNumber(Number(row.totalEarnings)), 'Total Deductions', formatNumber(Number(row.totalDeductions))]
      ];
      if (type === 'new') {
        earningsDeductionsTable = [
          ['EARNINGS', 'AMOUNT', 'DEDUCTIONS', 'AMOUNT'],
          ['Basic Salary', formatNumber(Number(row.basic)), 'Professional Tax', formatNumber(Number(row.pt))],
          ['House Rent Allowance', formatNumber(Number(row.hra)), 'Employee Contribution ESIC', formatNumber(Number(row.esic))],
          ['Conveyance Allowance', formatNumber(Number(row.conveyance)), 'Employee Contribution PF', formatNumber(Number(row.pf))],
          ['', '', 'Employee Contribution LWF', formatNumber(Number(row.lwf))],
          ['', '', 'TDS', formatNumber(Number(row.tds))],
          ['', '', 'Deposit', formatNumber(Number(row.deposit))],
          ['Gross Earnings', formatNumber(Number(row.totalEarnings)), 'Total Deductions', formatNumber(Number(row.totalDeductions))]
        ];
      }
      if (type === '26-27') {
        earningsDeductionsTable = [
          ['EARNINGS', 'AMOUNT', 'DEDUCTIONS', 'AMOUNT'],
          ['Basic Salary', formatNumber(Number(row.basic)), 'Professional Tax', formatNumber(Number(row.pt))],
          ['House Rent Allowance', formatNumber(Number(row.hra)), 'Employee Contribution ESIC', formatNumber(Number(row.esic))],
          ['', '', 'Employee Contribution PF', formatNumber(Number(row.pf))],
          ['', '', 'Employee Contribution LWF', formatNumber(Number(row.lwf))],
          ['', '', 'TDS', formatNumber(Number(row.tds))],
          ['', '', 'Deposit', formatNumber(Number(row.deposit))],
          ['Gross Earnings', formatNumber(Number(row.totalEarnings)), 'Total Deductions', formatNumber(Number(row.totalDeductions))]
        ];
      }

      pdf.autoTable({
        head: [earningsDeductionsTable[0]],
        body: earningsDeductionsTable.slice(1),
        startY: pdf.autoTable.previous.finalY + 10,
        padding: { top: 0.5, bottom: 0.5, left: 2 }, // Zero margin for top and bottom

        styles: {
          fontSize: 11,
          halign: "center",
          valign: "middle",
          lineWidth: 0.1, // Set thin border
          lineColor: [0, 0, 0], // Black border
          fillColor: [255, 255, 255], // Set the row background color to white
        },
        headStyles: {
          fillColor: [255, 255, 255], // Set header background color to white
          textColor: itClr, // Orange text color
          fontStyle: "bold",
        },
        columnStyles: {
          0: { fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0], halign: 'left', columnWidth: 45.5, fontSize: 10 },
          1: { fillColor: [255, 255, 255], textColor: [0, 0, 0], halign: 'right', cellPadding: { right: 2.5 }, columnWidth: 40, fontSize: 10 },
          2: { fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0], halign: 'left', columnWidth: 52.5, fontSize: 10 },
          3: { fillColor: [255, 255, 255], textColor: [0, 0, 0], halign: 'right', cellPadding: { right: 2.5 }, columnWidth: 45.5, fontSize: 10 },
        },
        didParseCell: function (data) {
          const lastRowIndex = earningsDeductionsTable.length - 2; // Index of the last row in the body
          if (data.row.index === lastRowIndex) {
            if (data.column.index === 0 || data.column.index === 2) {
              data.cell.styles.halign = "center"; // Center-align the first and third columns of the last row
              data.cell.styles.fontSize = 11; // Center-align the first and third columns of the last row
              data.cell.styles.fontStyle = "bold"; // Center-align the first and third columns of the last row
            } else if (data.column.index === 1 || data.column.index === 3) {
              data.cell.styles.fontSize = 11; // Center-align the first and third columns of the last row
              data.cell.styles.fontStyle = "bold"; // Center-align the first and third columns of the last row
            }
          }
        },
      });
      const toWords = new ToWords({
        localeCode: "en-IN",
        converterOptions: {
          currency: true,
          ignoreDecimal: false,
          ignoreZeroCurrency: false,
          doNotAddOnly: false,
          currencyOptions: {
            // can be used to override defaults for the selected locale
            name: "Rupee",
            plural: "Rupees",
            fractionalUnit: {
              name: "Paisa",
              plural: "Paisa",
              symbol: "",
            },
          },
        },
      });

      let formattedWord = toWords.convert(Number(row.netWages));
      let result = formattedWord.replace("And", "and");

      result = result.replace("Rupees", "").replace(/\s+/g, " ").trim();

      // Net Salary Section
      const netSalaryTable = [
        ['NET PAY', `Rs. ${formatNumber(row.netWages || '0')}`, `Rupees ${result}`]
      ];

      pdf.autoTable({
        body: netSalaryTable,
        startY: pdf.autoTable.previous.finalY + 10,
        padding: { top: 0.5, bottom: 0.5, left: 2 },
        styles: {
          fontSize: 11, // Default font size
          valign: "middle",
          lineWidth: 0.1,
          lineColor: [0, 0, 0],
          fillColor: [255, 255, 255],
        },
        columnStyles: {
          0: { fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 45.5 },
          1: { fillColor: [255, 255, 255], textColor: [0, 0, 0], columnWidth: 40, fontStyle: 'bold' },
          2: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', columnWidth: 98 },
        },
      });

      // Add Signatures
      // Add Signature of Employee
      // Add Signature of Employee
      pdf.setTextColor(0, 0, 0); // Set text color to black
      pdf.setFont("helvetica", "normal"); // Set font to Helvetica with normal style
      pdf.setFontSize(10); // Set smaller font size
      pdf.text(
        "Signature of Employee:",
        15,
        pdf.autoTable.previous.finalY + 40
      );

      // Add Signature of Employer
      pdf.setTextColor(0, 0, 0); // Ensure black color is set before the text
      pdf.setFont("helvetica", "normal"); // Set font to Helvetica with normal style
      pdf.setFontSize(10); // Set smaller font size
      pdf.text(
        "Signature of Employer:",
        120,
        pdf.autoTable.previous.finalY + 40
      );

      // Add Company Name just above the Company Details, center-aligned
      pdf.addFileToVFS("Cambria.ttf", "<Base64_String_of_Cambria_Font>"); // Replace with actual Base64 string
      pdf.addFont("Cambria.ttf", "Cambria", "normal");
      pdf.setFont("Cambria", "bold"); // Use Cambria font with bold styling
      pdf.setFontSize(18); // Slightly smaller font for company name
      pdf.setFont(undefined, "bold");

      const itColor = [226, 117, 52]; // #E27534 (orange)
      pdf.setTextColor(0, 0, 0); // Black color for other parts of the name

      const intWidth = pdf.getTextWidth("INTELLIGENT");
      const itWidth = pdf.getTextWidth("IT");
      const hubWidth = pdf.getTextWidth("HUB PRIVATE LIMITED");
      const totalWidth = intWidth + itWidth + hubWidth;
      const centerX = 105; // Center X position (105 is the middle of the A4 page width)

      // Add extra space before "IT" to separate the two parts
      const spaceBeforeIT = 1;

      // Place "INTELLIGENT" centered
      pdf.text("INTELLIGENT", centerX - (totalWidth / 2), pdf.autoTable.previous.finalY + 95.5);

      // Set color for "IT" only and add space before it
      pdf.setTextColor(itColor[0], itColor[1], itColor[2]); // Set to orange color for "IT"
      pdf.text("IT", centerX - (totalWidth / 2) + intWidth + spaceBeforeIT, pdf.autoTable.previous.finalY + 95.5);

      // Reset the color for "HUB PRIVATE LIMITED" and add it in black
      pdf.setTextColor(0, 0, 0);  // Reset to black
      pdf.text("HUB PRIVATE LIMITED", centerX - (totalWidth / 2) + intWidth + itWidth + spaceBeforeIT + 1, pdf.autoTable.previous.finalY + 95.5);

      // Add Company Details below the company name
      pdf.setFontSize(10); // Smaller font size for company details
      pdf.setTextColor(0, 0, 0); // Reset to black color for details
      // Add Company Details below the company name
      pdf.setFont("helvetica", "normal"); // Reset font to normal (not bold)
      pdf.setFontSize(10); // Smaller font size for company details
      pdf.setTextColor(0, 0, 0); // Black color for details
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10); // Smaller font size
      pdf.setTextColor(0, 0, 0); // Black color

      // Calculate the width of the page
      const pageWidth = pdf.internal.pageSize.width;
      const leftMargin = -2; // Adjust as needed
      const rightMargin = -3; // Adjust as needed

      // Split the companyDetails into multiple lines (you can adjust the max width as needed)
      const maxLineWidth = pageWidth - leftMargin; // Set max width for the text (leaving some margin on both sides)
      const lines = pdf.splitTextToSize(companyDetails, 180);

      // Start Y position for the text
      let yPos = pdf.autoTable.previous.finalY + 100.5;

      // Loop through each line and center-align them
      lines.forEach((line, index) => {
        const textWidth =
          (pdf.getStringUnitWidth(line) * pdf.internal.getFontSize()) /
          pdf.internal.scaleFactor;
        const xPos = (pageWidth - textWidth) / 2; // Calculate X position to center the text
        pdf.text(line, xPos, yPos);
        yPos += 5.5; // Adjust Y position for next line (you can change the value as per your requirement)
      });

      const lineColor = [226, 117, 52]; // The color for the line (e.g., #E27534)
      const lineHeight = 4; // The thickness (height) of the line
      const pageHeight = pdf.internal.pageSize.height;
      const lineY = pageHeight - lineHeight; // Position the line at the bottom

      // Set the color for the line
      pdf.setFillColor(lineColor[0], lineColor[1], lineColor[2]);

      // Draw the line (as a rectangle to give it height/thickness)
      pdf.rect(0, lineY, pageWidth, lineHeight, "F");

      // Add PDF to zip

      const pdfBlob = pdf.output("blob");
      zip.file(
        `${row.employeeName || "Employee"}_${row.month || "Month"}.pdf`,
        pdfBlob
      );
    });

    // Generate the zip file and trigger download
    const cleanName = fileName.name.split(".")[0];
    zip.generateAsync({ type: "blob" }).then((content) => {
      saveAs(content, `${cleanName}.zip`);
    });
  };

  const handleFileUpload = (event, type) => {
    const file = event.target.files[0];
    const reader = new FileReader();

    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);

      // Reading the workbook from the array buffer
      const workbook = XLSX.read(data, { type: "array" });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];

      // Convert the worksheet to JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      // Skip the first row (index 0)
      const cleanedData = jsonData.slice(1).map((row) => ({
        pt: row['DEDUCTIONS'] || 'N/A',
        employeeName: row["__EMPTY_1"] || 'N/A',
        month: row["__EMPTY_2"] || 'N/A',
        workingDays: row["__EMPTY_3"] || 'N/A',
        paidDays: row["__EMPTY_4"] || 'N/A',
        ctc: row["__EMPTY_5"] || 'N/A',
        // employeeType: row["__EMPTY_2"] || 'N/A',
        pf: row["__EMPTY_19"] || 'N/A',
        gross: row["__EMPTY_10"] || 'N/A',
        hra: row["__EMPTY_13"] || 'N/A',
        conveyance: row["__EMPTY_14"] || 'N/A',
        medical: row["__EMPTY_15"] || 'N/A',
        otherAllowance: row["__EMPTY_16"] || 'N/A',
        totalEarnings: row["__EMPTY_17"] || 'N/A',
        esic: row["__EMPTY_18"] || 'N/A',
        lwf: row["__EMPTY_20"] || 'N/A',
        tds: row["__EMPTY_21"] || 'N/A',
        netWages: row["__EMPTY_24"] || 'N/A',
        location: row["__EMPTY_27"] || 'N/A',
        gender: row["__EMPTY_28"] || 'N/A',
        empCode: row["__EMPTY_29"] || 'N/A',
        dateOfJoining: row["__EMPTY_30"] || 'N/A',

        salary: row["__EMPTY_10"] || 'N/A',
        basic: row['EARNINGS'] || 'N/A',
        // educationAllowance: row["__EMPTY_12"] || 'N/A',
        statutoryBonus: row["__EMPTY_12"] || 'N/A',
        // professionalTax: row["__EMPTY_15"] || 'N/A',
        deposit: row["__EMPTY_22"] || 'N/A',
        totalDeductions: row["__EMPTY_23"] || 'N/A',
        department: row["__EMPTY_31"] || 'N/A',
        designation: row["__EMPTY_32"] || 'N/A',
        esiNo: row["__EMPTY_33"] || 'N/A',
        esiEarning: row["__EMPTY_7"] || 'N/A',
        pfNo: row["__EMPTY_34"] || 'N/A',
        panNo: row["__EMPTY_35"] || 'N/A',
        bankName: row["__EMPTY_36"] || 'N/A',
        bankAccountNo: row["__EMPTY_37"] || 'N/A',
        ifscCode: row["__EMPTY_38"] || 'N/A'
      }));

      // Now you can proceed with generating PDFs for each row
      generatePDFsAndZip(cleanedData, file, type);
    };

    reader.readAsArrayBuffer(file);
  };
  const fileInputRef = useRef(null);
  const childRef = useRef(null);

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    if (childRef.current) {
      childRef.current.triggerFileUpload(event);
    }
  };
  return (
    <Grid container>
      <div className={classes.mainContainer}>
        <div className={classes.leftContainer}>
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <DemoContainer components={["DatePicker", "DatePicker"]}>
              <DatePicker
                className={classes.datePickerStyle}
                value={selectedMonthYear}
                openTo="month"
                onAccept={(e) => getCalenderData(e)}
                maxDate={moment().subtract(1, "months")}
                views={["month", "year"]}
              />
            </DemoContainer>
          </LocalizationProvider>
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              columnGap: "20px",
              marginLeft: "10px",
              marginTop: "2.2px",
            }}
          >
            {/* MUI Input with type 'file' */}
            <Input
              type="file"
              accept=".xlsx, .xls"
              onChange={(e) => handleFileUpload(e, 'old')}
              style={{ display: "none" }}
              id="upload-file-input"
            />
            <label htmlFor="upload-file-input">
              <Button
                style={{
                  border: "1px solid rgb(var(--color-primary) / 0.5)",
                  backgroundColor: "rgb(var(--color-primary-soft))",
                  color: "rgb(var(--color-primary))",
                }}
                startIcon={<FileUploadIcon />}
                variant="contained"
                component="span"
              >
                Upload Payroll File
              </Button>
            </label>

            <Input
              type="file"
              accept=".xlsx, .xls"
              onChange={(e) => handleFileUpload(e, 'new')}
              style={{ display: "none" }}
              id="upload-file-input-new"
            />
            <label htmlFor="upload-file-input-new">
              <Button
                style={{
                  border: "1px solid rgb(var(--color-primary) / 0.5)",
                  backgroundColor: "rgb(var(--color-primary-soft))",
                  color: "rgb(var(--color-primary))",
                }}
                startIcon={<FileUploadIcon />}
                variant="contained"
                component="span"
              >
                Upload Payroll File (New)
              </Button>
            </label>

            <Input
              type="file"
              accept=".xlsx, .xls"
              onChange={(e) => handleFileUpload(e, '26-27')}
              style={{ display: "none" }}
              id="upload-file-input-26-27"
            />
            <label htmlFor="upload-file-input-26-27">
              <Button
                style={{
                  border: "1px solid rgb(var(--color-primary) / 0.5)",
                  backgroundColor: "rgb(var(--color-primary-soft))",
                  color: "rgb(var(--color-primary))",
                }}
                startIcon={<FileUploadIcon />}
                variant="contained"
                component="span"
              >
                Upload Payroll File (2026-27)
              </Button>
            </label>

            {/* Display the selected file */}
            {/* {file && <p>Selected File: {file.name}</p>} */}
            <div>
              <input
                type="file"
                accept=".xlsx, .xls"
                style={{ display: "none" }}
                ref={fileInputRef}
                onChange={handleFileChange}
              />

              {/* Button to open file dialog */}
              <Button
                style={{
                  border: "1px solid rgb(var(--color-primary) / 0.5)",
                  backgroundColor: "rgb(var(--color-primary-soft))",
                  color: "rgb(var(--color-primary))",
                }}
                startIcon={<DoneAllIcon />}
                variant="contained"
                onClick={handleButtonClick}
              >
                Verification Data
              </Button>

              {/* Include the child component */}
              <LeaveBalanceRow ref={childRef} setExcelData={setExcelData} />
            </div>
            {count > 0 && (
              <span
                style={{
                  marginTop: "5px",
                  fontSize: "15px",
                  color: "green",
                  borderRadius: "4px",
                  display: "inline-block",
                }}
              >
                Leave Balance verification completed!
                <span style={{ color: "green", marginLeft: "3px" }}>
                  A total of
                </span>
                <span style={{ color: "red", marginLeft: "3px" }}>
                  {`${count} mismatched`}
                </span>
                <span style={{ color: "green", marginLeft: "3px" }}>
                  {`entries detected out of ${leaveBalanceData.length}.`}
                </span>
              </span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <CommonButton
            onClick={handleOpenRecomputeDailog}
            variant="outlined"
            disabled={!selectedMonthYear || leaveBalanceReduxState.loading}
          >
            Recompute
          </CommonButton>
          <CommonButton
            onClick={() => fetchSheetData()}
            startIcon={<DownloadIcon />}
            variant="outlined"
            disabled={!leaveBalanceData[0]?.all_report_submit}
          >
            Download Data
          </CommonButton>
        </div>
      </div>

      <Grid md={12} item className={classes.leaveBalanceListContainer}>
        <LeaveBalanceRow
          type="heading"
          // leaveBalanceData={leaveBalanceData}
          excelData={excelData}
          setExcelData={setExcelData}
          count={count}
          setCount={setCount}
        />
        {leaveBalanceReduxState.loading && (
          <div className={classes.Loader}>
            <CircularProgress />
          </div>
        )}
        {!leaveBalanceReduxState.loading &&
          leaveBalanceReduxState?.data?.rows?.length == 0 && (
            <Grid container>
              <Grid item md={10}>
                <NoDataFound />
              </Grid>
            </Grid>
          )}

        {leaveBalanceData?.map((data, index) => (
          <LeaveBalanceRow
            key={data.id}
            index={index}
            type="edit"
            data={data}
            // leaveBalanceData={leaveBalanceData}
            editMode={editMode}
            handleUpdate={handleUpdate}
            handleSaveComment={handleSaveComment}
            handleDiscardComment={handleDiscardComment}
            selectedMonthYear={selectedMonthYear}
            excelData={excelData}
            setExcelData={setExcelData}
            count={count}
            setCount={setCount}
          />
        ))}
        {!leaveBalanceReduxState.loading && (
          <LeaveBalanceRow
            updateLoading={leaveBalanceUpdateReduxState.loading}
            type="submit"
            UnSavedCount={UnSavedCount}
            editMode={editMode}
            // leaveBalanceData={leaveBalanceData}
            handleSubmit={handleSubmit}
            handleOpenConfirmDailog={handleOpenConfirmDailog}
            excelData={excelData}
            setExcelData={setExcelData}
            count={count}
            setCount={setCount}
          />
        )}
        <ConfirmEditDialog
          openStatus={openDailog}
          confirmAction={handleAllReportSubmit}
          confirmText="After this action, you wont be able to edit any further, and the report for this Month Will be Freezed, Are you sure you want to Submit the Full Report ?"
          btnLable="Submit"
          icon={<ReportProblemOutlinedIcon />}
          iconColor={"red"}
        />
        <ConfirmEditDialog
          openStatus={openRecomputeDailog}
          confirmAction={handleRecompute}
          confirmText="Recomputing will recalculate Leave Taken, Extra Days, Paid Leave, Paid Days and Leave Balance for this month based on the latest data, and all manual edits made for this month will be discarded. Are you sure you want to recompute?"
          btnLable="Recompute"
          icon={<ReportProblemOutlinedIcon />}
          iconColor={"red"}
          loading={leaveBalanceRecomputeReduxState.loading}
        />
      </Grid>
    </Grid>
  );
};

export default LeaveBalance;
