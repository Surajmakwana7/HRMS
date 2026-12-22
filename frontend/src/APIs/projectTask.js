import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_getTasks = apiBase.createListInstance({
  endpoint: "/task/{id}",
  method: "get",
  reducer: "projectTaskReducer",
  key: "id",
  reduxKey: "taskData",
  listPath: "data.task_list",
  action: "GET_TASK_LIST",
  onSuccess: (data) => data,
});

export const AI_addTask = apiBase.createInstance({
  endpoint: "/task",
  method: "post",
  reducer: "projectTaskReducer",
  reduxKey: "addTaskData",
  action: "ADD_TASK",
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_updateTask = apiBase.createInstance({
  endpoint: "/task/{id}",
  method: "put",
  reducer: "projectTaskReducer",
  reduxKey: "updateTaskData",
  action: "UPDATE_TASK",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_uploadTaskFiles = apiBase.createInstance({
  endpoint: "/task-file/{id}",
  method: "put",
  reducer: "projectTaskReducer",
  reduxKey: "uploadTaskFile",
  action: "TASK_FILE_UPLOAD",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_deleteTask = apiBase.createInstance({
  endpoint: "/task/{id}",
  method: "delete",
  reducer: "projectTaskReducer",
  reduxKey: "deleteTaskData",
  action: "DELETE_TASK",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_undoArchivedTask = apiBase.createInstance({
  endpoint: "/task-resend/{id}",
  method: "put",
  reducer: "projectTaskReducer",
  reduxKey: "updateArchiveData",
  action: "UPDATE_ARCHIVED",
});