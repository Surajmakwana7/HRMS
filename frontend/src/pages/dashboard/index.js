import React, { useEffect, useState } from "react";
// material-ui
import { Grid } from "@mui/material";

// project import
import { useInstance } from "easy-redux-http-call";
import { AI_dashboard, AI_getUserData } from "APIs/user";
import { AI_interviewList } from "APIs/interview";
import AppWidgetSummary from "./DashboardCard";
import BirthDayCard from "./MediaCard";
import { ReactComponent as InterviewIcon } from "../../assets/images/icons/InterviewIcon.svg";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import Diversity3OutlinedIcon from "@mui/icons-material/Diversity3Outlined";
import PeopleIcon from "@mui/icons-material/People";
import { useNavigate } from "react-router-dom";
import { useStorePageName } from "utils/CustomHook";
import NotificationDashBoard from "./NotificationDashBoard";
import LeaveDashBoard from "./LeaveDashBoard";
import InterviewDashBoard from "./InterviewDashBoard";
import AbsenteesDashboard from "./AbsenteesDashboard";
import { AI_getAbsentees } from "APIs/leave";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AnnouncementIcon from "@mui/icons-material/Announcement";
import { AI_deleteAnnouncement, AI_getAnnouncement } from "APIs/notification";
import { AI_getCelebration, AI_getEmployee } from "APIs/employee";
import Loadable from "components/Loadable";
// import CakeIcon from "@mui/icons-material/Cake";
import { BsPersonXFill } from "react-icons/bs";
import moment from "moment";
import { makeStyles } from "@mui/styles";
import { AI_getHandoverEmpList } from "APIs/handoverEmployee";

const Celebration = Loadable(
  React.lazy(() => import("components/common-component/Celebration"))
);

const useStyle = makeStyles((theme) => ({
  CelebrationConatiner: {
    marginTop: "100px",
    // marginLeft: "2px",
    // marginRight: "2px",
  },

  item: {
    // marginTop: "10px",
    // marginLeft: "2px",
    // marginRight: "2px",
  },
  // AnnouncementDialog:{
  //   backgroundColor:"grey",
  //   height:"30%",
  //   width:"100%",
  //   display:"flex",
  //   justifyContent:"center"
  // }
 
}));

// ==============================|| DASHBOARD - DEFAULT ||============================== //
const DashboardDefault = () => {
  const dashBoardData = useInstance(AI_dashboard);
  const userData = useInstance(AI_getUserData);

  const AbsenteeReduxState = useInstance(AI_getAbsentees);
  const employeeReduxState = useInstance(AI_interviewList);
  const CelebrationReduxState = useInstance(AI_getCelebration);
  const [apiCalled, setApiCalled] = React.useState(false);
  const [matchingEmployees, setMatchingEmployees] = React.useState([]);


  const classes = useStyle();
  const [openDialog, setOpenDialog] = useState({
    newUpdate: false,
    leave: false,
    type: "",
    interview: false,
    absentees: false,
    celebration: false,
  });
  const is_first_login = userData?.data?.user?.is_first_login;

  const announcementDataCount = useInstance(AI_getAnnouncement);
  const navigate = useNavigate();
  useEffect(() => {
    if (dashBoardData?.data) {
      AI_dashboard.refetchAction();
    } else {
      AI_dashboard.call();
    }
  }, []);


  
  // for save page name on redux
  useStorePageName({ data: "Dashboard" });

  const handleCloseLeave = () => {
    setOpenDialog({
      leave: false,
    });
  };

  const handleCloseNewUpdate = () => {
    AI_deleteAnnouncement.call();
    setOpenDialog({
      newUpdate: false,
    });
  };

  // Show Joining Anniversary to only The Employee with Anniversary & Admin
  useEffect(() => {
    if (CelebrationReduxState) {
      const employees =
        CelebrationReduxState?.data?.joiningAnniversaries.filter(
          (employee) => employee.id === userData?.data?.user?.employee.id
        );
      setMatchingEmployees(employees);
    }
  }, [CelebrationReduxState]);

  const handleCloseInterview = () => {
    setOpenDialog({
      interview: false,
    });
  };

  const handleCloseAbsentees = () => {
    setOpenDialog({
      absentees: false,
    });
  };

  const handleCloseCelebration = () => {
    setOpenDialog({
      celebration: false,
    });
  };
  const data = useInstance(AI_getHandoverEmpList);
  useEffect(()=>{
    if(userData){
        AI_getHandoverEmpList.call({
              urlParams: { id: userData?.data?.user?.employee_id },
            });
    }
  },[])

  useEffect(() => {
    if (
      userData?.data?.user?.is_access_to_employee &&
      userData?.data?.user?.is_access_to_project &&
      userData?.data?.user?.is_access_to_department &&
      userData?.data?.user?.is_access_to_roles
    ) {
      if (AI_getAnnouncement?.data) {
        AI_getAnnouncement.refetchAction();
      } else {
        AI_getAnnouncement.call();
      }
    }
  }, [openDialog.newUpdate]);

  const afterTodayDay = () => {
    const currentDate = moment();
    const filteredRows = employeeReduxState?.data?.rows?.filter((row) => {
      const interviewDate = moment(row.interview_date);

      return (
        interviewDate.isAfter(currentDate, "day") ||
        (interviewDate.isSame(currentDate, "day") && row?.status !== "Cancel")
      );
    }).length;
    return filteredRows;
  };

  useEffect(() => {
    if (!apiCalled) {
      AI_getCelebration.call();
      setApiCalled(true);
    }
  }, [apiCalled]);
  
  const getnextDayName = () => {
    const isWeekend = (date) => [0, 6].includes(date.getDay());
    let nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 1);
    if (isWeekend(nextDate)) {
      return "Monday's"
    }else{
      return "Tomorrow's"
    }
  }
  return (
    <>
      <Grid container rowSpacing={4.5} columnSpacing={2.75}>
        {userData?.data?.user?.is_access_to_employee &&
          dashBoardData?.data?.count?.employeeCount !== 0 && (
            <Grid
              onClick={() => !dashBoardData.loading && navigate("/emplyoee")}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Employees"
                backgroundColor="#b39ddb"
                color="#9575cd"
                total={dashBoardData?.data?.count?.employeeCount}
                icon={<PeopleIcon style={{ color: "#9575cd" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
        {userData?.data?.user?.is_access_to_project &&
          dashBoardData?.data?.count?.projectCount !== 0 && (
            <Grid
              onClick={() => !dashBoardData.loading && navigate("/project")}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Projects"
                total={dashBoardData?.data?.count?.projectCount}
                backgroundColor="#dcedc8"
                color="#aed581"
                icon={<FactCheckOutlinedIcon style={{ color: "#9ccc65" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}

        {/* Today's Absentees Widget */}
        {AbsenteeReduxState?.data?.totalcount > 0 && (
          <Grid
            onClick={() =>
              !dashBoardData.loading &&
              setOpenDialog({ absentees: true, type: "absentees" })
            }
            item
            xs={12}
            sm={6}
            md={4}
            lg={3}
          >
            <AppWidgetSummary
              title="Today's Absentees"
              total={AbsenteeReduxState?.data?.AbsenteeNames?.count}
              subData={`${getnextDayName()} Absentees (${AbsenteeReduxState?.data?.AbsenteeNames?.tomorrow?.count})`}
              backgroundColor="#adffdc"
              color="#4db386"
              icon={<BsPersonXFill style={{ color: "#4db386" }} />}
              loading={dashBoardData.loading}
            />
          </Grid>
        )}

        {/* Today's BirthDays Widget */}
        {/* {CelebrationReduxState?.data?.count > 0 && (
          <Grid
            onClick={() =>
              !dashBoardData.loading &&
              setOpenDialog({ celebration: true, type: "celebration" })
            }
            item
            xs={12}
            sm={6}
            md={4}
            lg={3}
          >
            <AppWidgetSummary
              title="Today's Celebrations"
              total={CelebrationReduxState?.data?.count}
              backgroundColor="#ffc7c7"
              color="#ff6d6d"
              icon={<CakeIcon style={{ color: "#ff6d6d" }} />}
              loading={dashBoardData.loading}
            />
          </Grid>
         )}  */}

        {userData?.data?.user?.is_access_to_department &&
          dashBoardData?.data?.count?.departmentCount !== 0 && (
            <Grid
              onClick={() => !dashBoardData.loading && navigate("/departments")}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Departments"
                total={dashBoardData?.data?.count?.departmentCount}
                backgroundColor="#b2ebf2"
                color="#4dd0e1"
                icon={<Diversity3OutlinedIcon style={{ color: "#4dd0e1" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
          
        {dashBoardData?.data?.count?.leaveCount !== 0 && (
          <Grid
            onClick={() =>
              !dashBoardData.loading &&
              setOpenDialog({ leave: true, type: "leave" })
            }
            item
            xs={12}
            sm={6}
            md={4}
            lg={3}
          >
            <AppWidgetSummary
              title="Pending Leave requests"
              total={dashBoardData?.data?.count?.leaveCount}
              backgroundColor="#ffccbc"
              color="#ff8a65"
              icon={
                <ContentPasteGoContainedIcon style={{ color: "#ff8a65" }} />
              }
              loading={dashBoardData.loading}
            />
          </Grid>
        )}

        {/* Interview Modal */}
        {afterTodayDay() > 0 && (
          <Grid
            onClick={() =>
              !dashBoardData.loading &&
              setOpenDialog({ interview: true, type: "interview" })
            }
            item
            xs={12}
            sm={6}
            md={4}
            lg={3}
          >
            <AppWidgetSummary
              title={
                dashBoardData?.data?.count?.interviewCount > 0
                  ? "Today's Interviews"
                  : "Scheduled Interviews"
              }
              total={afterTodayDay()}
              todaytotal={dashBoardData?.data?.count?.interviewCount}
              backgroundColor="#abc4de"
              color="#5a7ea5"
              icon={<InterviewIcon style={{ color: "#5a7ea5" }} />}
              loading={dashBoardData.loading}
            />
          </Grid>
        )}
        {userData?.data?.user?.is_access_to_employee &&
          dashBoardData?.data?.count?.extraDayCount !== 0 && (
            // <>
            <Grid
              onClick={() =>
                !dashBoardData.loading &&
                setOpenDialog({ leave: true, type: "extra" })
              }
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Pending Extra-day requests"
                total={dashBoardData?.data?.count?.extraDayCount}
                backgroundColor="#d7ccc8"
                color="#a1887f"
                icon={<CalendarMonthIcon style={{ color: "#a1887f" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
            // </>
          )}
        {userData?.data?.user?.is_access_to_department &&
          userData?.data?.user?.is_access_to_employee &&
          userData?.data?.user?.is_access_to_project &&
          userData?.data?.user?.is_access_to_roles &&
          announcementDataCount?.data?.unread_announcement !== 0 && (
            <Grid
              onClick={() =>
                !dashBoardData.loading && setOpenDialog({ newUpdate: true })
              }
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="New update"
                total={announcementDataCount?.data?.unread_announcement}
                backgroundColor="#cfd8dc"
                color="#90a4ae"
                icon={<AnnouncementIcon style={{ color: "#90a4ae" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
        {userData?.data?.user?.only_employee_view && (
          <>
            {dashBoardData?.data?.count?.projectCountPersonal !== 0 && (
              <Grid
                onClick={() => !dashBoardData.loading && navigate("/projects")}
                item
                xs={12}
                sm={6}
                md={4}
                lg={3}
              >
                <AppWidgetSummary
                  title="My Projects"
                  total={dashBoardData?.data?.count?.projectCountPersonal}
                  icon={<FactCheckOutlinedIcon style={{ color: "#ffb74d" }} />}
                  loading={dashBoardData.loading}
                />
              </Grid>
            )}
            {dashBoardData?.data?.count?.leaveCountPersonal > 0 && (
              <Grid
                onClick={() => !dashBoardData.loading && navigate("/leave")}
                item
                xs={12}
                sm={6}
                md={4}
                lg={3}
              >
                <AppWidgetSummary
                  title="This Month's Leaves"
                  total={dashBoardData?.data?.count?.leaveCountPersonal}
                  backgroundColor="#f48fb1"
                  color="#f06292"
                  icon={
                    <ContentPasteGoContainedIcon style={{ color: "#f06292" }} />
                  }
                  loading={dashBoardData.loading}
                  appliedLeaveCount={
                    dashBoardData?.data?.count?.appliedLeaveCount > 0
                      ? dashBoardData?.data?.count?.appliedLeaveCount
                      : null
                  }
                />
              </Grid>
            )}
          </>
        )}
                {
          data && data?.error?.length > 0 && (
            <Grid
              onClick={() => !dashBoardData.loading && navigate("/handover-dashboard")}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Knowledge Transfer"
                total={data.error.length}
                backgroundColor="#b2ebf2"
                color="#4dd0e1"
                icon={<Diversity3OutlinedIcon style={{ color: "#4dd0e1" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
                 {
          userData?.data && userData?.data?.user?.employee?.notice_period_start_date && (
            <Grid
              onClick={() => !dashBoardData.loading && navigate("/notice-period-handover")}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
            >
              <AppWidgetSummary
                title="Handover Projects"
                total={dashBoardData?.data?.count?.projectCountPersonal}
                backgroundColor="#C1A3F0"
                color="#6A0DAD"
                icon={<FactCheckOutlinedIcon style={{ color: "#6A0DAD" }} />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
      </Grid>

      <Grid
        className={classes.CelebrationConatiner}
        sx={{ flexGrow: 1 }}
        container
        spacing={5}
      >
        {CelebrationReduxState?.data &&
          CelebrationReduxState?.data?.birthDays?.length > 0 &&
          CelebrationReduxState?.data?.birthDays.map((birthday) => (
            <Grid item className={classes.item}>
              <BirthDayCard
                key={birthday.id}
                data={birthday}
                type={"birthday"}
              />
            </Grid>
          ))}
        {userData?.data?.user?.is_admin
          ? CelebrationReduxState?.data &&
            CelebrationReduxState?.data?.joiningAnniversaries?.length > 0 &&
            CelebrationReduxState?.data?.joiningAnniversaries.map((anni) => (
              <Grid item className={classes.item}>
                <BirthDayCard key={anni.id} data={anni} type={"anniversary"} />
              </Grid>
            ))
          : CelebrationReduxState?.data &&
            CelebrationReduxState?.data?.joiningAnniversaries?.length > 0 &&
            matchingEmployees &&
            matchingEmployees?.map((anni) => (
              <Grid item className={classes.item}>
                <BirthDayCard key={anni.id} data={anni} type={"anniversary"} />
              </Grid>
            ))}
      </Grid>

      <NotificationDashBoard
        openStatus={
          openDialog.newUpdate === undefined ? false : openDialog.newUpdate
        }
        handleCloseAction={handleCloseNewUpdate}
      />
      <LeaveDashBoard
        openStatus={openDialog.leave === undefined ? false : openDialog.leave}
        handleCloseAction={handleCloseLeave}
        type={openDialog.type}
      />
      <InterviewDashBoard
        openStatus={
          openDialog.interview === undefined ? false : openDialog.interview
        }
        handleCloseAction={handleCloseInterview}
        type={openDialog.type}
      />
      <AbsenteesDashboard
        openStatus={
          openDialog.absentees === undefined ? false : openDialog.absentees
        }
        handleCloseAction={handleCloseAbsentees}
        type={openDialog.type}
      />
      {/* <CelebrationDashboard
        openStatus={
          openDialog.celebration === undefined ? false : openDialog.celebration
        }
        handleCloseAction={handleCloseCelebration}
        type={openDialog.type}
      /> */}
      {is_first_login && <Celebration first_login={is_first_login} />}

    </>
  );
};

export default DashboardDefault;
