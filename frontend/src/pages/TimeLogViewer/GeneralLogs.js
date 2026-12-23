// Show Applied leave data to sales team
import React, { useEffect, useState } from "react";
import CommonTable from "components/common-component/Table";
import { useInstance } from "easy-redux-http-call";
import {
  Typography,
  Popover,
  TablePagination,
  IconButton,
  TableCell,
  TableSortLabel,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
import { debounce } from "lodash";
import moment from "moment";
import { AI_getUserData } from "APIs/user";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { Autocomplete } from "../../../node_modules/@mui/material/index";
import { AI_TimeLogDetails } from "APIs/timeLogViewer";
import { AI_getProjectNames } from "APIs/project";
import CommonTexField from "components/common-component/textField";
import { AI_employeeWithName } from "../../APIs/employee";
import Loadable from "components/Loadable";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { useAIEventHandler } from "easy-redux-http-call";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import TimeLogDailog from "./TimeLogDailog";
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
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
      marginLeft: "40px",
    },
  },
  dropdownInner: {
    "&>div": {
      marginTop: "0% !important",
    },
  },
  dropdown: {
    display: "flex",
    flexDirection: "row",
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

  hrLeaveTable: {
    display: "grid",
    "& > *": {
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
      padding: "12px 15px",
      display: "flex",
      alignItems: "center",
    },
  },
  chip: {
    borderRadius: "27px",
    maxWidth: 200,
  },

  hrLeaveTable: {
    display: "grid",
    "& > *": {
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
      padding: "10px 25px",
      display: "flex",
      alignItems: "center",
    },
  },
  border: {
    borderBottom: `1px solid ${theme.palette.grey[300]}`,
    background: "rgb(var(--color-surface))",
  },
  loading: {
    textAlign: "center",
    fontSize: "1rem",
    borderBottom: `none`,
  },

  hrLeaveinfoIcon: {
    height: "20px",
    width: "20px",
    fill: "rgb(var(--color-primary-strong))",
  },
  hrLeaveinfoIconBtn: {
    height: "36px",
    width: "36px",
  },
  cursor: {
    cursor: "pointer",
  },
  notfound: {
    display: "grid",
    "& > *": {
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
      padding: "10px 25px",
      alignItems: "center",
    },
  },
}));

const LogsHeading = () => {
  const classes = useStyle();
  return (
    <>
      <Typography style={{ fontWeight: 600, padding: "25px" }}>Name</Typography>
      <Typography style={{ fontWeight: 600 }}>Total Time</Typography>
      <Typography style={{ fontWeight: 600 }}>Actions</Typography>
    </>
  );
};
const LogsRow = ({ data, currentDay }) => {
  const classes = useStyle();
  // const [openStatus, setOpenStatus] = React.useState({});
  const [openStatus, setOpenStatus] = React.useState();
  const [selectedDialogId, setSelectedDialogId] = React.useState(null);

  const handleOpenDialog = () => {
    setOpenStatus(true);
  };
  const handleCloseDialog = () => {
    setOpenStatus(false);
  };

  function convertTime(milliseconds) {
    // Convert milliseconds to hours and minutes
    var hours = Math.floor(milliseconds / (1000 * 60 * 60));
    var minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));

    // Create the result string
    var result = "";
    if (hours > 0) {
      result += hours + " hours ";
    }
    if (minutes > 0 || hours === 0) {
      result += minutes + " minutes";
    }
    return result;
  }

  return (
    <>
      <Typography
        variant="p"
        onClick={() => handleOpenDialog()}
        className={classes.cursor}
      >
        {`${data?.first_name} ${data?.last_name}`}
      </Typography>

      <Typography variant="p">{
        data?.total_time === null ? 'Working'  :
        convertTime(data?.total_time)
      }</Typography>

      <div>
        <IconButton
          className={classes.hrLeaveinfoIconBtn}
          onClick={() => handleOpenDialog()}
        >
          <ViewIcon
            className={classes.hrLeaveinfoIcon}
          ></ViewIcon>
        </IconButton>
      </div>

      {/* TimeLogDailog */}
      <TimeLogDailog
        empDetails={data}
        openStatus={openStatus}
        handleCloseAction={handleCloseDialog}
        data={data?.projectTotalTimeLogs}
        currentDay = {currentDay}
      />
    </>
  );
};

const GeneralLogs = ({ props }) => {
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [openProjectView, setOpenProjectView] = useState(false);
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("employee_id");
  const [search, setSearch] = useState("");

  const timeLogDetails = useInstance(AI_TimeLogDetails);
  const getProjectNames = useInstance(AI_getProjectNames);
  const userData = useInstance(AI_getUserData);
  const [projectName, setProjectName] = React.useState({
    label: "",
  });
  const [employee, setEmployee] = React.useState([]);
  const [employeeList, setEmployeeList] = React.useState([]);
  const employeeData = useInstance(AI_employeeWithName);
  const dateInputRage = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [state, setState] = React.useState([
    {
      startDate: new Date(),
      endDate: new Date(),
      key: "selection",
      showDateDisplay: false,
    },
  ]);

  const [selectedDayRange, setSelectedDayRange] = React.useState({
    from: null,
    to: null,
  });

  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });

  // const updateLeaveDays = (newLeaveDays) => {
  //   setLeaveDays(newLeaveDays);
  // };

  const classes = useStyle();
  // for save page name on redux
  useStorePageName({ data: "Time Log Viewer" });

  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(data);
  };
  const headCell = [
    {
      id: "Name",
      label: "Name",
      isSortable: true,
    },
    {
      id: "totalTime",
      label: "Total Time",
      isSortable: true,
    },
    {
      id: "Actions",
      label: "Actions",
      isSortable: false,
    },
  ];

  React.useEffect(() => {
    if (selectedDayRange.from && selectedDayRange.to) {
      const startDate = new Date(
        selectedDayRange.from.year,
        selectedDayRange.from.month - 1,
        selectedDayRange.from.day
      );
      const endDate = new Date(
        selectedDayRange.to.year,
        selectedDayRange.to.month - 1,
        selectedDayRange.to.day
      );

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
  var formattedStartDate = moment(state[0].startDate).format("DD-MM-YY");
  var formattedEndDate = moment(state[0].endDate).format("DD-MM-YY");

  const getPendingLeaveList = () => {
    const params = {
      page: page,
      limit: rowsPerPage,
      q: search,
      order_by: order,
      sort_by: orderBy,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      is_admin: true,
    };

    if (projectName?.label !== null && projectName?.label !== "") {
      params.project_id = projectName.id;
    }

    if (employee && employee[0]?.id) {
      // console.log("employee[0]?.id from getPending in --- > ", employee[0]?.id);
      params.employee_id = employee[0]?.id;
    }

    AI_TimeLogDetails.call({ params });
  };
  const debounceGetPendingLeaveList = React.useCallback(
    debounce(
      (page, rowsPerPage, search, orderBy, order) => {
        const params = {
          page: page,
          limit: rowsPerPage,
          q: search,
          order_by: order,
          sort_by: orderBy,
          startDate: formattedStartDate,
          endDate: formattedEndDate,
          is_admin: true,
        };

        if (projectName?.label !== null && projectName?.label !== "") {
          params.project_id = projectName?.id;
        }

        if (employee && employee[0]?.id) {
          params.employee_id = employee[0]?.id;
        }

        AI_TimeLogDetails.call({ params });
      },
      [500]
    ),
    [orderBy, order, projectName, employee]
  );

  React.useEffect(() => {
    if (search !== "") {
      debounceGetPendingLeaveList(page, rowsPerPage, search, employee[0]?.id, projectName);
    } else {
      getPendingLeaveList();
    }
  }, [search, page, rowsPerPage, orderBy, order, projectName]);

  const generateDisabledDays = () => {
    const disabledDays = [];
    const currentDate = new Date();
    const minimumDate = new Date();
    const maximumDate = new Date();

    minimumDate.setDate(currentDate.getDate() - 30);
    maximumDate.setDate(currentDate.getDate() + 30);

    const formatDate = (date) => ({
      year: date.getFullYear(),
      month: date.getMonth() + 1, // Months are zero-based, so add 1
      day: date.getDate(),
    });

    for (
      let d = new Date(minimumDate);
      d <= maximumDate;
      d.setDate(d.getDate() + 1)
    ) {
      const dayOfWeek = d.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        disabledDays.push(formatDate(new Date(d)));
      }
    }
    const threeMonthsLater = new Date();
    threeMonthsLater.setMonth(currentDate.getMonth() + 3);
    const mockDateForDisable = [
      {
        year: threeMonthsLater.getFullYear(),
        month: threeMonthsLater.getMonth() + 1,
        day: threeMonthsLater.getDate(),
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

  useEffect(() => {
    if (state[0].startDate && state[0].endDate) {
      const formattedStartDate = moment(state[0].startDate).format("DD-MM-YY");
      const formattedEndDate = moment(state[0].endDate).format("DD-MM-YY");

      const params = {
        page: page,
        limit: rowsPerPage,
        q: search,
        order_by: order,
        sort_by: orderBy,
        startDate: formattedStartDate,
        endDate: formattedEndDate,
        is_admin: true,
      };

        if (
          projectName?.label !== null &&
          projectName?.label !== ""
        ) {
          params.project_id = projectName.id;
        }

      if (employee && employee[0]?.id) {
        params.employee_id = employee[0]?.id;
      }

      AI_TimeLogDetails.call({ params });
    }
  }, [state[0].endDate, state[0].startDate, orderBy, order, employee, projectName]);

  const startDate = state[0].startDate;
  const endDate = state[0].endDate;
  const currentDayCheck =
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getDate() === endDate.getDate();

  const currentDay = new Date();
  
  const currentCheckWithDate =  
  startDate.getFullYear() === endDate.getFullYear() &&
  startDate.getMonth() === endDate.getMonth() &&
  startDate.getDate() === endDate.getDate() &&
  startDate.getFullYear() === currentDay.getFullYear() &&
  startDate.getMonth() === currentDay.getMonth() &&
  startDate.getDate() === currentDay.getDate();

  // close add leave dailog
  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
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
    AI_getProjectNames.call({
      params: {
        is_admin: true,
      },
    });
    // AI_TimeLogDetails.call()
  }, []);

  React.useEffect(() => {
    if (employeeData && employeeData?.data) {
      const tempdata = employeeData?.data?.map((employee) => ({
        id: employee?.id,
        label: `${employee?.first_name} ${employee?.last_name}`,
      }));
      setEmployeeList(tempdata);
    }
  }, [employeeData]);

  let projectNames = getProjectNames?.data?.map((project) => ({
    id: project?.project_id,
    label: project?.title,
  }));

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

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
            <div style={{ display: "flex", flexWrap: "wrap", width: "100%", alignItems: "center", gap: "10px" }}>
              <div className={classes.dropdownInner}>
                <CommonAutocomplete
                  //   value={projectName}
                  name="project"
                  options={projectNames}
                  style={{ minWidth: "250px", marginTop: "-15px" }}
                  getOptionLabel={(option) => projectNames && option?.label}
                  onChange={(e, newValue, reason) => {
                    if (reason == "clear") {
                      setProjectName({ label: "" });
                    } else {
                      setProjectName(newValue);
                    }
                  }}
                  inputPlaceholder="Select Project"
                />
              </div>

              <div
                ref={dateInputRage}
                onClick={() => setOpen(!open)}
                className={classes.psAdvanceDateRangeSelector}
              >
                <Typography>
                  {currentDayCheck ? (
                    <>
                      <span>Logs</span>
                      &nbsp;&nbsp;
                      <span>On</span>
                      &nbsp;&nbsp;
                      {moment(state[0].startDate).format("DD-MM-YY")}
                    </>
                  ) : (
                    `${moment(state[0].startDate).format(
                      "DD-MM-YY"
                    )} to ${moment(state[0].endDate).format("DD-MM-YY")}`
                  )}
                </Typography>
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
                  // minimumDate={minimumDate}
                  // maximumDate={maximumDate}
                  // disabledDays={
                  //   value === "extra" ? disabledDays : mockDateForDisable
                  // }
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
          </div>
        </div>
        <div
          className={classes.hrLeaveTable}
          style={{
            gridTemplateColumns: "1fr 1fr 1fr",
            background: "rgb(var(--color-surface))",
          }}
        >
          {/* <LogsHeading /> */}
          {headCell.map((headCell) => (
            <TableCell
              key={headCell.id}
              sx={{ padding: "20px 40px" }}
              style={{ fontWeight: 600, padding: "25px" }}
            >
              {headCell.isSortable === false ? (
                headCell.label
              ) : (
                <TableSortLabel
                  active={orderBy === headCell.id}
                  direction={orderBy === headCell.id ? order : "asc"}
                  onClick={(event) => {
                    handleOrdering(event, headCell.id);
                  }}
                >
                  {headCell.label}
                </TableSortLabel>
              )}
            </TableCell>
          ))}
        </div>
        {timeLogDetails.loading ? (
          <Typography
            className={classes.loading}
            style={{
              margin: "20px 0px",
            }}
          >
            Fetching Data...
          </Typography>
        ) : !timeLogDetails.loading && timeLogDetails?.error?.count === 0 ? (
          <div style={{ background: "rgb(var(--color-surface))" }} className={classes.notfound}>
            <NoDataFound />
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              background: "rgb(var(--color-surface))",
            }}
            className={classes.hrLeaveTable}  
          >
            {timeLogDetails?.data?.projectTotalTimeLogs?.map((data) => (
              <LogsRow key={data.id} data={data} currentDay={currentCheckWithDate}/>
            ))}
          </div>
        )}
        <TablePagination
          className={classes.border}
          rowsPerPageOptions={[10, 20, 50, 100]}
          component="div"
          count={
            !timeLogDetails.loading && timeLogDetails?.error?.count === 0
              ? timeLogDetails?.error?.count
              : timeLogDetails?.data?.count
          }
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </div>
    </>
  );
};

export default GeneralLogs;
