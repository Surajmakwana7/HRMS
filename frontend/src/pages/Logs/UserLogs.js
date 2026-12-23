import * as React from "react";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { useLayoutEffect } from "react";
import { Button, Typography, Popover, Grid } from "@mui/material";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";
import CommonTable from "components/common-component/Table";
import { makeStyles } from "@mui/styles";
import { AI_getProjectNames } from "APIs/project";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_employeeWithName } from "APIs/employee";
import { AI_deleteActionLogs, AI_getActionLogs } from "APIs/actionLogs";
import { Autocomplete } from "@mui/material";
import CommonTexField from "components/common-component/textField";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import moment from "moment";
import { printInLight } from "utils/pdf";
import html2pdf from "html2pdf.js";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import LogsViewTable from "./LogsViewTable";

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
  },
  hrActionRow: {
    textAlign: "left",
    paddingRight: "30px !important",
    position: "sticky",
    right: 0,
    background: "rgb(var(--color-surface))",
    zIndex: 1,
  },
  AutoComplete: {
    maxWidth: "250px",
    minWidth: "250px",
    "&>div": {
      "&>div": {
        width: "100%",
        display: "block",
        marginTop: "0px !important",
      },
    },
  },
  ActionContainer: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: "1%",
    gap: "10px",

    "&>.refresh-btn": {
      display: "flex",
      alignItems: "center",
      gap: "20px",
      marginLeft: "auto",
    },
  },
  psAdvanceDateRangeSelector: {
    maxWidth: 250,
    minWidth: 250,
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
      marginLeft: "65px",
    },
  },
  closeIconButton: {
    position: "absolute",
    right: 45,
    color: theme.palette.grey[500],
  },
  exportPDFTableStyle: {
    display: "flex",
    justifyContent: "start",
    alignItems: "flex-start",
    flexDirection: "column",
    background: "rgb(var(--color-page))",
    position: "relative",
    boxSizing: "border-box",
    height: "100%",
    overflow: "hidden",
    "& > h2": {
      margin: "auto",
      paddingBottom: "6px",
      "& > hr": {
        margin: "0px",
        height: "2px",
        background: "rgb(var(--color-text))",
      },
    },
    "& div": {
      "& div > table, tr, td, th, tbody, thead, tfoot": {
        padding: "0px !important",
        pageBreakInside: "avoid !important"
      },
      "& div > table": {
        borderCollapse: "collapse",
        width: "100%",
        "& thead > tr": {
          "& th": {
            minWidth: 100,
          },
          "& th:first-child, & th:last-child": {
            display: "none !important",
          },
        },
        "& tbody > tr": {
          "& td": { 
            minWidth: 100,
            padding: "3px 12px !important",
          },
          "& td:first-child, & td:last-child": {
            display: "none !important",
          }
        },
      },
      "& div > .MuiTablePagination-root": {
        display: "none !important",
      },
    },
  },
}));

export default function ActionLogs() {
  const classes = useStyle();
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [ordering, setOrdering] = React.useState({
    sort_by: "asc",
    order_by: "updatedAt",
  });
  const dateInputRage = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [openLogsView, setOpenLogsView] = React.useState(false);
  const [logViewData, setLogViewData] = React.useState(null);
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

  const [projectNames, setProjectNames] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(20);
  const [employee, setEmployee] = React.useState([]);
  const [employeeList, setEmployeeList] = React.useState([]);
  const [statusList, setStatusList] = React.useState([
    { id: 1, label: "success" },
    { id: 2, label: "failed" },
  ]);
  const [status, setStatus] = React.useState([]);
  const [activity, setActivity] = React.useState([]);
  const [targeType, setTargeType] = React.useState([]);
  const [activityList, setActivityList] = React.useState([]);
  const [targeTypeList, setTargeTypeList] = React.useState([]);
  const employeeData = useInstance(AI_employeeWithName);
  useStorePageName({ data: "Employee Action Logs" });

  const actionlogsReduxState = useInstance(AI_getActionLogs);
  const projectNamesEmployee = useInstance(AI_getProjectNames);
  const getUserData = useInstance(AI_getUserData);

  React.useEffect(() => {
    if (
      getUserData?.data?.user?.employee_id &&
      !getUserData?.data?.user?.is_admin
    ) {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call();
      AI_getProjectNames.call({
        params: { employee_id: getUserData?.data?.user?.employee_id },
      });
    } else if (getUserData?.data?.user) {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call();
      AI_getProjectNames.call({
        params: {
          is_admin: getUserData?.data?.user?.is_admin,
        },
      });
    }
  }, [getUserData]);

  useAIEventHandler(AI_getProjectNames, {
    onSuccess: (data) => {
      setProjectNames(projectNamesEmployee.data);
    },
  });

  React.useEffect(() => {
    if (employeeData && employeeData?.data) {
      const tempdata = employeeData?.data?.map((employee) => ({
        id: employee?.id,
        label: `${employee?.first_name} ${employee?.last_name}`,
      }));
      setEmployeeList([
        {
          id: getUserData?.data?.user?.employee_id,
          label: getUserData?.data?.user?.username,
        },
        ...tempdata,
      ]);
    }
  }, [employeeData]);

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

  function convertToTitleCase(str) {
    return str
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  React.useEffect(() => {
    if (!actionlogsReduxState.loading) {
      const allactivities = (actionlogsReduxState?.data?.all_activities || []).map(
        (value, index) => ({
          id: index + 1,
          value: value,
          label: convertToTitleCase(value),
        })
      );

      setActivityList(allactivities);
      const alltypes = (actionlogsReduxState?.data?.all_types || [])
        .filter(
          (value) => value !== null && value !== "" && value !== undefined
        )
        .map((value, index) => ({
          id: index + 1,
          value: value,
          label: convertToTitleCase(value),
        }));
      setTargeTypeList(alltypes);
    }
  }, [actionlogsReduxState]);
  const startDate = state[0].startDate;
  const endDate = state[0].endDate;
  const formattedStartDate = moment(state[0]?.startDate).format("DD-MM-YY");
  const formattedEndDate = moment(state[0]?.endDate).format("DD-MM-YY");

  const refreshLogList = () => {
    AI_getActionLogs.call({
      params: {
        user_id: employee[0]?.id || "",
        order_by: ordering.sort_by,
        sort_by: ordering.order_by,
        startDate: startDate ? formattedStartDate : "",
        endDate: endDate ? formattedEndDate : "",
        status: status[0]?.label || "",
        action_type: activity[0]?.value || "",
        target_type: targeType[0]?.value || "",
        page,
        limit: rowsPerPage,
      },
    });
  };

  useLayoutEffect(() => {
    refreshLogList();
  }, [
    status,
    activity,
    targeType,
    state,
    employee,
    ordering.order_by,
    ordering.sort_by,
    page,
    rowsPerPage,
  ]);
  
  const headCells = [
    {
      id: "updatedAt",
      label: "Action Time",
      type: "datetime",
      showFromNowDiff: true
    },
    {
      id: "user",
      label: "Employee",
      type: "child",
      child_name: "username",
      isSortable: false,
    },
    {
      id: "ip_address",
      label: "IP Address",
    },
    {
      id: "user_agent",
      label: "User Agent",
    },
    {
      id: "action_type",
      label: "Activity",
    },
    {
      id: "target_type",
      label: "Type",
    },
    {
      id: "description",
      label: "Description",
    },
    {
      id: "success_status",
      label: "Status",
    },
    {
      id: "execution_time",
      label: "Execution Time",
    },
  ];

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

  const handleExportLogs = () => {
    const element = document.getElementById("your-html-element-id");
    var options = {
      jsPDF: {
        format: "a4",
        orientation: "landscape",
      },
      html2canvas: { scale: 4, onclone: printInLight },
      margin: 1,
      image: { type: "jpeg", quality: 1 },
    };
    html2pdf()
      .set(options)
      .from(element)
      .toPdf()
      .save(
        `${employee[0]?.id ? `Logs_of_${employee[0]?.label}` : "List_of_logs"}${
          startDate && endDate
            ? `_from_${formattedStartDate}_to_${formattedEndDate}`
            : ""
        }.pdf`
      );
  };

  const handleViewOnly = (data) => {
    setOpenLogsView(true);
    setLogViewData(data);
  };

  const deleteDeleteAction = () => {
    if (checkedIds.length > 0) {
      AI_deleteActionLogs.call({
        params: {
          ids: checkedIds,
        },
      });
    } else {
      console.log("please select atleast one");
    }
    setCheckedIds([]);
  };

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = actionlogsReduxState?.data?.all_actionLog?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };

  useAIEventHandler(AI_deleteActionLogs, {
    onSuccess: (res) => {
      refreshLogList()
    },
  });

  const commonTableLising = () => {
    return (
      <CommonTable
        headCells={headCells}
        rows={actionlogsReduxState?.data?.all_actionLog?.rows}
        checked={checkedIds}
        loading={actionlogsReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={actionlogsReduxState?.data?.all_actionLog?.count}
        ordering={ordering}
        setOrdering={setOrdering}
        handleViewOnly={handleViewOnly}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
      />
    );
  };
  return (
    <div>
      <div className={classes.ActionContainer}>
        <div className={classes.AutoComplete}>
          <Autocomplete
            fullWidth
            size="small"
            name="employee_name"
            id="employee_id"
            value={employee.label}
            options={employeeList || []}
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
              />
            )}
          />
        </div>
        <div>
          <div
            ref={dateInputRage}
            className={classes.psAdvanceDateRangeSelector}
          >
            <Typography onClick={() => setOpen(!open)}>
              {!startDate && !endDate ? (
                <>
                  <span>Select a date range</span>
                </>
              ) : (
                `${moment(state[0].startDate).format("DD-MM-YY")} to ${moment(
                  state[0].endDate
                ).format("DD-MM-YY")}`
              )}
            </Typography>
            <CloseIcon
              className={classes.closeIconButton}
              onClick={(e) => handleResetDate(e)}
            />
            <CalendarMonthIcon onClick={() => setOpen(!open)} />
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
              shouldHighlightWeekends
            />
          </Popover>
        </div>
        <div className={classes.AutoComplete}>
          <Autocomplete
            fullWidth
            size="small"
            name="status"
            id="status"
            value={status.label}
            options={statusList || []}
            onChange={(event, newValue, reason) => {
              setStatus([newValue]);
              if (reason === "clear") {
                setStatus([]);
              }
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                className={classes.AutoInput}
                placeholder="Select Status"
              />
            )}
          />
        </div>
        <div className={classes.AutoComplete}>
          <Autocomplete
            fullWidth
            size="small"
            name="Activities"
            id="action_type"
            value={activity.value}
            options={activityList || []}
            onChange={(event, newValue, reason) => {
              setActivity([newValue]);
              if (reason === "clear") {
                setActivity([]);
              }
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                className={classes.AutoInput}
                placeholder="Select Activity"
              />
            )}
          />
        </div>
        <div className={classes.AutoComplete}>
          <Autocomplete
            fullWidth
            size="small"
            name="Type"
            id="target_type"
            value={targeType.label}
            options={targeTypeList || []}
            onChange={(event, newValue, reason) => {
              setTargeType([newValue]);
              if (reason === "clear") {
                setTargeType([]);
              }
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                className={classes.AutoInput}
                placeholder="Select Type"
              />
            )}
          />
        </div>
        {/* <Button variant="outlined" onClick={(e) => resetFilter(e)}>
          Reset
        </Button> */}
        <div className="refresh-btn">
          {checkedIds.length > 0 && (
            <Button variant="outlined" onClick={deleteDeleteAction}>
              Delete ({checkedIds.length})
            </Button>
          )}
          <Grid
            item={2}
            style={{
              display: "flex",
              justifyContent: "start",
              alignItems: "end",
            }}
          >
            <CommonButton onClick={() => handleExportLogs()} variant="outlined">
              Export to PDF
            </CommonButton>
          </Grid>
          <Button variant="outlined" onClick={refreshLogList}>
            Refresh
          </Button>
        </div>
      </div>
      {commonTableLising()}

      {openLogsView && (
        <LogsViewTable
          open={openLogsView}
          setOpen={setOpenLogsView}
          logViewData={logViewData}
        />
      )}

      {/* Export as Custom pdf  */}
      <div
        style={{
          position: "fixed",
          zIndex: 1,
          top: 20,
          visibility: "hidden",
        }}
      >
        <div
          id={"your-html-element-id"}
          className={classes.exportPDFTableStyle}
        >
          <h2>
            {employee[0]?.id ? `Logs of ${employee[0]?.label}` : "List of Logs"}
            {startDate && endDate
              ? ` from ${formattedStartDate} to ${formattedEndDate}`
              : ""}
            <hr />
          </h2>
          {commonTableLising()}
        </div>
      </div>
    </div>
  );
}
