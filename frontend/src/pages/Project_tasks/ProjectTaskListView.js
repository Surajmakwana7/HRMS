import React, { useEffect, useState } from "react";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
import {
  AI_getTasks,
  AI_addTask,
  AI_updateTask,
  AI_deleteTask,
  AI_undoArchivedTask
} from "APIs/projectTask";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import CommonToolTip from "components/common-component/Tooltip";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import { AI_getBoards, AI_addBoard ,AI_updateBoard, AI_deleteBoard, AI_getArchived } from "APIs/board";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import ProjectBoardAddEditPopup from "./ProjectBoardAddEditPopup";
import { AI_getProjectNames } from "APIs/project";
import { store } from "store";
import ConfirmDeleteBoard from "pages/Project/ConfirmDeleteBoard";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { AI_getPriority } from "APIs/projectPriority";
import { AI_addLabelRelations } from "APIs/projectLabelRelations";
import {
  Typography,
  IconButton,
  TableCell,
  Avatar,
  AvatarGroup,
  Chip,
  TableSortLabel,
  Button,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableContainer,
  Collapse,
  Box,
  Paper,
  Grid,
} from "@mui/material";
import Loadable from "components/Loadable";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { AI_getUserData } from "APIs/user";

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
  card__tags: {
    // marginTop: "2px",
    // marginBottom: "10px",
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: "5px",
    rowGap: "5px",
    flexWrap: "wrap",
    alignSelf: "flex-start",
    padding: "5px 1px",
  },
  empty_assignee: {
    padding: "16px 16px",
  },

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
  },
  childTable: {
    border: "1px solid #b8b8b8",
    marginTop: "30px",
    marginBottom: "30px",
    "& .MuiTableCell-root": {
      borderColor: "#b8b8b8",
      padding: "10px 12px",
      width: "25%",
    },
  },
  hrProfile: {
    width: 32,
    height: 32,
  },
  active: {
    backgroundColor: "blue",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  inActive: {
    backgroundColor: "red",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  avatarGroup: {
    "&>div": {
      width: "33px",
      height: "32px",
    },
  },
  title: {
    gap: "10px",
    width: "-webkit-fill-available",
    display: "flex",
    // position: "fixed",
    position: "relative",
    marginRight: "30px",
    paddingBottom: "18px",
    justifyContent: "space-between",
    marginTop: "-14px",
    '@media (max-height: 785px)': {
      marginTop:"20px",
},
  },
  // titleMainContainer: {
  //   display: "flex",
  //   flexDirection: "column",
  //   justifyContent: "space-between",
  // },
  btnContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    "&>div": {
      "&>div": {
        "&>div": {
          "&>div": {
            marginTop: "0px !important",
          },
        },
      },
    },
  },
  switch: {
    marginRight: "10px",
    "& .MuiSwitch-thumb": {
      backgroundImage: (props) => `url(${props.imageUrl})`,
      backgroundSize: "cover",
    },
    // '& .MuiSwitch-thumb': {
    //   backgroundColor:"rgb(var(--color-primary))"
    // },
    // '& .MuiSwitch-track': {
    //   backgroundColor: "#ff9200",
    // },
    "& .Mui-checked": {
      "& + .MuiSwitch-track": {
        backgroundColor: "grey",
      },
    },
  },
  collapseWrapper: {
    height: 'auto !important',
  },
  collapseWrapperInner: {
    height: 'auto !important',
  },
}));

const TaskRow = ({ data }) => {
  const classes = useStyle();
  const navigate = useNavigate();
  const { id, project_id } = data;

  const handleOpenDialog = () => {
    return navigate(`/projects/${project_id}/detail${id ? `/${id}` : ""}`);
  };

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

  const truncateText = (text, maxLength) => {
    if (text.length > maxLength) {
      return text.substring(0, maxLength) + "...";
    }
    return text;
  };

  const convertDesc = (desc) => {
    if (desc !== null && desc !== undefined) {
      if (typeof desc === "string") {
        try {
          const parsedDesc = JSON.parse(desc);
          if (parsedDesc.blocks) {
            return parsedDesc.blocks.map((block) => block.text).join(" ");
          } else {
            return desc;
          }
        } catch (error) {
          console.error("JSON parsing error:", error);
          return desc;
        }
      } else if (typeof desc === "object" && desc.blocks) {
        return desc.blocks.map((block) => block.text).join(" ");
      } else {
        return desc;
      }
    }
    return "";
  };

  // const removeCard = (boardId, cardId, user_id, project_id, index) => {
  //   AI_deleteTask.call({
  //     urlParams: { id: cardId },
  //     params: {
  //       board_id: boardId,
  //       project_id: project_id,
  //       user_id: user_id,
  //       index: index,
  //     },
  //   });
  // };

  return (
    <>
      <TableCell>
        <Typography
          variant="p"
          // onClick={() => handleOpenDialog()}
          className={classes.cursor}
        >
          {truncateText(data?.title, 45)}
        </Typography>
      </TableCell>

      <TableCell>
        <Typography variant="p">
          {" "}
          {data?.description && data?.description.length > 0
            ? truncateText(convertDesc(data?.description), 20)
            : "-"}
        </Typography>
      </TableCell>

      <TableCell>
        {data?.project_task_assignments &&
        data.project_task_assignments.length > 0 ? (
          <div className={classes.card__tags}>
            <AvatarGroup max={1} className={classes.avatarGroup}>
              {data.project_task_assignments.map((item, index) => {
                const avatarBgColor = getColorFromId(item?.employee_id);
                return (
                  <CommonToolTip key={index} title={item?.employee?.first_name}>
                    <Avatar
                      src={item?.employee?.image_url}
                      sx={{
                        bgcolor: avatarBgColor.bgColor,
                        color: avatarBgColor.textColor,
                        width: 32,
                        height: 32,
                      }}
                    >
                      {item?.employee?.first_name?.[0] ?? '-'}
                    </Avatar>
                  </CommonToolTip>
                );
              })}
            </AvatarGroup>
          </div>
        ) : (
          <div className={classes.empty_assignee}> - </div>
        )}
      </TableCell>
      

      <TableCell>
        {data?.task_priority && data?.task_priority.title ? (
          <div className={classes.card__tags}>
            <CommonToolTip title={data?.task_priority?.title}>
              <Chip
                className={classes.chip}
                label={data?.task_priority?.title}
                // color={"primary"}
                variant="contained"
                style={{
                  backgroundColor: data.task_priority.color,
                  color:
                    data.task_priority.color === "#8B0000" ||
                    data.task_priority.color === "#FF0000"
                      ? "white"
                      : "black",
                  fontSize: "15px",
                }}
              />
            </CommonToolTip>
          </div>
        ) : (
          <div className={classes.empty_assignee}> - </div>
        )}
      </TableCell>

      {/* {data?.project_board && data?.project_board.title ? (
        <div className={classes.card__tags}>
          <CommonToolTip title={data?.project_board.title}>
            <Chip
              className={classes.chip}
              label={data?.project_board.title}
              color={"primary"}
              variant="contained"
              style={{
                fontSize: "15px",
              }}
            />
          </CommonToolTip>
        </div>
      ) : (
        <div className={classes.empty_assignee}> - </div>
      )} */}
      <TableCell>
        <div>
          {/* <IconButton
          // onClick={() =>
          // setOpenAddOrEditCredentialModal({
          //   open: true,
          //   data: credential,
          //   is_read: true,
          //   is_edit: false,
          // })
          // }
          >
            <CommonToolTip title="View">
              <VisibilitySharpIcon
                style={{ cursor: "pointer" }}
                color="primary"
              />
            </CommonToolTip>
          </IconButton> */}

          <IconButton
            color="info"
            onClick={() => {
              handleOpenDialog(data.id);
            }}
          >
            <CommonToolTip title="Edit">
              <EditIcon
                style={{
                  cursor: "pointer",
                  height: "20px",
                  width: "20px",
                }}
              />
            </CommonToolTip>
          </IconButton>

          {/* <IconButton
          // onClick={() =>
          // setConfirmDeleteModal({
          //   open: true,
          //   id: credential.id,
          // })
          // }
          color="error"
        >
          <CommonToolTip title="Delete">
            <DeleteIcon
              style={{
                cursor: "pointer",
                height: "20px",
                width: "20px",
              }}
            />
          </CommonToolTip>
        </IconButton> */}
        </div>
      </TableCell>
    </>
  );
};

const ProjectTaskListView = ({ props }) => {

  const { project_id } = useParams();
  const projectData = useInstance(AI_getProjectNames);

  useStorePageName({ data: `Project Details` })

  let me_mode;
  me_mode = localStorage.getItem("project_me_mode");

  const getUserData = useInstance(AI_getUserData);
  const classes = useStyle({ imageUrl: getUserData?.data?.user?.image_url });
  const allBoardsReduxData = useInstance(AI_getBoards);
  const [expanded, setExpanded] = React.useState(null);

  const [expandedRows, setExpandedRows] = React.useState({});
  const [toggle, setToggle] = useState(null);
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("employee_id");
  // const [page, setPage] = React.useState(0);
  // const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [projectListForLocalStorage, setProjectListForLocalStorage] = useState(
    []
  );
  const [openStatusForBoard, setOpenStatusForBoard] = useState({
    open: false,
    id: null,
    taskCount: null,
  });
  const navigate = useNavigate();
  const [selectedBoardId, setSelectedBoardId] = useState(null);
  const [originalBoardTitles, setOriginalBoardTitles] = useState({});
  const [boardData, setBoardData] = React.useState({
    type: "data",
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
    board_id: null,
    editType: "",
  });
  const [isOpenArchivCard, setIsOpenArchivCard] = useState(false);

  const headCellBoard = [
    {
      label: "Board",
      isSortable: false,
      disablePadding: true,
    },
    // {
    //   label: "Description",
    //   isSortable: false,
    //   disablePadding: false,
    // },
  ];

  // const headCellTasks = [
  //   {
  //     label: "Task",
  //     isSortable: false,
  //     disablePadding: true,
  //   },
  //   {
  //     label: "Description",
  //     isSortable: false,
  //     disablePadding: false,
  //   },
  //   {
  //     label: "Assignee",
  //     isSortable: false,
  //     disablePadding: false,
  //     // type: "date",
  //   },
  //   {
  //     label: "Priority",
  //     isSortable: false,
  //     disablePadding: false,
  //     type: "chip",
  //   },
  //   {
  //     label: "Status",
  //     isSortable: false,
  //     disablePadding: false,
  //     type: "chip",
  //   },
  //   {
  //     label: "Actions",
  //     isSortable: false,
  //     disablePadding: false,
  //   },
  // ];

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
    if (pro?.user_only === true && getUserData?.data?.user?.id) {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          user_only: true,
        },
      });
    } else {
      if(getUserData?.data?.user?.id){
        AI_getBoards.call({
          params: {
            project_id: project_id,
            user_id: getUserData?.data?.user?.id,
          },
        });
      }
    }

    // AI_getTasks.call({
    //   params: {
    //     project_id: Number(project_id),
    //   },
    // });
  };

  const getArchived = () => {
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
      AI_getArchived.call({
        params: {
          is_archive: 1,
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          user_only: true,
        },
      });
    } else {
      AI_getArchived.call({
        params: {
          is_archive: 1,
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    }
  };

  React.useEffect(() => {
    if (allBoardsReduxData && allBoardsReduxData?.data?.board) {
      const initialExpandedState = allBoardsReduxData?.data?.board?.reduce(
        (acc, board) => {
          acc[board.id] = true;
          return acc;
        },
        {}
      );
      setExpandedRows(initialExpandedState);
    }
  }, [allBoardsReduxData]);

  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(data);
  };

  const handleChange = (e, id) => {
    setExpandedRows((prevExpandedRows) => ({
      ...prevExpandedRows,
      [id]: !prevExpandedRows[id],
    }));
  };

  // console.log("expandedRows", expandedRows);

  // const handleChangePage = (event, newPage) => {
  //   setPage(newPage);
  // };

  // for changing page size
  // const handleChangeRowsPerPage = (event) => {
  //   setRowsPerPage(parseInt(event.target.value, 10));
  //   setPage(0);
  // };

  const addTaskAction = (board_id) => {
    setBoardData({
      ...boardData,
      type: "data",
      actionType: "add",
      popupStatus: true,
      board_id,
      editType: "task",
    });
  };

  // const addBoardAction = (board_id) => {
  //   setBoardData({
  //     ...boardData,
  //     type: "data",
  //     actionType: "add",
  //     popupStatus: true,
  //     board_id,
  //     editType: "board",
  //   });
  // };

  const editBoardAction = (board) => {
    setBoardData({
      type: "data",
      actionType: "edit",
      popupStatus: true,
      board_id: board.id,
      editType: "board",
      editRecord: {
        title: board.title,
      },
    });
  };

  const storeOriginalBoardTitles = async () => {
    const boardTitle = await allBoardsReduxData?.data?.board.map((board) => ({
      id: board.id,
      title: board.title,
    }))
    setOriginalBoardTitles(boardTitle);
  };

  const handleCloseAction = () => {
    storeOriginalBoardTitles()
    setBoardData({
      ...boardData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const handleOpenConfirmDailog = async (board) => {
    storeOriginalBoardTitles()
    setOpenStatusForBoard({
      id: board.id,
      open: true,
      taskCount: board.project_tasks.length,
    });
  };

  const handleDeleteBoard = (status, taskPresent, board_id) => {
    if (status === true) {
      if (taskPresent === "no_tasks") {
        AI_deleteBoard.call({
          urlParams: {
            id: board_id,
          },
          params: {
            project_id: project_id,
            user_id: getUserData?.data?.user?.id,
          },
        });
        setOpenStatusForBoard((prevState) => ({
          ...prevState,
          taskCount: null,
          open: false,
        }));
      } else {
        if (selectedBoardId) {
          if (selectedBoardId === "archive") {
            AI_deleteBoard.call({
              urlParams: {
                id: board_id,
              },
              params: {
                project_id: project_id,
                user_id: getUserData?.data?.user?.id,
                is_archive: true,
              },
            });
          } else if (selectedBoardId) {
            AI_deleteBoard.call({
              urlParams: {
                id: board_id,
              },
              params: {
                project_id: project_id,
                user_id: getUserData?.data?.user?.id,
                new_board_id: selectedBoardId,
              },
            });
          }
          setOpenStatusForBoard((prevState) => ({
            ...prevState,
            taskCount: null,
            open: false,
          }));
        } else {
          return store.dispatch({
            type: SEND_NOTIFICATION,
            payload: {
              message: "Please Choose a Board to move the tasks",
              variant: "error",
            },
          });
        }
      }
    } else {
      setOpenStatusForBoard((prevState) => ({
        ...prevState,
        taskCount: null,
        open: false,
      }));
    }
  };

  useAIEventHandler(AI_updateBoard, {
    onSuccess: (res) => {
      getBoards();
    },
  });

  useAIEventHandler(AI_addBoard, {
    onSuccess: () => {
      getBoards();
    },
  });
  
  useAIEventHandler(AI_addLabelRelations, {
    onSuccess: () => {
      if (isOpenArchivCard) {
        getArchived()
      }else{
        getBoards();
      }
    },
  });
  
  useAIEventHandler(AI_undoArchivedTask, {
    onSuccess: (res) => {
      getBoards();
      getArchived()
    },
  });

  useAIEventHandler(AI_addTask, {
    onSuccess: (res) => {
      getBoards();
    },
  });

  useAIEventHandler(AI_deleteTask, {
    onSuccess: () => {
      if (isOpenArchivCard) {
        getArchived()
      }else{
        getBoards();
      }
    },
  });

  // const handleMyTasksToggle = (event) => {
  //   const newValue = event.target.checked;
  //   if (projectListForLocalStorage && projectListForLocalStorage.length > 0) {
  //     const temp = [...projectListForLocalStorage];
  //     const pro = temp.find((project) => {
  //       return project.id === Number(project_id);
  //     });
  //     if (pro) {
  //       pro.user_only = newValue;
  //       setToggle(newValue);
  //       const projectIndex = temp.findIndex(
  //         (project) => project.id === Number(project_id)
  //       );
  //       if (projectIndex !== -1) {
  //         temp[projectIndex] = pro;
  //       }
  //       localStorage.setItem("project_me_mode", JSON.stringify(temp));
  //     }
  //   }
  //   if (newValue === true) {
  //     AI_getBoards.call({
  //       params: {
  //         project_id: project_id,
  //         user_id: getUserData?.data?.user?.id,
  //         user_only: newValue,
  //       },
  //     });
  //   } else {
  //     AI_getBoards.call({
  //       params: {
  //         project_id: project_id,
  //         user_id: getUserData?.data?.user?.id,
  //       },
  //     });
  //   }
  // };

  // const handleRedirect = (val) => {
  //   if (val !== null && val !== undefined && val !== "") {
  //     navigate(`/projects/${val.id}/detail`);
  //     let parsed_me_mode = JSON.parse(me_mode);
  //     let pro;
  //     if (parsed_me_mode !== null) {
  //       if (parsed_me_mode && parsed_me_mode.length > 0) {
  //         pro = parsed_me_mode.find((project) => {
  //           return project.id === Number(val.id);
  //         });
  //       }
  //     }
  //     if (pro?.user_only === true) {
  //       AI_getBoards.call({
  //         params: {
  //           project_id: val.id,
  //           user_id: getUserData?.data?.user?.id,
  //           user_only: true,
  //         },
  //       });
  //     } else {
  //       AI_getBoards.call({
  //         params: {
  //           project_id: val.id,
  //           user_id: getUserData?.data?.user?.id,
  //         },
  //       });
  //     }
  //     // AI_getBoards.call({
  //     //   params: {
  //     //     project_id: val.id,
  //     //     user_id: getUserData?.data?.user?.id,
  //     //   },
  //     // });
  //   } else return;
  // };

  useEffect(() => {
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
      setProjectListForLocalStorage(dataForMeMode);
    }
  }, [projectData]);

  useEffect(() => {
    let parsed_me_mode = JSON.parse(me_mode);
    if (parsed_me_mode !== null) {
      let pro;
      if (parsed_me_mode && parsed_me_mode.length > 0) {
        pro = parsed_me_mode.find((project) => {
          return project.id === Number(project_id);
        });
      }
      if (pro) {
        setToggle(pro?.user_only);
      }
    }
  }, [project_id, toggle]);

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

  return (
    <>
      <div className={classes.title}>
        {/* <div></div> */}
        {/* <Typography variant="h4"> {projectTitle} </Typography> */}
        <div className={classes.btnContainer}>
          {/* <div className={classes.toggleContainer}>
            <CommonToolTip
              title={toggle ? "Show All tasks" : "Tasks Assigned to me"}
            >
              <Switch
                className={classes.switch}
                onChange={(event) => handleMyTasksToggle(event)}
                checked={toggle}
              />
            </CommonToolTip>
          </div> */}
          {/* {projectData?.data && <CommonAutocomplete
            // value={projectTitle}
            name="parent"
            fullWidth
            style={{
              marginTop: "4px",
              marginRight: "10px",
              width: "200px",
            }}
            options={projectData?.data && projectList}
            onChange={(event, newValue) => {
              handleRedirect(newValue);
            }}
            getOptionLabel={(option) => option.title}
            inputPlaceholder="Select Project"
          /> } */}
          {/* {getUserData?.data?.user?.is_admin ||
          getUserData?.data?.user?.is_super_role ||
          getUserData?.data?.user?.is_access_to_project ||
          getUserData?.data?.user?.id === 84 ||
          getUserData?.data?.user?.id === 56 ? (
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={addBoardAction}
            >
              Add Board
            </Button>
          ) : null} */}
          {/* <Button
              style={{
                marginLeft: "10px",
              }}
                variant="outlined"
                startIcon={<ArchiveOutlinedIcon />}
                onClick={() =>setOpenArchivedDrawer(true)}
              >
                Archived items
              </Button> */}
        </div>
      </div>
      <Box sx={{ width: "98%" }}>
        <Paper sx={{ width: "100%", mb: 2 }}>
          <TableHead
            sx={{
              display: "flex",
            }}
          >
            <TableRow
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                width: "100%",
              }}
            >
              {headCellBoard.map((headCell) => (
                <TableCell
                  sx={{
                    paddingLeft: "20px",
                  }}
                  key={headCell.id}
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
              <TableCell
                sx={{ textAlign: "right", paddingRight: "50px" }}
              ></TableCell>
            </TableRow>
          </TableHead>
          {/* <TableContainer sx={{ maxHeight: "calc(100vh - 230px)" }}> */}
          <TableContainer sx={{ maxHeight: "calc(100vh - 325px)" }}>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
              <TableBody>
                {/* {loading ? (
              <Grid>
                <Typography variant="h6" className={classes.loading}>
                  Fetching data...
                </Typography>
              </Grid>
            ) : ( */}
                {allBoardsReduxData?.data?.board?.map((board) => (
                  <React.Fragment key={board.id}>
                    <TableRow sx={{ marginTop: "10px" }}>
                      <TableCell>
                        <Grid style={{ display: "flex" }}>
                          <span
                            style={{
                              marginLeft: "10px",
                              marginTop: "5px",
                              fontSize: "1.2rem",
                            }}
                          >
                            {board.title}
                          </span>
                        </Grid>
                      </TableCell>
                      {/* <TableCell>
                      <Grid style={{ display: "flex" }}>
                        <span style={{ marginLeft: "10px", marginTop: "5px" }}>
                          {board.description}
                        </span>
                      </Grid>
                    </TableCell> */}
                      <TableCell sx={{ textAlign: "right" }}>
                        {
                          <>
                            <CommonToolTip title="Edit">
                              {
                                  !getUserData?.data?.user?.is_admin ||
                                  !getUserData?.data?.user?.is_super_role ||
                                  !getUserData?.data?.user?.is_access_to_project ? "" : 
                              <IconButton
                                onClick={() => editBoardAction(board)}
                                color="info"
                              >
                                <EditIcon
                                  height={18}
                                  width={18}
                                  color="primary"
                                />
                              </IconButton>
                              }
                            </CommonToolTip>
                            <CommonToolTip title="Delete">
                              {
                                 !getUserData?.data?.user?.is_admin ||
                                 !getUserData?.data?.user?.is_super_role ||
                                 !getUserData?.data?.user?.is_access_to_project  ? "" : (

                              <IconButton
                              disabled = {
                                !getUserData?.data?.user?.is_admin ||
                                !getUserData?.data?.user?.is_super_role ||
                                !getUserData?.data?.user?.is_access_to_project 
                              }
                                onClick={() => handleOpenConfirmDailog(board)}
                                color="error"
                              >
                                <DeleteIcon
                                  height={18}
                                  width={18}
                                  htmlcolor="red"
                                />
                              </IconButton>
                                 )
                              }
                            </CommonToolTip>
                          </>
                        }
                        <CommonToolTip
                          title={
                            expanded === board.id ? "Show Less" : "Show More"
                          }
                        >
                          <IconButton
                            onClick={(e) => handleChange(e, board.id)}
                          >
                            {expandedRows[board.id] ? (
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
                          in={expandedRows[board.id]}
                          timeout="auto"
                          unmountOnExit
                          classes={{
                            wrapper: classes.collapseWrapper,
                            wrapperInner: classes.collapseWrapperInner,
                          }}
                        >
                          <Box sx={{ marginTop: 3 }}>
                            <Grid sx={{ textAlign: "right" }}>
                              <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={() => addTaskAction(board.id)}
                              >
                                Add Task
                              </Button>
                            </Grid>
                            <TableContainer>
                              <Table className={classes.childTable}>
                                <TableHead sx={{ backgroundColor: "#E6E6E6" }}>
                                  <TableRow>
                                    <TableCell>Task</TableCell>
                                    <TableCell>Description</TableCell>
                                    <TableCell>Assignee</TableCell>
                                    <TableCell>Priority</TableCell>
                                    <TableCell>Actions</TableCell>
                                    {/* {(project.employee_id ===
                                    user.employee_id ||
                                    user.is_admin) && (
                                    <TableCell
                                      sx={{
                                        textAlign: "right",
                                        paddingRight: "30px !important",
                                      }}
                                    >
                                      Action
                                    </TableCell>
                                  )} */}
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {board.project_tasks?.map((task) => (
                                    <TableRow
                                      key={task.id}
                                      sx={{ border: "1px solid #b8b8b8" }}
                                    >
                                      <TaskRow key={task.id} data={task} boardTitle={board.title}/>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                              {board?.projectemployees?.length === 0 && (
                                <NoDataFound />
                              )}
                            </TableContainer>
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>

            {boardData.popupStatus && (
              <ProjectBoardAddEditPopup
                openStatus={boardData.popupStatus}
                handleCloseAction={() => {
                  handleCloseAction();
                }}
                actionType={boardData.actionType}
                editData={boardData.editRecord}
                type={boardData.type}
                board_id={boardData.board_id}
                editType={boardData.editType}
                boardTitle={boardData.editRecord.title}
                // getBoards={getBoards}
              />
            )}
            {openStatusForBoard.open && (
              <ConfirmDeleteBoard
                openStatus={openStatusForBoard.open}
                confirmAction={(status, taskPresent) => {
                  handleDeleteBoard(status, taskPresent, openStatusForBoard.id);
                }}
                confirmText={`Are you sure you want to delete this board?`}
                BoardTitles={originalBoardTitles && originalBoardTitles}
                board_id={openStatusForBoard.id}
                selectedBoardId={selectedBoardId}
                setSelectedBoardId={setSelectedBoardId}
                taskCount={openStatusForBoard.taskCount}
              />
            )}

            {/* {!loading && projectDetails?.length === 0 && <NoDataFound />} */}
          </TableContainer>
          {/* <TablePagination
          // sx={{ marginTop: loading ? 5 : 0 }}
          rowsPerPageOptions={[10, 20, 50, 100]}
          component="div"
          // count={count === undefined ? 0 : count}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        /> */}
        </Paper>
      </Box>
    </>
  );
};

export default ProjectTaskListView;
