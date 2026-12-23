import React, { useEffect, useMemo, useState } from "react";
import {
  List,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Icon,
  Drawer,
  useMediaQuery,
  Divider,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import menuItem from "menu-items";
import { ReactComponent as Logo } from "assets/ehr-logo.svg";
import { BRAND } from "config/brand";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import EventNoteIcon from '@mui/icons-material/EventNote';
import ContentPasteGoOutlinedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import { AI_getEmployee } from "APIs/employee";
// import { useInstance } from "easy-redux-http-call";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import CastForEducationOutlinedIcon from '@mui/icons-material/CastForEducationOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EventIcon from '@mui/icons-material/Event';
import ApprovalIcon from '@mui/icons-material/Approval';
import BalanceIcon from '@mui/icons-material/Balance';
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import CelebrationIcon from "@mui/icons-material/Celebration";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import Snackbar from "@mui/material/Snackbar";
import Alert from '@mui/material/Alert';
import moment from "../../../../node_modules/moment/moment";

const MaxDrawerWidth = 250;
const MinDrawerWidth = 60;

const GROUPS = [
  ["Overview", ["dashboard", "party"]],
  ["Work", ["project", "project-employee", "time_log_viewer"]],
  ["People", ["emplyoee-details", "technical-employee-view", "roles", "departments", "notice", "policies"]],
  ["Time and leave", ["attendance", "timesheet", "leave", "leave_request_details", "leave_calendar", "leave_balance", "excel_leave_balance"]],
];

// Anything not listed above still shows, under "More", with locked items at the very end.
const groupMenu = (items) => {
  const listed = GROUPS.flatMap(([, ids]) => ids);
  return [
    ...GROUPS.map(([label, ids]) => [label, items.filter(({ id }) => ids.includes(id))]),
    ["More", items.filter(({ id }) => !listed.includes(id)).sort((a, b) => Boolean(a.locked) - Boolean(b.locked))],
  ].filter(([, group]) => group.length > 0);
};

const useStyles = makeStyles((theme) => ({
  drawer: {
    width: ({ open }) => (open ? MaxDrawerWidth : MinDrawerWidth),
    transition: "all .5s ease-in-out",
  },
  drawerPaper: {
    width: ({ open }) => (open ? MaxDrawerWidth : MinDrawerWidth),
    border: 0,
    borderRight: "1px solid rgb(var(--color-border))",
    background: "rgb(var(--color-surface))",
    color: "rgb(var(--color-text))",
    boxShadow: "none",
    transition: "all .5s ease-in-out",
    overflow: "hidden",
  },
  drawerMainContainer: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  drawerList: {
    marginTop: 60,
  },
  drawerListText: {
    "&>span": {
      whiteSpace: "nowrap",
      // A long name ends in "…" instead of running over the panel's edge.
      overflow: "hidden",
      textOverflow: ({ open }) => (open ? "ellipsis" : "clip"),
    },
  },
  drawerIcon: {
    "&.MuiListItemIcon-root": {
      minWidth: "43px",
    },
  },
  navBarDesign: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    "& .MuiListItemButton-root": {
      margin: "0 6px",
      paddingLeft: 12,
      paddingRight: 12,
      borderRadius: 12,
      "& .MuiListItemIcon-root": { color: "inherit" },
      "& .MuiIcon-root, & .MuiSvgIcon-root": { fill: "currentColor" },
      "&:hover": { background: "rgb(var(--color-text) / 0.06)" },
      "&.Mui-selected, &.Mui-selected:hover": {
        background: "rgb(var(--color-primary-soft))",
        color: "rgb(var(--color-link))",
        "& .MuiTypography-root": { fontWeight: 600 },
      },
    },
  },
}));

function MainDrawer(props) {
  const { open: hoverOpen, handleMouseLeave, handleDrawerToggle } = props;
  const isWide = useMediaQuery((theme) => theme.breakpoints.up("lg"));
  // Phones and tablets: hidden until the header button opens it over the page.
  const isCompact = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const open = isWide || isCompact || hoverOpen;

  const classes = useStyles({ open });

  const [menuItems, setMenuItems] = useState([]);
  const userData = useInstance(AI_getUserData);
  const [activeMenuItem, setActiveMenuItem] = useState("dashboard");
  const location = useLocation();

  const navigate = useNavigate();
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("warning");

  const handleSnackbarClose = () => {
    setOpenSnackbar(false);
  };
  useEffect(() => {
    if (userData?.data?.user) {

      var newMenuItem = [];
      var settings = { ...menuItem.items[1].children[7] };
      newMenuItem.push(menuItem.items[0].children[0]);
      menuItem.items.map((menu) => {
        if (menu.type !== "admin" && userData.data.user[menu.type]) {
          menu.children.map((menuData) => {
            newMenuItem.push(menuData);
          });
          if (!userData.data.user.in_probation) {
            newMenuItem.push({
              id: "leave",
              title: "Leave",
              type: "item",
              url: "/leave",
              icon: ContentPasteGoOutlinedIcon,
              children: [
                {
                  id: "applyleave",
                  title: "Apply",
                  url: "/leave",
                  icon: ApprovalIcon,
                },
                {
                  id: "balanceleave",
                  title: "Balance",
                  url: "/balanceleave",
                  icon: BalanceIcon,
                },
              ],
            });
          }
          // if(userData.data.user.is_access_to_settings){
          //     leave.children = leave
          // }
          // if user has access to settings tab show them
          if (userData.data.user.is_access_to_settings) {
            settings.children = settings?.children?.filter(
              (child) => child.id !== "holidays" && (child.id !== "party" || userData.data.user.is_admin_role)
            );
            newMenuItem.push(settings);
          }
          // if user has access to leave Request details tab show them
          if (userData.data.user.is_access_to_leaveDetails) {
            newMenuItem.push({
              id: "leave_request_details",
              title: "Leave Request Details",
              url: "/leave-request-details",
              icon: CalendarMonthIcon,
            });
            newMenuItem.push({
              id: "leave_calendar",
              title: "Leave Calendar",
              url: "/leave-calendar",
              icon: EventNoteIcon,
            });
          } else if (userData.data.user.is_access_to_leaveCalendar) {
            newMenuItem.push({
              id: "leave_calendar",
              title: "Leave Calendar",
              url: "/leave-calendar",
              icon: EventNoteIcon,
            });
          }
          if(userData.data.user.employee?.notice_period_start_date){
            newMenuItem.push({
              id: "notice",
              title: "Notice Period Handover",
              type: "item",
              url: "/notice-period-handover",
              icon: EventNoteIcon,
            });
          }
          const secondLastIndex = newMenuItem.length - 2;
          newMenuItem.splice(secondLastIndex, 0, newMenuItem.pop());
        } else if (menu.type === "admin") {
          if(userData.data.user?.is_admin === true){
            newMenuItem.push({
              id: "notice",
              title: "Handover Dashboard",
              type: "item",
              url: "/admin_handover_dashboard",
              icon: EventNoteIcon,
            });
          }
          // who has access for is_access_to_incident = true will be shown Incident Module in sidebar !
          if (userData?.data?.user?.is_admin === true || userData?.data?.user?.is_access_to_incident === true) {
                newMenuItem.push({
                  id: "incident",
                  title: "Incident",
                  url: "/get-all-incident",
                  icon: EventIcon,
                });
          }
          // Knowledge transfer is for everyone, but this branch runs for every
          // user, not just admins -- the employee menu adds its own entry, so
          // pushing unconditionally here puts it in the sidebar twice.
          if (userData?.data?.user?.only_employee_view !== true) {
            newMenuItem.push({
              id: "knowledge-transfer",
              title: "Knowledge Transfer",
              url: "/knowledge-transfer",
              icon: CastForEducationOutlinedIcon,
            });
            newMenuItem.push({
              id: "timesheet",
              title: "Timesheet",
              url: "/timesheet",
              icon: PendingActionsOutlinedIcon,
            });
            newMenuItem.push({
              id: "salary-slips",
              title: "Salary Slips",
              url: "/salary-slips",
              icon: ReceiptLongOutlinedIcon,
            });
          }
          menu.children.map((menuData) => {
            let itemToPush = menuData;
            // Only admins may start or close a vote.
            if (menuData.id === "setting" && !userData.data.user.is_admin_role) {
              menuData = { ...menuData, children: menuData.children?.filter(({ id }) => id !== "party") };
              itemToPush = menuData;
            }
            if (menuData.id === "setting" && (userData?.data?.user?.is_admin === true || userData?.data?.user?.role_name === "HR Manager" || userData?.data?.user?.role_name === "admin")) {
              itemToPush = {
                ...menuData,
                children: [
                  ...(menuData.children || []),
                  { id: "live_attendance", title: "Live Attendance", url: "/live-attendance", icon: PeopleAltOutlinedIcon },
                  { id: "punch_analysis", title: "Punch Analysis", url: "/punch-analysis", icon: AccessTimeIcon },
                  { id: "missed_punch_history", title: "Missed Punch Alerts", url: "/missed-punch-history", icon: AccessTimeIcon },
                ],
              };
            }
            if (userData.data.user[itemToPush.type]) {
              newMenuItem.push(itemToPush);
            } else {
              let temp = userData.data.user;
              if (
                temp.is_access_to_dashboard === true &&
                temp.is_access_to_department === true &&
                temp.is_access_to_employee === true &&
                temp.is_access_to_project === true &&
                temp.is_access_to_roles === true &&
                temp.is_access_to_settings === true && // dont delete this comment
                temp.only_employee_view === false
              ) {
                newMenuItem.push(itemToPush);
              }
            }
          });
        }
      });
      if (userData.data.user.is_access_to_employee) {
        newMenuItem.push({
          id: "policies",
          title: "Policy Library",
          url: "/policies",
          icon: MenuBookOutlinedIcon,
        });
      }
      // Admins have Party under Settings; everyone else has it here.
      if (!userData.data.user.is_admin_role) {
        newMenuItem.push({
          id: "party",
          title: "Party",
          url: "/party",
          icon: CelebrationIcon,
        });
      }
      setMenuItems(newMenuItem);
    }
  }, [userData]);

  useEffect(() => {
    const storedMenuItemId = localStorage.getItem("activeMenuItem");
    if (storedMenuItemId) {
      setActiveMenuItem(storedMenuItemId);
    }
  }, [localStorage.getItem("activeMenuItem")]);

  useEffect(() => {
    const currentMenuItem = menuItems.find(
      (item) => item.url === location.pathname
    );

    if (currentMenuItem) {
      setActiveMenuItem(currentMenuItem.id);
    }
  }, [location.pathname, menuItems]);
  const closeCompact = () => isCompact && handleMouseLeave();
  const handleMenuItemClick = (menu) => {
    if(menu?.id === "notice" && userData?.data?.user?.employee?.notice_period_start_date){
      // console.log(menu)  
      setActiveMenuItem(menu.id)
    }
    const projectId = localStorage.getItem('projectId');
    if (menu.id === 'pms' && !menu.locked) {
      if (projectId === "object") {
        // navigate('/projects')
        setSnackbarMessage("Please select a project First !");
        setSnackbarSeverity("warning");
        setOpenSnackbar(true);
      } else if (projectId) {
        closeCompact();
        navigate(`projects/${projectId}/detail`);
      } else if (projectId === null) {
        // navigate('/projects')
        setSnackbarMessage("Please select a project first !");
        setSnackbarSeverity("error");
        setOpenSnackbar(true);
      } else {
        closeCompact();
        navigate('/projects')
      }
      setActiveMenuItem(menu.id);
    } else {
      closeCompact();
      navigate(menu.url);
      setActiveMenuItem(menu.id);
    }
    localStorage.setItem("activeMenuItem", menu.id);
  };
  const [time, setTime] = useState(0);
  const status = localStorage.getItem('status');

  useEffect(() => {
    let timer;

    const currentWorkingTime = localStorage.getItem("stopwatch-time");
    const curr_task_id = localStorage.getItem("currentTaskId");

    if (curr_task_id === 'null') {
      setTime(0);
      localStorage.removeItem("stopwatch-time");
      return;
    }
    if (curr_task_id === null) {
      setTime(0);
      localStorage.removeItem("stopwatch-time");
      return;
    }

    if (currentWorkingTime) {
      localStorage.setItem("status", true);

      const storedTime = currentWorkingTime.split(" ")[1];
      const [storedHours, storedMinutes, storedSeconds] = storedTime
        .split(":")
        .map(Number);
      const totalTimeInSeconds =
        storedHours * 3600 + storedMinutes * 60 + storedSeconds;

      setTime(totalTimeInSeconds);
    }

    // ✅ CLEAR OLD INTERVAL
    clearInterval(timer);

    // ✅ START TIMER
    timer = setInterval(() => {
      setTime((prevTime) => {
        const updatedTime = prevTime + 1;
        const hours = Math.floor(updatedTime / 3600)
          .toString()
          .padStart(2, "0");
        const minutes = Math.floor((updatedTime % 3600) / 60)
          .toString()
          .padStart(2, "0");
        const seconds = (updatedTime % 60).toString().padStart(2, "0");
        const formattedDate = moment().format("YYYY-MM-DD");
        const newTime = `${formattedDate} ${hours}:${minutes}:${seconds}`;

        localStorage.setItem("stopwatch-time", newTime);
        return updatedTime;
      });
    }, 1000);

    // ✅ HANDLE LOCAL STORAGE EVENT
    const handleStorageUpdate = (event) => {
      if (event.detail.key === "stopwatch-time") {
        // console.log("Storage Updated:", event.detail.newValue);

        if (!event.detail.newValue || event.detail.newValue.includes("00:00:00")) {
          setTime(0);
          return;
        }

        const storedTime = event.detail.newValue?.split(" ")[1];
        const [hours, minutes, seconds] = storedTime?.split(":").map(Number);
        const totalSeconds = hours * 3600 + minutes * 60 + seconds;
        setTime(totalSeconds);
      }
    };

    window.addEventListener("localStorageUpdated", handleStorageUpdate);

    // ✅ CLEANUP
    return () => {
      clearInterval(timer);
      window.removeEventListener("localStorageUpdated", handleStorageUpdate);
    };
  }, []);

  
  return (
    <div>
      {userData?.data?.user ? (
        <Drawer
          className={isCompact ? undefined : classes.drawer}
          variant={isCompact ? "temporary" : "permanent"}
          classes={{
            paper: classes.drawerPaper,
          }}
          open={isCompact ? hoverOpen : open}
          onClose={handleMouseLeave}
          // The theme's CSS variables are set on a parent element, not on body.
          ModalProps={{ disablePortal: true }}
        >
          <div
            className={classes.drawerMainContainer}
            onMouseLeave={!isCompact && !isWide ? handleMouseLeave : () => { }}
            onMouseEnter={!isCompact && !isWide ? handleDrawerToggle : () => { }}
          >
            {/* As tall as the header beside it; small enough for the closed panel. */}
            <div className={`flex h-[68px] shrink-0 items-center ${open ? "px-4" : "justify-center"}`}>
              <Logo role="img" aria-label={BRAND.name} width={open ? 76 : 44} height={open ? 36 : 24} />
            </div>
            <List className={classes.navBarDesign} component="nav" disablePadding>
              <React.Fragment>
                {groupMenu(menuItems).map(([label, group]) => (
                  <React.Fragment key={label}>
                    {open && (
                      <p className="m-0 px-4 pb-1 pt-4 text-xs font-semibold text-[rgb(var(--color-muted))]">{label}</p>
                    )}
                    {group.map((menu) => (
                  <>
                    <ListItemButton
                      onClick={() => handleMenuItemClick(menu)}
                      key={menu.id}
                      selected={
                        menu.id === activeMenuItem ||
                        (!open &&
                          menu?.children
                            ?.map((a) => a.id)
                            .includes(activeMenuItem))
                      }
                    >
                      <ListItemIcon className={classes.drawerIcon}>
                        <Icon
                          component={
                            menu.icon.type ? menu.icon.type : menu.icon
                          }
                        />
                      </ListItemIcon>
                      <ListItemText className={classes.drawerListText}>
                        {menu.title}
                      </ListItemText>
                      {menu.locked && open && (
                        <LockOutlinedIcon fontSize="small" className="opacity-60" titleAccess="Locked" />
                      )}
                    </ListItemButton>
                    {menu?.children?.length > 0 && open && (
                      <List component="div" disablePadding>
                        {menu.children.map((menu) => (
                          <>
                            <ListItemButton
                              onClick={() => handleMenuItemClick(menu)}
                              key={menu.id}
                              selected={menu.id === activeMenuItem}
                              style={{ paddingLeft: 28 }}
                            >
                              <ListItemIcon className={classes.drawerIcon}>
                                <Icon
                                  component={
                                    menu.icon.type ? menu.icon.type : menu.icon
                                  }
                                />
                              </ListItemIcon>
                              <ListItemText className={classes.drawerListText}>
                                {menu.title}
                              </ListItemText>
                            </ListItemButton>
                          </>
                        ))}
                      </List>
                    )}
                  </>
                    ))}
                  </React.Fragment>
                ))}
              </React.Fragment>
            </List>
          </div>
          <>
            <Snackbar
              open={openSnackbar}
              autoHideDuration={2000} disableWindowBlurListener
              onClose={handleSnackbarClose}
              anchorOrigin={{ vertical: "top", horizontal: "right" }} // Positioned at bottom-right
            >
              {/* <MuiAlert
          onClose={handleSnackbarClose}
          severity={snackbarSeverity}
          sx={{ width: "100%" }}
        >
          {snackbarMessage} */}
              {/* </MuiAlert> */}
              <Alert
                onClose={handleSnackbarClose}
                severity="warning"
                sx={{
                  width: "100%",
                  backgroundColor: "rgb(var(--color-primary))",
                  color: "rgb(var(--color-on-primary))",
                }}
                variant="filled"
              >
                {snackbarMessage}
              </Alert>
            </Snackbar>

          </>
        </Drawer>
      ) : null}
    </div>
  );
}

export default MainDrawer;
