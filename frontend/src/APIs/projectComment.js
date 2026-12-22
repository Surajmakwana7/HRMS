import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_getComments = apiBase.createListInstance({
  endpoint: "/task-comment",
  method: "get",
  reducer: "commentReducer",
  key: "id",
  reduxKey: "commentData",
  listPath: "data.comment_list",
  action: "GET_COMMENT_LIST",
  onSuccess: (data) => data,
});

export const AI_addComment = apiBase.createInstance({
  endpoint: "/task-comment",
  method: "post",
  reducer: "commentReducer",
  reduxKey: "addCommentData",
  action: "ADD_COMMENT",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_updateComment = apiBase.createInstance({
  endpoint: "/task-comment/{id}",
  method: "put",
  reducer: "commentReducer",
  reduxKey: "updateCommentData",
  action: "UPDATE_COMMENT",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_deleteComment = apiBase.createInstance({
  endpoint: "/task-comment/{id}",
  method: "delete",
  reducer: "commentReducer",
  reduxKey: "deleteComment",
  action: "DELETE_COMMENT",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});
