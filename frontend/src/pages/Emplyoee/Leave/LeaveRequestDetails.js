// Show Applied leave data to sales team
import React, { useEffect, useState } from "react";
import CommonTable from "components/common-component/Table";
import { useInstance } from "easy-redux-http-call";
// import ClassOutlinedIcon from "@mui/icons-material/ClassOutlined";
import {
  // Dialog,
  // DialogActions,
  // DialogContent,
  // DialogTitle,
  // Divider,
  Typography,
  // IconButton,
  // Grid,
  // TableRow,
  // TableCell,
  // Button,
  // TableContainer,
  // Table,
  Popover,
  Chip
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
// import SearchTextField from "components/common-component/SearchTextField";
import { debounce } from "lodash";

// import CloseIcon from "@mui/icons-material/Close";
// import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import moment from "moment";
// import CommonTexField from "components/common-component/textField";
// import CommonToolTip from "components/common-component/Tooltip";
// import { Chip, Tooltip } from "../../../../node_modules/@mui/material/index";
// import ThumbUpOffAltIcon from '@mui/icons-material/ThumbUpOffAlt';
// import ThumbDownOffAltIcon from '@mui/icons-material/ThumbDownOffAlt';
// import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
// import CommonButton from "components/common-component/Button";
// import ShowLeaveDates from "pages/Emplyoee/Leave/ShowLeaveDates";
import { AI_getUserData } from "APIs/user";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { Autocomplete } from "../../../../node_modules/@mui/material/index";
import {
  AI_LeaveRequestDetails
} from "APIs/leave";
import CommonTexField from "components/common-component/textField";
import { AI_employeeWithName } from "../../../APIs/employee";
import Loadable from "components/Loadable";
import { Button } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import CommonAutocomplete from "components/common-component/Autocomplete";
const LeaveAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Leave/LeaveAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  dialogTitleContainer: {
    display: "flex",
    gap: "10px",
  },
  dialogTitleTypography: {
    textAlign: "left",
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrDeleteBtn: {
    textAlign: "right",
  },
  ".MuiFormControl-root": {
    "& .css-1nrlq1o-MuiFormControl-root": {
      width: "0%",
    },
  },

  psAdvanceDateRangeSelector: {
    // width: "35%",
    maxWidth: 250,
    minWidth: 250,
    // padding: "10px 10px",
    borderRadius: 4,
    border: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    position: "relative",
    height: "2.3rem",
    marginLeft: "1%",
    "&>p": {
      paddingLeft: 10,
      paddingTop: "1px",
    },
    "&>svg": {
      width: 20,
      height: 20,
      marginLeft: "60px",
    },
  },

  dropdownInner: {
    "&>div": {
      marginTop: "0% !important",
    },
  },
  filters: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    flex: "1 1 0",
    [theme.breakpoints.down("sm")]: {
      flex: "1 1 100%",
      "& > *": { flex: "1 1 100%", maxWidth: "none !important", marginLeft: "0 !important" },
    },
  },
  dropdown: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "1%",
    marginBottom: "2%",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  AutoComplete: {
    // width: "20%",
    maxWidth: "250px",
    minWidth: "250px",
    marginLeft: "1%",
    "&>div": {
      "&>div": {
        width: "100%",
        display: "block",
        marginTop: "0px !important",
      },
    },
  },
  FiltersMain: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  closeIconButton: {
    position: "absolute",
    right: 50,
    color: theme.palette.grey[500],
  },
  chip: {
    borderRadius: "27px",
    marginLeft: "5px"
  },
}));

const LeaveRequestDetails = ({ props }) => {
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [openProjectView, setOpenProjectView] = useState(false);
  const [ordering, setOrdering] = React.useState({
    sort_by: "asc",
    order_by: "employee_id",
  });
  const [search, setSearch] = useState("");
  const leaveRequestDetails = useInstance(AI_LeaveRequestDetails);
  const [leaveData, setLeaveData] = React.useState(
    leaveRequestDetails?.data?.rows || []
  );
  const userData = useInstance(AI_getUserData);
  const [leaveStatusFilter, setLeaveStatusFilter] = React.useState({
    label: "",
  });
  const [employee, setEmployee] = React.useState([]);
  const [employeeList, setEmployeeList] = React.useState([]);
  const employeeData = useInstance(AI_employeeWithName);
  const dateInputRage = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [state, setState] = React.useState([
    {
      startDate: "",
      endDate: "",
      key: "selection",
      showDateDisplay: false,
    },
  ]);

  const [selectedDayRange, setSelectedDayRange] = React.useState({
    from: null,
    to: null,
  });
  const [value, setValue] = React.useState("leave");
  const [response, setResponse] = React.useState();

  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  const [leaveDays, setLeaveDays] = React.useState({
    fullDay: 0,
    halfDay: 0,
  });

  const updateLeaveDays = (newLeaveDays) => {
    setLeaveDays(newLeaveDays);
  };

  const classes = useStyle();
  // for save page name on redux
  useStorePageName({ data: "Leave Request Details" });

  const headCells = [
    {
      id: "employee_name",
      label: "Name",
      isSortable: true,
      disablePadding: true,
    },
    {
      id: "leave_date",
      label: "Leave Dates",
      isSortable: true,
      disablePadding: false,
      type: "dateRange",
      tag: (
        <Chip
          label="Sandwich"
          color="error"
          size="small"
          className={classes.chip}
        />
      ),
    },
    {
      id: "createdAt",
      label: "Applied On",
      isSortable: false,
      disablePadding: false,
      type: "date",
    },
    {
      id: "leave_status",
      label: "Status",
      isSortable: false,
      disablePadding: false,
      type: "CHIP",
    },
  ];

  // show leave reason & Action only to admin
  if (userData?.data?.user?.is_admin) {
    // Define the new object to push
    const newHeadCell = {
      id: "reason",
      label: "Leave Reason",
      isSortable: false,
      disablePadding: false,
    };
    const newHeadCell2 = {
      id: "action",
      label: "Action",
      isSortable: false,
      disablePadding: false,
      type: "action",
    };
    
    const newHeadCell3 = {
      id: "action_by",
      label: "Action By",
      isSortable: false,
      disablePadding: false,
    };

    const headCell = {
      id: "leaveCount",
      label: "Leave / Extra Count",
      isSortable: false,
      disablePadding: false,
      type: "number",
    };
    // Insert Leave reason object at position 2
    headCells.splice(2, 0, newHeadCell);

    // // Insert Action object at position 6
    // headCells.splice(6, 0, newHeadCell2);

    // Insert Action object at position 6
    headCells.splice(5, 0, newHeadCell3);

    // Insert Action object at position 3
    headCells.splice(3, 0, headCell);
  }
  React.useEffect(() => {
    if (selectedDayRange.from && selectedDayRange.to) {
      setPage(0)
      const startDate = moment({
        year: selectedDayRange.from.year,
        month: selectedDayRange.from.month - 1,
        day: selectedDayRange.from.day,
      });
      const endDate = moment({
        year: selectedDayRange.to.year,
        month: selectedDayRange.to.month - 1,
        day: selectedDayRange.to.day,
      });

      setState([
        {
          startDate: startDate,
          endDate: endDate,
          key: "selection",
          showDateDisplay: false,
        },
      ]);
    }
  }, [selectedDayRange]);

  var formattedStartDate = state[0].startDate ? moment(state[0].startDate).format("DD-MM-YY") : "";
  var formattedEndDate = state[0].endDate ? moment(state[0].endDate).format("DD-MM-YY") : "";

  const getPendingLeaveList = () => {
    const params = {
      page: page,
      limit: rowsPerPage,
      q: search,
      order_by: (!state[0].startDate && !state[0].endDate) ? "leave_date" : ordering.order_by,
      sort_by: ordering.sort_by,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
    };

    if (leaveStatusFilter?.label !== null && leaveStatusFilter?.label !== "") {
      params.status = leaveStatusFilter.id;
    }

    if (employee && employee[0]?.id) {
      params.employee_id = employee[0]?.id;
    }

    AI_LeaveRequestDetails.call({ params });
  };
  const debounceGetPendingLeaveList = React.useCallback(
    debounce(
      (page, rowsPerPage, search) => {
        const params = {
          page: page,
          limit: rowsPerPage,
          q: search,
          order_by: (!state[0].startDate && !state[0].endDate) ? "leave_date" : ordering.order_by,
          sort_by: ordering.sort_by,
          startDate: formattedStartDate,
          endDate: formattedEndDate,
        };

        if (
          leaveStatusFilter?.label !== null &&
          leaveStatusFilter?.label !== ""
        ) {
          params.status = leaveStatusFilter?.id;
        }

        if (employee && employee[0]?.id) {
          params.employee_id = employee[0]?.id;
        }

        AI_LeaveRequestDetails.call({ params });
      },
      [500]
    ),
    [ordering.order_by, ordering.sort_by, leaveStatusFilter, employee]
  );

  React.useEffect(() => {
    if (search !== "") {
      debounceGetPendingLeaveList(page, rowsPerPage, search, employee[0]?.id);
    } else {
      getPendingLeaveList();
    }
  }, [
    search,
    page,
    rowsPerPage,
    ordering.order_by,
    ordering.sort_by,
    leaveStatusFilter,
    state,
    employee,
  ]);

  const LeaveStatus = [
    { id: "approved", label: "Approved" },
    { id: "approved_with_changes", label: "Approved with changes" },
    { id: "reject", label: "Reject" },
    { id: "request", label: "Request" },
  ];

  const generateDisabledDays = () => {
    const disabledDays = [];

    let minimumDate = moment();
    let maximumDate = moment();

    minimumDate.set({ date: moment().date() - 30 });
    maximumDate.set({ date: moment().date() + 30 });

    const formatDate = (date) => ({
      year: date.year(),
      month: date.month() + 1, // Months are zero-based, so add 1
      day: date.date(),
    });

    for (
      let d = moment(minimumDate);
      d <= maximumDate;
      d.set({ date: moment(d).date() + 1 }) // d.setDate(d.getDate() + 1)
    ) {
      const dayOfWeek = d.day();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        disabledDays.push(formatDate(d));
      }
    }

    const threeMonthsLater = moment().set({ month: moment().month() + 3 });
    const mockDateForDisable = [
      {
        year: threeMonthsLater.year(),
        month: threeMonthsLater.month() + 1,
        day: threeMonthsLater.date(),
      },
    ];

    return {
      minimumDate: formatDate(minimumDate),
      maximumDate: formatDate(maximumDate),
      disabledDays: disabledDays,
      mockDateForDisable: mockDateForDisable,
    };
  };

  const { minimumDate, maximumDate, disabledDays, mockDateForDisable } =
    generateDisabledDays();

  const startDate = state[0].startDate;
  const endDate = state[0].endDate;

  const currentDayCheck = startDate && endDate &&
    startDate.year() === endDate.year() &&
    startDate.month() === endDate.month() &&
    startDate.date() === endDate.date();

  // close add/edit leave dailog
  const handleCloseAction = () => {
    getPendingLeaveList();
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const handleLeaveApproveReject = (object) => {
    // console.log("object leave", object);
  };

  //** edit Leave*/
  const editLeaveAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  //** add Leave*/
  const addLeaveAction = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: true,
    });
  };

  React.useEffect(() => {
    AI_employeeWithName.call();
  }, []);

  React.useEffect(() => {
    if (employeeData && employeeData.data) {
      const tempdata = employeeData.data.map((employee) => ({
        id: employee?.id,
        label: `${employee?.first_name} ${employee?.last_name}`,
      }));
      setEmployeeList(tempdata);
    }
  }, [employeeData]);

  const handleResetDate = (e) => {
    if (startDate && endDate) {
      e.preventDefault();
      setOpen(false);
      setState([
        {
          startDate: "",
          endDate: "",
          key: "selection",
          showDateDisplay: false,
        },
      ]);
      setSelectedDayRange({
        from: null,
        to: null,
      });
    }
  };

  React.useEffect(() => {
    if (leaveRequestDetails?.data?.rows) {
      const updatedData = leaveRequestDetails?.data?.rows?.map((data) => ({
        ...data,
        leave_status: data.leave_status
          ? data.leave_status.charAt(0).toUpperCase() +
            data.leave_status.slice(1)
          : "",
      }));
      setLeaveData(updatedData);
    }
  }, [leaveRequestDetails?.data?.rows]);
  
  return (
    <>
      {" "}
      <div>
        {/* <div className={classes.hrDeleteBtn}>
        <SearchTextField
          search={search}
          handleSearch={(event) => setSearch(event.target.value)}
        />
      </div> */}
        <div className={classes.FiltersMain}>
          <div className={classes.dropdown}>
            <div className={classes.filters}>
              <div className={classes.dropdownInner}>
                <CommonAutocomplete
                  value={leaveStatusFilter}
                  name="leaveStatus"
                  options={LeaveStatus}
                  style={{ minWidth: "250px", marginTop: "-15px" }}
                  getOptionLabel={(option) => LeaveStatus && option?.label}
                  onChange={(e, newValue, reason) => {
                    if (reason == "clear") {
                      setLeaveStatusFilter({ label: "" });
                    } else {
                      setLeaveStatusFilter(newValue);
                    }
                  }}
                  inputPlaceholder="Select Leave Status"
                />
              </div>

              <div
                ref={dateInputRage}
                onClick={() => setOpen(!open)}
                className={classes.psAdvanceDateRangeSelector}
              >
                {state[0].startDate && state[0].endDate ? (
                  <Typography>
                    {currentDayCheck ? (
                      <>
                        <span>Leaves</span>
                        &nbsp;&nbsp;
                        <span>From</span>
                        &nbsp;&nbsp;
                        {moment(state[0].startDate).format("DD-MM-YY")}
                      </>
                    ) : (
                      `${moment(state[0].startDate).format(
                        "DD-MM-YY"
                      )} to ${moment(state[0].endDate).format("DD-MM-YY")}`
                    )}
                  </Typography>
                ) : (
                  <Typography>Select a date range</Typography>
                )}
                <CloseIcon
                  className={classes.closeIconButton}
                  onClick={(e) => handleResetDate(e)}
                />
                <CalendarMonthIcon />
              </div>
              <Popover
                anchorEl={dateInputRage.current}
                open={open}
                onClose={() => setOpen(false)}
                anchorOrigin={{
                  vertical: "bottom",
                  horizontal: "right",
                }}
                transformOrigin={{
                  vertical: "top",
                  horizontal: "right",
                }}
              >
                <Calendar
                  value={selectedDayRange}
                  onChange={setSelectedDayRange}
                  colorPrimary="rgb(var(--color-primary))"
                  colorPrimaryLight="rgb(var(--color-primary-soft))"
                  calendarClassName={
                    value === "extra"
                      ? classes.customCalendarExtra
                      : classes.customCalendar
                  }
                  // minimumDate={minimumDate}
                  // maximumDate={maximumDate}
                  disabledDays={
                    value === "extra" ? disabledDays : mockDateForDisable
                  }
                  shouldHighlightWeekends
                />
              </Popover>

              <div className={classes.AutoComplete}>
                <Autocomplete
                  fullWidth
                  size="small"
                  name="employee_name"
                  id="employee_id"
                  value={employee.label}
                  options={employeeList}
                  onChange={(event, newValue, reason) => {
                    setEmployee([newValue]);
                    if (reason === "clear") {
                      setEmployee([]);
                    }
                  }}
                  renderInput={(params) => (
                    <CommonTexField
                      {...params}
                      className={classes.AutoInput}
                      placeholder="Select Employee"
                      // onBlur={handleBlur}
                      // label="Employee Name"
                      // error={
                      //   error?.employee_id !== undefined ? true : false
                      // }
                      // helperText={error?.employee_id}
                      // required
                    />
                  )}
                />
              </div>
            </div>

            {userData?.data?.user?.is_admin && (
              <div className={classes.hrDeleteBtn}>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={addLeaveAction}
                >
                  Add
                </Button>
              </div>
            )}
          </div>
        </div>
        <CommonTable
          headCells={headCells}
          rows={leaveRequestDetails?.data?.rows || []}
          handleEdit={editLeaveAction}
          handleLeaveApproveReject={handleLeaveApproveReject}
          loading={leaveRequestDetails.loading}
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          count={leaveRequestDetails?.data?.leaveCount ?? leaveRequestDetails?.data?.count}
          ordering={ordering}
          setOrdering={setOrdering}
          projectTab={true}
          // removeAction={true}
          isAdmin={userData?.data?.user?.is_admin}
          getPendingLeaveList={getPendingLeaveList}
        />
      </div>
      {editRecordData.popupStatus && (
        <LeaveAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
          response={response}
          updateLeaveDays={updateLeaveDays}
          admin={userData?.data?.user?.is_admin}
          leaveData={leaveData}
        />
      )}
    </>
  );
};

export default LeaveRequestDetails;
