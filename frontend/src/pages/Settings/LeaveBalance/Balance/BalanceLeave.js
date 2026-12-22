import React, { useState, useEffect } from "react";
import { Grid, Typography ,Box } from "@mui/material";
import { makeStyles } from "@mui/styles";
import Paper from "@mui/material/Paper";
import moment from "moment";
import CommonDropDown from "components/common-component/dropdownProjectChange";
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

const useStyles = makeStyles((theme) => ({
  datePickerContainer: {
    display: "flex",
    gap: "5px",
    width: "auto",
    marginLeft: "15px",
  },
  dataContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginTop: 10,
    width: "100%",
  },
  leaveBalanceRowContainer: {
    borderBottom: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    "& > div": {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      height: 50,
    },
  },
  paper: {
    marginTop: "20px",
    marginLeft: "20px",
    width: "130%",
    overflow: "auto",
    height: "fit-content",
  },
  leaveBalanceRowContainerNoData: {
    height: "25vh",
    display: "flex",
    justifyContent: "center",
  },
}));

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

const BalanceLeave = ({admin}) => {
  const classes = useStyles();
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

  return (
    <Grid container spacing={3} style={{ width: "100%" }}>
      <Box style={{ display: "flex", flexDirection: "row",  width: "100%" , alignItems:"center",position:"relative",left:"27px",justifyContent:"space-between"}}>
          <Grid item xs={12} md={3} className={classes.datePickerContainer}>
            <CommonDropDown
              label="Select Financial Year"
              options={ListedYear}
              onChangeAction={(e) => setSelectedYear(e.target.value)}
              selectedValue={selectedYear}
            />
          </Grid>
          <Grid item xs={12} md={3} className={classes.datePickerContainer} style={admin ? {marginTop:"50px"} : null}>
          <Paper 
      elevation={3} 
      sx={{ 
        borderRadius: 2, 
        p: 2, 
        maxWidth: 300, 
        display: "flex", 
        justifyContent: "center", 
        alignItems: "center", 
        flexDirection: "row" ,
        position:"relative",
        top:"10px",
        left:"70px"
        // marginLeft:"73px",
      }}
>
        <Box container spacing={2} justifyContent="center" >
          <Box style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center" }} >
            <h3 style={{padding:"0px",margin:"0px"}}>
            Annual Leave Record
            </h3>
              </Box>
                <hr/>
                <Box item xs={4} sx={{ textAlign: "center" ,display:"flex", flexDirection:"row" , columnGap:"10px"}} >
                  <div>
                  <Typography variant="body2" fontWeight="bold" color="grey">
                    Total Leave Balance
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="green">
                    {leaveBalanceCount}
                  </Typography>
                  </div>
                  <hr/>
                  <div>
                  <Typography variant="body2" fontWeight="bold" color="grey">
                    Total Leave Taken
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="red">
                    {totalLeaveTaken}
                  </Typography>
                  </div>
                  <hr/>
                  <div>
                  <Typography variant="body2" fontWeight="bold" color="grey">
                    Total Paid Days
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="#5c6bc0">
                    {totalPaidDays}
                  </Typography>
                  </div>
                </Box>
              </Box>
            </Paper>
            </Grid>
        </Box>

      <Grid item xs={12} md={9}>
        <Paper elevation={2} className={classes.paper}>
          <Grid container className={classes.dataContainer}>
            <Grid
              container
              className={classes.leaveBalanceRowContainer}
              id="LeaveBalanceHeadingRow"
            >
              <Grid item xs={0.4}>
                <Typography variant="subtitle1">Sr.</Typography>
              </Grid>
              <Grid item xs={1.2}>
                <Typography variant="subtitle1" align="center">
                  Month
                </Typography>
              </Grid>
              <Grid item xs={2}>
                <Typography variant="subtitle1" align="center">
                  Previous Leave Balance
                </Typography>
              </Grid>
              <Grid item xs={1.5}>
                <Typography variant="subtitle1" align="center">
                  Paid Leave (+)
                </Typography>
              </Grid>
              <Grid item xs={1.5}>
                <Typography variant="subtitle1" align="center">
                  Leave Taken (-)
                </Typography>
              </Grid>
              <Grid item xs={1.5}>
                <Typography variant="subtitle1" align="center">
                  Extra Days (+)
                </Typography>
              </Grid>
              <Grid item xs={1.5}>
                <Typography variant="subtitle1" align="center">
                  Paid Days
                </Typography>
              </Grid>
              <Grid item xs={1.5}>
                <Typography variant="subtitle1" align="center">
                  Leave Balance
                </Typography>
              </Grid>
            </Grid>
            {loading ? (
              <Grid container className={classes.leaveBalanceRowContainer}>
                <Typography>Fetching data...</Typography>
              </Grid>
            ) : leaveBalanceData.length > 0 ? (
              leaveBalanceData?.map((monthData, index) => (
                <Grid
                  key={index}
                  container
                  className={classes.leaveBalanceRowContainer}
                >
                  <Grid item xs={0.4}>
                    <Typography>{index + 1}</Typography>
                  </Grid>
                  <Grid item xs={1.2}>
                    <Typography>
                      {months[(monthData.month - 4 + 12) % 12]}
                    </Typography>
                  </Grid>
                  <Grid item xs={2}>
                    <Typography>{monthData.prev_leave_balance}</Typography>
                  </Grid>
                  <Grid item xs={1.5}>
                    <Typography>{monthData.paid_leave}</Typography>
                  </Grid>
                  <Grid item xs={1.5}>
                    <Typography>{monthData.leave_taken}</Typography>
                  </Grid>
                  <Grid item xs={1.5}>
                    <Typography>{monthData.extra_days}</Typography>
                  </Grid>
                  <Grid item xs={1.5}>
                    <Typography>{monthData.paid_days}</Typography>
                  </Grid>
                  <Grid item xs={1.5}>
                    <Typography>{monthData.leave_balance}</Typography>
                  </Grid>
                </Grid>
              ))
            ) : (
              <Grid
                container
                className={classes.leaveBalanceRowContainerNoData}
              >
                <NoDataFound />
              </Grid>
            )}
          </Grid>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default BalanceLeave;
