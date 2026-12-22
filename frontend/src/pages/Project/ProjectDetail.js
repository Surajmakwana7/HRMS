import Board from "components/Kanban/Board/Board";
import React, { useEffect, useState } from "react";
import { DragDropContext, Droppable } from "react-beautiful-dnd";
import { useNavigate } from "react-router-dom";
import Box from '@mui/material/Box';
import { Typography } from '@mui/material';
import ProjectBoardAddEditPopup from "pages/Project_tasks/ProjectBoardAddEditPopup";
import { makeStyles } from "../../../node_modules/@mui/styles/index";
import { AI_getBoards, AI_updateBoard, AI_deleteBoard, AI_getArchived } from "APIs/board";
import { AI_updateLabel, AI_addLabel } from "APIs/ProjectLabel";
import {
  useAIEventHandler,
  useInstance,
} from "../../../node_modules/easy-redux-http-call/dist/index";
import { useParams } from "../../../node_modules/react-router-dom/dist/index";
import { AI_getUserData } from "APIs/user";
import {
  AI_getTasks,
  AI_addTask,
  AI_deleteTask,
  AI_updateTask,
  AI_undoArchivedTask
} from "APIs/projectTask";
import { useStorePageName } from "utils/CustomHook";
import {  AI_addLabelRelations } from "APIs/projectLabelRelations";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { AI_getProjectNames } from "APIs/project";
import { AI_getPriority } from "APIs/projectPriority";
import { AI_employeeWithName, AI_getEmployeeByProjectList, AI_getEmployeeList } from "APIs/employee";
import { useSelector } from "react-redux";
const useStyle = makeStyles(() => ({
  app_boards: {
    paddingright:"480px",
    marginTop:"10px",
    gap: "20px",
    position:"absolute",
    top:"-100px",
    // right:"10px",
    "&>div": {
      display: "flex",
      gap: "20px",
    },
  },
  hrDialog: {
    maxWidth: "50%",
    margin: "auto",
    position: "relative",
    // zIndex: 1,
  },
  hrDialogAction: {
    justifyContent: "center",
  },
  confetti: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 13001,
  },
  addBtn: {
    textAlign: "right",
    position: "relative",
    // position: "absolute",
    padding: "10px",
    overflowX: "visible",
    marginTop: "95px",
    alignItems: "center",
  },
  title: {
    gap: "10px",
    width: "-webkit-fill-available",
    display: "flex",
    position: "fixed",
    // position: "relative",
    marginRight: "30px",
    paddingBottom: "10px",
    justifyContent: "space-between",
    marginTop: "50px"
  },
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
      backgroundImage: (props) => `url(${props?.imageUrl})`,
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
 loader: {
    width: "350px",
    height: "180px",
    borderRadius: "10px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-evenly",
    padding: "30px",
    fontFamily: "'Roboto', sans-serif",
  },
  loading: {
    marginTop:"5px",
    width: "100%",
    height: "8px",
    background: "lightgrey",
    borderRadius: "10px",
    position: "relative",
    overflow: "hidden",
    "&::after": {
      content: '""',
      position: "absolute",
      top: 0,
      left: 0,
      width: "50%",
      height: "10px",
      background: "rgb(var(--color-primary))",
      borderRadius: "10px",
      zIndex: 1,
      animation: "$loading 0.6s alternate infinite",
    },
  },
  label: {
    width:"max-content",
    display:"flex",
    // gap:"5px",
    lineHeight:"0px",
    flexDirection:"column",
    alignItems:"center",
    fontSize: "18px",
    fontFamily: "'Roboto', sans-serif",
  },
  "@keyframes bit": {
    from: { opacity: 0.3 },
    to: { opacity: 1 },
  },
  "@keyframes loading": {
    "0%": { left: "-25%" },
    "100%": { left: "70%" },
  },
}));

export default function ProjectDetail(params) {
  const { project_id } = useParams();
  // const classes = useStyle();
  const [data, setData] = React.useState([]);
  const [boards, setBoards] = React.useState([]);
  const [boardData, setBoardData] = React.useState({
    type: "data",
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  
  const projectData = useInstance(AI_getProjectNames);

  useStorePageName({ data: `Project Details` })

  const allBoardsReduxData = useInstance(AI_getBoards);
  const getUserData = useInstance(AI_getUserData);
  const classes = useStyle({ imageUrl: getUserData?.data?.user?.image_url });
  const UpdatedBoardData = useInstance(AI_updateBoard);
  const [originalBoardTitles, setOriginalBoardTitles] = useState([]);
  const [toggle, setToggle] = useState(null);
  const [projectList, setProjectList] = useState([]);
  const [changeBoard,setChanegeBoard] = useState(false);
  const [projectListForLocalStorage, setProjectListForLocalStorage] = useState(
    []
  );
  const isOpenArchivCard = useSelector((state) => state.menu.openArchivedModule);
  const navigate = useNavigate();

 let me_mode = localStorage.getItem("project_me_mode");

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
      // if (pro?.user_only === true) {
      //   AI_getTasks.call({
      //     params: {
      //       project_id,
      //       user_id : getUserData?.data?.user?.id
      //     },
      //   });
      // }
    }
  }, [project_id, toggle]);
  // Get project boards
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
          q: ""
        },
      });
    } else {
      AI_getBoards.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          q: ""
          ,
        },
      });
    }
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


const storeOriginalBoardTitles = async () => {
  const boardTitle = (allBoardsReduxData?.data?.board || []).map((board) => ({
    id: board.id,
    title: board.title,
  }));
  setOriginalBoardTitles(boardTitle);
};

useAIEventHandler(AI_getBoards, {
  onSuccess: () => {
    setBoards(allBoardsReduxData?.data?.board);
    storeOriginalBoardTitles();
  },
});
  
  useEffect(()=>{
    setChanegeBoard(false);
  })

  useAIEventHandler(AI_updateLabel, {
    onSuccess: () => {
      if (isOpenArchivCard) {
        getArchived()
      }else{
        getBoards();
      }
    },
  });

  useAIEventHandler(AI_addLabel, {
    onSuccess: () => {
      if (isOpenArchivCard) {
        getArchived()
      }else{
        getBoards();
      }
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
      if (isOpenArchivCard) {
        getArchived()
      }
    },
  });

  // console.log("BOARDS",allBoardsReduxData);

  // useEffect(() => {
  //   if(!apiCalled){
  //     getBoards()

  //     console.log(allBoardsReduxData);

  //     // if (allBoardsReduxData?.event == "success") {
  //       setBoards(allBoardsReduxData?.data?.board);
  //     // }

  //     setApiCalled(true)
  //   }

  // }, []);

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
      setProjectList(tempdata);
      setProjectListForLocalStorage(dataForMeMode);
    }
  }, [projectData]);

  // React.useEffect(() => {
  //   const board = [
  //     {
  //       title: "Board first",
  //       description: "",
  //       tags: [],
  //       task: [],
  //       card: [],
  //       index: 0,
  //     },
  //     {
  //       title: "Board last",
  //       description: "",
  //       tags: [],
  //       task: [],
  //       card: [],
  //       index: 1,
  //     },
  //   ];

  //   setData(board);
  // }, []);

  const addBoard = (boardData) => {
    handleCloseAction();
    const tempData = [...data];

    let insertIndex = tempData.length - 1;
    // Update index of last board by adding 1
    tempData[tempData.length - 1].index++;

    // Insert the new board at the calculated position
    tempData.splice(insertIndex, 0, {
      title: boardData.title,
      description: boardData.description,
      tags: [],
      task: [],
      card: [],
      index: insertIndex,
    });

    setData(tempData);
  };

  useAIEventHandler(AI_updateTask, {
    onSuccess: () => {
      if (isOpenArchivCard) {
        getArchived()
      }else{
        // commented un-neccessary board api call! 
        // getBoards();
      }
    },
  });

  const dragCardInBoard = (source, destination, draggableId) => {
    let tempData = [...boards];

    let destinationBoardIdx;
    let destinationBoard;
    if (destination) {
      destinationBoardIdx = tempData.findIndex(
        (item) => item.id.toString() === destination.droppableId
      );

      destinationBoard = tempData.find(
        (item) => item.id.toString() === destination.droppableId
      );
    }

    const sourceBoardIdx = tempData.findIndex(
      (item) => item.id.toString() === source.droppableId
    );

    if (destinationBoard && destinationBoard?.project_tasks?.length === 0) {
      if (toggle) {
        AI_updateTask.call({
          urlParams: { id: Number(draggableId.trim()) },
          params: {
            new_index: destination?.index + 1,
            new_board_id: destinationBoard?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: project_id,
            user_only: true,
          },
        });
      } else {
        AI_updateTask.call({
          urlParams: { id: Number(draggableId.trim()) },
          params: {
            new_index: destination?.index + 1,
            new_board_id: destinationBoard?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: project_id,
          },
        });
      }
    } else {
      if (toggle) {
        AI_updateTask.call({
          urlParams: { id: Number(draggableId.trim()) },
          params: {
            new_index: destination?.index + 1,
            new_board_id: destinationBoard?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: project_id,
            user_only: true,
          },
        });
      } else {
        AI_updateTask.call({
          urlParams: { id: Number(draggableId.trim()) },
          params: {
            new_index: destination?.index + 1,
            new_board_id: destinationBoard?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: project_id,
          },
        });
      }
    }
    // tempData[destinationBoardIdx].project_tasks.splice(
    //   destination.index,
    //   0,
    //   tempData[sourceBoardIdx].project_tasks[source.index]
    // );
    // tempData[sourceBoardIdx].project_tasks.splice(source.index, 1);

    // return tempData;
  };

  // new_index :
  // new_board_id : destination

//  const onDragUpdate = (result) => {
//   const { source, destination, draggableId } = result;
//   let newDraggableId = null;
//   if (draggableId.startsWith("card")) {
//     newDraggableId = draggableId.replace("card-", " ");
//   } else {
//     newDraggableId = draggableId.replace("board-", " ");
//   }

//   if (!destination) return;

//   setBoards((prevBoards) => {
//     const updatedBoards = [...prevBoards.map((board) => ({ ...board, project_tasks: [...board.project_tasks] }))];

//     if (destination.droppableId === "board") {
//       const sourceIndex = source.index;
//       const destinationIndex = destination.index;

//       const draggedBoard = updatedBoards.find(
//         (board) => board.id === parseInt(newDraggableId)
//       );

//       draggedBoard.index = destinationIndex;

//       updatedBoards.forEach((board) => {
//         if (board.id !== draggedBoard.id) {
//           if (sourceIndex < destinationIndex) {
//             if (board.index > sourceIndex && board.index <= destinationIndex) {
//               board.index--;
//             }
//           } else {
//             if (board.index < sourceIndex && board.index >= destinationIndex) {
//               board.index++;
//             }
//           }
//         }
//       });

//       updatedBoards.sort((a, b) => a.index - b.index);
//       return updatedBoards;
//     } else {
//       const sourceBoard = updatedBoards.find(
//         (item) => item.id.toString() === source.droppableId
//       );
//       const destinationBoard = updatedBoards.find(
//         (item) => item.id.toString() === destination.droppableId
//       );

//       const draggedTask = sourceBoard.project_tasks.find(
//         (task) => task.id === parseInt(newDraggableId)
//       );

//       if (sourceBoard.id === destinationBoard.id) {
//         const sourceIndex = source.index;
//         const destinationIndex = destination.index;

//         draggedTask.index = destinationIndex;

//         sourceBoard.project_tasks.forEach((task) => {
//           if (task.id !== draggedTask.id) {
//             if (sourceIndex < destinationIndex) {
//               if (task.index > sourceIndex && task.index <= destinationIndex) {
//                 task.index--;
//               }
//             } else {
//               if (task.index < sourceIndex && task.index >= destinationIndex) {
//                 task.index++;
//               }
//             }
//           }
//         });

//         sourceBoard.project_tasks.sort((a, b) => a.index - b.index);
//       } else {
//         const draggedTaskIndex = draggedTask.index;

//         // Remove from source
//         sourceBoard.project_tasks = sourceBoard.project_tasks.filter(
//           (task) => task.id !== draggedTask.id
//         );

//         sourceBoard.project_tasks.forEach((task) => {
//           if (task.index > draggedTaskIndex) {
//             task.index--;
//           }
//         });

//         // Add to destination
//         destinationBoard.project_tasks.splice(destination.index, 0, draggedTask);

//         destinationBoard.project_tasks.forEach((task, idx) => {
//           task.index = idx;
//         });
//       }

//       return updatedBoards;
//     }
//   });
// };

const onDragUpdate = (result) => {
  const { source, destination, draggableId } = result;
  let newDraggableId = null;
  if (draggableId.startsWith("card")) {
    newDraggableId = draggableId.replace("card-", " ");
  } else {
    newDraggableId = draggableId.replace("board-", " ");
  }

  if (destination?.droppableId === "board") {
    if (!destination) {
      return;
    }
    const sourceIndex = source.index;
    const destinationIndex = destination.index;

    const updatedBoards = [...boards];

    const draggedBoard = updatedBoards.find(
      (board) => board.id === parseInt(newDraggableId)
    );

    draggedBoard.index = destinationIndex;

    // Reorder the other boards
    updatedBoards.forEach((board) => {
      if (board.id !== draggedBoard.id) {
        if (sourceIndex < destinationIndex) {
          if (board.index > sourceIndex && board.index <= destinationIndex) {
            board.index--;
          }
        } else {
          if (board.index < sourceIndex && board.index >= destinationIndex) {
            board.index++;
          }
        }
      }
    });
    updatedBoards.sort((a, b) => a.index - b.index);
    setBoards(updatedBoards);
  } else {
    // Handling DND Tasks

    let tempData = [...boards];

    let destinationBoard;

    if (destination) {
      destinationBoard = tempData.find(
        (item) => item.id.toString() === destination.droppableId
      );
    }

    let sourceBoard;

    if (source) {
      sourceBoard = tempData.find(
        (item) => item.id.toString() === source.droppableId
      );
    }

    // If the task is dragged in Same Board
    if (sourceBoard?.id === destinationBoard?.id) {
      const sourceIndex = source.index;
      const destinationIndex = destination.index;

      const updatedBoards = [...boards];

      const Board = updatedBoards.find(
        (Task) => Task.id === parseInt(destination.droppableId)
      );

      let updatedTasks = [...Board?.project_tasks];

      // console.log(" Board Id --- > droppableId", destination.droppableId);
      // console.log(" Task Id --- > draggableID", draggableId);

      const drraggedTask = updatedTasks.find(
        (Task) => Task.id === parseInt(newDraggableId)
      );

      drraggedTask.index = destinationIndex;

      // Reorder the other tasks
      updatedTasks.forEach((task) => {
        if (task.id !== drraggedTask.id) {
          if (sourceIndex < destinationIndex) {
            if (task.index > sourceIndex && task.index <= destinationIndex) {
              task.index--;
            }
          } else {
            if (task.index < sourceIndex && task.index >= destinationIndex) {
              task.index++;
            }
          }
        }
      });

      updatedTasks.sort((a, b) => a.index - b.index);

      const updatedBoard = { ...Board };
      updatedBoard.project_tasks = updatedTasks;
      const boardArrayIdx = updatedBoards.findIndex((b) => b.id === updatedBoard.id);
      if (boardArrayIdx !== -1) updatedBoards[boardArrayIdx] = updatedBoard;

      setBoards(updatedBoards);
    } else {
      // dragCardInBoard(source, destination, draggableId);
      const updatedBoards = [...boards];

      // Find the dragged task in the source board
      const draggedTask = sourceBoard.project_tasks.find(
        (task) => task.id === parseInt(newDraggableId)
      );

      const draggedTaskIndex = draggedTask?.index;

      // console.log("draggedTaskIndex", draggedTask.index);
      // console.log("draggableId",draggableId);

      // Remove the task from the source board using source.index (visual 0-based position)
      const updatedSourceTasks = [...sourceBoard.project_tasks];
      updatedSourceTasks.splice(source.index, 1);

      if (destination) {
        // Insert the task into the destination board at destination.index (visual 0-based)
        const updatedDestinationTasks = [...destinationBoard?.project_tasks];
        updatedDestinationTasks.splice(destination.index, 0, draggedTask);

        draggedTask.index = destination.index;

        // Update project_tasks arrays of source and destination boards
        const updatedSourceBoard = {
          ...sourceBoard,
          project_tasks: updatedSourceTasks,
        };

        updatedDestinationTasks.sort((a, b) => a.index - b.index);

        const updatedDestinationBoard = {
          ...destinationBoard,
          project_tasks: updatedDestinationTasks,
        };

        // Use findIndex to avoid off-by-one errors from board.index vs array position
        const srcArrayIdx = updatedBoards.findIndex((b) => b.id === sourceBoard.id);
        const dstArrayIdx = updatedBoards.findIndex((b) => b.id === destinationBoard.id);
        if (srcArrayIdx !== -1) updatedBoards[srcArrayIdx] = updatedSourceBoard;
        if (dstArrayIdx !== -1) updatedBoards[dstArrayIdx] = updatedDestinationBoard;

        // Set the state with the updated boards
        setBoards(updatedBoards);
      }
    }
  }
};

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    let newDraggableId = null;
    if (draggableId.startsWith("card")) {
      newDraggableId = draggableId.replace("card-", " ");
    } else {
      newDraggableId = draggableId.replace("board-", " ");
    }
    if (!destination) {
      // If there is no destination (dropped outside a valid target), exit early
      return;
    }

    // Apply final drop position to state immediately so the card stays in place.
    // onDragUpdate handles live visual feedback during hover but may be stale by drop time.
    if (destination.droppableId !== "board") {
      const taskId = parseInt(newDraggableId);
      const isSamePosition =
        Number(source.droppableId) === Number(destination.droppableId) &&
        source.index === destination.index;

      if (!isSamePosition) {
        setBoards((prevBoards) => {
          const updated = prevBoards.map((b) => ({
            ...b,
            project_tasks: [...b.project_tasks],
          }));
          const srcBoard = updated.find((b) => b.id.toString() === source.droppableId);
          const dstBoard = updated.find((b) => b.id.toString() === destination.droppableId);
          if (!srcBoard || !dstBoard) return prevBoards;

          // Find task by id in source — more reliable than source.index after onDragUpdate mutations
          const taskIdx = srcBoard.project_tasks.findIndex((t) => t.id === taskId);
          // Fallback to source.index if task already moved to destination by onDragUpdate
          const taskInDst = dstBoard.project_tasks.findIndex((t) => t.id === taskId);

          if (taskIdx !== -1) {
            const [movedTask] = srcBoard.project_tasks.splice(taskIdx, 1);
            dstBoard.project_tasks.splice(destination.index, 0, {
              ...movedTask,
              board_id: dstBoard.id,
            });
          } else if (taskInDst !== -1 && srcBoard.id !== dstBoard.id) {
            // onDragUpdate already moved it; reposition within destination
            const [movedTask] = dstBoard.project_tasks.splice(taskInDst, 1);
            dstBoard.project_tasks.splice(destination.index, 0, movedTask);
          }

          return updated;
        });
      }
    }

    setTimeout(async () => {
      if (destination.droppableId) {
        if (destination.droppableId === "board") {
          if (source.index === destination.index) {
            // "Same Index" When Board Was not moved
            return;
          }
          try {
            if (toggle) {
              await AI_updateBoard.call({
                urlParams: {
                  id: Number(newDraggableId),
                },
                params: {
                  project_id: Number(project_id),
                  new_board_index: destination.index,
                  user_id: getUserData?.data?.user?.id,
                  user_only:true
                },
              });
            } else {
              await AI_updateBoard.call({
                urlParams: {
                  id: Number(newDraggableId),
                },
                params: {
                  project_id: Number(project_id),
                  new_board_index: destination.index,
                  user_id: getUserData?.data?.user?.id,
                },
              });
            }
          } catch (error) {
            console.error("Failed to update board order:", error);
          }
        } else {
          if (
            Number(source.droppableId) === Number(destination.droppableId) &&
            source.index === destination.index
          ) {
            // "Same Board Same Index" When task Was not moved
            return;
          }
            dragCardInBoard(source, destination, newDraggableId);
        }
      }
    }, 0);
  };

  const setTitle = (title, bid) => {
    const index = boards.findIndex((item) => item.id === bid);
    const tempData = [...boards];
    tempData[index].title = title;
    setBoards(tempData);
  };

  useAIEventHandler(AI_addTask, {
    onSuccess: (res) => {
      const newTask = res?.data?.task;
      if (!newTask) { getBoards(); return; }
      // Optimistically prepend new task to the correct board — avoids full reload
      setBoards((prev) =>
        prev.map((board) => {
          if (board.id !== newTask.board_id) return board;
          const shifted = board.project_tasks.map((t) => ({ ...t, index: t.index + 1 }));
          return {
            ...board,
            project_tasks: [
              {
                ...newTask,
                task_priority: { id: 2, title: "Medium", color: "#FFD873" },
                task_label_relations: [],
                project_task_comments: [],
                project_task_assignments: [],
                task_files_url: [],
              },
              ...shifted,
            ],
          };
        })
      );
    },
  });

  useAIEventHandler(AI_updateBoard, {
    onSuccess: (res) => {
      // getBoards();
      setBoards(UpdatedBoardData?.data?.board);
    },
  });

  const addTask = (title, bid) => {
    const body = {
      title: title,
      description: null,
      user_id: getUserData?.data?.user?.id,
      project_id: project_id,
      board_id: bid,
      task_priority_id: 2,
    };
    // It should contain atleast One letter
    const isValidTitle = title.trim().length > 0 && /[a-zA-Z]/.test(title);
    if (isValidTitle) {
      AI_addTask.call({
        params: body,
      });
    } else {
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "Please Enter a Valid Title",
          variant: "error",
        },
      });
    }

    // const index = boards.findIndex((item) => item.id === bid);
    // const tempData = [...boards];
    // console.log("tempdata,", tempData, index, tempData[index]);

    // tempData[index].project_tasks.push({
    //   title: title,
    //   description: "",
    //   index: 1,
    //   tags: [],
    //   task: [],
    // });
    // setBoards(tempData);
  };

  useAIEventHandler(AI_deleteTask, {
    onSuccess: () => {
      // Boards state already updated optimistically in removeCard
      if (isOpenArchivCard) {
        getArchived();
      }
    },
  });

  const removeCard = (boardId, cardId, user_id, project_id, index) => {
    // Optimistically remove the card before the API responds
    setBoards((prev) =>
      prev.map((board) => {
        if (board.id !== boardId) return board;
        return {
          ...board,
          project_tasks: board.project_tasks.filter((t) => t.id !== cardId),
        };
      })
    );
    AI_deleteTask.call({
      urlParams: { id: cardId },
      params: {
        board_id: boardId,
        project_id: project_id,
        user_id: user_id,
        index: index,
      },
    });
    // const index = data.findIndex((item) => item.index === boardId);
    // const tempData = [...data];
    // const cardIndex = data[index].card.findIndex(
    //   (item) => item.index === cardId
    // );

    // tempData[index].card.splice(cardIndex, 1);
    // setData(tempData);
  };

  const removeBoard = (bid) => {
    const tempData = [...data];
    const index = data.findIndex((item) => item.index === bid);
    tempData.splice(index, 1);
    setData(tempData);
  };

  const updateCard = (bid, cid, card) => {
    // AI_updateTask.call({
    //   urlParams: { id: cid },
    //   params: card,
    // });
    // const index = data.findIndex((item) => item.index === bid);
    // if (index < 0) return;
    // const tempBoards = [...data];
    // const cards = tempBoards[index].card;
    // const cardIndex = cards.findIndex((item) => item.index === cid);
    // if (cardIndex < 0) return;
    // tempBoards[index].card[cardIndex] = card;
    // console.log("tempBoards", tempBoards);
    // setData(tempBoards);
  };

  const handleCloseAction = () => {
    getBoards();

    setBoardData({
      ...boardData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const handleSubmitBoard = () => {};

  const addBoardAction = () => {
    setBoardData({
      ...boardData,
      type: "data",
      actionType: "add",
      popupStatus: true,
    });
  };

  // useEffect(() => {
  //   getBoards();
  // }, []);

 const updateBoardTitle = async (title, id, emptyTitle) => {
  await storeOriginalBoardTitles();
  const originalTitle = originalBoardTitles.find((board) => board.id === id);
  if (emptyTitle) {
    getBoards();
    return;
  }
  if (originalTitle && title !== originalTitle.title) {
    AI_updateBoard.call({
      urlParams: { id: id },
      params: { title, project_id: Number(project_id), user_id: getUserData?.data?.user?.id },
    });
  } else if (!originalTitle) {
    console.warn(`Board with id ${id} not found in originalBoardTitles`);
    getBoards();
  }
};

  useAIEventHandler(AI_deleteBoard, {
    onSuccess: () => getBoards(),
  });

  const handleRedirect = (val) => {
    if (val !== null && val !== undefined && val !== "") {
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
      // AI_getBoards.call({
      //   params: {
      //     project_id: val.id,
      //     user_id: getUserData?.data?.user?.id,
      //   },
      // });
    } else return;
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
   
  return (
    <>

   <Box sx={{ display: 'flex' }}>
    <DragDropContext onDragEnd={onDragEnd}>
      {/* <DemoBoard /> */}
      <div className={classes.titleMainContainer}>
        <div className={classes.title}>
          {/* <div></div> */}
          {/* <Typography variant="h4"> {boards[0]?.project?.title} </Typography> */}
          <div className={classes.btnContainer}>
            <div className={classes.toggleContainer}>
              {/* <CommonToolTip
                title={toggle ? "Show All tasks" : "Tasks Assigned to me"}
              >
                <Switch
                  className={classes.switch}
                  onChange={(event) => handleMyTasksToggle(event)}
                  checked={toggle}
                />
              </CommonToolTip> */}
            </div>
            {/* Autocomplete */}
            {/* <CommonAutocomplete
              value={boards[0]?.project?.title}
              name="board"
              fullWidth
              style={{
                marginTop: "4px",
                marginRight: "10px",
                width: "200px",
              }}
              options={projectData?.data && projectList}
              onChange={(event, newValue) => {
                handleRedirect(newValue);
                setChanegeBoard(true)          
              }}
              getOptionLabel={(option) => option.title}
              inputPlaceholder="Select Project"
            /> */}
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

        <div className={classes.addBtn}>
          <div className={classes.app_boards}>
            {/* <Droppable droppableId="board" type="row" direction="horizontal">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {boards.map((item) => (
                    <Board
                      key={item.id}
                      index={item.index}
                      id={item.id}
                      title={item.title}
                      card={item.project_tasks}
                      project_id={project_id}
                      user_id={getUserData?.data && getUserData?.data?.user?.id}
                      updateBoardTitle={updateBoardTitle}
                      setTitle={setTitle}
                      addTask={addTask}
                      removeCard={removeCard}
                      removeBoard={removeBoard}
                      updateCard={updateCard}
                      BoardTitles={originalBoardTitles}
                      boardCount={boards.length}
                      allowAccess={
                        getUserData?.data?.user?.is_admin ||
                        getUserData?.data?.user?.is_super_role ||
                        getUserData?.data?.user?.is_access_to_project
                      }
                      storeOriginalBoardTitles={storeOriginalBoardTitles}
                    />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable> */}
            <Droppable droppableId="board" type="row" direction="horizontal">
  {(provided) => {
    const uniqueBoards = Array.from(
      new Map(boards.map((item) => [item.id, item])).values()
    );

    return (
      <div ref={provided.innerRef} {...provided.droppableProps}>
        {
          allBoardsReduxData?.loading && boards.length === 0 ?
          <>
            <Box
              sx={{
                width:"-webkit-fill-available",
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '50vh',
                width: '95vw',
              }}
                >
                  <div className={classes.loader}>
                    <label className={classes.label}>
                      <p style={{fontSize:"22px",color:"#181818",fontWeight:"bold"}}>Getting things ready!</p>
                      <p style={{width:"max-content",fontSize:"16px",color:"#6B6B6B",fontWeight:"normal"}}>Hang tight while we are loading tasks and teams, Almost there.</p>
                    </label>
                    <div className={classes.loading}></div>
                  </div>
            </Box>
          </>
          :
            uniqueBoards.map((item) => (
          <Board
            key={item.id}
            index={item.index}
            id={item.id}
            title={item.title}
            card={item.project_tasks}
            project_id={project_id}
            user_id={getUserData?.data?.user?.id}
            updateBoardTitle={updateBoardTitle}
            setTitle={setTitle}
            addTask={addTask}
            removeCard={removeCard}
            removeBoard={removeBoard}
            updateCard={updateCard}
            BoardTitles={originalBoardTitles}
            boardCount={uniqueBoards.length}
            allowAccess={
              getUserData?.data?.user?.is_admin ||
              getUserData?.data?.user?.is_super_role ||
              getUserData?.data?.user?.is_access_to_project
            }
            storeOriginalBoardTitles={storeOriginalBoardTitles}
          />
        ))
        }
        {provided.placeholder}
      </div>
    );
  }}
</Droppable>
          </div>
        </div>
      </div>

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
    </DragDropContext>
    </Box>

    {/* <CommonTab/> */}
    </>
  );
}
