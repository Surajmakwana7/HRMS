import React, { useEffect, useState } from "react";
// material-ui
import { Grid } from "@mui/material";

// project import
import { useInstance } from "easy-redux-http-call";
import { AI_dashboard, AI_getUserData } from "APIs/user";
import { AI_interviewList } from "APIs/interview";
import AppWidgetSummary from "./DashboardCard";
import { AttendancePanel, RequestsPanel, TeamPanel, UpcomingPanel } from "./Panels";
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
import AnnouncementIcon from "@mui/icons-material/Announcement";
import { AI_deleteAnnouncement, AI_getAnnouncement } from "APIs/notification";
import { AI_getCelebration, AI_getEmployee } from "APIs/employee";
import Loadable from "components/Loadable";
// import CakeIcon from "@mui/icons-material/Cake";
import { BsPersonXFill } from "react-icons/bs";
import moment from "moment";
import { AI_getHandoverEmpList } from "APIs/handoverEmployee";

const Celebration = Loadable(
  React.lazy(() => import("components/common-component/Celebration"))
);


// ==============================|| DASHBOARD - DEFAULT ||============================== //
const DashboardDefault = () => {
  const dashBoardData = useInstance(AI_dashboard);
  const userData = useInstance(AI_getUserData);

  const AbsenteeReduxState = useInstance(AI_getAbsentees);
  const employeeReduxState = useInstance(AI_interviewList);
  const CelebrationReduxState = useInstance(AI_getCelebration);
  const [apiCalled, setApiCalled] = React.useState(false);
  const [matchingEmployees, setMatchingEmployees] = React.useState([]);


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
  
  const user = userData?.data?.user;
  const counts = dashBoardData?.data?.count;
  const hour = moment().hour();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const waiting = user?.is_access_to_employee
    ? (counts?.leaveCount ?? 0) + (counts?.extraDayCount ?? 0)
    : counts?.appliedLeaveCount ?? 0;
  const summary = user?.is_access_to_employee
    ? waiting
      ? `${waiting} leave ${waiting === 1 ? "request needs" : "requests need"} a decision.`
      : "No leave requests are waiting."
    : waiting
      ? `${waiting} of your leave requests ${waiting === 1 ? "is" : "are"} waiting for approval.`
      : "You have no leave requests waiting.";

  return (
    <>
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4 text-text">
        <div>
          <h1 className="m-0 text-3xl font-bold leading-tight tracking-tight">
            {greeting}, {user?.employee?.first_name || user?.username}
          </h1>
          <p className="m-0 mt-1.5 text-base text-muted">{counts ? summary : ""}</p>
        </div>
        {user?.is_access_to_employee && (
          <button
            type="button"
            onClick={() => navigate("/emplyoee/add")}
            className="m-0 h-11 cursor-pointer rounded-lg border-0 bg-primary px-5 py-0 font-[inherit] text-base font-semibold text-on-primary hover:bg-primary-strong"
          >
            Add employee
          </button>
        )}
      </div>
      <Grid container spacing={2.5}>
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
                hint="View employees"
                title="Employees"
                total={dashBoardData?.data?.count?.employeeCount}
                icon={<PeopleIcon />}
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
                hint="View projects"
                title="Projects"
                total={dashBoardData?.data?.count?.projectCount}
                icon={<FactCheckOutlinedIcon />}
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
              hint="See who is away"
              title="Today's Absentees"
              total={AbsenteeReduxState?.data?.AbsenteeNames?.count}
              icon={<BsPersonXFill />}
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
                hint="View departments"
                title="Departments"
                total={dashBoardData?.data?.count?.departmentCount}
                icon={<Diversity3OutlinedIcon />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
          
        {/* People with employee access get the Requests panel instead. */}
        {!user?.is_access_to_employee && counts?.appliedLeaveCount > 0 && (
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
              hint="View my requests"
              title="My pending requests"
              total={counts?.appliedLeaveCount}
              icon={
                <ContentPasteGoContainedIcon />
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
              hint="See interviews"
              title={
                dashBoardData?.data?.count?.interviewCount > 0
                  ? "Today's Interviews"
                  : "Scheduled Interviews"
              }
              total={dashBoardData?.data?.count?.interviewCount || afterTodayDay()}
              icon={<InterviewIcon />}
              loading={dashBoardData.loading}
            />
          </Grid>
        )}
        {userData?.data?.user?.is_access_to_department &&
          userData?.data?.user?.is_access_to_employee &&
          userData?.data?.user?.is_access_to_project &&
          userData?.data?.user?.is_access_to_roles &&
          announcementDataCount?.data?.unread_announcement > 0 && (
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
                hint="Read updates"
                title="New update"
                total={announcementDataCount?.data?.unread_announcement}
                icon={<AnnouncementIcon />}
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
                  hint="View my projects"
                  title="My Projects"
                  total={dashBoardData?.data?.count?.projectCountPersonal}
                  icon={<FactCheckOutlinedIcon />}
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
                  hint="View my leave"
                  title="This Month's Leaves"
                  total={dashBoardData?.data?.count?.leaveCountPersonal}
                  icon={
                    <ContentPasteGoContainedIcon />
                  }
                  loading={dashBoardData.loading}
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
                hint="Open handovers"
                title="Knowledge Transfer"
                total={data.error.length}
                icon={<Diversity3OutlinedIcon />}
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
                hint="Open handover"
                title="Handover Projects"
                total={dashBoardData?.data?.count?.projectCountPersonal}
                icon={<FactCheckOutlinedIcon />}
                loading={dashBoardData.loading}
              />
            </Grid>
          )}
      </Grid>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {user?.is_access_to_employee && (
          <>
            <AttendancePanel employeeCount={counts?.employeeCount} />
            <RequestsPanel canReview={user?.is_super_role} />
            <TeamPanel />
          </>
        )}
        <UpcomingPanel
          birthdays={CelebrationReduxState?.data?.birthDays}
          anniversaries={
            user?.is_admin
              ? CelebrationReduxState?.data?.joiningAnniversaries
              : matchingEmployees
          }
        />
      </div>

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
