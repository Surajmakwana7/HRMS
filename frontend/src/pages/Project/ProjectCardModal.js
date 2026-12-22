import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useRef, useState } from "react";
import CardDetails from "../../components/Kanban/Card/CardDetails/CardDetails";
import { AI_getUserData } from "APIs/user";
import { useInstance, useAIEventHandler } from "easy-redux-http-call/dist/index";
import { AI_getTasks ,AI_deleteTask, AI_undoArchivedTask } from "APIs/projectTask";
import { AI_getBoards } from 'APIs/board';
import { AI_get_taskActions } from 'APIs/projectTaskActions';
import { AI_task_read_unread } from 'APIs/projectTaskAssignment';
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";

let me_mode;
me_mode = localStorage.getItem("project_me_mode");

const ProjectCardModal = () => {
  const getUserData = useInstance(AI_getUserData);
  const projectTasks = useInstance(AI_getTasks);
  const [task, setTask] = useState({})
  const [loading, setLoading] = useState(false)
  const [boardList, setBoardList] = useState([]);
  const boardInitiallyLoaded = useRef(false);
  const { project_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const dataIdMatch = path.match(/\/detail\/(\d+)$/);
  const data_id = dataIdMatch ? dataIdMatch[1] : null;
  const [openId, setOpenId] = useState(data_id);
  const segments = location.pathname.split("/").filter(Boolean); 
  const lastId = segments[segments.length - 1]; 

  const getTasks = () => {
    if (openId) {
      AI_getTasks.call({
        urlParams: { id: openId },
        params: {
          project_id,
          user_id : getUserData?.data?.user?.id,
          boards: true
        },
      });
    }
  };
    
  useEffect(()=> {
    setOpenId(data_id)
    if (!getUserData?.loading && getUserData?.data?.status && openId) {
     getTasks()
    }
  },[location, getUserData, openId])
  
  const handleClose = () => {
    setLoading(false);
    setTask({});
    setOpenId(null);
    navigate(`/projects/${project_id}/detail`);
  };

  useAIEventHandler(AI_getTasks, {
    onSuccess: () => {
      if (projectTasks?.data?.tasks?.length) {
        setTask(projectTasks?.data?.tasks[0]);
        setLoading(true)
          AI_get_taskActions.call({
        params: {
          task_id: lastId,
          user_id: getUserData?.data?.user?.id,
          project_id: project_id,
        },
      });
        AI_task_read_unread.call({
        urlParams: {
          task_id:lastId,
        },
        params: {
          task_id:lastId,
          user_id: getUserData?.data?.user?.id,
        },
      });
        if (projectTasks?.data?.boards) {
          let tempdata = [];
          projectTasks?.data?.boards?.map((board) => {
            let obj = {
              id: board.id,
              title: board?.title,
              taskCount: board?.taskCount
            };
            tempdata.push(obj);
          });
          setBoardList(tempdata);
        };
      } else {
        const isAccessDenied = projectTasks?.data?.message
          ?.toLowerCase()
          .includes("access");

        if (isAccessDenied) {
          store.dispatch({
            type: SEND_NOTIFICATION,
            payload: {
              message: "You don't have access to this project. Please ask your Project Manager to add you.",
              variant: "error",
            },
          });
        }
        handleClose();
      }
    },
  });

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
  }

  useAIEventHandler(AI_undoArchivedTask, {
    onSuccess: (res) => {
        handleClose()
    },
  });

  useAIEventHandler(AI_deleteTask, {
    onSuccess: () => {
        handleClose()
    },
  });

  useAIEventHandler(AI_getBoards, {
    onSuccess: () => {
      if (boardInitiallyLoaded.current) {
        getTasks();
      } else {
        boardInitiallyLoaded.current = true;
      }
    },
  });

  return (
        <div>
            <CardDetails
              open={openId ? true : false}
              onClose={handleClose}
              card={task}
              bid={task?.id}
              removeCard={removeCard}
              boardList={boardList}
              boardTitle={task?.project_board?.title}
              loading={!task || Object.keys(task)?.length <= 0 ? true : false}
            />
        </div>
  );
};

export default ProjectCardModal;
