import * as React from "react";
import {
  Box,
  Typography,
  Switch,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import { TabContext, TabList, TabPanel } from "@mui/lab";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { AI_getEmployee, AI_getEmployeeList } from "APIs/employee";
import { useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { makeStyles } from "@mui/styles";
import { styled } from "@mui/material/styles";
import { grey } from "@mui/material/colors";
import Tab from "@mui/material/Tab";
import { AI_getBoards, AI_updateBoard } from "APIs/board";
import CommonToolTip from "./Tooltip";
import SearchTextField from "./SearchTextField";
import CommonButton from "./Button";
import { AI_getUserData } from "APIs/user";
import { ReactComponent as AddBoard } from "assets/images/icons/addBoard.svg";
import PmsCommonAutoComplete from "./PmsCommonAutocomplete";
import { AI_getProjectNames } from "APIs/project";
import { AI_deleteTask, AI_getTasks } from "APIs/projectTask";
import ArchiveIcon from "@mui/icons-material/Archive";
import { debounce } from "lodash";
import ProjectBoardAddEditPopup from "pages/Project_tasks/ProjectBoardAddEditPopup";
import ArchivedDrawer from "pages/Project/ArchivedDrawer";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import ProjectNotes from "../../pages/Project/ProjectNotes";
import NotesIcon from "@mui/icons-material/Notes";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import HttpsIcon from "@mui/icons-material/Https";
import CredentialsModal from "../../pages/Project/CredentialsModal";
import ProjectCardModal from "pages/Project/ProjectCardModal";
import ProjectAddandEditPopup from "pages/Project/ProjectAddandEditPopup";
import { store } from "store";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import { AI_TaskWiseLogs } from "APIs/timeLogViewer";
import moment from "moment";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import Popover from "@mui/material/Popover";
import { exportToExcel } from "utils/HelperFuncation";

import {
  AI_get_projectTimeLogs,
} from "APIs/projectTaskActions";
import { Avatar, Chip } from "../../../node_modules/@mui/material/index";
import { convertFromRaw, convertToRaw, ContentState } from "draft-js";

// Custom styles using MUI's styled
const StyledTab = styled(Tab)(({ theme }) => ({
  alignItems: "flex-start",
  border: "1px solid",
  borderColor: "#717171",
  borderWidth: "2px",
  textTransform: "none",
  backgroundColor: grey[50],
  borderRadius: "100px",
  transition: "all 0.2s ease-in-out",
  "& p": {
    color: grey[600],
  },
  "& svg": {
    fontSize: 30,
  },
  "&.Mui-selected, &:hover": {
    color: "rgb(var(--color-primary))",
    backgroundColor: "rgb(var(--color-primary-soft))",
    border: "none",
    "& p": {
      color: "rgb(var(--color-primary))",
    },
    "& svg": {
      color: "rgb(var(--color-primary))",
    },
  },
  pmsCommonAutoComplete: {
    display: "flex",
    alignItems: "center",
    "& >div": {
      "& >div": {
        marginRight: "90px",
      },
    },
  },
}));

const useStyle = makeStyles((theme) => ({
  hrTabAlign: {
    height: "15px",
    position: "relative",
    display: "flex",
    flexDirection: "row",
    borderColor: "divider",
    "& >div": {
      "& >div": {
        "& >span": {
          display: "none",
        },
      },
    },
  },
  projectTitle: {
    height: "55px",
    alignItems: "center",
    width: "100%",
    width: "-webkit-fill-available",
    position: "absolute",
    top: "74px",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: "1",
  },
  projectTitleDiffreBrowser: {
    height: "55px",
    alignItems: "center",
    width: "100%",
    width: "-moz-available",
    position: "absolute",
    top: "74px",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: "1",
  },
  tabContainer: {
    width: "100%",
    marginTop: "70px",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  toggleContainer: {
    display: "flex",
    marginRight: "10px",
    height: "10vh",
  },
  hrTabComponent: {
    padding: "0px",
    height: "75%",
    overflowX: "auto",
    width: "-webkit-fill-available",
    position: "absolute",
    top: "25%",
  },
  hrTabComponentDiffBrowser: {
    padding: "0px",
    height: "75%",
    overflow: "scroll",
    width: "-moz-available",
    position: "absolute",
    top: "25%",
  },
  projectMainTitle: {
    display: "flex",
    alignItems: "center",
  },
  commonAutoComplete: {
    display: "flex",
    alignItems: "center !important",
  },
  styledTab: {
    maxHeight: "5px",
    marginRight: "10px",
  },
  styledTabContainer: {
    position: "relative",
    bottom: "2.5px",
    width: "15vw",
    "& > div": {
      // height: "10px !important",
    },
  },
  ArchiveButton: {
    left: "24px",
    backgroundColor: "rgb(var(--color-primary))",
    color: "white",
    borderTopLeftRadius: "20px",
    borderTopRightRadius: "0px",
    borderBottomLeftRadius: "20px",
    borderBottomRightRadius: "0px",
    height: "40px",
    "&:hover": {
      color: "rgb(var(--color-primary))",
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
  addBoardButton: {
    marginTop: "3px",
    marginRight: "10px",
    "& > button": {
      borderRadius: "25px",
      color: "white",
      backgroundColor: "#28AD45",
      border: "1px solid #28AD45",
      "&:hover": {
        color: "rgb(var(--color-primary))",
      },
    },
    "& > button > span > svg": {
      fill: "white",
      height: "20px",
      width: "25px",
    },
    "& > button:hover > span > svg": {
      fill: "rgb(var(--color-primary))",
    },
  },
  addEmployeeButton: {
    marginTop: "3px",
    marginRight: "10px",
    "& > button": {
      borderRadius: "25px",
      color: "white",
      backgroundColor: "#2F4858",
      border: "1px solid #2F4858",
      "&:hover": {
        color: "rgb(var(--color-primary))",
      },
    },
    "& > button > span > svg": {
      fill: "white",
      height: "20px",
      width: "25px",
    },
    "& > button:hover > span > svg": {
      fill: "rgb(var(--color-primary))",
    },
  },
  pmsSearchTextField: {
    top: "3px",
    "& div > div ": {
      borderRadius: "25px !important",
    },
    "& div > div > input": {
      height: "0.95rem",
    },
  },
  switch: {
    top: "0.90px",
    marginLeft: "2px",
    "& .MuiSwitch-thumb": {
      backgroundImage: (props) => `url(${props && `${props?.imageUrl}`})`,
      backgroundSize: "cover",
    },
    "& .Mui-checked": {
      "& + .MuiSwitch-track": {
        backgroundColor: "green",
      },
    },
  },
  credentialNoteContainer: {
    position: "relative",
    right: "10px !important",
  },
  timeLogButton: {
    marginTop: "3px",
    marginRight: "10px",
    "& > button": {
      borderRadius: "25px",
      color: "white",
      backgroundColor: "rgb(var(--color-primary))",
      border: "1px solid rgb(var(--color-primary))",
      "&:hover": {
        color: "rgb(var(--color-primary))",
      },
    },
    "& > button > span > svg": {
      fill: "white",
      height: "20px",
      width: "20px",
    },
    "& > button:hover > span > svg": {
      fill: "rgb(var(--color-primary))",
    },
  },
  dialogContent: {
    padding: "20px",
    minWidth: "400px",
  },
  exportButton: {
    position: "absolute",
    top: "10px",
    right: "10px",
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
      marginLeft: "40px",
    },
  },
}));
function parseTaskTimeToMs(taskTimeString) {
  if (!taskTimeString) return 0;

  const d = new Date(taskTimeString);
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  const milliseconds = d.getUTCMilliseconds();

  const totalMs =
    hours * 3600 * 1000 + minutes * 60 * 1000 + seconds * 1000 + milliseconds;

  return totalMs;
}
function PmsCommonTab({ header, page, id, icons }) {
  const getUserData = useInstance(AI_getUserData);
  const classes = useStyle({
    imageUrl: getUserData && getUserData?.data?.user?.image_url,
  });
  let { employeeid } = useParams();
  const navigate = useNavigate();
  const { project_id } = useParams();
  const [toggle, setToggle] = React.useState(null);
  const [value, setValue] = React.useState(
    localStorage.getItem(`${id}`) ||
      (header[0].label ? header[0].label : header[0])
  );
  const [clickCount, setClickCount] = React.useState(0);
  const [openNoteState, setOpenNoteState] = React.useState(false);
  const [lastClickTime, setLastClickTime] = React.useState(null);
  const projectData = useInstance(AI_getProjectNames);
  const dateInputRage = React.useRef(null);
  const allBoardsReduxData = useInstance(AI_getBoards);
  const [projectList, setProjectList] = React.useState([]);
  const [searchTasks, setSearchTasks] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [projectListForLocalStorage, setProjectListForLocalStorage] =
    React.useState([]);
  const [boards, setBoards] = React.useState([]);
  const openArchivedDrawer = useSelector(
    (state) => state.menu.openArchivedModule
  );
  const [boardData, setBoardData] = React.useState({
    type: "data",
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  const ProjectEmployeeList = useInstance(AI_showProjectEmployeeList);
  const [projectNotes, setProjectNotes] = React.useState("");
  const [readOnlyNotes, setReadOnlyNotes] = React.useState(false);
  const [lastClickedId, setLastClickedId] = React.useState(null);
  const [lastClickedNotes, setLastClickedNotes] = React.useState(null);
  const [lastProjectTitle, setLastProjectTitle] = React.useState("");
  const [openNotes, setOpenNotes] = React.useState({
    open: false,
    id: null,
    notes: null,
    title: null,
  });
  const [openCredential, setOpenCredential] = React.useState(false);
  const location = useLocation();
  const path = location.pathname;
  const dataIdMatch = path.match(/\/detail\/(\d+)$/);
  const data_id = dataIdMatch ? dataIdMatch[1] : null;
  const [openId, setOpenId] = React.useState(data_id);
  const [editRecordData, setEditRecordData] = React.useState({
    type: "data",
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  React.useEffect(() => {
    setOpenId(data_id);
  }, [location, getUserData, openId]);
  const ProjectWiseTaskLogs = useInstance(AI_get_projectTimeLogs);
  const [openTimeLogDialog, setOpenTimeLogDialog] = React.useState(false);
  const [selectedDateRange, setSelectedDateRange] = React.useState({
    from: null,
    to: null,
  });
  const [calendarAnchorEl, setCalendarAnchorEl] = React.useState(null);
  const [state, setState] = React.useState([
    {
      startDate: moment().startOf("day"),
      endDate: moment(),
      key: "selection",
      showDateDisplay: false,
    },
  ]);
  React.useEffect(() => {
    if (
      openTimeLogDialog &&
      project_id &&
      state[0].startDate &&
      state[0].endDate
    ) {
      const formattedStartDate = moment(state[0].startDate).format("DD-MM-YY");
      const formattedEndDate = moment(state[0].endDate).format("DD-MM-YY");
      const params = {
        page: 0,
        limit: 100,
        project_id: project_id,
        startDate: formattedStartDate,
        endDate: formattedEndDate,
      };
      AI_get_projectTimeLogs.call({ params });
    }
  }, [openTimeLogDialog, project_id, state]);

  const addBoardAction = () => {
    setBoardData({
      ...boardData,
      type: "data",
      actionType: "add",
      popupStatus: true,
    });
  };

  const removeCard = (boardId, cardId, user_id, project_id, index) => {
    AI_deleteTask.call({
      urlParams: { id: cardId },
      params: {
        board_id: boardId,
        project_id: project_id,
        user_id: user_id,
        index: index,
      },
    });
  };

  const setBoardTitle = () => {
    const { project } = allBoardsReduxData?.data?.board[0];
    setBoards(project);
  };

  useAIEventHandler(AI_getBoards, {
    onSuccess: () => {
      setBoardTitle();
    },
  });

  useAIEventHandler(AI_updateBoard, {
    onSuccess: (res) => {
      setBoardTitle();
    },
  });

  let me_mode = localStorage.getItem("project_me_mode");

  const getBoards = () => {
    let parsed_me_mode = JSON.parse(me_mode);
    let pro;
    if (parsed_me_mode !== null) {
      if (parsed_me_mode && parsed_me_mode.length > 0) {
        pro = parsed_me_mode.find((project) => {
          return project.id === Number(project_id);
        });
      }
    }
    if (pro?.user_only !== null && pro?.user_only === true) {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          user_only: true,
          q: searchTasks,
        },
      });
    } else {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          q: searchTasks,
        },
      });
    }
  };

  const handleRedirect = (val) => {
    if (val !== null && val !== undefined && val !== "") {
      // localStorage.setItem("projectId", val?.id);
      navigate(`/projects/${val.id}/detail`);
      let parsed_me_mode = JSON.parse(me_mode);
      let pro;
      if (parsed_me_mode !== null) {
        if (parsed_me_mode && parsed_me_mode.length > 0) {
          pro = parsed_me_mode.find((project) => {
            return project.id === Number(val.id);
          });
        }
      }
      if (pro?.user_only === true) {
        AI_getBoards.call({
          params: {
            project_id: val.id,
            user_id: getUserData?.data?.user?.id,
            user_only: true,
          },
        });
      } else {
        AI_getBoards.call({
          params: {
            project_id: val.id,
            user_id: getUserData?.data?.user?.id,
          },
        });
      }
    }
  };

  const handleCloseAction = () => {
    getBoards();
    setBoardData({
      ...boardData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const handleMyTasksToggle = (event) => {
    const newValue = event.target.checked;
    if (projectListForLocalStorage && projectListForLocalStorage.length > 0) {
      const temp = [...projectListForLocalStorage];
      const pro = temp.find((project) => {
        return project.id === Number(project_id);
      });
      if (pro) {
        pro.user_only = newValue;
        setToggle(newValue);
        const projectIndex = temp.findIndex(
          (project) => project.id === Number(project_id)
        );
        if (projectIndex !== -1) {
          temp[projectIndex] = pro;
        }
        localStorage.setItem("project_me_mode", JSON.stringify(temp));
      }
    }
    if (newValue === true) {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          user_only: newValue,
        },
      });
    } else {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    }
  };

  function empDataHasNotes(empData) {
    return empData?.tasks?.some((task) => {
      if (task?.work_summary) return true;
      if (task?.logs && task?.logs.some((log) => log?.work_summary)) return true;
      return false;
    });
  }

  React.useEffect(() => {
    localStorage.setItem(`${id}`, value);
  }, [value]);

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  React.useEffect(() => {
    if (employeeid) {
      AI_getEmployee.call({
        urlParams: {
          id: employeeid,
        },
      });
    }
  }, [employeeid]);

  const debouncedGetBoards = debounce(() => {
    if (getUserData?.data?.user?.id) {
      getBoards();
    }
  }, 500);

  React.useEffect(() => {
    if (searchTasks) {
      debouncedGetBoards();
    } else {
      getBoards();
    }
    return () => debouncedGetBoards.cancel();
  }, [searchTasks, getUserData, value, openId]);

  React.useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === `${id}`) {
        setValue(event.newValue);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [id]);

  React.useEffect(() => {
    if (projectData?.data) {
      let tempdata = [];
      let dataForMeMode = [];
      projectData?.data?.map((project) => {
        let obj = {
          id: project.project_id,
          title: project?.title,
        };
        let temp = {
          id: project.project_id,
          user_only: false,
        };
        tempdata.push(obj);
        dataForMeMode.push(temp);
      });
      setProjectList(tempdata);
      setProjectListForLocalStorage(dataForMeMode);
    }
  }, [projectData]);

  const [browser, setBrowser] = React.useState("");

  React.useEffect(() => {
    const userAgent = navigator.userAgent;

    if (userAgent.includes("Chrome")) {
      setBrowser("Chrome");
    } else if (userAgent.includes("Firefox")) {
      setBrowser("Firefox");
    } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
      setBrowser("Safari");
    } else if (userAgent.includes("MSIE") || userAgent.includes("Trident")) {
      setBrowser("Internet Explorer");
    } else {
      setBrowser("Unknown Browser");
    }
  }, []);

  React.useEffect(() => {
    if (ProjectEmployeeList?.data && !getUserData?.data?.user?.is_admin) {
      const findProjectNote = ProjectEmployeeList?.data?.rows?.find(
        (list) => list.project_id == project_id
      );
      setProjectNotes(findProjectNote?.employee_notes);
    }
  }, [ProjectEmployeeList, getUserData]);

  const handleOpenNotes = () => {
    const findProjectNote = ProjectEmployeeList?.data?.rows.find(
      (list) => list.project_id == project_id
    );
    setOpenNotes({
      open: true,
      id: findProjectNote?.id,
      notes: projectNotes,
      title: boards?.title,
    });
    setLastClickedId(project_id);
    setLastClickedNotes(projectNotes);
    setLastProjectTitle(boards?.title);
    setReadOnlyNotes(true);
    if (projectNotes !== null) {
      setReadOnlyNotes(true);
    } else {
      setReadOnlyNotes(false);
    }
  };
// function handleOpenMergedNotes(empData, boards) {
//   let mergedTextArray = [];

//   empData.tasks.forEach((task) => {

//     // if (task.work_summary) {
//     //   try {
//     //     const rawContent = JSON.parse(task.work_summary);
//     //     const contentState = convertFromRaw(rawContent);
//     //     const plainText = contentState.getPlainText("\n").trim();

//     //     if (plainText && !mergedTextArray.includes(plainText)) {
//     //       mergedTextArray.push(plainText);
//     //     }
//     //   } catch (error) {
//     //     console.warn("Invalid task.work_summary skipped:", error, task.work_summary);
//     //   }
//     // }

//     if (task.logs && Array.isArray(task.logs)) {
//       task.logs.forEach((log) => {
//         if (log.work_summary) {
//           try {
//             const rawContent = JSON.parse(log.work_summary);
//             const contentState = convertFromRaw(rawContent);
//             const plainText = contentState.getPlainText("\n").trim();

//             if (plainText && !mergedTextArray.includes(plainText)) {
//               mergedTextArray.push(plainText);
//             }
//           } catch (error) {
//             console.warn("Invalid log.work_summary skipped:", error, log.work_summary);
//           }
//         }
//       });
//     }
//   });

//   const mergedText = mergedTextArray.join("\n");

//   const newContentState = ContentState.createFromText(mergedText || "");
//   const mergedRaw = convertToRaw(newContentState);

//   setOpenNotes({
//     open: true,
//     id: Date.now(),
//     notes: mergedRaw,
//     title: boards?.title,
//   });
// }
function handleOpenMergedNotes(empData, boards) {
  let mergedTextArray = [];

  empData?.tasks.forEach((task) => {
    if (task?.work_summary) {
      try {
        const rawContent = JSON.parse(task?.work_summary);
        const contentState = convertFromRaw(rawContent);
        const plainText = contentState.getPlainText("\n").trim();

        if (plainText && !mergedTextArray.includes(plainText)) {
          mergedTextArray.push(plainText);
        }
      } catch (error) {
        console.warn("Invalid task.work_summary skipped:", error, task.work_summary);
      }
    }

    if (task.logs && Array.isArray(task.logs)) {
      task.logs.forEach((log) => {
        if (log.work_summary) {
          try {
            const rawContent = JSON.parse(log.work_summary);
            const contentState = convertFromRaw(rawContent);
            const plainText = contentState.getPlainText("\n").trim();

            if (plainText && !mergedTextArray.includes(plainText)) {
              mergedTextArray.push(plainText);
            }
          } catch (error) {
            console.warn("Invalid log.work_summary skipped:", error, log.work_summary);
          }
        }
      });
    }
  });

  if (mergedTextArray.length === 0) {
    setOpenNotes({
      open: true,
      id: Date.now(),
      notes: null,
      title: ` No notes available ` || "",
    });
    return; 
  }

  const mergedText = mergedTextArray.join("\n");
  const newContentState = ContentState.createFromText(mergedText);
  const mergedRaw = convertToRaw(newContentState);

  setOpenNotes({
    open: true,
    id: Date.now(),
    notes: mergedRaw,
    title: boards?.title,
  });
}


  React.useEffect(() => {
    if (getUserData && getUserData?.data?.user?.id) {
      if (getUserData?.data?.user?.is_admin) {
        AI_getProjectNames.call({
          params: {
            is_admin: getUserData?.data?.user?.is_admin,
          },
        });
      } else {
        AI_getProjectNames.call({
          params: {
            employee_id: getUserData?.data?.user?.employee_id,
          },
        });
      }
    }
  }, [getUserData]);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTasks);
    }, 500);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTasks]);

  const handleAddEmployee = (id) => {
    AI_getEmployeeList.call({
      urlParams: {
        id: getUserData?.data?.user?.employee_id,
      },
      params: {
        project_id: project_id,
        project_emp_type: "exclude",
      },
    });
    setEditRecordData({
      editRecord: project_id,
      type: "employee",
      actionType: "add",
      popupStatus: true,
    });
  };

  const handleCloseAddEmpAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const handleOpenArchivedDrawer = (value) => {
    store.dispatch({
      type: "OPEN_ARCHIVED_MODEL",
      payload: value,
    });
  };

  const handleOpenTimeLogDialog = () => {
    setOpenTimeLogDialog(true);
    // setOpenNoteState('logs')
  };
  const handleCloseTimeLogDialog = () => {
    setOpenTimeLogDialog(false);
    setCalendarAnchorEl(null);
    setState([
      {
        startDate: moment().startOf("day"),
        endDate: moment(),
        key: "selection",
        showDateDisplay: false,
      },
    ]);
    setLastClickedDate(null);
    setLastClickTime(null);
    setClickCount(0);
  };

  React.useEffect(() => {
    setState([
      {
        startDate: moment().startOf("day"),
        endDate: moment(),
        key: "selection",
        showDateDisplay: false,
      },
    ]);
    setSelectedDateRange({ from: null, to: null });
  }, [project_id]);
  const handleDateRangeClick = (event) => {
    setCalendarAnchorEl(event.currentTarget);
  };

  const handleCalendarClose = () => {
    setCalendarAnchorEl(null);
    setLastClickedDate(null);
    setLastClickTime(null);
    setClickCount(0);
  };

  const [lastClickedDate, setLastClickedDate] = React.useState(null);

  const handleCalendarChange = (range) => {
    const DOUBLE_CLICK_THRESHOLD = 300;

    if (range.from && !range.to) {
      const currentTime = new Date().getTime();
      const currentDate = `${range.from.year}-${range.from.month}-${range.from.day}`;

      if (
        lastClickedDate === currentDate &&
        lastClickTime &&
        currentTime - lastClickTime < DOUBLE_CLICK_THRESHOLD
      ) {
        const selectedDate = moment({
          year: range.from.year,
          month: range.from.month - 1,
          day: range.from.day,
        });
        setState([
          {
            startDate: selectedDate,
            endDate: selectedDate,
            key: "selection",
            showDateDisplay: false,
          },
        ]);
        setSelectedDateRange({ from: range.from, to: range.from });
        setCalendarAnchorEl(null);
        setLastClickedDate(null);
        setLastClickTime(null);
        setClickCount(0);
      } else {
        setLastClickedDate(currentDate);
        setLastClickTime(currentTime);
        setClickCount((prev) => prev + 1);
        setSelectedDateRange({ from: range.from, to: null });
      }
    } else if (range.from && range.to) {
      const startDate = moment({
        year: range.from.year,
        month: range.from.month - 1,
        day: range.from.day,
      });
      const endDate = moment({
        year: range.to.year,
        month: range.to.month - 1,
        day: range.to.day,
      });
      setState([
        {
          startDate: startDate,
          endDate: endDate,
          key: "selection",
          showDateDisplay: false,
        },
      ]);
      setSelectedDateRange(range);
      setCalendarAnchorEl(null);
      setLastClickedDate(null);
      setLastClickTime(null);
      setClickCount(0);
    }
  };

  const convertTime = (timeValue, isProjectLog = false) => {
    if (!timeValue) return "No logs available";

    let milliseconds;

    if (typeof timeValue === "string" && timeValue.includes("T")) {
      const date = new Date(timeValue);
      const hours = date.getUTCHours();
      const minutes = date.getUTCMinutes();
      const seconds = date.getUTCSeconds();
      milliseconds = (hours * 60 * 60 + minutes * 60 + seconds) * 1000;
    } else {
      milliseconds = parseInt(timeValue);
    }

    if (isProjectLog && milliseconds > 0) {
      milliseconds -= 19800000;
      if (milliseconds < 0) milliseconds = 0;
    }

    if (milliseconds === 0) return "No logs available";

    if (milliseconds < 60000) {
      const seconds = Math.floor(milliseconds / 1000);
      return seconds > 0 ? `${seconds}s` : "0s";
    }

    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    const displayMinutes = remainingSeconds >= 30 ? minutes + 1 : minutes;

    const hours = Math.floor(displayMinutes / 60);
    const finalMinutes = displayMinutes % 60;

    let result = "";
    if (hours > 0) result += `${hours}h `;
    if (finalMinutes > 0) result += `${finalMinutes}m`;

    return result.trim() || "1m";
  };

 function flattenProjectTaskLogsForExport(timeLogs) {
  const flattened = [];
  timeLogs.forEach(logEntry => {
    if (logEntry.logs && Array.isArray(logEntry.logs) && logEntry.logs.length > 0) {
      logEntry.logs.forEach(log => {
        flattened.push({
          date: logEntry?.date || log?.createdAt?.split('T')[0] || '',
          employee_name: log?.employee ? `${log.employee.first_name || ''} ${log.employee.last_name || ''}`.trim() : '',
          task_title: logEntry?.task_title || '',
          total_time: logEntry?.time_logged_formatted || log?.time_logged_formatted || '',
          time_logged_seconds: log?.time_logged || '',
          // is_close: log?.is_close || false,
          missed_punch: log?.missed_punch || false,
          project_start_time: log?.projectStartTime || '',
          // project_id: log?.project_id || '',
          // task_id: log?.task_id || '',
        });
      });
    } else {
      flattened.push({
        date: logEntry?.date || logEntry?.createdAt?.split('T')[0] || '',
        employee_name: logEntry?.user ? `${logEntry.user.first_name || ''} ${logEntry.user.last_name || ''}`.trim() : '',
        task_title: logEntry?.task_title || '',
        total_time: logEntry?.time_logged_formatted || logEntry?.formatted_total_time || '',
        time_logged_seconds: logEntry?.total_time_in_seconds || logEntry?.time_logged || '',
        // is_close: logEntry?.is_close || false,
        missed_punch: logEntry?.missed_punch || false,
        project_start_time: logEntry?.projectStartTime || '',
        // project_id: logEntry?.project_id || '',
        // task_id: logEntry?.task_id || '',
      });
    }
  });
  return flattened;
}

  return (
    <>
      <Box
        className={
          browser === "Firefox"
            ? classes.projectTitleDiffreBrowser
            : classes.projectTitle
        }
      >
        <Typography className={classes.projectMainTitle} variant="h4">
          {boards?.title}
        </Typography>
        <Box className={classes.pmsCommonAutoComplete}>
          <PmsCommonAutoComplete
            className={classes.commonAutoComplete}
            value={boards?.title}
            name="board"
            fullWidth
            style={{
              marginTop: "-27px",
              marginRight: "10px",
              width: "200px",
              display: "flex",
              alignItems: "center",
            }}
            options={projectData?.data && projectList}
            onChange={(event, newValue) => {
              handleRedirect(newValue);
            }}
            getOptionLabel={(option) => option.title}
            inputPlaceholder={boards?.title}
          />
        </Box>
      </Box>

      <Box className={classes.tabContainer}>
        <TabContext value={value}>
          <Box className={classes.hrTabAlign}>
            <TabList
              variant="scrollable"
              onChange={handleChange}
              className={classes.styledTabContainer}
            >
              {header.map((val, index) => (
                <StyledTab
                  className={classes.styledTab}
                  key={index}
                  label={
                    typeof val === "object" && val.icon ? (
                      <div style={{ display: "flex", alignItems: "center" }}>
                        {val.icon}
                        <span style={{ marginLeft: 8 }}>{val.label}</span>
                      </div>
                    ) : (
                      val
                    )
                  }
                  value={typeof val === "object" ? val.label : val}
                />
              ))}
            </TabList>
            <div className={classes.addBoardButton}>
              {getUserData?.data?.user?.is_admin ||
              getUserData?.data?.user?.is_super_role ||
              getUserData?.data?.user?.is_access_to_project ? (
                <Button
                  variant="outlined"
                  startIcon={<AddBoard />}
                  onClick={addBoardAction}
                >
                  Add Board
                </Button>
              ) : null}
            </div>
            <div className={classes.addEmployeeButton}>
              <Button
                style={{ marginLeft: "10px" }}
                variant="outlined"
                startIcon={<PersonAddIcon />}
                onClick={() => handleAddEmployee(project_id)}
              >
                Add Employee
              </Button>
            </div>
            <div className={classes.timeLogButton}>
              <Button
                variant="outlined"
                startIcon={<AccessTimeIcon />}
                onClick={handleOpenTimeLogDialog}
              >
                Time Logs
              </Button>
            </div>
            <div className={classes.pmsSearchTextField}>
              <SearchTextField
                className={classes.pmsSearchTextField}
                search={searchTasks}
                handleSearch={(event) => setSearchTasks(event.target.value)}
              />
            </div>
            <div className={classes.toggleContainer}>
              <CommonToolTip
                title={toggle ? "Show All tasks" : "Tasks Assigned to me"}
              >
                <Switch
                  className={classes.switch}
                  onChange={(event) => handleMyTasksToggle(event)}
                  checked={toggle}
                />
              </CommonToolTip>
            </div>
            <div className={classes.credentialNoteContainer}>
              {!getUserData?.data?.user?.is_admin && (
                <CommonToolTip title="Notes">
                  <IconButton
                    onClick={() => handleOpenNotes()}
                    variant="outlined"
                  >
                    <NotesIcon width={20} height={20} />
                  </IconButton>
                </CommonToolTip>
              )}
              <CommonToolTip title="Credentials">
                <IconButton
                  onClick={() => setOpenCredential(true)}
                  variant="outlined"
                >
                  <HttpsIcon width={20} height={20} />
                </IconButton>
              </CommonToolTip>
            </div>
          </Box>

          {page.map((component, index) => (
            <TabPanel
              key={index}
              value={header[index].label ? header[index].label : header[index]}
              className={
                browser === "Firefox"
                  ? classes.hrTabComponentDiffBrowser
                  : classes.hrTabComponent
              }
            >
              {component}
            </TabPanel>
          ))}

          <Dialog
            open={openTimeLogDialog}
            onClose={handleCloseTimeLogDialog}
            maxWidth="md"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 3,
                overflow: "hidden",
              },
            }}
          >
            <DialogTitle
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#f5f5f5",
                borderBottom: "1px solid #ddd",
                position: "sticky",
                top: 0,
                zIndex: 2,
              }}
            >
              <Typography variant="h6" fontWeight="bold">
                Time Logs
              </Typography>
              <Button
                variant="contained"
                size="small"
                disabled={!ProjectWiseTaskLogs?.data?.logs?.length}
                onClick={() => {
                  const logs = ProjectWiseTaskLogs?.data?.logs;
                  if (logs?.length) {
                    const exportRows = flattenProjectTaskLogsForExport(logs);
                    exportToExcel(
                      exportRows,
                      `Project_Task_Logs_${moment().format("YYYYMMDD_HHmmss")}`
                    );
                  } else {
                    console.warn("No task logs available for export");
                  }
                }}
              >
                Export
              </Button>
            </DialogTitle>

            <Box
              onClick={handleDateRangeClick}
              ref={(el) => (dateInputRage.current = el)}
              sx={{
                px: 3,
                py: 2,
                margin: "8px 24px",
                borderRadius: 2,
                backgroundColor: "#fff",
                border: "1px solid #eee",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                position: "sticky",
                top: 57,
                zIndex: 1,
                "&:hover": { backgroundColor: "#f9f9f9" },
              }}
            >
              <Typography>
                {state?.[0]?.startDate
                  ? `${moment(state[0].startDate).format(
                      "DD-MM-YY"
                    )} to ${moment(state[0].endDate).format("DD-MM-YY")}`
                  : "Select Date Range"}
              </Typography>
              <CalendarMonthIcon />
            </Box>

            <Popover
              anchorEl={calendarAnchorEl}
              open={Boolean(calendarAnchorEl)}
              onClose={handleCalendarClose}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              <Calendar
                value={selectedDateRange}
                onChange={handleCalendarChange}
                colorPrimary="rgb(var(--color-primary))"
                colorPrimaryLight="rgb(var(--color-primary-soft))"
                shouldHighlightWeekends
                maximumDate={{
                  year: new Date().getFullYear(),
                  month: new Date().getMonth() + 1,
                  day: new Date().getDate(),
                }}
              />
            </Popover>

         <DialogContent
  sx={{
    p: 3,
    pt: 2,
    maxHeight: "65vh",
    overflowY: "auto",
    backgroundColor: "#fdfdfd",
  }}
>
  {ProjectWiseTaskLogs?.data?.logs?.length ? (
    Object.entries(
      ProjectWiseTaskLogs.data.logs.reduce((acc, log) => {
        const date = log.date || log.projectStartTime?.split("T")[0];
        if (!acc[date]) acc[date] = [];
        acc[date].push(log);
        return acc;
      }, {})
    ).map(([date, logsOnDate]) => (
      <Box key={date} sx={{ mb: 4 }}>
        <Typography
          variant="subtitle1"
          fontWeight="bold"
          color="primary"
          sx={{
            mb: 2,
            borderBottom: "1px dashed #ddd",
            pb: 0.5,
            fontSize: "1rem",
            textTransform: "uppercase",
          }}
        >
          {moment(date).format("dddd, DD MMM YYYY")}
        </Typography>

        {Object.entries(
          logsOnDate.reduce((empMap, log) => {
            const empId = log.user?.id || log.employee?.id;
            if (!empMap[empId]) {
              empMap[empId] = {
                user: log.user || log.employee,
                tasks: [],
              };
            }
            empMap[empId].tasks.push(log);
            return empMap;
          }, {})
        ).map(([empId, empData]) => {
          const totalTimeSec = empData.tasks.reduce((acc, task) => {
            if (task.total_time_in_seconds) return acc + task.total_time_in_seconds;
            return acc;
          }, 0);
          const totalPunchTimeSec = empData.tasks.reduce((acc, task) => {
            if (task.time_logged) return acc + Math.floor(task.time_logged / 1000); 
            return acc;
          }, 0);
          return (
            <Box
              key={empId}
              sx={{
                mb: 3,
                p: 2.5,
                borderRadius: 3,
                background: "#fff",
                boxShadow: "0px 2px 8px rgba(0,0,0,0.05)",
                border: "1px solid #e0e0e0",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 1.5,
                }}
              >
                <Box sx={{width:"100%", display: "flex", alignItems: "center", gap: 1.2 }}>
                  <Avatar
                    src={empData?.user?.image_url || undefined}
                    alt={`${empData?.user?.first_name || "User"} ${empData?.user?.last_name || ""}`}
                    sx={{ width: 36, height: 36 }}
                  >
                    {empData?.user?.first_name?.[0] ?? "U"}
                  </Avatar>
                  <Box style={{width:"100%"}}>
                    <Typography fontWeight="600">
                      {empData?.user?.first_name || "User"} {empData?.user?.last_name || ""}
                    </Typography>
                    <Box 
                    style={{width:"100%",display:"flex",justifyContent:"space-between"}}
                    >
                    <Typography
                     variant="caption" color="text.secondary">
                      Total Time:{" "}
                      <strong style={{ color: "green" }}>
                        {totalPunchTimeSec > 0
                          ? moment.utc(totalPunchTimeSec * 1000).format("HH:mm:ss")
                          : ""}
                      </strong>

                    </Typography>
                    <Typography
                      onClick={() => handleOpenMergedNotes(empData, boards)}
                      sx={{
                        cursor: empDataHasNotes(empData) ? "pointer" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        color: empDataHasNotes(empData) ? "inherit" : "inherit",
                      }}
                    >
                      Project Summary{" "}
                      <NotesIcon
                        sx={{
                          ml: 1,
                          color: empDataHasNotes(empData) ? "inherit" : "inherit",
                        }}
                      />
                    </Typography>


                    </Box>
                  </Box>
                </Box>
                <Box>
                {/* {empData.tasks.map((task, i) => {
                  if (task?.time_logged) {
                    return (
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          pl: 3,
                          py: 0.7,
                          backgroundColor: "#f9f9f9",
                          borderRadius: 1,
                          mb: 0.8,
                        }}
                      >
                        <Typography 
                        style={{display:"flex",gap:"5px"}}
                        variant="caption" color="text.secondary" fontWeight={500} >
                          
                          Punch-in: <Typography 
                          style={{color:"rgb(var(--color-primary))"}}
                          fontWeight={500}
                          >
                              <strong style={{ color: "green" }}>
                                {totalPunchTimeSec > 0
                                  ? moment.utc(totalPunchTimeSec * 1000).format("HH:mm:ss")
                                  : "Currently working"}
                              </strong>
                            </Typography>

                        </Typography>
                      </Box>
                    );
                  }
                  return null; 
                })} */}
                </Box>
              </Box>

              {empData.tasks.map((task, i) => {
                const isTaskLog = !!task.task_id;
                const title = isTaskLog ? task.task_title : null;
                if (!title) return null;

                const duration = isTaskLog
                  ? task.formatted_total_time
                  : (() => {
                      const totalSeconds = Math.floor(task.time_logged / 1000); 
                      const hours = Math.floor(totalSeconds / 3600);
                      const minutes = Math.floor((totalSeconds % 3600) / 60);
                      const seconds = totalSeconds % 60;
                      return `${hours.toString().padStart(2, "0")}:${minutes
                        .toString()
                        .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
                    })();

                return (
                  <Box
                    key={`${task.task_id || task.id}-${i}`}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      pl: 3,
                      py: 0.7,
                      backgroundColor: "#f9f9f9",
                      borderRadius: 1,
                      mb: 0.8,
                    }}
                  >
                    <Typography variant="body2" fontWeight={500} sx={{ flex: 1 }}>
                      • {title}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {duration}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>
    ))
  ) : (
    <Box sx={{ textAlign: "center", mt: 5 }}>
      <Typography variant="body2" color="text.secondary">
        {ProjectWiseTaskLogs?.data
          ? "No logs available for the selected period"
          : "Loading time logs..."}
      </Typography>
    </Box>
  )}
</DialogContent>

          </Dialog>
        </TabContext>

        <CommonButton
          className={classes.ArchiveButton}
          startIcon={<ArchiveIcon />}
          variant="outlined"
          onClick={() => handleOpenArchivedDrawer(true)}
        >
          Archived Items
        </CommonButton>
      </Box>
      {boardData.popupStatus && (
        <ProjectBoardAddEditPopup
          openStatus={boardData.popupStatus}
          handleCloseAction={() => {
            handleCloseAction();
          }}
          actionType={boardData.actionType}
          editData={boardData.editRecord}
          type={boardData.type}
        />
      )}
      <ArchivedDrawer
        open={openArchivedDrawer}
        setOpen={(e) => handleOpenArchivedDrawer(e)}
        project_id={project_id}
        getUserData={getUserData}
        me_mode={me_mode}
        removeCard={removeCard}
        openArchiveCard={(e) => handleOpenArchivedDrawer(e)}
      />
      {openNotes && (
        <ProjectNotes
          display={openTimeLogDialog ? false : true}
          readOnly={!openTimeLogDialog ? readOnlyNotes : true}
          openStatus={openNotes}
          setIsreadOnly={(e) => setReadOnlyNotes(e)}
          handleCloseAction={() =>
            setOpenNotes({
              open: false,
              id: lastClickedId,
              notes: lastClickedNotes,
              title: lastProjectTitle,
            })
          }
        />
      )}
      {openCredential && (
        <CredentialsModal
          openStatus={openCredential}
          handleCloseAction={() => setOpenCredential(false)}
          project_id={project_id}
        />
      )}
      {openId && <ProjectCardModal />}
      {editRecordData.popupStatus && (
        <ProjectAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAddEmpAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
          type={editRecordData.type}
        />
      )}
    </>
  );
}

export default PmsCommonTab;
