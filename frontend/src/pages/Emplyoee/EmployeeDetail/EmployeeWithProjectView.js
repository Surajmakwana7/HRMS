import React, { useEffect, useState } from "react";
import { AI_technicalEmployeeView } from "APIs/employee";
import CommonTable from "components/common-component/Table";
import { useInstance } from "easy-redux-http-call";
import ClassOutlinedIcon from "@mui/icons-material/ClassOutlined";

import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Typography,
  DialogContentText,
  Button,
  Snackbar,
  Alert,
  CircularProgress,
  Popover
} from "@mui/material";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
import SearchTextField from "components/common-component/SearchTextField";
import { debounce } from "lodash";
import CommonDropDown from "components/common-component/dropdown";
import { Grid } from "../../../../node_modules/@mui/material/index";
import { useNavigate } from "../../../../node_modules/react-router-dom/dist/index";
import { AI_getUserData, AI_punch_out_all_employee } from "APIs/user";
import CommonButton from "components/common-component/Button";
import { useAIEventHandler } from "../../../../node_modules/easy-redux-http-call/dist/index";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import moment from "moment";
import { AI_TimeLogDetails } from "APIs/timeLogViewer";
import TimeLogDailog from "pages/TimeLogViewer/TimeLogDailog";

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
    display: "flex",
    flexDirection: "row-reverse",
    padding: "10px",
    alignItems: "center",
     "& > :last-child": {
        marginRight: "auto",
      },
  },
  forgotPunchButton: {
    marginTop: "20px",
    marginRight: "10px",
    backgroundColor: "rgb(var(--color-primary))",
    color: "white",
    height: "36px",
    "&:hover": {
      backgroundColor: "red",
      color: "white",
    },
    "& > span > svg": {
      fill: "white",
      height: "20px",
      width: "20px",
    },
    "&:hover > span > svg": {
      fill: "rgb(var(--color-primary))",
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
    logDialog:{
    [theme.breakpoints.down("md")]: {
      width: "80%",
    },
    width: "30%",
    width:"700px",
    minWidth:"600px",
  },
}));

const ProjectShowPopUp = ({
  openStatus,
  data,
  handleCloseAction = () => {},
}) => {
  const classes = useStyle();
  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <DialogTitle>
        <div className={classes.dialogTitleContainer}>
          <ClassOutlinedIcon />
          <Typography variant="h4" className={classes.dialogTitleTypography}>
            Project
          </Typography>
        </div>
      </DialogTitle>
      <Divider />
      <DialogContent>Data</DialogContent>
    </Dialog>
  );
};
const EmployeeWithProjectView = ({ props }) => {
  const [page, setPage] = React.useState(0);
  const [successOpen, setSuccessOpen] = React.useState(false);
  const [openPunchOutDialog, setOpenPunchOutDialog] = React.useState(false);
  const [rowsPerPage, setRowsPerPage] = React.useState(100);
  const [openProjectView, setOpenProjectView] = useState(false);
  const [ordering, setOrdering] = React.useState({
    sort_by: "asc",
    order_by: "employee_name",
  });
  const [search, setSearch] = useState("");
  const [location, setLocation] = React.useState(null);
  const [openStatusLogs, setOpenStatusLogs] = React.useState(false);
  const [logIconClick, setLogIconClickFlag] = React.useState(false);
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [selectedRow, setSelectedRow] = React.useState({});
  const [empDetails, setEmpDetails] = React.useState([]);
  const [loginEmployee, setLoginEmployee] = React.useState([]);
  const [state, setState] = useState([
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
  const [open, setOpen] = React.useState(false);


  const technicalProjectView = useInstance(AI_technicalEmployeeView);
  const timeLogDetails = useInstance(AI_TimeLogDetails);
  const getUserData = useInstance(AI_getUserData);
  const punchOutAll = useInstance(AI_punch_out_all_employee);
  const navigate = useNavigate();

  const classes = useStyle();
  const dateInputRage = React.useRef(null);
  
  // for save page name on redux
  useStorePageName({ data: "Technical Employees" });

  const headCells = [
    {
      id: "employee_name",
      label: "Name",
      isSortable: true,
      disablePadding: true,
    },
    {
      id: "primary_technology",
      label: "Core Skill",
      isSortable: true,
      disablePadding: false,
    },
    {
      id: "project_name",
      label: "Current Project Name",
      isSortable: true,
      disablePadding: false,
    },
    {
      id: "location",
      label: "Location",
      isSortable: true,
      disablePadding: false,
    },
     {
      id: "first_punch_in",
      label: "First Punch In",
      isSortable: false,
      disablePadding: false,
      type: "time",
    },
    {
      id: "punch_in",
      label: "Current Project Punch In",
      isSortable: false,
      disablePadding: false,
      type: "time",
    },
      {
      id: "action",
      label: "Action",
      isSortable: false,
      disablePadding: false,
      type:"technical_emp_logs"
    },
  ];

  if (getUserData?.data?.user?.is_admin) {
    headCells.push({
      id: "technical_employee_action",
      label: "Send Reminder",
      type: "technical_employee_action",
    });
  }
  const getTechnicalEmployee = () => {
    navigate(
      `?page:${page}&limit=${rowsPerPage}&q=${search}&location=${
        location !== "none" ? location : null
      }&order_by=${ordering.order_by}&sort_by=${ordering.sort_by}`
    );
    AI_technicalEmployeeView.call({
      params: {
        page: page,
        limit: rowsPerPage,
        q: search,
        location: location !== "none" ? location : null,
        order_by: ordering.order_by,
        sort_by: ordering.sort_by,
      },
    });
  };

  const debounceGetProjectEmployeeList = React.useCallback(
    debounce(
      (page, rowsPerPage, search, location) => {
        AI_technicalEmployeeView.call({
          params: {
            page: page,
            limit: rowsPerPage,
            q: search,
            location: location !== "none" ? location : null,
            order_by: ordering.order_by,
            sort_by: ordering.sort_by,
          },
        });
      },
      [500]
    ),
    [ordering.order_by, ordering.sort_by]
  );

  React.useEffect(() => {
    navigate(
      `?page:${page}&limit=${rowsPerPage}&q=${search}&location=${
        location !== "none" ? location : null
      }&order_by=${ordering.order_by}&sort_by=${ordering.sort_by}`
    );
    if (search !== "") {
      debounceGetProjectEmployeeList(page, rowsPerPage, search, location);
    } else {
      getTechnicalEmployee();
    }
  }, [
    search,
    page,
    rowsPerPage,
    ordering.order_by,
    ordering.sort_by,
    location,
  ]);

  const company = [
    {
      id: "ahmedabad",
      label: "Ahmedabad",
    },
    {
      id: "rajkot",
      label: "Rajkot",
    },
    {
      id: "work_from_home",
      label: "Work From Home",
    },
  ];

  const handleForgotPunch = () => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();

    AI_punch_out_all_employee.call({
      params: {
        month: currentMonth,
        year: currentYear,
        selectedEmp:checkedIds
      },
    });
  };

  useAIEventHandler(AI_punch_out_all_employee,{
    onSuccess:()=>{
      setOpenPunchOutDialog(false)
      setSuccessOpen(true)
      setCheckedIds([]);
    }
  })

    const handleCheckboxClick = (id) => {
      if (checkedIds.includes(id)) {
        setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
      } else {
        setCheckedIds([...checkedIds, id]);
      }
    };
    
    const handleSelectAllClick = (event) => {
      if (event.target.checked) {
        const newSelected = technicalProjectView?.data?.employee
        ?.filter((n) => n.punch_in !== null)
        .map((n) => n.id);
        
        setCheckedIds(newSelected);
      } else {
        setCheckedIds([]);
      }
     };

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

      const handleSelectedRow = (data) =>{
        setSelectedRow(data)
      }

      const formatDuration = (ms) => {
        let seconds = Math.floor(ms / 1000);
        const hours = Math.floor(seconds / 3600);
        seconds %= 3600;
        const minutes = Math.floor(seconds / 60);
        seconds %= 60;

        const parts = [];
        if (hours) parts.push(`${hours} hour${hours > 1 ? "s" : ""}`);
        parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
        // if (seconds) parts.push(`${seconds} second${seconds > 1 ? "s" : ""}`);

        return parts.join(" ");
      };

      const handleCloseDialog = ()=>{
        setSelectedRow(null);
        setEmpDetails(null);
        setOpenStatusLogs(false);
        setLogIconClickFlag(false);
      }

        useEffect(()=>{
        const loginEmp = technicalProjectView?.data?.employee?.map((data)=>{
          return data
        })
        .filter((fData)=>{
          return fData.punch_in
        });

        if(loginEmp?.length > 0){
          setLoginEmployee(loginEmp)
        }

        },[technicalProjectView])
      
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

     useEffect(() => {
        if (state[0].startDate && state[0].endDate && selectedRow?.id) {
          const formattedStartDate = moment(state[0].startDate).format("DD-MM-YY");
          const formattedEndDate = moment(state[0].endDate).format("DD-MM-YY");
    
          const params = {
            // page: page,
            // limit: rowsPerPage,
            // q: search,
            // order_by: order,
            // sort_by: orderBy,
            employee_id:selectedRow?.id || null,
            startDate: formattedStartDate,
            endDate: formattedEndDate,
            // is_admin: true,
          };
    
            // if (
            //   projectName?.label !== null &&
            //   projectName?.label !== ""
            // ) {
            //   params.project_id = projectName.id;
            // }
    
          // if (employee && employee[0]?.id) {
          //   params.employee_id = employee[0]?.id;
          // }


    
          AI_TimeLogDetails.call({ params });
          if(logIconClick){
            setOpenStatusLogs(true)
          }
            
        }

      }, [selectedRow,logIconClick
      // orderBy,
      //  order,
        // employee,
        //  projectName
        ]);

      useEffect(() => {
        if (selectedRow?.id && timeLogDetails?.data?.projectTotalTimeLogs) {
          const employee = timeLogDetails.data.projectTotalTimeLogs.find(
            (emp) => emp?.employee_id === selectedRow?.id
          );
          setEmpDetails(employee || null);
        }
      }, [selectedRow?.id, timeLogDetails]);

      return (
    <div>
      <div className={classes.hrDeleteBtn}>
        <Grid>
          <CommonDropDown
            selectedValue={location}
            options={company}
            onChangeAction={(e) => setLocation(e.target.value)}
            placeholder="Select Location"
            totalListCount={company.length}
            width="auto"
          />
        </Grid>
        <SearchTextField
          search={search}
          style={{ marginTop: "20px" }}
          handleSearch={(event) => setSearch(event.target.value)}
        />
        {getUserData?.data?.user?.is_admin && (
          <CommonButton
            className={classes.forgotPunchButton}
            onClick={() => setOpenPunchOutDialog(true)}
          >
            Punch Out All
          </CommonButton>
        )}
        <div>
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
        </div>
      </div>
      <CommonTable
        view={"technicalEmpView"}
        headCells={headCells}
        rows={technicalProjectView?.data?.employee || []}
        loginEmployee={loginEmployee}
        loading={technicalProjectView.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={technicalProjectView?.data?.count}
        ordering={ordering}
        setOrdering={setOrdering}
        checked={checkedIds}
        setCheckedIds={setCheckedIds}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        projectTab={getUserData?.data?.user?.is_admin ? false : true}
        removeAction={true}
        handleSelectedRow={(data)=>handleSelectedRow(data)}
        setLogIconClick={(status)=>setLogIconClickFlag(status)}
      />
      <ProjectShowPopUp
        openStatus={openProjectView}
        handleCloseAction={() => setOpenProjectView(false)}
      />
      <Dialog
        open={openPunchOutDialog}
        onClose={() => setOpenPunchOutDialog(false)}
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-description"
        PaperProps={{
          style: { borderRadius: 12, padding: "16px" },
        }}
      >
        <DialogTitle
          id="confirmation-dialog-title"
          sx={{ fontSize: 22, fontWeight: 600, textAlign: "center" }}
        >
          Punch-Out All Employees
        </DialogTitle>
        <DialogContent sx={{ textAlign: "center", paddingY: 2 }}>
          <DialogContentText
            id="confirmation-dialog-description"
            sx={{ fontSize: 16 }}
          >
            Are you sure you want to punch out every employee ?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", paddingBottom: 2 }}>
          <Button
            onClick={() => setOpenPunchOutDialog(false)}
            color="error"
            variant="outlined"
            sx={{ minWidth: 100 }}
          >
            No
          </Button>
          <Button
            onClick={handleForgotPunch}
            color="primary"
            variant="contained"
            sx={{ minWidth: 100, display: "flex", alignItems: "center", gap: 1 }}
            disabled={punchOutAll?.loading} 
          >
            Yes
            {punchOutAll?.loading && (
              <CircularProgress size={18} color="inherit" />
            )}
          </Button>
        </DialogActions>
      </Dialog>
       <Snackbar
        open={successOpen}
        autoHideDuration={3000}
        onClose={() => setSuccessOpen(false)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert onClose={() => setSuccessOpen(false)} severity="success" sx={{ width: '100%' }}>
          All employees have been successfully punched out!
        </Alert>
      </Snackbar>

      <TimeLogDailog
        empDetails={empDetails}
        openStatus={openStatusLogs}
        handleCloseAction={handleCloseDialog}
        data={empDetails?.projectTotalTimeLogs || []}
        currentDay={currentDay}
      />

    </div>
  );
};

export default EmployeeWithProjectView;
