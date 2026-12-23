import * as React from "react";
import { AI_EmployeeWiseLogs } from "APIs/timeLogViewer";
import { debounce } from "lodash";
import Loadable from "components/Loadable";
import { AI_getUserData } from "APIs/user";
import { AI_projectEmployeeList } from "APIs/employee";
import Typography from "@mui/material/Typography";
import { Grid } from "@mui/material/index";
import { makeStyles } from "@mui/styles";
import { ReactComponent as NoDataIcon } from "assets/images/icons/noData.svg";
import PieChartDailog from "./PieChartDailog";
import DonutSmallIcon from "@mui/icons-material/DonutSmall";
import PieChartIcon from "@mui/icons-material/PieChart";
import {
  Button,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableContainer,
  Collapse,
  Box,
  IconButton,
  Paper,
  TablePagination,
  Checkbox,
  TableSortLabel,
  Avatar,
  Popover,
  Autocomplete,
} from "@mui/material";
import moment from "moment";
import { AI_employeeWithName } from "../../APIs/employee";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import CommonToolTip from "components/common-component/Tooltip";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import CommonTexField from "components/common-component/textField";
import { useInstance } from "easy-redux-http-call";
import { AI_getProjectNames } from "APIs/project";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import { useStorePageName } from "utils/CustomHook";
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);
const useStyle = makeStyles((theme) => ({
  icon: {
    justifyContent: "end",
    padding: "0px 40px",
    cursor: "pointer",
  },
  TitleGrid: {
    display: "flex",
    justifyContent: "space-between",
    margin: "10px",
  },
  ProjectGrid: {
    display: "flex",
    width: "100%",
    justifyContent: "space-between",
  },
  typography: {
    fontWeight: 700,
    margin: "20px 5px 10px 5px",
  },
  typographyDisplayInfo: {
    fontWeight: 700,
    margin: "0px 5px",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "15px 0px",
    fontSize: "1rem",
  },
  childTable: {
    border: "1px solid rgb(var(--color-border))",
    marginTop: "10px",
    "& .MuiTableCell-root": {
      borderColor: "rgb(var(--color-border))",
      padding: "10px 12px",
    },
  },
  hrProfile: {
    width: 32,
    height: 32,
  },
  active: {
    backgroundColor: "rgb(var(--color-tone-blue))",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  inActive: {
    backgroundColor: "rgb(var(--color-tone-red))",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
    // marginTop: "30px",
  },
  projectSelectDropDown: {
    maxWidth: "200px",
    paddingBottom: "10px",
    display: "flex",
    gap: "10px",
  },
  filterMainContainer: {
    display: "flex",
    justifyContent: "space-between",
  },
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
    marginBottom: "1%",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  AutoComplete: {
    // width: "20%",
    maxWidth: "250px",
    minWidth: "250px",
    // marginLeft: "1%",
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
  hrMainDiv: {
    textAlign: "center",
    margin: "25px 0px",
  },
  hrNODataIcon: {
    width: "150px",
    height: "150px",
  },
}));
export default function EmployeeWiseLogs() {
  const classes = useStyle();
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [chartData, setChartData] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [search, setSearch] = React.useState("");
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("createdAt");
  const [openDailog, setOpenDailog] = React.useState(false);
  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(data);
  };
  const [selectedDayRange, setSelectedDayRange] = React.useState({
    from: null,
    to: null,
  });

  const [expanded, setExpanded] = React.useState(null);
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
      startDate: moment(),
      endDate: moment(),
      key: "selection",
      showDateDisplay: false,
    },
  ]);

  /** project data from api*/
  // const getProjectNames = useInstance(AI_getProjectNames);
  const employeeLogReduxState = useInstance(AI_EmployeeWiseLogs);
  const projectEmployeeListState = useInstance(AI_projectEmployeeList);

  // user data from store
  const userData = useInstance(AI_getUserData);

  useStorePageName({ data: "Time Log Viewer" });

  var formattedStartDate = moment(state[0].startDate).format("DD-MM-YY");
  var formattedEndDate = moment(state[0].endDate).format("DD-MM-YY");

  /**api call */
  const debounceGetEmployeeLogList = React.useCallback(
    debounce(
      (search, order, orderBy, page, rowsPerPage) => {
        const params = {
          page: page,
          limit: rowsPerPage,
          q: search,
          order_by: order,
          sort_by: orderBy,
          startDate: formattedStartDate,
          endDate: formattedEndDate,
        };

        if (projectName?.label !== null && projectName?.label !== "") {
          params.project_id = projectName?.id;
        }

        if (employee && employee[0]?.id) {
          params.employee_id = employee[0]?.id;
        }

        AI_EmployeeWiseLogs.call({ params });
      },
      [500]
    ),
    []
  );
  const getEmployeeLogList = () => {
    const params = {
      page: page,
      limit: rowsPerPage,
      q: search,
      order_by: order,
      sort_by: orderBy,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
    };

    if (employee && employee[0]?.id) {
      params.employee_id = employee[0]?.id;
    }
    AI_EmployeeWiseLogs.call({ params });
  };

  React.useEffect(() => {
    if (selectedDayRange.from && selectedDayRange.to) {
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

  React.useEffect(() => {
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
        // employee_id: employee[0]?.id
      };

      //   if (
      //     projectName?.label !== null &&
      //     projectName?.label !== ""
      //   ) {
      //     params.project_id = projectName.id;
      //   }

      if (employee && employee[0]?.id) {
        params.employee_id = employee[0]?.id;
      }

      AI_EmployeeWiseLogs.call({ params });
    }
  }, [
    state[0].endDate,
    state[0].startDate,
    employee,
    order,
    orderBy,
    employee,
  ]);

  React.useEffect(() => {
    if (projectEmployeeListState?.data?.employee_list) {
      const employee_list = projectEmployeeListState?.data?.employee_list.map(
        (employee) => ({
          id: employee.id,
          label: `${employee.first_name} ${employee.last_name}`,
        })
      );
    }
  }, [projectEmployeeListState]);

  React.useEffect(() => {
    if (search !== "") {
      debounceGetEmployeeLogList(
        search,
        order,
        orderBy,
        employee,
        page,
        rowsPerPage
      );
    } else {
      getEmployeeLogList();
    }
  }, [search, page, rowsPerPage, order, orderBy, employee]);
  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  const headCell = [
    {
      id: "createdAt",
      label: "Date",
      isSortable: true,
    },
    {
      id: "totalTime",
      label: "Total Time",
      isSortable: true,
    },
  ];
  const startDate = state[0].startDate;
  const endDate = state[0].endDate;
  const currentDayCheck =
    startDate.year() === endDate.year() &&
    startDate.month() === endDate.month() &&
    startDate.date() === endDate.date();

  const handleChange = (e, id) => {
    setExpanded(id === expanded ? false : id);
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

  function convertTime(milliseconds) {
    if (milliseconds === 0) {
      return `-`;
    }
    var hours = Math.floor(milliseconds / (1000 * 60 * 60));
    var minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    var result = "";
    if (hours > 0) {
      result += hours + " hours ";
    }
    if (minutes > 0 || hours === 0) {
      result += minutes + " minutes";
    }
    return result;
  }

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  function formatDate(inputDate) {
    const date = moment(inputDate, "DD/MM/YYYY");
    return date.format("DD MMMM YYYY");
  }
  React.useEffect(() => {
    const tempArr = [];
    employeeLogReduxState?.data?.chartData?.forEach((data) => {
      var tempObject = {};
      let id = data.id;
      let value = data.totalTime < 0 ? 0 : data.totalTime;
      let label = data.name;
      tempObject = {
        id,
        value,
        label,
      };
      tempArr.push(tempObject);
    });
    setChartData(tempArr);
  }, [employeeLogReduxState]);

  const handleClose = () => {
    setOpenDailog(false);
  };
  const handleOpen = () => {
    setOpenDailog(true);
  };

  return (
    <div>
      <div className={classes.filterMainContainer}>
        <div className={classes.dropdown}>
          <div style={{ display: "flex", flexWrap: "wrap", width: "100%", alignItems: "center", gap: "10px" }}>
            {/* <div className={classes.dropdownInner}>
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
              </div> */}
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
                    <span> On </span>
                    &nbsp;&nbsp;
                    {moment(state[0].startDate).format("DD-MM-YY")}
                  </>
                ) : (
                  `${moment(state[0].startDate).format("DD-MM-YY")} to ${moment(
                    state[0].endDate
                  ).format("DD-MM-YY")}`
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
                // calendarClassName={
                //   value === "extra"
                //     ? classes.customCalendarExtra
                //     : classes.customCalendar
                // }
                // minimumDate={minimumDate}
                // maximumDate={maximumDate}
                // disabledDays={
                //   value === "extra" ? disabledDays : mockDateForDisable
                // }
                shouldHighlightWeekends
              />
            </Popover>
          </div>
          <CommonToolTip title={" Graph View "}>
            {/* <ViewIcon
               style={{ cursor: "pointer" }}
               color="primary"
             /> */}
            <PieChartIcon
              style={{
                fontSize: "30px",
                cursor: "pointer",
                marginRight: "10px",
              }}
              color="primary"
              onClick={handleOpen}
            />
          </CommonToolTip>
        </div>

        {/* <div className={classes.hrDeleteBtn}>
          <SearchTextField search={search} handleSearch={handleSearch} />
        </div> */}
      </div>
      <div
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            width: "100%",
          }}
        >
          <PieChartDailog
            data={chartData}
            openStatus={openDailog}
            handleClose={handleClose}
          />
        </div>
      </div>

      {/*           ACCORDION             */}

      <Box sx={{ width: "100%" }}>
        <Paper sx={{ width: "100%", mb: 2 }}>
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
              <TableHead>
                <TableRow>
                  {headCell.map((headCell) => (
                    <TableCell key={headCell.id} sx={{ padding: "20px 40px" }}>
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
                  <TableCell sx={{ padding: "20px 40px" }}></TableCell>
                  {/* <TableCell sx={{ textAlign: "right", paddingRight: "50px" }}>
                  Action
                </TableCell> */}
                </TableRow>
              </TableHead>
              <TableBody>
                {employeeLogReduxState.loading ? (
                  <Grid>
                    <Typography variant="h6" className={classes.loading}>
                      Fetching data...
                    </Typography>
                  </Grid>
                ) : (
                  (
                    employeeLogReduxState?.data?.EmployeeTotalTimeLogs || []
                  )?.map((date) => (
                    <React.Fragment key={date.id}>
                      <TableRow>
                        {/* <TableCell></TableCell> */}
                        <TableCell sx={{ padding: "10px 40px" }}>
                          <Grid style={{ display: "flex" }}>
                            {/* <Avatar
                              alt="profile user"
                              src={employee.image}
                              className={classes.hrProfile}
                            /> */}
                            <span
                            // style={{ marginLeft: "10px", marginTop: "5px" }}
                            >
                              {formatDate(date.date)}
                            </span>
                          </Grid>
                        </TableCell>
                        <TableCell sx={{ padding: "10px 40px" }}>
                          <span
                            style={{ marginLeft: "10px", marginTop: "5px" }}
                          >
                            {convertTime(date.totalTimeForTheDay)}
                          </span>
                        </TableCell>
                        <TableCell sx={{ textAlign: "right" }}>
                          <CommonToolTip
                            title={
                              expanded === date.id ? "Show Less" : "Show More"
                            }
                          >
                            <IconButton
                              onClick={(e) => handleChange(e, date.id)}
                              sx={{ marginRight: "10px" }}
                            >
                              {expanded === date.id ? (
                                <KeyboardArrowUpIcon />
                              ) : (
                                <KeyboardArrowDownIcon />
                              )}
                            </IconButton>
                          </CommonToolTip>
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell
                          style={{ paddingBottom: 0, paddingTop: 0 }}
                          colSpan={6}
                        >
                          <Collapse
                            in={expanded === date?.id}
                            timeout="auto"
                            unmountOnExit
                          >
                            <Box sx={{ margin: 1 }}>
                              <TableContainer>
                                <Table className={classes.childTable}>
                                  <TableHead
                                    sx={{ backgroundColor: "rgb(var(--color-border))" }}
                                  >
                                    <TableRow>
                                      <TableCell>Project</TableCell>
                                      <TableCell>Total Time</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {date.projectemployees?.map(
                                      (projectEmployee) => (
                                        <TableRow
                                          key={projectEmployee.id}
                                          sx={{ border: "1px solid rgb(var(--color-border))" }}
                                        >
                                          <TableCell>
                                            {projectEmployee?.title}{" "}
                                          </TableCell>
                                          <TableCell sx={{ marginLeft: "5px" }}>
                                            {convertTime(
                                              projectEmployee?.totalProjectTime
                                            )}
                                          </TableCell>
                                        </TableRow>
                                      )
                                    )}
                                  </TableBody>
                                </Table>
                                {date?.projectemployees?.length === 0 && (
                                  <NoDataFound />
                                )}
                              </TableContainer>
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  ))
                )}
              </TableBody>
            </Table>
            {(!employeeLogReduxState?.status &&
              !employeeLogReduxState?.loading &&
              employee[0]?.id === undefined) ||
            employee[0]?.id === null ? (
              <Grid className={classes.hrMainDiv}>
                <NoDataIcon className={classes.hrNODataIcon} />
                <Typography
                  sx={{
                    fontSize: "1rem",
                    marginTop: "16px",
                  }}
                >
                  Please Select an Employee !
                </Typography>
              </Grid>
            ) : employeeLogReduxState?.data?.EmployeeTotalTimeLogs?.length ===
                0 && employee[0]?.id ? (
              <NoDataFound />
            ) : null}
          </TableContainer>
          <TablePagination
            sx={{ marginTop: employeeLogReduxState.loading ? 5 : 0 }}
            rowsPerPageOptions={[10, 20, 50, 100]}
            component="div"
            count={
              employeeLogReduxState?.data?.count === undefined
                ? 0
                : employeeLogReduxState?.data?.count
            }
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      </Box>
    </div>
  );
}
