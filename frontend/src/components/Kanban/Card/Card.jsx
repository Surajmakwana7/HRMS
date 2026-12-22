import CommonToolTip from "components/common-component/Tooltip";
import React, { useEffect, useState } from "react";
import { Draggable } from "react-beautiful-dnd";
import { ReactComponent as Editor } from "../../../assets/images/icons/editor.svg";
import { ReactComponent as Message } from "../../../assets/images/icons/message.svg";
import { ReactComponent as UnReadMessage } from "../../../assets/images/icons/unreadComment.svg";
import { ReactComponent as BookMark } from "../../../assets/images/icons/bookmark.svg";
import { ReactComponent as ClockIcon } from "../../../assets/images/icons/clockIcon.svg";
import CircularProgress from "@mui/material/CircularProgress";
import _ from "lodash";
import { ReactComponent as WorkingProject } from "assets/images/icons/WorkingProject.svg";
import {
  Typography,
  Avatar,
  Box,
  Alert,
} from "../../../../node_modules/@mui/material/index";
import Chip from "@mui/material/Chip";

import { makeStyles } from "../../../../node_modules/@mui/styles/index";
import { AI_getUserData } from "APIs/user";
import {
  useAIEventHandler,
  useInstance,
} from "../../../../node_modules/easy-redux-http-call/dist/index";
import { useNavigate } from "react-router-dom";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import PauseCircleIcon from "@mui/icons-material/PauseCircle";
import {
  AI_setWorkingProject,
  AI_showProjectEmployeeList,
} from "APIs/projectEmployee";
import { SEND_NOTIFICATION } from "../../../reducers/NotificationReducer.js";
import { store } from "store";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import moment from "../../../../node_modules/moment/moment";
import {
  AI_get_taskAssignments,
  AI_task_read_unread,
  AI_taskAssignToMember,
  AI_taskAssingAndWorkingMember,
} from "APIs/projectTaskAssignment";
import { useParams } from "../../../../node_modules/react-router-dom/dist/index";
import { AI_getBoards } from "APIs/board";
import { AI_get_taskActions } from "APIs/projectTaskActions";
import { AI_getTasks } from "APIs/projectTask";
const Card = (props) => {
  const [readUnRead, setReadUnRead] = useState(true);
  const getUserData = useInstance(AI_getUserData);
  const setWorkingProject = useInstance(AI_setWorkingProject);
  const getAllTasks = useInstance(AI_get_taskAssignments);
  const [selectedFieldTime, setSelectedFieldTime] = useState("");

  const navigate = useNavigate();

  const useStyle = makeStyles((theme) => ({
    custom__card: {
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      background: "white",
      boxShadow: "0 0.4rem 1rem rgba(47, 47, 47, 0.16)",
      borderStyle: "solid",
      border: props.card?.due_date && new Date(props.card.due_date) < new Date()
        ? "1px solid #d32f2f"
        : "0.5px solid white",
      borderLeft: `3px solid ${props.card?.task_priority?.color || "#00000020"
        }`,
      borderLeftWidth: "8px",
      borderRadius: "7px",
      padding: "0px 10px",
      backgroundColor: props.card?.due_date && new Date(props.card.due_date) < new Date()
        ? "#fff5f5"
        : "white",
      "&:hover": {
        cursor: "pointer",
      },
      overflowWrap: "anywhere",
    },
    card__tags: {
      // border:"1px solid black",
      marginTop: "6px",
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: "5px",
      rowGap: "5px",
      flexWrap: "wrap",
      alignSelf: "flex-start",
    },
    tag: {
      display: "flex",
      width: "fit-content",
      alignItems: "center",
      padding: "0.5em",
      borderRadius: "5px",
      marginTop: "auto",
      fontSize: "13px",
      height: "20px",
      fontWeight: "600",
      color: "#fff",
    },
    card__text: {
      padding: "10px 0px",
      width: "100%",
      borderBottom: "1px solid #f1f1f5",
      display: "flex",
      alignItems: "start",
      justifyContent: "space-between",
      textAlign: "left",
    },
    cardFooterStyle: {
      borderBottom: "1px solid #f1f1f5",
      paddingTop: "3px",
      paddingBottom: "3px",
      display: "flex",
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      float: "left",
      columnGap: "4px",
      maxWidth: "100%",
      width: "100%",
      marginBottom: "4px",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardFooterStyleInnitial: {
      borderBottom: "1px solid #f1f1f5",
      display: "flex",
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      float: "left",
      columnGap: "4px",
      maxWidth: "100%",
      width: "100%",
      marginBottom: "4px",
      justifyContent: "space-between",
      alignItems: "center",
    },
    attchmentIconStyle: {
      color: "rgb(var(--color-primary))",
      height: "20px",
      width: "20px",
      margin: "0px 5px 3px 0px",
      cursor: "pointer",
      transform: "rotate(180deg)",
    },
    iconStyle: {
      color: "rgb(var(--color-primary))",
      height: "20px",
      width: "20px",
      margin: "0px 5px 3px 0px",
      cursor: "pointer",
    },
    iconStyleUnread: {
      height: "20px",
      width: "20px",
      margin: "0px 5px 3px 0px",
      cursor: "pointer",
      "& >svg": {
        fill: "red",
      },
    },
    multiItemFooter: {
      display: "flex",
      gap: "3px",
    },
    pictureContainer: {
      // border:"1px solid black",
      display: "flex",
      flexDirection: "row",
    },
    iconContainer: {
      position: "relative",
      top: "2px",
      // border:"1px solid black",
      display: "flex",
      alignItems: "center",
      flexDirection: "row",
    },
    createdAt: {
      width: "100%",
      borderBottom: "1px solid #f1f1f5",
      display: "flex",
      justifyContent: "end",
      // border:"1px solid black"
    },
    createdAT: {
      width: "100%",
      display: "flex",
      justifyContent: "end",
      borderBottom: "none",
      // border:"1px solid black"
    },
    moreAvatars: {
      color: "grey",
      marginTop: "6px",
      alignItem: "center",
    },
    workingPgIcon: {
      "&> path": {
        fill: "white",
        stroke: "white",
      },
    },
    playButtonContainer: {
      alignItem: "flexstart",
    },
    tag_section: {
      columnGap: "5px",
      display: "flex",
      flexWrap: "wrap",
      flexDirection: "row",
      maxWidth: "300px",
      marginBottom: "5px",
    },
  }));

  const classes = useStyle();

  const isLightColor = (bgColor) => {
    const lightColors = [
      "#A3ED94",
      "#6BD1A7",
      "#FFED65",
      "#FCCA85",
      "#FFA79B",
      "#E3A3FB",
      "#9CC5FF",
      "#ffd700",
    ];

    // Check if the color is in the predefined list of light colors
    if (lightColors.includes(bgColor.toLowerCase())) {
      return true;
    }

    return false;
  };

  function hexToHSL(hex, darkenPercent) {
    let r = parseInt(hex?.slice(1, 3), 16) / 255;
    let g = parseInt(hex?.slice(3, 5), 16) / 255;
    let b = parseInt(hex?.slice(5, 7), 16) / 255;

    let max = Math?.max(r, g, b);
    let min = Math?.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
      h = s = 0;
    } else {
      let d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
        default: break;
      }
      h /= 6;
    }

    s = s * 100;
    l = l * 100;

    l = l - darkenPercent;

    return `hsl(${(h * 360).toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%)`;
  }
  function getDarkerColor(bgColor) {
    return hexToHSL(bgColor, 35);
  }



  const [tick, setTick] = useState(0);
  const [isWorking, setIsWorking] = useState(null);
  const [currentWorkingTasks, setCurrentWorkingTasks] = useState([]);
  const [apiCall, setApiCall] = useState(null);
  const [workingProjectMamber, setWorkingProjectMamber] = useState({});
  const [prevTime, setPrevTime] = useState(null);
  const projectDetails = useInstance(AI_showProjectEmployeeList);
  const currentWorkingTask = useInstance(AI_taskAssingAndWorkingMember);
  const [modalShow, setModalShow] = useState(null);
  const [isApiCall, setISApiCall] = useState(false);
  const currentTimeForDropwDown = moment();
  const [confirmMessage, setConfirmMessage] = useState(false);
  const [logout, setLogout] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [endTime, SetEndTime] = useState("");
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  const [isAssigned, setIsAssigned] = useState(false);
  const { project_id } = useParams();
  const getColorFromId = (id) => {
    id = String(id);

    // Avtar Color Pallete
    const colors = [
      "#CDE8E5",
      "#7AB2B2",
      "#4D869C",
      "#5BBCFF",
      "#7EA1FF",
      "#CAF4FF",
      "#A0DEFF",
      "#5AB2FF",
    ];

    // Get the index based on the employee ID
    const index = id.charCodeAt(0) % colors.length;

    // Background color
    const bgColor = colors[index];

    // Determine if the background color is light or dark
    const isLight =
      bgColor
        .replace(/^#/, "")
        .match(/.{2}/g)
        .map((x) => parseInt(x, 16))
        .reduce((a, b) => a + b) > 382.5;

    // Text color
    const textColor = isLight ? "#000000" : "#ffffff";

    return { bgColor, textColor };
  };
  const formatDate = (dateString) => {
    const date = new Date(dateString);

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formattedTime =
    selectedFieldTime &&
    (selectedFieldTime < "01:00"
      ? moment(selectedFieldTime, "mm a").format("HH:mm:ss")
      : moment(selectedFieldTime, "hh:mm a").format("HH:mm:ss"));
  const formattedTimeMilliseconds = formattedTime
    ? moment.duration(formattedTime).asMilliseconds()
    : 0;
  const newSelectedFieldTime = moment(currentTimeForDropwDown).subtract(
    formattedTimeMilliseconds,
    "milliseconds"
  );
  function padZero(num) {
    return num < 10 ? "0" + num : num;
  }
  const timeAfterFormat = `${padZero(newSelectedFieldTime.hours())}:${padZero(
    newSelectedFieldTime.minutes()
  )}:${padZero(newSelectedFieldTime.seconds())}`;
  const handleChangeInDropDown = (e) => {
    const selectedValue = e.target.value;
    setSelectedFieldTime(selectedValue);
  };

  useEffect(() => {

    props?.card?.project_task_assignments?.map((is_read) => {
      if (
        is_read?.employee_id ===
        getUserData?.data?.user?.employee?.user_id &&
        is_read.is_read === false
      ) {
        setReadUnRead(false);
      } else {
        setReadUnRead(true);
      }
    });


  }, [props?.card?.project_task_assignments]);
  React.useEffect(() => {
    if (!confirmMessage) {
      setSelectedFieldTime("");
    }
  }, [confirmMessage]);
  // React.useEffect(() => {
  //   if (!getUserData?.data?.user?.is_login) {
  //     // localStorage.removeItem("currentTaskId");
  //     setIsWorking(null);
  //   }
  // }, [getUserData?.data?.user?.is_login]);
  React.useEffect(() => {
    if (!confirmMessage) {
      setSelectedFieldTime("");
    }
  }, [confirmMessage]);
  React.useEffect(() => {
    if (!modalShow && confirmMessage) {
      setConfirmMessage(false);
      setConfirmMessage(true);
    }
  }, [modalShow]);
  const getSelectedEmployeeId = () => {
    const rows = projectDetails?.data?.rows;
    if (!rows || !Array.isArray(rows)) {
      console.error("Rows are undefined or not an array");
      return null;
    }
    const workingProject = rows.map((employee) => ({
      employeeId: employee.id,
      projectId: employee.project_id,
      isWorking: employee.is_working,
    }));
    const selectedEmployee = workingProject.find(
      ({ projectId }) => projectId === props.card.project_id
    );
    return selectedEmployee ? selectedEmployee.employeeId : null;
  };
  function resetTaskTimer() {
    // localStorage.removeItem("taskStart");
    // localStorage.removeItem("pausedAt");
    // localStorage.removeItem("pausedDuration");
  }

  function handleStartOrResumeTask() {
    const start = localStorage.getItem("taskStart");
    const pausedAt = parseInt(localStorage.getItem("pausedAt") || "0", 10);
    const totalPaused = parseInt(
      localStorage.getItem("pausedDuration") || "0",
      10
    );

    let prevId = localStorage.getItem("prevTaskId");
    let currId = localStorage.getItem("currentTaskId");
    if (prevId !== currId) {
      localStorage.setItem("taskStart", Date.now());
      // First time starting

      // localStorage.setItem("pausedAt", "");
      // localStorage.setItem("pausedDuration", "0");
    }
  }

  function handlePauseTask() {
    localStorage.setItem("pausedAt", Date.now());
  }

  const submitWorkingProject = async (status) => {
    if (status === true) {
      const selectedEmployeeId = getSelectedEmployeeId();
      if (isWorking && logout) {
        //  AI_setWorkingProject.call({
        //          params: {
        //            project_id: selectedEmployeeId,
        //            employee_id: true,
        //            task_id: props.card.id,
        //            punchInOut: false,
        //            projectStartTime: timeAfterFormat,
        //          },
        //        });
        // resetTaskTimer();

        setConfirmMessage(false);
      }
      const previousTaskId = localStorage.getItem("currentTaskId");
      localStorage.setItem("currentTaskId", props.card.id);
      if (previousTaskId !== props.card.id) {

        // await AI_setWorkingProject.call({
        //   params: {
        //     project_id: selectedEmployeeId,
        //     employee_id: getUserData?.data?.user?.employee_id,
        //     task_id: props.card.id,
        //     punchInOut: !getUserData?.data?.user?.is_login,
        //     projectStartTime: timeAfterFormat,
        //   },
        // });
        SetEndTime(formattedTime);
      }
    } else {
      setConfirmMessage(false);
    }
    setConfirmMessage(false);
  };
  const handleAssignedWorkingMember = async (status) => {
    if (status && workingProjectMamber) {
      const storedTime = localStorage.getItem("stopwatch-time");
      if (storedTime) {
        const [date] = storedTime.split(" ");
        const resetTime = `${date} 00:00:00`;

        localStorage.setItem("stopwatch-time", resetTime);
        setTime(0);
      }
      setRunning(true);
      localStorage.setItem("stopwatch-running", "true"); // Set running to false
      const currId = localStorage.getItem("currentTaskId");
      handleStartOrResumeTask();
      await AI_taskAssingAndWorkingMember.call({
        params: {
          assigned_by: workingProjectMamber?.assigned_by || getUserData?.data?.user?.id,
          employee_id: workingProjectMamber?.employee_id || getUserData?.data?.user?.id,
          project_id: project_id,
          task_id: workingProjectMamber?.task_id || Number(currId),
          is_working: true,
        },
      });

      setApiCall(true);
    }

    if (logout && status && workingProjectMamber) {
      const currTaskId = localStorage.getItem("currentTaskId");
      await AI_taskAssingAndWorkingMember.call({
        params: {
          assigned_by: workingProjectMamber?.assigned_by,
          employee_id: getUserData?.data?.user?.employee_id,
          project_id: project_id,
          task_id: Number(currTaskId),
          is_working: false,
        },
      });
      localStorage.removeItem("stopwatch-time");
      localStorage.removeItem("stopwatch-running");
      setTime(0);
    }
  };

  const handleProjectTaskWorkingMember = async (status) => {
    if (status === true) {
      await submitWorkingProject(true);
      await handleAssignedWorkingMember(true);
    } else {
      setConfirmMessage(false);
    }
  };

  const getProjectDetail = () => {
    const { id, project_id } = props.card;
    setClockOpen(Number(localStorage.getItem('currentTaskId') === Number(id)))
    return navigate(`/projects/${project_id}/detail${id ? `/${id}` : ""}`);
  };
  // React.useEffect(() => {
  //   if (!getUserData?.data?.user?.is_login) {
  //     localStorage.removeItem("currentTaskId");
  //     setIsWorking(null);
  //   }
  // }, [getUserData?.data?.user?.is_login]);
  // Sync isWorking from localStorage whenever the card id or tick changes.
  // Previously had no dependency array — ran after every render causing a cascade.
  React.useEffect(() => {
    const storedTaskId = localStorage.getItem("currentTaskId");
    setIsWorking(storedTaskId == props.card.id);
  }, [props.card.id, tick]);
  // useAIEventHandler(, {
  //   onSuccess: (res) => {
  //     if (res.data.status === true) {
  //       setIsWorking(true);
  //     }
  //   },
  //   onError: () => {
  //     setIsWorking(false);
  //     localStorage.removeItem("currentTaskId", props.card.id);
  //   },
  // });

  useAIEventHandler(AI_taskAssingAndWorkingMember, {
    onSuccess: (res) => {
      setTime(0);
      const storedTime = localStorage.getItem("stopwatch-time");
      const prevId = localStorage.getItem("prevTaskId");
      const currId = localStorage.getItem("currentTaskId");

      if (prevId != currId && apiCall) {
        // window.dispatchEvent(
        //   new CustomEvent("localStorageUpdated", {
        //     detail: { key: "stopwatch-time", newValue: 0 },
        //   })
        // );

        if (getUserData?.data?.user?.is_login === false) {
          AI_setWorkingProject.call({
            params: {
              project_id: Number(project_id),
              employee_id: getUserData?.data?.user?.employee_id,
              task_id: props.card.id,
              punchInOut: true,
              projectStartTime: timeAfterFormat,
            },
          });
        }
        AI_taskAssingAndWorkingMember.call({
          params: {
            employee_id:
              workingProjectMamber?.employee_id ||
              getUserData?.data?.user?.employee_id,
            task_id: Number(prevId),
            task_time: prevTime,
          },
        });
        AI_getBoards.call({
          params: {
            project_id: project_id,
            user_id: getUserData?.data?.user?.id,
            // user_only: true,
          },
        });
        setApiCall(false);
        setRunning(true);
        localStorage.removeItem("stopwatch-running");
      }
       else if (prevId === currId && apiCall) {
        // window.dispatchEvent(
        //   new CustomEvent("localStorageUpdated", {
        //     detail: { key: "stopwatch-time", newValue: 0 },
        //   })
        // );
        const currId = localStorage.getItem("currentTaskId");
        const prevTime = localStorage.getItem("stopwatch-prevtime");

        if (prevId && prevTime) {

          if (prevId === 'null') {
            return;
          }

          setISApiCall(true);
          localStorage.removeItem("currentTaskId", props.card.id);
          const formattedTime = getElapsedFormattedTime();

          AI_taskAssingAndWorkingMember.call({
            params: {
              employee_id:
                workingProjectMamber?.employee_id ||
                getUserData?.data?.user?.employee_id,
              task_id: Number(currId),
              task_time: formattedTime,
            },
          });
          AI_getBoards.call({
            params: {
              project_id: project_id,
              user_id: getUserData?.data?.user?.id,
              // user_only: true,
            },
          });
          localStorage.setItem("prevTaskId", null);

          setApiCall(false);
          setRunning(true);
        }
      }
    },
  });

  // const updateLocalStorage = (key, value) => {
  //   localStorage.setItem(key, value);

  //   // Dispatch a custom event for storage updates
  //   window.dispatchEvent(new CustomEvent("localStorageUpdated", { detail: { key, value } }));
  // };

  const handleClick = async (e, data, userData, taskData) => {
    // handleStartOrResumeTask()
    localStorage.setItem('status', true)
    setIsAssigned(true)
    const prevId = localStorage.getItem("currentTaskId");
    localStorage.setItem("prevTaskId", prevId);
    const prevTime = getElapsedFormattedTime();
    localStorage.setItem("stopwatch-prevtime", prevTime);
    const updatedPrevTime = localStorage.getItem("stopwatch-prevtime");

    setPrevTime(updatedPrevTime);

    // Fire a custom event for localStorage updates
    // window.dispatchEvent(new CustomEvent("localStorageUpdated", { detail: { key: "stopwatch-prevtime", value: updatedPrevTime } }));


    // setRunning(true)
    // setTime(0)
    if (data && userData) {
      data?.map((member) => {
        const isWorkingInTask =
          member?.employee_id == userData?.data?.user?.employee_id;
        if (isWorkingInTask) {
          setWorkingProjectMamber(member);
        }
      });
    } else {
      setWorkingProjectMamber({});
    }
    e.stopPropagation();
    setConfirmMessage(true);
    setLogout(false);
  };
  const handleClickPause = (e, data, userData, taskData) => {
    localStorage.setItem('status', false);
    localStorage.setItem('prevTaskId', taskData?.id)
    const currTime = localStorage.getItem("taskStart");
    const currTaskTime = localStorage.setItem('stopwatch-prevtime', currTime)

    // Fire a custom event
    
    setWorkingProjectMamber({});
    e.stopPropagation();
    setConfirmMessage(true);
    setLogout(true);
    setApiCall(true)
    setIsAssigned(false)
  };
  // const formatTime = (timeInSeconds, startDate) => {
  //   // Format the time as HH:MM:SS
  //   const hours = Math.floor(timeInSeconds / 3600)
  //     .toString()
  //     .padStart(2, "0");
  //   const minutes = Math.floor((timeInSeconds % 3600) / 60)
  //     .toString()
  //     .padStart(2, "0");
  //   const seconds = (timeInSeconds % 60).toString().padStart(2, "0");

  //   const formattedDate = moment(startDate).format("YYYY-MM-DD");

  //   // Return the combined result
  //   return `${formattedDate} ${hours}:${minutes}:${seconds}`;
  // };
  function getElapsedFormattedTime() {
    const start = localStorage.getItem("taskStart");
    const pausedDuration = parseInt(
      localStorage.getItem("pausedDuration") || "0",
      10
    );
    const pausedAt = parseInt(localStorage.getItem("pausedAt") || "0", 10);

    if (!start) return "00:00:00";

    let now = Date.now();

    // Optional: if paused, freeze the time display
    // if (pausedAt) now = pausedAt;

    const elapsed = now - parseInt(start) - pausedDuration;
    const totalSeconds = Math.floor(elapsed / 1000);

    const hours = Math.floor(totalSeconds / 3600)
      .toString()
      .padStart(2, "0");
    const minutes = Math.floor((totalSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");

    const today = new Date();
    const year = today.getFullYear();
    const month = (today.getMonth() + 1).toString().padStart(2, "0"); // Month is 0-based
    const day = today.getDate().toString().padStart(2, "0");

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  // Only run the clock tick for the one card actively being time-tracked.
  // Running it for every card (empty deps []) caused O(N) re-renders per second.
  useEffect(() => {
    if (!currentWorkingTasks?.is_working) return;

    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [currentWorkingTasks?.is_working]);

  useEffect(() => {
    const data = props.card?.project_task_assignments?.find((isWorking) => {
      if (isWorking?.is_working === true && getUserData?.data?.user?.employee_id === isWorking.employee_id) {
        return isWorking
      }
    })
    setCurrentWorkingTasks(data)
  }, [props.card?.project_task_assignments])
  return (
    <Draggable
      key={props?.id.toString()}
      draggableId={`card-${props?.id.toString()}`}
      index={props?.index}
    >
      {(provided) => (
        <div>
          <div
            className={classes.custom__card}
            onClick={() => getProjectDetail()}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            ref={provided.innerRef}
          >
            {/* <div className={classes.card__tags}>
              <sapn className={classes.tag} style={{ backgroundColor: `red` }}>
                sdsd
              </sapn>
            </div> */}
            {/* <div className={classes.card__tags}>
              {props.card?.task_label_relations?.map((item, index) => {
                if (item && item.task_label) {
                  const textColor = isLightColor(item.task_label.color)
                    ? "rgb(0 0 0 / 80%)"
                    : "#ffffff";
                  return (
                    <span
                      key={index}
                      className={classes.tag}
                      style={{
                        backgroundColor: `${item.task_label.color}`,
                        color: textColor,
                      }}
                    >
                      {item.task_label.title}
                    </span>
                  );
                } else {
                  return null;
                }
              })}
            </div> */}

            <div className={classes.card__text}>
              <p style={{ fontWeight: 600, margin: 0, textDecoration: props.card?.is_completed ? "line-through" : "none", color: props.card?.is_completed ? "#8c8c8c" : "inherit" }}>
                {props.title}
              </p>
              {props.card?.is_completed && (
                <span style={{ fontSize: "10px", fontWeight: 700, color: "#fff", background: "#22c55e", borderRadius: "4px", padding: "1px 6px", letterSpacing: "0.4px", flexShrink: 0, marginLeft: "6px" }}>
                  DONE
                </span>
              )}
              <div className={classes.playButtonContainer}>
                {
                  ((currentWorkingTasks?.is_working === true) ? (
                    <PauseCircleIcon
                      className={classes.iconStyle}
                      onClick={(e) =>
                        handleClickPause(
                          e,
                          props.card?.project_task_assignments,
                          getUserData,
                          props
                        )
                      }
                    />
                  ) : (
                    <PlayCircleIcon
                      className={classes.iconStyle}
                      onClick={(e) =>
                        handleClick(
                          e,
                          props.card?.project_task_assignments,
                          getUserData,
                          props

                        )
                      }
                    />
                  ))}
              </div>
            </div>

            <div
              className={
                props.card?.project_task_comments?.length > 0 ||
                  props?.card?.task_files_url?.length > 0 ||
                  props.card?.project_task_assignments?.length > 0
                  ? classes.cardFooterStyle
                  : classes.cardFooterStyleInnitial
              }
            >
              <div className={classes.iconContainer}>
                {props.card?.project_task_comments?.length > 0 && (
                  <CommonToolTip title="Comments">
                    <div className={classes.multiItemFooter}>
                      <Typography style={{ color: "#44546f" }}>
                        {" "}
                        {props.card?.project_task_comments?.length}{" "}
                      </Typography>
                      {!_.some(props.card.project_task_comments, (comment) => {
                        return _.some(comment.unread_by, {
                          employee_id:
                            getUserData?.data?.user?.employee?.user_id,
                        });
                      }) ? (
                        <Message className={classes.iconStyle} />
                      ) : (
                        <UnReadMessage className={classes.iconStyleUnread} />
                      )}
                    </div>
                  </CommonToolTip>
                )}

                {props?.card?.task_files_url?.length > 0 && (
                  <CommonToolTip title="Attachments">
                    <div className={classes.multiItemFooter}>
                      <Typography style={{ color: "#44546f" }}>
                        {" "}
                        {props?.card?.task_files_url?.length}{" "}
                      </Typography>
                      <BookMark className={classes.attchmentIconStyle} />
                    </div>
                  </CommonToolTip>
                )}
                {props.card?.description && (
                  <CommonToolTip title="This card has a description">
                    <Editor className={classes.iconStyle} />
                  </CommonToolTip>
                )}
              </div>
              {/* <div className={classes.pictureContainer}>
                {props.card?.project_task_assignments?.map((item, index) => {
                  const avatarBgColor = getColorFromId(item?.employee_id);
                  return (
                    <>
                      <CommonToolTip title={item?.employee?.first_name}>
                        <Avatar 
                          src={item?.employee?.image_url}
                          sx={{
                            bgcolor: avatarBgColor.bgColor,
                            color: avatarBgColor.textColor,
                            width: 32,
                            height: 32,
                          }}
                        >
                          {item?.employee?.first_name[0].toUpperCase()}
                        </Avatar>
                      </CommonToolTip>
                    </>
                  );
                })}
              </div> */}
              <div className={classes.pictureContainer}>
                {props.card?.project_task_assignments
                  ?.slice(0, 3)
                  .map((item, index) => {
                    const avatarBgColor = getColorFromId(item?.employee_id);
                    return (
                      <CommonToolTip
                        key={index}
                        title={item?.employee?.first_name}
                      >
                        <div
                          style={{
                            position: "relative",
                            display: "inline-block",
                          }}
                        >
                          <Avatar
                            className={classes.avtar}
                            src={item?.employee?.image_url}
                            sx={{
                              bgcolor: avatarBgColor.bgColor,
                              color: avatarBgColor.textColor,
                              width: "32px",
                              height: "32px",
                              marginLeft: index !== 0 ? "-8px" : "0px",
                              zIndex: 3 - index,
                              border: "2px solid white",
                              border:
                                // getUserData?.data?.user?.is_login === true &&
                                item?.is_working
                                  ? "2.5px solid #22CE00"
                                  : "2px solid white",
                              transition:
                                "transform 0.3s ease, box-shadow 0.3s ease",
                              "&:hover": {
                                transform: "scale(1.1) rotate(1deg)",
                                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
                              },
                            }}
                          >
                            {item?.employee?.first_name && item?.employee?.first_name[0].toUpperCase()}
                          </Avatar>

                          {/* {item?.is_working && (
                            <span
                              style={{
                                zIndex: "100000",
                                position: "absolute",
                                bottom: "2px",
                                right: "2px",
                                width: "10px",
                                height: "10px",
                                backgroundColor: "green",
                                borderRadius: "50%",
                                border: "2px solid white",
                              }}
                            ></span>
                          )} */}
                        </div>
                      </CommonToolTip>
                    );
                  })}

                {/*if there are more than 3 avatars */}
                {props.card?.project_task_assignments?.length > 3 && (
                  <div className={classes.moreAvatars}>
                    +{props.card.project_task_assignments.length - 3} more
                  </div>
                )}
              </div>
            </div>

            <p
              style={{
                position: "relative",
                padding: 0,
                margin: 0,
                top: "9px",
                height: "0px",
                display: "flex",
                alignItems: "center",
              }}
            >
              {isWorking && currentWorkingTask?.loading && (
                <p>
                  {" "}
                  <CircularProgress
                    style={{ height: "12px", width: "12px", color: "rgb(var(--color-primary))" }}
                    color="inherit"
                  />
                </p>
              )}
              {(currentWorkingTasks?.is_working && currentWorkingTask?.loading === false) === true && (
                <>
                  <ClockIcon
                    style={{
                      height: "15px",
                      width: "15px",
                      marginRight: "5px",
                    }}
                  />
                  {getElapsedFormattedTime()?.split(" ")[1]}
                </>
              )}
            </p>

            {props?.card?.due_date && (() => {
              const isOverdue = new Date(props.card.due_date) < new Date();
              return (
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "flex-end",
                    borderBottom: "1px solid #f1f1f5",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: isOverdue ? "#d32f2f" : "#e8f5e9",
                      color: isOverdue ? "#fff" : "#2e7d32",
                      marginBottom: "3px",
                    }}
                  >
                    {isOverdue ? "OVERDUE" : "Due"}: {formatDate(props.card.due_date)}
                  </span>
                </div>
              );
            })()}

            {props?.card?.createdAt && (
              <div
                className={
                  props?.card?.task_label_relations?.length > 0
                    ? classes.createdAt
                    : classes.createdAT
                }
              >
                Created on: {formatDate(props?.card?.createdAt)}
              </div>
            )}
            {props?.card?.task_label_relations?.length > 0 && (
              <div className={classes.tag_section}>
                {props?.card?.task_label_relations?.map((item, index) => {
                  if (item && item?.task_label) {
                    const bgColor = item?.task_label?.color;
                    const textColor = getDarkerColor(bgColor);
                    return (
                      <Chip
                        label={item?.task_label?.title}
                        key={index}
                        className={classes.tag}
                        style={{
                          backgroundColor: `${item.task_label.color}65`,
                          color: textColor,
                          fontSize: "14px",
                          marginTop: "10px",
                          fontWeight: "600",
                          padding: "0.5em",
                          borderRadius: "20px",
                        }}

                      />
                    );
                  } else {
                    return null;
                  }
                })}
              </div>
            )}
          </div>

          {provided.placeholder}
          {confirmMessage && (
            <ConfirmDeleteDialog
              openStatus={confirmMessage}
              confirmAction={handleProjectTaskWorkingMember}
              confirmText={
                logout
                  ? `Are you sure you want to stop tracking time on this task?`
                  : `Are you sure you want to change your current working task?`
              }
              logout={logout}
              showPunchInDropdown={true}
              showClockIcon={false}
              setModalShow={false}
              openWorkingProject={false}
              icon={
                <WorkingProject
                  className={classes.workingPgIcon}
                  style={{
                    height: "100px",
                    width: "100px",
                    color: "white",
                    border: "5px solid white",
                    borderRadius: "50%",
                    backgroundColor: "rgb(var(--color-primary))",
                    padding: "5px",
                  }}
                />
              }
              btnLable="Submit"
              loading={setWorkingProject.loading}
              onSelectTimeField={handleChangeInDropDown}
              selectedFieldValue={selectedFieldTime}
              projectStartTime={
                getUserData?.data?.user?.employee?.punch_in_time
              }
              endTime={endTime}
            />
          )}
        </div>
      )}
    </Draggable>
  );
};

export default Card;
